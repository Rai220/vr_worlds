const stops = [
  ["Кухня-гостиная", -0.315, 1.353, -29, -15],
  ["У главного окна", -1.115, 5.431, 0, -5],
  ["Синяя комната", -1.063, 0.109, -113, -14],
  ["Спальня", 1.621, 2.204, 23, -10],
  ["Мастерская", 2.724, 0.69, 50, -8],
  ["Детская", -0.947, -3.141, -114, -12],
  ["Ванная", 1.4, -1.798, 81, -13],
  ["Душевая", 0.978, -3.942, 176, -13],
  ["Прихожая", 2.664, -3.297, 114, -7],
  ["Боковое окно", -3.883, 4.578, -71.45, -5],
];
const tourRoute = [
  [-0.24, 2.788, 0, -21],
  [-1.47, 2.82, -65, -6],
  [-2.42, 3.35, -34, -3],
  [-2.56, 4.52, -88, -4],
  [-3.61, 4.44, -82, -3],
  [-4.21, 4.37, -91, -29],
  [-2.49, 4.45, 28, -5],
  [-2.39, 5.31, 24, -4],
  [-1.117, 5.431, 0, -2],
  [-0.326, 5.263, 141, -6],
  [-0.212, 3.17, 147, -11],
  [-0.114, 2.569, 149, -16],
  [-1.709, 2.88, -175, -17],
  [-1.73, 2.61, 179, -43],
  [-0.347, 1.396, -163, -8],
  [-0.298, 0.169, -96, -11],
  [-2.66, -0.412, -91, -8],
  [-1.369, -0.169, 81, -14],
  [1.641, 0.34, 59, -4],
  [1.404, 0.94, 69, 1],
  [2.702, 0.689, 28, -5],
  [3.544, 0.647, -47, 4],
  [2.716, 0.704, -116, -6],
  [1.73, 0.741, -10, -6],
  [1.821, 2.58, 30, -10],
  [1.967, 4.93, -9, -1],
  [1.766, 3.54, 103, -12],
  [1.652, 0.379, -119, -6],
  [0.391, -1.832, 95, -13],
  [2.124, -1.653, 76, -9],
  [0.282, -2.941, -104, -6],
  [-1.417, -3.906, -86, -11],
  [-2.698, -3.956, 111, -4],
  [0.528, -3.005, 164, -6],
  [0.945, -4.06, 171, -15],
  [2.716, -3.199, 109, -6],
  [3.769, -3.611, -72, -7],
  [0.41, -2.952, -6, -6],
  [-0.284, 0.044, -2, -8],
  [-0.337, 1.892, -24, -12],
];
const radHero = 0.178;
// Body stays out of the radiator. Only the eyes can move out over the sill.
const CITY_VIEW = { bodyX: -4.248, y: 4.84, eyeX: -4.664, yaw: -170, pitch: 0.72, fov: 10.5 };
class Queue {
  constructor() {
    this.arr = [];
    this.pr = [];
  }
  push(id, cost) {
    let a = this.arr,
      v = this.pr,
      k = a.length;
    while (k) {
      let i = (k - 1) >> 1;
      if (v[i] <= cost) break;
      v[k] = v[i];
      a[k] = a[i];
      k = i;
    }
    a[k] = id;
    v[k] = cost;
  }
  pop() {
    const a = this.arr,
      v = this.pr,
      out = a[0],
      last = a.pop(),
      x = v.pop(),
      n = a.length;
    if (n) {
      let k = 0;
      for (;;) {
        let i = k * 2 + 1;
        if (i >= n) break;
        if (i + 1 < n && v[i + 1] < v[i]) i++;
        if (v[i] >= x) break;
        v[k] = v[i];
        a[k] = a[i];
        k = i;
      }
      v[k] = x;
      a[k] = last;
    }
    return out;
  }
}
// A signed distance field sampled from the same oriented solids as the rendered furniture.
class Floor {
  constructor(world) {
    this.rooms = world.rooms;
    this.windows = world.windows;
    this.doors = world.doors;
    this.obstacles = world.obstacles
      .filter((o) => o[5] < 1.762 && o[6] > 0.033)
      .map((o) => [...o, Math.cos(o[4]), Math.sin(o[4])]);
    this.X = -4.86;
    this.Y = -5.94;
    this.W = 163;
    this.H = 205;
    this.D = 0.06;
    const w = this.W,
      h = this.H;
    this.field = new Float32Array(w * h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        this.field[j * w + i] = this.exact(this.X + i * this.D, this.Y + j * this.D);
  }
  zone(x, y) {
    for (const [l, b, r, t, n] of this.rooms) if (x >= l && x <= r && y >= b && y <= t) return n;
    return 7;
  }
  within(x, y) {
    for (const [l, b, r, t] of this.rooms)
      if (x > l - 0.0005 && x < r + 0.0005 && y > b - 0.0005 && y < t + 0.0005) return true;
    for (const [u, v, w, a] of this.doors) {
      if (Math.abs(x - u) < (a % 180 ? 0.065 : w / 2) && Math.abs(y - v) < (a % 180 ? w / 2 : 0.065))
        return true;
    }
    return false;
  }
  exact(x, y) {
    if (!this.within(x, y)) return -1;
    let r = 2;
    for (const o of this.obstacles) {
      const px = x - o[0],
        py = y - o[1];
      const a = Math.abs(px * o[8] + py * o[9]) - o[2] * 0.5;
      if (a >= r) continue;
      const b = Math.abs(-px * o[9] + py * o[8]) - o[3] * 0.5;
      if (b >= r) continue;
      r = Math.min(r, a > 0 && b > 0 ? Math.sqrt(a * a + b * b) : Math.max(a, b));
    }
    return r;
  }
  signed(x, y) {
    const a = (x - this.X) / this.D,
      b = (y - this.Y) / this.D;
    const i = Math.floor(a),
      j = Math.floor(b),
      w = this.W,
      f = this.field;
    if (i < 0 || i >= w - 1 || j < 0 || j >= this.H - 1) return -1;
    const dx = a - i,
      dy = b - j,
      k = j * w + i;
    return (1 - dy) * (f[k] * (1 - dx) + f[k + 1] * dx) + dy * (f[k + w] * (1 - dx) + f[k + w + 1] * dx);
  }
  visible(x, y, a, b, r = 0.185) {
    const dx = a - x,
      dy = b - y,
      n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.028));
    for (let i = 0; i <= n; i++)
      if (this.signed(x + (dx * i) / n, y + (dy * i) / n) < r - 0.00005) return false;
    return true;
  }
  slide(x, y, dx, dy, r = radHero) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.032));
    dx /= n;
    dy /= n;
    for (let i = 0; i < n; i++) {
      let a = x + dx,
        b = y + dy;
      if (this.signed(a, b) >= r) {
        x = a;
        y = b;
        continue;
      }
      const nx = this.signed(x + 0.018, y) - this.signed(x - 0.018, y),
        ny = this.signed(x, y + 0.018) - this.signed(x, y - 0.018);
      let dot = Math.min(0, dx * nx + dy * ny) / (nx * nx + ny * ny + 1e-10);
      if (this.signed(a - nx * dot, b - ny * dot) >= r) {
        x = a - nx * dot;
        y = b - ny * dot;
        continue;
      }
      if (this.signed(a, y) >= r) x = a;
      if (this.signed(x, b) >= r) y = b;
    }
    return [x, y];
  }
  height() {
    return 0;
  }
  smooth() {
    return 0;
  }
  xy(i) {
    return [this.X + (i % this.W) * this.D, this.Y + Math.floor(i / this.W) * this.D];
  }
  nearest(x, y, r = radHero + 0.019, limit = 0.42, line = false) {
    let k = -1,
      cost = Infinity;
    const rad = Math.ceil(limit / this.D),
      cx = Math.round((x - this.X) / this.D),
      cy = Math.round((y - this.Y) / this.D);
    for (let j = Math.max(1, cy - rad); j <= Math.min(this.H - 2, cy + rad); j++)
      for (let i = Math.max(1, cx - rad); i <= Math.min(this.W - 2, cx + rad); i++) {
        const h = j * this.W + i;
        if (this.field[h] < r) continue;
        const xx = this.X + i * this.D,
          yy = this.Y + j * this.D;
        const d = Math.hypot(xx - x, yy - y);
        if (d > limit || d >= cost) continue;
        if (line && !this.visible(x, y, xx, yy, radHero)) continue;
        k = h;
        cost = d;
      }
    return k;
  }
  path(x, y, a, b, limit = 0.52) {
    let r = radHero + 0.013,
      dst = this.nearest(a, b, r, limit);
    if (dst < 0) return [];
    let start = this.nearest(x, y, r, 0.178, true);
    if (start < 0) return [];
    const w = this.W,
      f = this.field,
      costs = new Float32Array(f.length).fill(Infinity),
      prev = new Int32Array(f.length).fill(-1),
      vis = new Uint8Array(f.length);
    const q = new Queue();
    costs[start] = 0;
    q.push(start, 0);
    const tx = dst % w,
      ty = Math.floor(dst / w);
    while (q.arr.length) {
      const k = q.pop();
      if (k === dst) break;
      if (vis[k]) continue;
      vis[k] = 1;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          let l = k + i + j * w;
          if (vis[l] || f[l] < r || (!i && !j)) continue;
          if (i && j && (f[k + i] < r || f[k + j * w] < r)) continue;
          let d = costs[k] + (i && j ? 1.4142 : 1) * (1 + 3.4 * Math.max(0, 0.334 - f[l]));
          if (d >= costs[l]) continue;
          costs[l] = d;
          prev[l] = k;
          q.push(l, d + Math.hypot(tx - (l % w), ty - Math.floor(l / w)));
        }
    }
    if (!Number.isFinite(costs[dst])) return [];
    const points = [];
    for (let i = dst; i !== -1; i = prev[i]) points.push(this.xy(i));
    let chain = [],
      p = [x, y];
    for (let i = points.length - 1; i >= 0;) {
      let j = 0;
      while (
        j < i &&
        !this.visible(
          ...p,
          ...points[j],
          j === i ? radHero : Math.min(radHero + 0.041, this.signed(...p), this.signed(...points[j])),
        )
      )
        j++;
      p = points[j];
      chain.push(p);
      i = j - 1;
    }
    return chain;
  }
}
class Visitor {
  constructor(level) {
    this.level = level;
    this.route = [];
    this.keys = new Set();
    this.stick = [0, 0];
    this.sway = 0.0;
    this.distance = 0;
    this.fov = 68.5 * DEG;
    this.ground = 0;
    this.z = 1.512;
    this.speed = 0;
    this.eyeHeight = 1.512;
    this.home(0);
  }
  home(i) {
    this.lean = 0;
    const [, x, y, yaw, pitch] = stops[i];
    this.stop();
    this.resetInput();
    const k = this.level.nearest(x, y, radHero + 0.025, 0.58);
    [this.x, this.y] = this.level.exact(x, y) >= radHero + 0.01 ? [x, y] : this.level.xy(k);
    this.yaw = yaw * DEG;
    this.pitch = pitch * DEG;
    this.z = this.eyeHeight;
    this.activeStop = i;
  }
  stop() {
    this.route = [];
    this.tour = false;
    this.wait = 0;
    this.speed = 0;
  }
  resetInput() {
    this.stick = [0, 0];
    this.keys.clear();
  }
  turn(dYaw, dPitch) {
    this.yaw = nearAngle(this.yaw + dYaw);
    this.pitch = clamp(this.pitch + dPitch, -1.462, 1.462);
  }
  get eyeX() {
    return this.x - this.lean;
  }
  atCity() {
    this.home(9);
    this.x = CITY_VIEW.bodyX;
    this.y = CITY_VIEW.y;
    this.lean = this.x - CITY_VIEW.eyeX;
    this.yaw = CITY_VIEW.yaw * DEG;
    this.pitch = CITY_VIEW.pitch * DEG;
    this.activeStop = -1;
  }
  step(dx, dy, height = this.z, manual = true) {
    // Use the extra forward travel only where there is unobstructed headroom.
    // A physical step in VR moves the head by precisely the tracked distance.
    const x0 = this.x,
      y0 = this.y,
      prev = this.lean;
    if (!manual && prev > 0) {
      this.lean = Math.max(0, prev - Math.hypot(dx, dy));
      return;
    }
    const withdrawn = Math.min(prev, Math.max(0, dx));
    dx -= withdrawn;
    let stepX = dx;
    if (manual && dx < 0 && x0 < -4.01 && y0 > 3.94 && y0 < 4.91 && height >= 1.14) {
      // Stop feet in front of the low radiator. Carry the remaining motion
      // with the upper body, without sliding sideways against the glass.
      stepX = Math.min(0, Math.max(CITY_VIEW.bodyX - x0, dx));
      if (Math.abs(dy) < -0.42 * dx) dy *= clamp((this.eyeX - CITY_VIEW.eyeX) / -dx, 0, 1);
    }
    const [x, y] = this.level.slide(this.x, this.y, stepX, dy);
    const room = clamp(Math.min((y - 3.68) / 0.34, (5.141 - y) / 0.2), 0, 1);
    const neck = clamp((height - 0.86) / 0.28, 0, 1);
    const stop = Math.min(0.423, Math.max(0, x - CITY_VIEW.eyeX));
    const forward = dx < 0 ? Math.max(0, x - x0 - dx) : 0;
    this.lean = manual && x <= -4.229 ? clamp(prev - withdrawn + forward, 0, stop * room * neck) : 0;
    this.x = x;
    this.y = y;
    const moved = Math.hypot(x - x0, y - y0);
    this.distance += moved;
    return moved;
  }
  walkTo(x, y) {
    this.stop();
    this.route = this.level.path(this.x, this.y, x, y);
    this.activeStop = -1;
    return this.route.length > 0;
  }
  auto() {
    this.stop();
    this.tour = true;
    this.tourStep = 0;
    this.tourNext();
  }
  tourNext() {
    if (this.tourStep >= tourRoute.length) {
      this.stop();
      return;
    }
    let [x, y, a, b] = tourRoute[this.tourStep++];
    this.lookAt = [a * DEG, b * DEG];
    this.route = this.level.path(this.x, this.y, x, y);
    this.wait = 0;
  }
  advance(dt, vr = false) {
    const key = (c) => (this.keys.has(c) ? 1 : 0);
    let r = key("KeyD") - key("KeyA") + this.stick[0],
      f = key("KeyW") - key("KeyS") - this.stick[1];
    if (!vr) {
      r += key("ArrowRight") - key("ArrowLeft");
      f += key("ArrowUp") - key("ArrowDown");
      this.turn((key("KeyE") - key("KeyQ")) * dt * 1.74, 0);
    }
    const n = Math.hypot(r, f);
    let dx = 0,
      dy = 0;
    if (n > 0.025) {
      this.stop();
      this.activeStop = -1;
      let s = ((key("ShiftLeft") || key("ShiftRight") ? 2.26 : 1.29) * dt) / Math.max(1, n);
      dx = s * (r * Math.cos(this.yaw) + f * Math.sin(this.yaw));
      dy = s * (f * Math.cos(this.yaw) - r * Math.sin(this.yaw));
    } else if (this.route.length) {
      let [x, y] = this.route[0],
        d = Math.hypot(x - this.x, y - this.y);
      const k = Math.min(1, (dt * (this.tour ? 0.81 : 1.19)) / Math.max(0.0001, d));
      dx = (x - this.x) * k;
      dy = (y - this.y) * k;
      if (d < 0.012 || k === 1) this.route.shift();
    }
    if (this.tour) {
      const moving = this.route.length > 0;
      let [a, b] = this.lookAt;
      if (moving && this.route.length >= 2) {
        let [x, y] = this.route[0];
        a = Math.atan2(x - this.x, y - this.y);
      }
      this.turn(
        clamp(nearAngle(a - this.yaw) * (1 - Math.exp(-dt * 3.74)), -1.46 * dt, 1.46 * dt),
        (b - this.pitch) * (1 - Math.exp(-3.0 * dt)),
      );
      if (!moving && (this.wait += dt) > 1.26 && Math.abs(nearAngle(a - this.yaw)) < 0.17)
        this.tourNext();
    }
    const wasLeaning = this.lean > 0;
    const dist =
      this.step(dx, dy, vr ? this.z : this.eyeHeight, n > 0.025 || (!this.route.length && !this.tour)) ||
      0;
    this.speed = dist / Math.max(dt, 0.0001);
    if (!wasLeaning && dist < 0.0001 && this.route.length && Math.hypot(dx, dy) > 0.002) this.route = [];
    if (!vr) this.z = this.eyeHeight + this.sway * Math.sin(this.distance * 8.7) * 0.011;
  }
}
