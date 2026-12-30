/* Walking, collision, path planning and weather simulation all share the model's XY grid. */
const startViews = [
  { title: "У входа", x: 5.4, y: -33.8, yaw: -6, pitch: 15, fov: 66 },
  { title: "Перед ёлкой", x: 0.78, y: -10.1, yaw: -0.27, pitch: 8.68, fov: 59.8 },
  { title: "У пекарни", x: 5.7, y: 2.18, yaw: -119, pitch: 13.7, fov: 67 },
  { title: "На бульваре", x: -0.12, y: 16.8, yaw: 182, pitch: 10, fov: 60 },
  { title: "У кофеен", x: -0.17, y: 44.58, yaw: 181, pitch: 9, fov: 61 },
];
const LIMITS = [-45, -19.5, -16.5, -47.1, 25.4, -47.1, 45, -5.7, 45, 68.8, -45, 68.8];
const PERSON = 0.297;
function nearAngle(v) {
  return Math.atan2(Math.sin(v), Math.cos(v));
}
class MinQueue {
  constructor() {
    this.h = [];
  }
  push(node, d) {
    const h = this.h;
    let i = h.length;
    h.push(null);
    while (i) {
      const j = (i - 1) >> 1;
      if (h[j].d <= d) break;
      h[i] = h[j];
      i = j;
    }
    h[i] = { node, d };
  }
  pop() {
    const h = this.h,
      root = h[0],
      q = h.pop();
    if (h.length) {
      let i = 0;
      while (i * 2 + 1 < h.length) {
        let j = i * 2 + 1;
        if (j + 1 < h.length && h[j + 1].d < h[j].d) j++;
        if (h[j].d >= q.d) break;
        h[i] = h[j];
        i = j;
      }
      h[i] = q;
    }
    return root.node;
  }
}
class Boulevard {
  constructor(scene) {
    this.heightmap = scene.fieldBytes;
    this.nx = scene.field[0];
    this.ny = scene.field[1];
    this.obstacles = scene.obstacles;
    this.cells = new Map();
    this.bound = { pts: LIMITS, outside: true };
    this.gw = 273;
    this.gh = 354;
    this.occ = new Int8Array(this.gw * this.gh);
    this.occ.fill(-1);
    this.shapes = [];
    for (let a of scene.obstacles) {
      const poly = a[0] === "poly";
      const ob = poly ? { pts: a.slice(1) } : { x: a[1], y: a[2], r: a[3] };
      const xs = poly ? ob.pts.filter((_, i) => !(i % 2)) : [ob.x - ob.r, ob.x + ob.r];
      const ys = poly ? ob.pts.filter((_, i) => i % 2) : [ob.y - ob.r, ob.y + ob.r];
      const id = this.shapes.push(ob) - 1;
      for (let x = Math.floor((Math.min(...xs) - 1.15) / 4); x <= Math.floor((Math.max(...xs) + 1.15) / 4); x++)
        for (
          let y = Math.floor((Math.min(...ys) - 1.15) / 4);
          y <= Math.floor((Math.max(...ys) + 1.15) / 4);
          y++
        ) {
          const key = x + y * 256;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key).push(id);
        }
    }
  }
  height(x, y) {
    const fx = clamp((x + 48) * 12, 0, this.nx - 1.0001),
      fy = clamp((y + 48) * 12, 0, this.ny - 1.0001);
    const i = Math.floor(fx),
      j = Math.floor(fy),
      u = fx - i,
      v = fy - j,
      base = (i + j * this.nx) * 4 + 3,
      span = this.nx * 4;
    const h = this.heightmap;
    return (
      (1.36 / 255) *
      ((1 - v) * (h[base] * (1 - u) + h[base + 4] * u) +
        v * (h[base + span] * (1 - u) + h[base + span + 4] * u))
    );
  }
  smooth(x, y) {
    return (
      (this.height(x, y) * 3 +
        this.height(x + 0.16, y) +
        this.height(x - 0.16, y) +
        this.height(x, y + 0.16) +
        this.height(x, y - 0.16)) /
      7
    );
  }
  distance(shape, x, y) {
    if (!shape.pts) {
      const ax = x - shape.x,
        ay = y - shape.y,
        d = Math.hypot(ax, ay);
      this.normalX = d > 1e-7 ? ax / d : 1;
      this.normalY = d > 1e-7 ? ay / d : 0;
      return d - shape.r;
    }
    const a = shape.pts;
    let best = 1e14,
      dx = 0,
      dy = 0,
      inside = false;
    for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
      const px = a[j],
        py = a[j + 1],
        ex = a[i] - px,
        ey = a[i + 1] - py,
        rx = x - px,
        ry = y - py;
      if (py > y !== a[i + 1] > y && rx < (ex * ry) / ey) inside = !inside;
      const t = clamp((rx * ex + ry * ey) / (ex * ex + ey * ey || 1), 0, 1);
      const vx = rx - t * ex,
        vy = ry - t * ey,
        d = vx * vx + vy * vy;
      if (d < best) {
        best = d;
        dx = vx;
        dy = vy;
      }
    }
    const sign = inside !== !!shape.outside ? -1 : 1;
    const d = Math.sqrt(best);
    this.normalX = d > 1e-7 ? (sign * dx) / d : 1;
    this.normalY = d > 1e-7 ? (sign * dy) / d : 0;
    return d * sign;
  }
  signed(x, y) {
    let distance = this.distance(this.bound, x, y),
      nx = this.normalX,
      ny = this.normalY;
    const ids = this.cells.get(Math.floor(x / 4) + 256 * Math.floor(y / 4));
    if (ids)
      for (let i = 0; i < ids.length; i++) {
        const d = this.distance(this.shapes[ids[i]], x, y);
        if (d < distance) {
          distance = d;
          nx = this.normalX;
          ny = this.normalY;
        }
      }
    this.normalX = nx;
    this.normalY = ny;
    return distance;
  }
  // Returns the new point, whether something was touched and the last contact normal.
  slide(x, y, dx, dy) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.076));
    let blocked = false,
      wx = 0,
      wy = 0;
    for (let j = 1; j <= n; j++) {
      let xx = x + dx / n,
        yy = y + dy / n;
      for (let k = 0; k < 6; k++) {
        const gap = this.signed(xx, yy);
        if (gap >= PERSON - 0.0001) break;
        blocked = true;
        wx = this.normalX;
        wy = this.normalY;
        xx += wx * (PERSON + 0.0007 - gap);
        yy += wy * (PERSON + 0.0007 - gap);
      }
      if (this.signed(xx, yy) <= PERSON - 0.002) {
        // Two surfaces pushed the step back and forth. Keep the part along the nearest one.
        this.signed(x, y);
        const tx = -this.normalY,
          ty = this.normalX,
          along = (dx * tx + dy * ty) / n;
        xx = x + tx * along;
        yy = y + ty * along;
        if (this.signed(xx, yy) <= PERSON - 0.002) continue;
      }
      x = xx;
      y = yy;
    }
    return [x, y, blocked, wx, wy];
  }
  visible(x, y, xx, yy, margin = 0.34, avoidDrifts = false) {
    const dx = xx - x,
      dy = yy - y,
      N = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.16));
    for (let i = 1; i <= N; i++) {
      const a = x + (dx * i) / N,
        b = y + (dy * i) / N;
      if (this.signed(a, b) < margin || (avoidDrifts && this.height(a, b) > 0.39)) return false;
    }
    return true;
  }
  node(x, y) {
    return Math.round((x + 45.5) * 3) + this.gw * Math.round((y + 48) * 3);
  }
  point(id) {
    return [(id % this.gw) / 3 - 45.5, Math.floor(id / this.gw) / 3 - 48];
  }
  cost(k) {
    if (k < 0 || k >= this.occ.length) return 0;
    if (this.occ[k] !== -1) return this.occ[k];
    const [x, y] = this.point(k),
      d = this.signed(x, y);
    const h = this.height(x, y);
    return (this.occ[k] =
      d < 0.354 || h > 0.92 ? 0 : 10 + Math.ceil(10 * Math.max(0, 0.66 - d) + Math.max(0, h - 0.084) * 35));
  }
  findNear(x, y, limit = 2) {
    const id = this.node(x, y);
    let best = 1e9,
      k = -1;
    for (let dy = -limit; dy <= limit; dy++)
      for (let dx = -limit; dx <= limit; dx++) {
        const c = id + this.gw * dy + dx,
          score = dx * dx + dy * dy;
        if (score < best && this.cost(c) > 0) {
          k = c;
          best = score;
        }
      }
    return k;
  }
  route(x, y, tx, ty) {
    if (tx < -46 || tx > 46 || ty < -49 || ty > 71) return [];
    if (this.visible(x, y, tx, ty, 0.346, true)) return [[tx, ty]];
    const start = this.findNear(x, y),
      end = this.findNear(tx, ty, 5);
    if (start < 0 || end < 0) return [];
    const q = new MinQueue(),
      len = this.occ.length,
      prev = new Int32Array(len),
      score = new Float32Array(len),
      done = new Uint8Array(len);
    score.fill(Infinity);
    score[start] = 0;
    q.push(start, 0);
    const w = this.gw,
      ex = end % w,
      ey = Math.floor(end / w);
    const dirs = [1, -1, w, -w, w + 1, w - 1, -w - 1, -w + 1];
    while (q.h.length) {
      const k = q.pop();
      if (done[k]) continue;
      if (k === end) {
        let path = [],
          p = end;
        while (p !== start) {
          path.push(this.point(p));
          p = prev[p];
        }
        path.reverse();
        let result = [],
          j = 0;
        while (j < path.length) {
          let furthest = j;
          for (let z = j + 1; z < Math.min(path.length, j + 35); z++) {
            if (this.visible(x, y, ...path[z], 0.318, true)) furthest = z;
            else if (z > j + 3) break;
          }
          [x, y] = path[furthest];
          result.push([x, y]);
          j = furthest + 1;
        }
        return result;
      }
      done[k] = 1;
      for (let j = 0; j < 8; j++) {
        const dk = dirs[j],
          p = k + dk,
          c = this.cost(p);
        if (!c || done[p]) continue;
        if (j >= 4 && (!this.cost(k + (dk > 0 ? w : -w)) || !this.cost(k + (dk > 0 ? dk - w : dk + w))))
          continue;
        const f = score[k] + c * (j >= 4 ? 1.4142 : 1);
        if (f >= score[p]) continue;
        score[p] = f;
        prev[p] = k;
        q.push(p, f + Math.hypot((p % w) - ex, Math.floor(p / w) - ey) * 9.89);
      }
    }
    return [];
  }
  floorPick(clientX, clientY, gpu) {
    const nx = (clientX / innerWidth) * 2 - 1,
      ny = 1 - (clientY / innerHeight) * 2,
      b = gpu.basis;
    if (!b) return null;
    const dx = (nx / gpu.lx) * b[0] + (ny / gpu.ly) * b[3] + b[6],
      dy = (nx / gpu.lx) * b[1] + (ny / gpu.ly) * b[4] + b[7];
    const dz = (nx / gpu.lx) * b[2] + (ny / gpu.ly) * b[5] + b[8];
    if (dz > -0.036) return null;
    const [xx, yy, z] = gpu.eye;
    for (let t = 0.48; t < 36; t += 0.085) {
      const x = xx + dx * t,
        y = yy + dy * t,
        h = z + dz * t;
      if (this.distance(this.bound, x, y) < 0.38) return null;
      if (h <= this.height(x, y) + 0.02) return [x, y];
    }
    return null;
  }
}
class Weather {
  constructor() {
    this.t = 0;
    this.fx = 0;
    this.fy = 0;
    this.vel = [0, 0];
    this.snow = this.intensity = 1.17;
    this.wind = this.flow = 1.12;
    this.gust = 0.8;
    this.direction = -0.24;
    this.speed = 1;
    this.hold = false;
  }
  update(dt) {
    if (this.hold) return;
    this.t += dt;
    const t = this.t,
      q = 1 - Math.exp(-dt * 2.77);
    this.snow += (this.intensity - this.snow) * q;
    this.flow += (this.wind - this.flow) * q;
    if (this.snow < 0.008 && this.intensity === 0) this.snow = 0;
    if (this.flow < 0.008 && this.wind === 0) this.flow = 0;
    const wave =
      0.46 + 0.22 * Math.sin(t * 0.52) + 0.29 * Math.sin(t * 0.841 + 0.21) + 0.12 * Math.sin(t * 1.921 - 0.7);
    const gust = (0.47 + 1.48 * wave * wave + 0.108 * Math.sin(0.271 * t)) * this.flow;
    this.gust = gust;
    const dir = this.direction + 0.27 * Math.sin(0.283 * t) + 0.188 * Math.sin(t * 0.647 + 0.36);
    this.speed = gust * 1.36;
    this.vel = [Math.cos(dir) * this.speed, Math.sin(dir) * this.speed];
    this.fx += this.vel[0] * dt;
    this.fy += this.vel[1] * dt;
  }
}
class Walker {
  constructor(world, gpu, climate, sound) {
    this.world = world;
    this.gpu = gpu;
    this.sky = climate;
    this.sound = sound;
    this.keys = new Set();
    this.stick = [0, 0];
    this.foot = 0;
    this.bob = 0;
    this.path = [];
    this.distance = 0;
    this.sway = 0.76;
    this.aim = 0;
    this.zoom = this.zoomGoal = 1;
    this.running = false;
    this.auto = false;
    this.jump(1);
  }
  // The wheel sets a goal, the lens follows it. Pinching and jumps are immediate.
  magnify(value, now = false) {
    this.zoomGoal = clamp(value, 0.53, 1.27);
    if (!now) return;
    this.zoom = this.zoomGoal;
    this.newFov();
  }
  newFov() {
    const d = this.viewAngle || 60,
      ratio = innerWidth / innerHeight;
    this.fov = clamp(d + clamp((1.15 - ratio) * 27, 0, 25), 36, 101) * DEG * this.zoom;
  }
  resetInput() {
    this.running = false;
    this.keys.clear();
    this.stick = [0, 0];
    this.vx = 0;
    this.vy = 0;
  }
  jump(i) {
    const p = startViews[i];
    this.stop();
    this.resetInput();
    this.x = p.x;
    this.y = p.y;
    this.yaw = p.yaw * DEG;
    this.pitch = p.pitch * DEG;
    this.viewAngle = p.fov;
    this.magnify(1, true);
    this.ground = this.world.smooth(this.x, this.y);
    this.z = this.ground + 1.595;
    this.foot = 0;
    this.bob = 0;
    this.target = null;
    this.activeStop = i;
    this.stuck = 0;
  }
  turn(dx, dy) {
    this.yaw += dx;
    this.yaw = nearAngle(this.yaw);
    this.pitch = clamp(this.pitch + dy, -1.49, 1.5);
    this.aim = 1.85;
  }
  stop() {
    this.target = null;
    this.path = [];
    this.auto = false;
    this.stuck = 0;
    this.replans = 0;
    this.pending = [];
    this.aim = 0;
  }
  go(tx, ty, keep = false) {
    const path = this.world.route(this.x, this.y, tx, ty);
    if (!path.length) return false;
    if (!keep) this.stop();
    this.target = path[path.length - 1];
    this.path = path;
    this.stuck = 0;
    this.aim = 0;
    return true;
  }
  tour() {
    if (this.auto) {
      this.stop();
      return;
    }
    this.stop();
    this.auto = true;
    this.pending = [
      [5.35, -13.51],
      [3.44, -7.29],
      [3.69, -2.14],
      [5.86, 4.45],
      [5.92, 16.3],
      [0.1, 22.4],
      [-0.32, 40.54],
      [0.2, 51.2],
      [-5.63, 42],
      [-5.58, 26.12],
      [-5.44, 10.6],
      [-3.95, -5.4],
      [0.78, -10.1],
    ];
    // Start at the closest part of the loop and keep going from this position.
    let near = 0,
      d = Infinity;
    this.pending.forEach(([x, y], i) => {
      let q = Math.hypot(this.x - x, this.y - y);
      if (q < d) {
        near = i;
        d = q;
      }
    });
    if (d < 2) near = (near + 1) % this.pending.length;
    if (near === 0 && this.y > -12.3 && this.x < 3.4) near = 1;
    this.pending.push(...this.pending.splice(0, near));
    this.next();
  }
  next() {
    while (this.auto && this.pending.length) if (this.go(...this.pending.shift(), true)) return;
    this.stop();
  }
  update(dt) {
    const keys = this.keys,
      held = (k) => (keys.has(k) ? 1 : 0);
    let front = held("KeyW") + held("ArrowUp") - held("KeyS") - held("ArrowDown") - this.stick[1];
    let right = held("KeyD") - held("KeyA") + this.stick[0];
    const turn = held("ArrowRight") - held("ArrowLeft");
    const tilt = held("PageUp") - held("PageDown");
    if (turn || tilt) this.turn(turn * 1.64 * dt, tilt * 1.14 * dt);
    this.aim = Math.max(0, this.aim - dt);
    if (this.zoom !== this.zoomGoal) {
      const rest = (this.zoomGoal - this.zoom) * Math.exp(-dt * 15);
      this.zoom = Math.abs(rest) < 0.0008 ? this.zoomGoal : this.zoomGoal - rest;
      this.newFov();
    }
    const len = Math.hypot(front, right);
    if (len > 0.02 && this.path.length) this.stop();
    const scale = 1 / Math.max(1, len),
      c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    let tx = (front * s + right * c) * scale,
      ty = (front * c - right * s) * scale;
    const fast = held("ShiftLeft") || held("ShiftRight") || this.running;
    let speed = fast ? 4.45 : 2.21;
    if (this.path.length) {
      while (this.path.length && Math.hypot(this.path[0][0] - this.x, this.path[0][1] - this.y) < 0.19)
        this.path.shift();
      if (!this.path.length) this.next();
      if (this.path.length) {
        const x = this.path[0][0] - this.x,
          y = this.path[0][1] - this.y,
          d = Math.hypot(x, y) || 1;
        tx = x / d;
        ty = y / d;
        speed = this.auto ? 1.75 : fast ? 4.32 : 2.38;
        if (this.path.length === 1 && !this.auto) speed *= clamp(d * 1.78, 0.26, 1);
        if (this.aim === 0) {
          let heading = Math.atan2(tx, ty);
          let goal = 0.016;
          if (this.auto) {
            const close = Math.hypot(this.x - 0.656, this.y + 0.767);
            if (this.y < 3 && close < 15) {
              heading +=
                nearAngle(Math.atan2(0.656 - this.x, -0.767 - this.y) - heading) *
                clamp((15 - close) * 0.067, 0.22, 0.47);
              goal = clamp(1.26 / close, 0.06, 0.265);
            } else goal = 0.074 + 0.036 * Math.sin(this.y * 0.31);
          }
          this.yaw += clamp(nearAngle(heading - this.yaw) * (1 - Math.exp(-dt * 3.1)), -1.37 * dt, 1.37 * dt);
          this.pitch += (goal - this.pitch) * (1 - Math.exp(-dt * 1.4));
        }
      }
    }
    const p = this.world;
    const slow = 1 - clamp((p.height(this.x, this.y) - 0.098) * 0.83, 0, 0.43);
    // The exact integral of an exponential approach. The path does not depend on the frame rate.
    const rate = this.path.length ? 12.6 : tx || ty ? 10.4 : 13.6,
      left = Math.exp(-dt * rate),
      gx = tx * speed * slow,
      gy = ty * speed * slow;
    const dx = gx * dt + ((this.vx - gx) * (1 - left)) / rate,
      dy = gy * dt + ((this.vy - gy) * (1 - left)) / rate;
    this.vx = gx + (this.vx - gx) * left;
    this.vy = gy + (this.vy - gy) * left;
    const x = this.x,
      y = this.y;
    const [nx, ny, blocked, wx, wy] = p.slide(x, y, dx, dy);
    // Drop the speed aimed into the wall. Stepping away from it or along it then starts at once.
    const press = blocked ? Math.min(0, this.vx * wx + this.vy * wy) : 0;
    this.vx -= press * wx;
    this.vy -= press * wy;
    const travelled = Math.hypot(nx - x, ny - y);
    if (this.path.length && blocked && travelled < 0.26 * dt) {
      this.stuck += dt;
      if (this.stuck > 0.63) {
        const goal = this.target;
        if (++this.replans > 2 || !goal || !this.go(...goal, true)) this.stop();
      }
    } else this.stuck = 0;
    this.x = nx;
    this.y = ny;
    if (travelled > 0.001) {
      this.replans = 0;
      this.activeStop = -1;
      this.distance += travelled;
      this.foot += travelled / (fast ? 0.83 : 0.682);
    }
    const bounce = clamp(travelled / Math.max(0.001, dt) / 2.1, 0, 1.35);
    this.bob += (bounce - this.bob) * (1 - Math.exp(-dt * 8));
    this.ground += (p.smooth(nx, ny) - this.ground) * (1 - Math.exp(-dt * 8.4));
    this.z = 1.595 + this.ground + this.sway * this.bob * 0.023 * Math.sin(this.foot * TAU);
    if (Math.floor(this.foot) !== this.lastFoot) {
      if (this.lastFoot !== undefined && travelled > 0.0005) {
        const sign = (Math.floor(this.foot) % 2) * 2 - 1;
        const a = Math.atan2(nx - x, ny - y);
        this.gpu.leavePrint(
          nx + Math.cos(a) * sign * 0.093,
          ny - Math.sin(a) * sign * 0.093,
          a,
          sign,
          this.sky.t,
        );
        this.sound.step(fast, sign, this.ground);
      }
      this.lastFoot = Math.floor(this.foot);
    }
    this.blocked = blocked;
  }
}
