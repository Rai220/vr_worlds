// The animal needs much more room to turn than the camera.
// Search position + 16 headings, including sideways turns and short backing steps.
const strollStops = [
  [-0.326, 0.498],
  [0.402, -1.912],
  [-1.244, -3.88],
  [-2.476, -3.97],
  [-0.11, -3.049],
  [3.15, -3.11],
  [0.38, -2.49],
  [0.003, 0.14],
  [1.796, 0.957],
  [1.716, 3.698],
  [1.762, 2.04],
  [-0.17, 0.094],
  [-2.55, -0.316],
  [-1.419, -0.28],
  [-0.307, 0.336],
  [-0.498, 2.27],
  [-2.375, 2.93],
  [-2.494, 4.226],
  [-3.329, 4.537],
  [-2.429, 4.379],
  [-1.607, 2.598],
];
const checks = [
  [-0.581, 0.073],
  [-0.445, 0.096],
  [-0.34, 0.108],
  [-0.237, 0.15],
  [-0.115, 0.161],
  [0.038, 0.164],
  [0.183, 0.171],
  [0.287, 0.156],
  [0.392, 0.148],
  [0.496, 0.132],
  [0.584, 0.094],
  [0.652, 0.077],
];
strollStops.unshift(...strollStops.splice(17));
const SECTOR = TAU / 16;
class DogPlanner {
  constructor(level) {
    this.level = level;
    let N = level.W * level.H * 16;
    this.cache = new Int16Array(N).fill(-9999);
    this.costs = new Float32Array(N);
    this.links = new Int32Array(N);
    this.visit = new Int32Array(N);
    this.serial = 0;
    this.sn = Array.from({ length: 16 }, (_, i) => Math.sin(i * SECTOR));
    this.cs = Array.from({ length: 16 }, (_, i) => Math.cos(i * SECTOR));
  }
  clearance(x, y, h) {
    const f = this.level;
    let s = Math.sin(h),
      c = Math.cos(h),
      min = 10;
    for (const [d, r] of checks) {
      min = Math.min(min, f.signed(x + s * d, y + c * d) - r);
      if (min < -0.026) return min;
    }
    return min;
  }
  pose(id) {
    return [...this.level.xy(id >> 4), nearAngle(SECTOR * (id & 15))];
  }
  score(id) {
    if (this.cache[id] === -9999) {
      const k = id >> 4;
      this.cache[id] =
        this.level.field[k] < 0.156 ? -1400 : Math.floor(1000 * this.clearance(...this.pose(id)));
    }
    return this.cache[id];
  }
  between(p, x, y, a) {
    const diff = nearAngle(a - p[2]);
    for (const s of [0.25, 0.5, 0.75]) {
      if (this.clearance(p[0] + s * (x - p[0]), p[1] + s * (y - p[1]), p[2] + diff * s) < 0.001)
        return false;
    }
    return true;
  }
  path(dog, tx, ty, follow = false) {
    let g = this.search(dog, tx, ty, follow),
      v;
    do {
      v = g.next();
    } while (!v.done);
    return v.value;
  }
  *search(dog, tx, ty, follow = false) {
    const { level: l, sn, cs, links, costs, visit } = this;
    const w = l.W;
    let cx = Math.round((dog.x - l.X) / l.D),
      cy = Math.round((dog.y - l.Y) / l.D),
      a = Math.round(dog.yaw / SECTOR);
    const prev = [dog.x, dog.y, dog.yaw];
    let start = -1,
      penalty = Infinity;
    for (let k = -1; k <= 1; k++)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const id = (((cy + i) * w + cx + j) << 4) | ((a + k + 16) % 16);
          if (this.score(id) < 4) continue;
          const pt = this.pose(id),
            delta =
              Math.hypot(dog.x - pt[0], dog.y - pt[1]) + 0.27 * Math.abs(nearAngle(pt[2] - dog.yaw));
          if (delta < penalty && this.between(prev, ...pt)) {
            penalty = delta;
            start = id;
          }
        }
    if (start < 0) return [];
    let q = new Queue(),
      end = start,
      best = Infinity,
      iterations = 0,
      now = ++this.serial;
    const radius = follow ? 0.99 : 0.245;
    q.push(start, 0);
    links[start] = -1;
    costs[start] = 0;
    visit[start] = now;
    let deadline = performance.now() + 1.9;
    while (q.arr.length && iterations < 24000) {
      if (iterations % 16 === 15 && performance.now() >= deadline) {
        yield;
        deadline = performance.now() + 1.9;
      }
      const id = q.pop();
      if (visit[id] === -now) continue;
      visit[id] = -now;
      iterations++;
      let p = this.pose(id),
        m = id >> 4,
        b = id & 15,
        [x, y, yaw] = p,
        dx = tx - x,
        dy = ty - y;
      let d = Math.hypot(dx, dy),
        candidate = d + (follow ? 0.37 * Math.abs(nearAngle(yaw - Math.atan2(dx, dy))) : 0);
      if (candidate < best) {
        if (!follow || d > 1.6 || l.visible(x, y, tx, ty, 0.03)) {
          best = candidate;
          end = id;
          if (best < radius) break;
        }
      }
      for (let j = -1; j <= 1; j++) {
        const u = (b + j + 16) % 16;
        for (let move of [1, 0, -1]) {
          if (!move && !j) continue;
          const ix = Math.round((sn[u] + sn[b]) * move),
            iy = Math.round((cs[u] + cs[b]) * move);
          const next = ((m + ix + w * iy) << 4) | u;
          if (visit[next] === -now) continue;
          const safe = this.score(next);
          if (safe < 6) continue;
          let xx = x + ix * l.D,
            yy = y + iy * l.D;
          const length = Math.hypot(ix, iy) * l.D;
          let g = costs[id] + (move ? length * (move > 0 ? 1 : 3.1) + Math.abs(j) * 0.041 : 0.122);
          g += Math.max(0, 116 - safe) * 0.00062;
          if (!follow && this.viewer) {
            let r = Math.hypot(xx - this.viewer[0], yy - this.viewer[1]);
            g += 0.12 * Math.max(0, 0.46 - r);
          }
          if (visit[next] === now && costs[next] <= g) continue;
          if ((j || safe < 86) && !this.between(p, xx, yy, u * SECTOR)) continue;
          costs[next] = g;
          links[next] = id;
          visit[next] = now;
          const dd = Math.hypot(xx - tx, yy - ty);
          q.push(next, g + 1.29 * dd);
        }
      }
    }
    this.iterations = iterations;
    if (end === start) return [];
    let steps = [];
    for (let i = end; i >= 0; i = links[i]) steps.push(this.pose(i));
    steps.reverse();
    if (
      Math.hypot(steps[0][0] - dog.x, steps[0][1] - dog.y) < 0.001 &&
      Math.abs(nearAngle(steps[0][2] - dog.yaw)) < 0.01
    )
      steps.shift();
    return steps;
  }
}
class WalkingDog extends DogModel {
  constructor(source, level) {
    super(source);
    this.level = level;
    this.planner = new DogPlanner(level);
    this.reset();
  }
  reset() {
    this.mode = "stroll";
    this.show = true;
    this.x = -1.97;
    this.y = 2.827;
    this.yaw = 2.286;
    this.job = null;
    this.points = [];
    this.index = 0;
    this.timer = 3.67;
    this.travel = 0;
    this.t = 0;
    this.speed = 0;
    this.phase = 0.031;
    this.pending = false;
    this.goal = null;
    this.look = 0;
    this.tilt = 0;
    this.heading = 0;
    this.lastStep = -1;
  }
  set(mode) {
    if (!["stroll", "follow", "stay", "hidden"].includes(mode)) return;
    this.mode = mode;
    this.show = mode !== "hidden";
    this.job = null;
    this.pending = false;
    this.points = [];
    this.timer = 0;
    this.goal = null;
  }
  plan(hero, sync = true) {
    let follow = this.mode === "follow";
    if (!this.job) {
      this.goal = follow ? [hero.x, hero.y] : strollStops[this.index++ % strollStops.length];
      this.planner.viewer = sync ? null : [hero.x, hero.y];
      this.job = this.planner.search(this, ...this.goal, follow);
    }
    let v = this.job.next();
    while (sync && !v.done) v = this.job.next();
    if (!v.done) return;
    this.points = v.value;
    this.job = null;
    this.timer = this.points.length ? 0 : follow ? 0.94 : 0.17;
    this.pending = false;
  }
  tick(dt, hero) {
    if (!this.show) return;
    this.t += dt;
    this.timer -= dt;
    let follow = this.mode === "follow",
      d = this.dist(hero.x, hero.y);
    this.lineOfSight = d < 3.25 && this.level.visible(this.x, this.y, hero.x, hero.y, 0.024);
    const close = follow && this.lineOfSight && d < 1.048;
    if (follow && this.goal && Math.hypot(hero.x - this.goal[0], hero.y - this.goal[1]) > 1.16)
      this.pending = true;
    if (this.timer <= 0 && !this.points.length && !close && this.mode !== "stay") this.plan(hero, false);
    let moved = 0,
      turn = 0,
      sign = 1;
    let budget = dt;
    while (budget > 1e-7 && this.points.length && !close) {
      let [a, b, c] = this.points[0],
        dx = a - this.x,
        dy = b - this.y,
        dist = Math.hypot(dx, dy),
        angle = nearAngle(c - this.yaw);
      let ahead = dx * Math.sin(this.yaw) + dy * Math.cos(this.yaw);

      sign = ahead < -0.00001 ? -1 : 1;
      let speed = (follow ? 0.935 : 0.679) * (sign < 0 ? 0.63 : 1);
      let length = Math.max(dist / speed, Math.abs(angle) / 2.7, 0.00001),
        k = Math.min(1, budget / length);
      this.x += dx * k;
      this.y += dy * k;
      this.yaw = nearAngle(this.yaw + k * angle);
      this.travel += dist * k;
      moved += dist * k;
      turn += Math.abs(angle) * k;
      budget -= length * k;
      this.phase = (this.phase + (sign * (dist + 0.128 * Math.abs(angle)) * k) / GAIT + 1) % 1;
      if (k >= 1) {
        this.points.shift();
        if (this.pending) {
          this.points = [];
          this.timer = 0;
          this.pending = false;
        } else if (!this.points.length)
          this.timer = follow ? 0.33 : 0.75 + 1.07 * (1 + Math.sin(this.index * 3.458));
      }
    }
    if (close) {
      this.points = [];
      this.job = null;
      this.timer = 0.32;
    }
    const v = dt ? Math.min(1, (moved + 0.135 * turn) / dt) : 0;
    this.speed += clamp(v - this.speed, -5.7 * dt, 4.4 * dt);
    this.pose(dt, hero);
  }
}
