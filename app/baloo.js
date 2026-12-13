/* The bear is a paper-thin, inked cel with a real position on the snow.
   Coordinates in the 8 x 5 sheet use the same 480 x 768 stage in every frame.
   Frames 0..23: full stride, 24..27: rest and blink, 28..39: pilot salute. */
const BALOO_PIXEL = 2.12 / 650;
const BALOO_WIDTH = 480 * BALOO_PIXEL;
const BALOO_HEIGHT = 768 * BALOO_PIXEL;
const BALOO_BELOW = 24 * BALOO_PIXEL;
const balooWalk = [
  [-0.59, -4.18],
  [-3.77, -4.51],
  [-5.25, -1.97],
  [-5.6, 2.74],
  [-5.91, 5.88],
  [-6.5, 1.4],
  [-4.13, -3.7],
  [-2.4, -6.36],
  [1.48, -6.18],
  [4.71, -4.17],
  [5.93, -1.42],
  [5.63, 2.4],
  [5.05, 0.14],
  [3.41, -2.72],
  [0.54, -3.53],
  [-0.55, -3.26],
];
class Baloo {
  constructor(level, friend) {
    this.level = level;
    this.friend = friend;
    // Same obstacle data and A* as the visitor, with independent clearance.
    this.lane = Object.create(level);
    this.lane.occ = new Int8Array(level.occ.length).fill(-1);
    this.lane.signed = function (x, y) {
      return Boulevard.prototype.signed.call(this, x, y) - 0.238;
    };
    this.mode = "stroll";
    this.route = [];
    this.loop = balooWalk;
    this.t = this.distance = this.steps = 0;
    this.reset(-0.55, -3.26, Math.PI + 0.175);
  }
  reset(x, y, yaw) {
    this.x = x;
    this.y = y;
    this.z = this.level.smooth(x, y);
    this.yaw = yaw;
    this.right = [1, 0];
    this.flip = false;
    this.route = [];
    this.next = 0;
    this.phase = this.speed = this.pause = this.replan = this.stuck = 0;
    this.salute = -1;
    this.greet = true;
    this.cel = 24;
    this.shadow = [x - 0.19, y, x + 0.19, y];
  }
  dist(x, y) {
    return Math.hypot(this.x - x, this.y - y);
  }
  goal(h, front, lateral) {
    const g = this.lane,
      s = Math.sin(h.yaw),
      c = Math.cos(h.yaw);
    const spots = [
      [front, lateral],
      [front, lateral * 0.55],
      [front + 0.75, lateral * 0.36],
      [front, 0],
      [front, -lateral],
      [front * 0.8, lateral * 0.74],
      [front * 0.72, -front * 0.68],
      [front * 0.72, front * 0.68],
      [front * 0.42, -front * 0.89],
      [front * 0.42, front * 0.89],
      [1.45, -1.02],
      [1.4, 1.05],
      [0, -1.51],
      [0, 1.51],
      [-1.8, 0],
    ];
    for (const [a, b] of spots) {
      const x = h.x + s * a + c * b,
        y = h.y + c * a - s * b;
      if (
        g.signed(x, y) > 0.43 &&
        g.smooth(x, y) < 0.2 &&
        this.friend.dist(x, y) > 1.07 &&
        g.visible(h.x, h.y, x, y, 0.29, true)
      )
        return [x, y];
    }
    const k = g.findNear(h.x + s * front + c * lateral, h.y + c * front - s * lateral, 8);
    return k >= 0 ? g.point(k) : [this.x, this.y];
  }
  arrive(h, index) {
    if (this.mode !== "wait") {
      if (index === 1) {
        this.loop = balooWalk;
        this.reset(-0.55, -3.26, Math.PI + 0.175);
      } else {
        const [x, y] = this.goal(h, 5.46, -1.68);
        this.loop = [
          [4.6, -1.44],
          [6.3, -2.72],
          [9.7, -1.06],
          [10.3, 2.04],
          [5.1, 1.37],
          [6, -1.14],
        ].map((q) => this.goal(h, ...q));
        this.reset(x, y, Math.atan2(h.x - x, h.y - y));
      }
    }
    this.face(h);
  }
  setMode(mode) {
    this.mode = mode;
    this.pause = this.replan = this.stuck = 0;
    this.salute = -1;
    this.greet = mode === "follow";
    this.route = [];
    if (mode === "stroll") {
      const closest = this.loop.reduce(
        (best, p, i) => (this.dist(...p) < this.dist(...this.loop[best]) ? i : best),
        0,
      );
      this.next = this.dist(...this.loop[closest]) < 0.35 ? (closest + 1) % this.loop.length : closest;
    }
  }
  plan(h) {
    if (this.mode === "wait" || this.salute >= 0 || this.pause > 0) return;
    if (this.mode === "stroll") {
      if (this.route.length) return;
      this.route = this.lane.route(this.x, this.y, ...this.loop[this.next]);
      this.next = (this.next + 1) % this.loop.length;
      if (!this.route.length) this.pause = 0.24;
      return;
    }
    if (this.replan > 0) return;
    const walking = Math.hypot(h.vx, h.vy) > 0.42;
    const target = this.goal(h, walking ? 2.38 : 3.75, walking ? -1.34 : -1.03);
    this.replan = this.dist(h.x, h.y) > 10 ? 0.67 : 0.29;
    if (this.dist(...target) < (walking ? 0.53 : 0.65) && this.dist(h.x, h.y) > 1.3) {
      this.route = [];
      if (this.greet && !walking) {
        this.salute = 0;
        this.greet = false;
      }
    } else {
      let nav = this.lane;
      if (!walking && this.dist(h.x, h.y) < 8) {
        // A parked visitor and companion can form a narrow cul-de-sac. Route
        // around both bodies without polluting the shared static cost cache.
        nav = Object.create(this.lane);
        const friend = this.friend;
        nav.occ = new Int8Array(this.lane.occ.length).fill(-1);
        nav.signed = function (x, y) {
          return Math.min(
            Boulevard.prototype.signed.call(this, x, y) - 0.238,
            Math.hypot(x - h.x, y - h.y) - 0.785,
            friend.dist(x, y) - 0.59,
          );
        };
      }
      this.route = nav.route(this.x, this.y, ...target);
    }
  }
  update(dt, h, sky) {
    if (sky.hold) return;
    this.t += dt;
    this.pause -= dt;
    this.replan -= dt;
    const distance = this.dist(h.x, h.y);
    if (this.salute >= 0) {
      this.salute += dt;
      if (this.salute > 1.68 || distance > 7.6) this.salute = -1;
    }
    this.plan(h);
    while (this.route.length && this.dist(...this.route[0]) < 0.18) {
      this.route.shift();
      if (!this.route.length && this.mode === "stroll") {
        this.pause = 0.28 + 0.63 * (1 + Math.cos(this.next * 2.64));
        if (this.greet && distance < 8) {
          this.greet = false;
          this.salute = 0;
          this.pause = 2.16;
        }
      }
    }
    let speed = 0,
      heading = this.yaw;
    if (this.route.length) {
      const [x, y] = this.route[0];
      heading = Math.atan2(x - this.x, y - this.y);
      speed =
        this.mode === "follow"
          ? clamp(0.98 + 0.46 * (distance - 2.6) + 0.79 * Math.hypot(h.vx, h.vy), 1.05, 2.93)
          : 1.06;
      if (this.route.length === 1) speed = Math.min(speed, Math.max(0.46, 2.15 * this.dist(x, y)));
      // Take the tangent of an occupied area instead of walking through a companion.
      for (const other of [this.friend, h]) {
        const d = this.dist(other.x, other.y);
        if (d > 1.85) continue;
        const a = nearAngle(Math.atan2(other.x - this.x, other.y - this.y) - heading);
        const skirt = Math.asin(Math.min(1, 0.98 / Math.max(0.01, d))) + 0.21;
        if (Math.abs(a) < skirt) heading += (a > 0 ? -1 : 1) * (skirt - Math.abs(a));
      }
    }
    const turn = nearAngle(heading - this.yaw);
    this.yaw = nearAngle(this.yaw + clamp(turn, -3.5 * dt, 3.5 * dt));
    speed *= clamp(1.28 * Math.cos(turn), 0, 1);
    this.speed += clamp(speed - this.speed, -4.4 * dt, 3.32 * dt);
    const g = this.lane;
    let [x, y] = g.slide(
      this.x,
      this.y,
      Math.sin(this.yaw) * this.speed * dt,
      Math.cos(this.yaw) * this.speed * dt,
    );
    for (const other of [this.friend, h]) {
      const gap = Math.hypot(x - other.x, y - other.y),
        limit = other === h ? 1.03 : 0.87;
      if (gap >= limit) continue;
      const away = gap > 0.0001 ? Math.atan2(x - other.x, y - other.y) : this.yaw;
      [x, y] = g.slide(x, y, Math.sin(away) * (limit - gap), Math.cos(away) * (limit - gap));
    }
    const step = this.dist(x, y);
    this.stuck = this.route.length && step < 0.14 * dt ? this.stuck + dt : 0;
    if (this.stuck > 1.35) {
      this.route = [];
      this.stuck = this.replan = 0;
    }
    this.distance += step;
    this.x = x;
    this.y = y;
    this.z += (g.smooth(x, y) - this.z) * (1 - Math.exp(-dt * 20));
    const old = this.phase;
    const stride = 1.005 + 0.31 * clamp(this.speed - 1.3, 0, 1);
    this.phase = (old + step / stride) % 1;
    if (Math.floor(2 * old) !== Math.floor(2 * this.phase) && this.speed > 0.36) {
      this.steps++;
      const side = this.phase < 0.5 ? 1 : -1,
        s = Math.sin(this.yaw),
        c = Math.cos(this.yaw);
      const px = x + c * side * 0.15 + s * 0.2,
        py = y - s * side * 0.15 + c * 0.2;
      if (distance < 10) {
        h.gpu.leavePrint(px, py, this.yaw, side, sky.t);
        if (h.sound?.enabled)
          h.sound.step(
            false,
            side,
            this.z,
            (0.56 * clamp(1 - distance / 10, 0, 1)) / (1 + 0.12 * distance),
            0.9 * Math.sin(Math.atan2(px - h.x, py - h.y) - h.yaw),
          );
      }
    }
  }
  face(viewer) {
    // Set the plane once at the centre of the head. Both eyes use the same
    // vertices and the same animation cel, even for very close approaches.
    const d = this.dist(viewer.x, viewer.y) || 1;
    const rx = (this.y - viewer.y) / d,
      ry = (viewer.x - this.x) / d;
    this.right = [rx, ry];
    if (this.speed > 0.19) {
      this.cel = Math.floor(this.phase * 24) % 24;
      const heading = Math.sin(this.yaw) * rx + Math.cos(this.yaw) * ry;
      if (Math.abs(heading) > 0.28) this.flip = heading > 0;
    } else if (this.salute >= 0) {
      this.cel = 28 + Math.min(11, Math.floor((12 * this.salute) / 1.68));
    } else {
      const blink = (this.t + 1.13) % 3.96;
      this.cel = blink < 0.18 ? 25 + Math.floor(blink / 0.06) : 24;
    }
    const dir = this.flip ? -1 : 1;
    const foot = (near) => {
      const t = (this.cel / 24 + (near ? 0 : 0.5)) % 1;
      const slide = this.cel < 24 ? (t < 0.5 ? 4 * t - 1 : Math.cos((t * 2 - 1) * Math.PI)) : 0;
      return (
        dir *
        BALOO_PIXEL *
        ((near ? 56 : -40) + slide * (near ? 74 : 76) + (near && this.cel >= 24 ? 16 : -15))
      );
    };
    const a = foot(true),
      b = foot(false);
    this.shadow = [this.x + rx * a, this.y + ry * a, this.x + rx * b, this.y + ry * b];
  }
}

