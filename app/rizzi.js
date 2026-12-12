/* One motion palette drives the WebGL, WebXR and software views.
   The source character is Y-up and faces +Z. Boulevard coordinates are Z-up. */
class RizziRig {
  static async read(pack) {
    const blob = new Blob([keyBytes(pack.companion)]);
    return new RizziRig(
      await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),
    );
  }
  constructor(buf) {
    const h = new DataView(buf).getUint32(0, true);
    Object.assign(this, JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, h))));
    const total = Object.values(this.clips).reduce((a, c) => a + c.n, 0);
    this.width = this.count * 12;
    this.vertices = new Float32Array(buf, 4 + h, this.n * 20);
    this.samples = new Float32Array(buf, 4 + h + this.vertices.byteLength, total * this.width);
    this.indices = new Uint16Array(buf, buf.byteLength - this.indexCount * 2, this.indexCount);
    this.palette = new Float32Array(this.width);
    this.look = new Set(this.head);
    this.soles = new Float32Array(4);
    this.blink = 0;
  }
  sample(clip, phase, weight) {
    if (!weight) return;
    const t = phase * clip.n,
      i = Math.floor(t),
      q = t - i;
    const a = (clip.first + (i % clip.n)) * this.width,
      b = (clip.first + ((i + 1) % clip.n)) * this.width;
    const data = this.samples,
      m = this.palette;
    for (let k = 0; k < this.width; k++) m[k] += weight * (data[k + a] * (1 - q) + data[k + b] * q);
  }
  point(i, [x, y, z]) {
    const m = this.palette,
      j = i * 12;
    return [0, 4, 8].map((d) => m[j + d] * x + m[j + d + 1] * y + m[j + d + 2] * z + m[j + d + 3]);
  }
  pose(r) {
    const m = this.palette,
      c = this.clips;
    const moving = clamp(r.speed / 0.85, 0, 1);
    const run = clamp((r.speed - 1.62) / 0.86, 0, 1);
    m.fill(0);
    if (r.wave >= 0) this.sample(c.wave, r.wave / c.wave.duration, 1 - moving);
    else this.sample(c.rest, r.t / c.rest.duration, 1 - moving);
    this.sample(c.walk, r.phase, moving * (1 - run));
    this.sample(c.jog, r.phase, moving * run);
    const b = (r.t + 1.48 + 0.34 * Math.sin(0.49 * r.t)) % 3.71;
    this.blink = clamp(Math.min(b / 0.063, (0.18 - b) / 0.117), 0, 1);
    const [px, , pz] = this.point(this.head[0], this.pivot);
    const ct = Math.cos(r.look),
      st = Math.sin(r.look);
    const ca = Math.cos(r.yaw),
      sa = Math.sin(r.yaw);
    for (let i = 0; i < this.count; i++) {
      const head = this.look.has(i);
      for (let col = 0; col < 4; col++) {
        const k = 12 * i + col,
          w = col === 3 ? 1 : 0;
        let x = m[k],
          y = m[k + 4],
          z = m[k + 8];
        if (head) {
          const dx = x - px * w,
            dz = z - pz * w;
          x = px * w + ct * dx - st * dz;
          z = pz * w + st * dx + ct * dz;
        }
        m[k] = -ca * x + sa * z + r.x * w;
        m[k + 4] = sa * x + ca * z + r.y * w;
        m[k + 8] = y + r.z * w;
      }
    }
    this.feet.forEach(([joint, ...p], i) => {
      const foot = this.point(joint, p);
      this.soles[2 * i] = foot[0] + sa * 0.044;
      this.soles[2 * i + 1] = foot[1] + ca * 0.044;
    });
  }
}

// The first encounter happens in front of the spruce. Other stops use the same
// navigation mesh as the visitor, so a companion can take a detour on her own.
const squareWalk = [
  [1.93, -5.38],
  [-2.72, -4.18],
  [-4.52, -1.98],
  [-4.82, 0.4],
  [-3.57, -2.66],
  [0.15, -3.64],
  [3.88, -4.3],
  [4.67, -0.98],
  [4.31, 0.85],
  [3.56, -2.68],
  [2.76, -4.15],
  [0.28, -5.08],
  [-1.92, -3.18],
];
class Companion {
  constructor(level, rig) {
    this.level = level;
    this.rig = rig;
    this.mode = "stroll";
    this.t = this.distance = this.look = 0;
    this.loop = squareWalk;
    this.reset(2.56, -4.26, Math.PI + 0.49);
  }
  reset(x, y, yaw) {
    this.x = x;
    this.y = y;
    this.yaw = yaw;
    this.z = this.level.smooth(x, y);
    this.speed = this.phase = this.delay = this.stalled = this.nextPlan = 0;
    this.wave = -1;
    this.route = [];
    this.next = 0;
    this.greet = true;
    this.rig.pose(this);
  }
  findSpot(h, forward, right, avoid = false) {
    const a = Math.sin(h.yaw),
      b = Math.cos(h.yaw),
      g = this.level;
    for (const [u, v] of [
      [forward, right],
      [forward, -right],
      [forward, 0],
      [forward * 0.66, right * 0.7],
      [forward * 0.66, -right * 0.7],
      [1, 1.1],
      [1, -1.1],
      [0, 1.25],
      [0, -1.25],
      [-1.3, 0],
    ]) {
      const x = h.x + a * u + b * v,
        y = h.y + b * u - a * v;
      if (g.signed(x, y) > 0.47 && g.smooth(x, y) < 0.24 && (!avoid || g.visible(h.x, h.y, x, y, 0.32, true)))
        return [x, y];
    }
    const k = g.findNear(h.x + a * forward + b * right, h.y + b * forward - a * right, 6);
    return k >= 0 ? g.point(k) : [this.x, this.y];
  }
  arrive(h, index) {
    if (this.mode === "wait") return;
    if (index === 1) {
      this.loop = squareWalk;
      this.reset(2.56, -4.26, Math.PI + 0.49);
    } else {
      const [x, y] = this.findSpot(h, 4.85, 1.62, true);
      this.loop = [
        [3.55, 0.94],
        [5, -2.45],
        [7.45, 1.93],
        [3.88, -0.23],
        [4.13, 2.61],
      ].map((v) => this.findSpot(h, ...v));
      this.reset(x, y, Math.atan2(h.x - x, h.y - y));
    }
  }
  setMode(mode) {
    this.mode = mode;
    this.delay = this.nextPlan = 0;
    this.greet = mode === "follow";
    this.route = [];
    this.wave = -1;
    if (mode === "stroll") {
      this.next = this.loop.reduce(
        (best, p, i) => (this.dist(...p) < this.dist(...this.loop[best]) ? i : best),
        0,
      );
    }
  }
  dist(x, y) {
    return Math.hypot(this.x - x, this.y - y);
  }
  plan(h, distance) {
    if (this.mode === "wait" || this.delay > 0 || this.wave >= 0) return;
    if (this.mode === "follow") {
      if (this.nextPlan > 0) return;
      const moving = Math.hypot(h.vx, h.vy) > 0.42;
      const target = this.findSpot(h, moving ? 1.95 : 2.72, moving ? 1.02 : 0.87, true);
      this.nextPlan = distance > 10 ? 0.77 : 0.28;
      if (this.dist(...target) < (moving ? 0.37 : 0.86) && distance > 1.1) {
        this.route = [];
        if (this.greet && !moving) {
          this.wave = 0;
          this.greet = false;
        }
        return;
      }
      this.route = this.level.route(this.x, this.y, ...target);
    } else if (!this.route.length) {
      const goal = this.loop[this.next];
      this.next = (this.next + 1) % this.loop.length;
      this.route = this.level.route(this.x, this.y, ...goal);
      if (!this.route.length) this.delay = 0.28;
    }
  }
  update(dt, h, sky) {
    if (sky.hold) return;
    this.t += dt;
    this.delay -= dt;
    this.nextPlan -= dt;
    const d = this.dist(h.x, h.y);
    if (this.wave >= 0) {
      this.wave += dt;
      if (this.wave >= 3.0 || (this.mode === "follow" && d > 4.35)) this.wave = -1;
    }
    this.plan(h, d);
    while (this.route.length && this.dist(...this.route[0]) < 0.14) {
      this.route.shift();
      if (this.mode === "stroll" && !this.route.length) {
        this.delay = 0.48 + 0.67 * (1 + Math.sin(2 * this.next));
        if (this.greet && d < 8) {
          this.wave = 0;
          this.greet = false;
        }
      }
    }
    let angle = Math.atan2(h.x - this.x, h.y - this.y);
    const toVisitor = angle;
    let goalSpeed = 0;
    if (this.route.length) {
      const [x, y] = this.route[0];
      angle = Math.atan2(x - this.x, y - this.y);
      goalSpeed =
        this.mode === "follow"
          ? clamp(1.04 + 0.47 * (d - 2) + 0.64 * Math.hypot(h.vx, h.vy), 1.15, 3.33)
          : 1.15;
      if (this.route.length === 1) goalSpeed = Math.min(goalSpeed, Math.max(0.44, 2.6 * this.dist(x, y)));
      const toH = nearAngle(toVisitor - angle);
      if (d < 1.55 && Math.abs(toH) < 1.36) angle += (toH > 0 ? -1 : 1) * (1.55 - d) * 1.15;
    } else if (d > 8 && this.mode !== "follow") angle = this.yaw;
    const turn = nearAngle(angle - this.yaw);
    const da = clamp(turn, -3.06 * dt, 3.06 * dt);
    this.yaw = nearAngle(this.yaw + da);
    goalSpeed *= clamp(Math.cos(turn) * 1.35, 0, 1);
    this.speed += clamp(goalSpeed - this.speed, -4.8 * dt, 3.15 * dt);
    const g = this.level,
      span = this.speed * dt;
    let [nx, ny] = g.slide(this.x, this.y, Math.sin(this.yaw) * span, Math.cos(this.yaw) * span);
    const gap = Math.hypot(nx - h.x, ny - h.y);
    if (gap < 0.76) {
      const a = gap > 0.001 ? Math.atan2(nx - h.x, ny - h.y) : h.yaw;
      [nx, ny] = g.slide(nx, ny, Math.sin(a) * (0.76 - gap), Math.cos(a) * (0.76 - gap));
    }
    const length = this.dist(nx, ny);
    this.stalled = this.route.length && goalSpeed > 0.22 && length < 0.14 * dt ? this.stalled + dt : 0;
    if (this.stalled > 0.68) {
      this.route = [];
      this.nextPlan = 0;
      this.stalled = 0;
    }
    this.x = nx;
    this.y = ny;
    this.z += (g.smooth(nx, ny) - this.z) * (1 - Math.exp(-dt * 21));
    this.distance += length;
    const stride =
      this.rig.clips.walk.stride +
      (this.rig.clips.jog.stride - this.rig.clips.walk.stride) * clamp((this.speed - 1.62) / 0.86, 0, 1);
    const old = this.phase;
    this.phase = (old + length / stride) % 1;
    // Mark the newly planted boot, using its actual projected position. In the
    // two source clips contact occurs just after each half-cycle starts.
    const contact = this.speed > 1.9 ? 0.038 : 0.079;
    const bucket = (t) => Math.floor(2 * ((t + 1 - contact) % 1));
    if (bucket(old) !== bucket(this.phase) && this.speed > 0.55 && d < 9.4) {
      this.rig.pose(this);
      const i = bucket(this.phase);
      const x = this.rig.soles[2 * i],
        y = this.rig.soles[2 * i + 1],
        side = i ? 1 : -1;
      h.gpu.leavePrint(x, y, this.yaw, side, sky.t);
      if (h.sound?.enabled) {
        const distance = Math.hypot(x - h.x, y - h.y);
        const gain = (0.52 * clamp(1 - distance / 9.4, 0, 1)) / (1 + 0.12 * distance);
        const balance = 0.89 * Math.sin(Math.atan2(x - h.x, y - h.y) - h.yaw);
        h.sound.step(this.speed > 1.92, side, this.z, gain, balance);
      }
    }
    const glance = d < 6.2 && Math.abs(nearAngle(toVisitor - this.yaw)) < 1.36;
    const look = clamp(nearAngle((glance ? toVisitor : angle) - this.yaw), -0.61, 0.61);
    this.look += (look - this.look) * (1 - Math.exp(-dt * 5.5));
  }
}