class BalooGPU {
  constructor(gpu, image) {
    const g = gpu.gl;
    gpu.program(
      "paper",
      `
uniform vec3 anchor;
uniform vec2 across;
uniform vec2 frameOrigin;
uniform vec2 frameSize;
uniform vec2 sheetSize;
uniform float below;
out vec2 uv;
out float rangeM;
void main(){
  vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
  uv=frameOrigin+q*frameSize;
  vec3 pos=anchor+vec3((q.x-.5)*sheetSize.x*across,(1.-q.y)*sheetSize.y-below);
  rangeM=length(eye-pos);
  gl_Position=projectP(pos);
}`,
      `
uniform sampler2D ink;
in vec2 uv;
in float rangeM;
out vec4 frag;
void main(){
  vec4 cel=texture(ink,uv,-.35);
  if(cel.a<.36) discard;
  // The cels stay flat and saturated in the scene's evening light.
  // A zero in the scene's unused alpha channel identifies the ink in
  // the final pass. Snow and specular highlights still occlude it.
  frag=vec4(mist(cel.rgb,rangeM),0.);
}`,
    );
    gpu.tex("baloo", image.width, image.height, g.RGBA8, g.UNSIGNED_BYTE, image, { mips: true, sharp: true });
  }
  draw(gpu, b) {
    if (!gpu.onScreen(b.x, b.y, b.z + 1.1, 1.48)) return;
    const g = gpu.gl,
      u = gpu.use("paper");
    g.disable(g.CULL_FACE);
    g.bindVertexArray(gpu.empty);
    gpu.bind(15, "baloo");
    g.uniform1i(u.ink, 15);
    g.uniform3f(u.anchor, b.x, b.y, b.z);
    g.uniform2fv(u.across, b.right);
    g.uniform2f(u.sheetSize, BALOO_WIDTH, BALOO_HEIGHT);
    g.uniform1f(u.below, BALOO_BELOW);
    g.uniform2f(u.frameOrigin, ((b.cel % 8) + (b.flip ? 1 : 0)) / 8, Math.floor(b.cel / 8) / 5);
    g.uniform2f(u.frameSize, b.flip ? -0.125 : 0.125, 0.2);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    gpu.tris += 2;
  }
}