const RizziShaders = {
  vs: `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 uvKind;
layout(location=3) in vec4 weights;
layout(location=4) in vec4 joints;
layout(location=5) in vec3 shut;
uniform float blink;
uniform vec4 bones[225];
out vec3 wp, wn;
out vec2 uv;
flat out float kind;
void main(){
 vec4 p=vec4(position+shut*blink,1.);
 vec4 a=vec4(0), b=a, c=a;
 for(int i=0;i<4;i++){
  int j=int(joints[i])*3;
  if(weights[i]>0.) {
   a+=weights[i]*bones[j]; b+=weights[i]*bones[j+1]; c+=weights[i]*bones[j+2];
  }
 }
 wp=vec3(dot(a,p),dot(b,p),dot(c,p));
 wn=vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal));
 uv=uvKind.xy;kind=uvKind.z;
 gl_Position=projectP(wp);
}`,
  fs: `
in vec3 wp,wn;
in vec2 uv;
flat in float kind;
uniform sampler2D costume;
out vec4 frag;
void main(){
 vec4 a=texture(costume,uv,-.38);
 if(a.a<.33)discard;
 vec3 v=eye-wp; float d=length(v);v/=max(.0001,d);
 vec3 n=normalize(wn);
 if(!gl_FrontFacing)n=-n;
 vec3 l=normalize(vec3(.53,-.68,.9)), k=normalize(vec3(tree-wp.xy,2.6-wp.z));
 float ndl=dot(n,l), rim=pow(1.-sat(dot(v,n)),3.);
 float key=.28+.72*smoothstep(-.19,.35,ndl);
 vec3 fill=clamp(spill(wp.xy),.10,1.08);
 float garland=exp(-length(tree-wp.xy)*.29);
 vec3 lamp=vec3(1.,.59,.24)*garland*(.34+.98*sat(dot(n,k)));
 vec3 light=vec3(.21,.24,.29)+.48*fill +lamp + vec3(.55,.49,.41)*key;
 vec3 color=a.rgb*light;
 if(kind==1.) {
   vec3 warm=pow(max(vec3(0.),a.rgb),vec3(1.,1.42,1.52));
   color=warm*(.34*light+vec3(.56,.42,.37))*(.86+.14*sat(dot(v,n)));
 }
 if(kind==3.)color=a.rgb*(.45*light+vec3(.53,.49,.47));
 float hair=kind==2.?1.:0.;
 float strand=pow(sat(1.-abs(n.z-.39)),8.)*hair;
 color+=.052*strand*vec3(1.,.73,.53);
 color+=rim*(.031+.064*hair+lamp*.31)*(.32+.68*sat(n.z+.44));
 if(a.b>a.r*1.45 && a.g>a.r*1.26 && kind!=3.)color+=a.rgb*.61;
 color*=.56+.44*smoothstep(0.,.36,wp.z-groundHeight(wp.xy));
 frag=vec4(mist(color,d),1.);
}`,
};

class RizziGPU {
  constructor(gpu, rig, image) {
    const gl = gpu.gl;
    gpu.program("rizzi", RizziShaders.vs, RizziShaders.fs);
    this.va = gpu.vao();
    gpu.buffer(rig.vertices);
    for (const [a, n, offset] of [
      [0, 3, 0],
      [1, 3, 12],
      [2, 3, 24],
      [3, 4, 36],
      [4, 4, 52],
      [5, 3, 68],
    ])
      gpu.attr(a, n, gl.FLOAT, 80, offset);
    gpu.buffer(rig.indices, true);
    gl.bindVertexArray(null);
    gpu.tex("costume", image.width, image.height, gl.SRGB8_ALPHA8, gl.UNSIGNED_BYTE, image, {
      mips: true,
      sharp: true,
    });
    this.rig = rig;
  }
  draw(gpu, r) {
    if (!gpu.onScreen(r.x, r.y, r.z + 0.87, 1.24)) return;
    const gl = gpu.gl,
      u = gpu.use("rizzi");
    gl.disable(gl.CULL_FACE);
    gpu.bind(14, "costume");
    gl.uniform1i(u.costume, 14);
    gl.uniform4fv(u["bones[0]"], this.rig.palette);
    gl.uniform1f(u.blink, this.rig.blink);
    gl.bindVertexArray(this.va);
    gl.drawElements(gl.TRIANGLES, this.rig.indexCount, gl.UNSIGNED_SHORT, 0);
    gpu.tris += this.rig.indexCount / 3;
  }
}
