/* SberKot out in the snow: his own route planner, a gait with truly planted feet, gestures and a damped tail.
   Pure simulation. No DOM and no GL here, so the same file runs in the page and in the node tests.
   Cat space is Z up and +Y forward. Angles about X lift the front, about Y lean to his right, about Z turn left. */
async function loadStreetCat(packed) {
  const raw = typeof packed === "string" ? keyBytes(packed) : packed;
  const s = new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"));
  const a = await new Response(s).arrayBuffer(),
    h = new DataView(a).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, h))),
    at = 4 + h + head.n * 16,
    count = Math.max(...head.lods.map((l) => l.first + l.count));
  if (a.byteLength < at + count * 4) throw Error("Неполная модель кота");
  return { ...head, vertices: new Uint8Array(a, 4 + h, head.n * 16), indices: new Uint32Array(a.slice(at, at + count * 4)) };
}

/* Landmarks of the district. (x,y) is where he stands, `look` is what he looks at from there. */
const CAT_PLACES = [
  { key: "fir", title: "У ёлки", x: 2.35, y: -4.4, look: [0.66, -0.77], kind: "tree" },
  { key: "square", title: "На площади", x: -3.4, y: -8.2, look: [0.66, -0.77], kind: "tree" },
  { key: "pharmacy", title: "У аптеки", x: -7.2, y: 3.5, look: [-8.7, 3.6], kind: "shop" },
  { key: "ozon", title: "У Ozon", x: -7.2, y: 16.5, look: [-8.7, 16.3], kind: "shop" },
  { key: "clinic", title: "У лаборатории", x: -7.2, y: 31.2, look: [-8.7, 31.3], kind: "shop" },
  { key: "sushi", title: "У суши", x: -7.2, y: 43.7, look: [-8.7, 43.8], kind: "shop" },
  { key: "bakery", title: "У пекарни", x: 7.1, y: 3.6, look: [8.7, 3.6], kind: "shop" },
  { key: "garland", title: "У витрины с гирляндой", x: 7.1, y: 18, look: [8.7, 18.1], kind: "shop" },
  { key: "surf", title: "У Surf Coffee", x: 7.1, y: 32.4, look: [8.7, 32.5], kind: "cafe" },
  { key: "cafes", title: "У кофеен", x: 7.1, y: 45, look: [8.7, 45.1], kind: "cafe" },
  { key: "boulevard", title: "На бульваре", x: 0, y: 22.4, look: [0.66, -0.77], kind: "open" },
  { key: "promenade", title: "Посреди бульвара", x: 0.1, y: 38, look: [0, 60], kind: "open" },
  { key: "benches", title: "У скамеек", x: -5.6, y: 26, look: [-4.45, 26], kind: "bench" },
  { key: "passage", title: "За кофейнями", x: 0.2, y: 53.2, look: [0.2, 70], kind: "open" },
  { key: "yard", title: "За домом", x: -12, y: 53.3, look: [-12, 51.4], kind: "shop" },
  { key: "entrance", title: "На дорожке у входа", x: 5.6, y: -30.5, look: [5.4, -12], kind: "open" },
  { key: "path", title: "На дорожке к ёлке", x: 5.4, y: -16, look: [0.66, -0.77], kind: "tree" },
  { key: "corner", title: "На углу у магазинов", x: 27.3, y: -1.8, look: [27.3, 0], kind: "shop" },
  { key: "towers", title: "Под башнями", x: -13, y: -3.4, look: [-13, 0], kind: "shop" },
];
const CAT_BPM = 116;

const CatMath = (() => {
  const { sin, cos, hypot, sqrt } = Math;
  // One rotation is composed here at a time, column by column.
  const Q = new Float64Array(9);
  const id = () => {
    Q.fill(0);
    Q[0] = Q[4] = Q[8] = 1;
  };
  const turn = (a, b, t) => {
    if (!t) return;
    const c = cos(t),
      s = sin(t);
    for (let i = 0; i < 9; i += 3) {
      const u = Q[i + a],
        v = Q[i + b];
      Q[i + a] = u * c + v * s;
      Q[i + b] = v * c - u * s;
    }
  };
  const rx = (t) => turn(1, 2, t),
    ry = (t) => turn(2, 0, t),
    rz = (t) => turn(0, 1, t);
  // M[i] = M[parent] · T(p) · Q · T(-p)
  const joint = (M, i, parent, p) => {
    const a = i * 12,
      b = parent * 12;
    for (let r = 0; r < 12; r += 4) {
      const x = M[b + r],
        y = M[b + r + 1],
        z = M[b + r + 2],
        w = M[b + r + 3];
      const X = x * Q[0] + y * Q[3] + z * Q[6],
        Y = x * Q[1] + y * Q[4] + z * Q[7],
        Z = x * Q[2] + y * Q[5] + z * Q[8];
      M[a + r] = X;
      M[a + r + 1] = Y;
      M[a + r + 2] = Z;
      M[a + r + 3] = w + (x - X) * p[0] + (y - Y) * p[1] + (z - Z) * p[2];
    }
  };
  // Rest point p goes to point q of the parent's space, turned by Q.
  const put = (M, i, p, q) => {
    const a = i * 12;
    for (let r = 0, k = 0; r < 12; r += 4, k += 3) {
      M[a + r] = Q[k];
      M[a + r + 1] = Q[k + 1];
      M[a + r + 2] = Q[k + 2];
      M[a + r + 3] = q[k / 3] - Q[k] * p[0] - Q[k + 1] * p[1] - Q[k + 2] * p[2];
    }
  };
  const chain = (M, i, parent) => {
    const a = i * 12,
      b = parent * 12;
    for (let r = 0; r < 12; r += 4) {
      const x = M[b + r],
        y = M[b + r + 1],
        z = M[b + r + 2],
        w = M[b + r + 3];
      for (let c = 0; c < 4; c++) T[r + c] = x * M[a + c] + y * M[a + 4 + c] + z * M[a + 8 + c];
      T[r + 3] += w;
    }
    for (let k = 0; k < 12; k++) M[a + k] = T[k];
  };
  const T = new Float64Array(12);
  const point = (M, i, p, out) => {
    const a = i * 12,
      x = p[0],
      y = p[1],
      z = p[2];
    out[0] = M[a] * x + M[a + 1] * y + M[a + 2] * z + M[a + 3];
    out[1] = M[a + 4] * x + M[a + 5] * y + M[a + 6] * z + M[a + 7];
    out[2] = M[a + 8] * x + M[a + 9] * y + M[a + 10] * z + M[a + 11];
    return out;
  };
  const unit = (v) => {
    const l = hypot(v[0], v[1], v[2]) || 1;
    v[0] /= l;
    v[1] /= l;
    v[2] /= l;
    return l;
  };
  // Orthonormal frame [direction, hinge, third]. Two of them give a bone rotation without a random twist.
  const frame = (o, d, n) => {
    const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
    let x = n[0] - k * d[0],
      y = n[1] - k * d[1],
      z = n[2] - k * d[2];
    const l = hypot(x, y, z) || 1;
    x /= l;
    y /= l;
    z /= l;
    o[0] = d[0];
    o[1] = d[1];
    o[2] = d[2];
    o[3] = x;
    o[4] = y;
    o[5] = z;
    o[6] = d[1] * z - d[2] * y;
    o[7] = d[2] * x - d[0] * z;
    o[8] = d[0] * y - d[1] * x;
  };
  const between = (A, B) => {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) Q[i * 3 + j] = B[i] * A[j] + B[3 + i] * A[3 + j] + B[6 + i] * A[6 + j];
  };
  // Distance along a unit ray to a capsule, or Infinity.
  const capsule = (o, d, a, b, r) => {
    const bx = b[0] - a[0],
      by = b[1] - a[1],
      bz = b[2] - a[2],
      ox = o[0] - a[0],
      oy = o[1] - a[1],
      oz = o[2] - a[2];
    const bb = bx * bx + by * by + bz * bz,
      bd = bx * d[0] + by * d[1] + bz * d[2],
      bo = bx * ox + by * oy + bz * oz,
      od = ox * d[0] + oy * d[1] + oz * d[2],
      oo = ox * ox + oy * oy + oz * oz;
    const A = bb - bd * bd,
      B = bb * od - bo * bd,
      C = bb * oo - bo * bo - r * r * bb,
      h = B * B - A * C;
    if (h >= 0 && A > 1e-9) {
      const t = (-B - sqrt(h)) / A,
        y = bo + t * bd;
      if (y > 0 && y < bb) return t >= 0 ? t : C < 0 ? 0 : Infinity;
    }
    let best = Infinity;
    for (const e of [a, b]) {
      const x = o[0] - e[0],
        y = o[1] - e[1],
        z = o[2] - e[2],
        k = x * d[0] + y * d[1] + z * d[2],
        q = k * k - (x * x + y * y + z * z - r * r);
      if (q < 0) continue;
      const t = -k - sqrt(q);
      if (t >= 0) best = Math.min(best, t);
      else if (-k + sqrt(q) > 0) best = 0;
    }
    return best;
  };
  return { Q, id, rx, ry, rz, joint, put, chain, point, unit, frame, between, capsule };
})();
const catEase = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));
// Rises over a..b, holds, falls over c..d.
const catHold = (t, a, b, c, d) => catEase((t - a) / (b - a)) * (1 - catEase((t - c) / (d - c)));
// Curve through flat [time, value, time, value, ...] keys with soft stops at each key.
function catKeys(t, k) {
  const n = k.length;
  if (t <= k[0]) return k[1];
  for (let i = 2; i < n; i += 2) if (t < k[i]) return k[i - 1] + (k[i + 1] - k[i - 1]) * catEase((t - k[i - 2]) / (k[i] - k[i - 2]));
  return k[n - 1];
}

/* Incremental A* over the visitor's own third-of-a-metre grid. Clearance and snow depth are measured
   lazily, a few cells per frame, so neither the first path nor a cross-town one can stall the picture. */
class CatPaths {
  constructor(level) {
    this.level = level;
    this.w = level.gw;
    this.h = level.gh;
    const n = this.w * this.h;
    this.gap = new Float32Array(n).fill(NaN);
    this.toll = new Float32Array(n);
    this.score = new Float32Array(n);
    this.prev = new Int32Array(n);
    this.mark = new Uint16Array(n);
    this.shut = new Uint16Array(n);
    this.zone = new Uint8Array(n);
    this.run = 0;
    this.heapN = new Int32Array(8192);
    this.heapD = new Float32Array(8192);
    this.size = 0;
    this.work = 0;
    this.warm = 0;
    this.stage = "idle";
    this.path = null;
    this.nodes = [];
    const w = this.w;
    this.dirs = [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1];
  }
  cell(k) {
    if (this.gap[k] === this.gap[k]) return this.toll[k];
    this.work += 3;
    const x = (k % this.w) / 3 - 45.5,
      y = Math.floor(k / this.w) / 3 - 48,
      d = this.level.signed(x, y),
      h = this.level.height(x, y);
    this.gap[k] = d;
    // Swept paving is cheapest. He will cut across a lawn or a low bank when it really is shorter.
    return (this.toll[k] = d < 0.45 || h > 0.62 ? 0 : 1 + 1.9 * Math.max(0, 0.95 - d) + 5.2 * Math.max(0, h - 0.1));
  }
  // Interpolated clearance.
  clear(x, y) {
    const u = clamp((x + 45.5) * 3, 0, this.w - 1.001),
      v = clamp((y + 48) * 3, 0, this.h - 1.001),
      i = Math.floor(u),
      j = Math.floor(v),
      k = i + j * this.w,
      a = u - i,
      b = v - j,
      g = this.gap;
    if (!(g[k] + g[k + 1] + g[k + this.w] + g[k + this.w + 1] > -1e9)) {
      this.cell(k);
      this.cell(k + 1);
      this.cell(k + this.w);
      this.cell(k + this.w + 1);
    }
    return (g[k] * (1 - a) + g[k + 1] * a) * (1 - b) + (g[k + this.w] * (1 - a) + g[k + this.w + 1] * a) * b;
  }
  // Cost of a straight walk in cells, or Infinity when something is in the way.
  line(x, y, tx, ty, margin = 0.44) {
    const dx = tx - x,
      dy = ty - y,
      l = Math.hypot(dx, dy),
      n = Math.max(1, Math.ceil(l * 5));
    let sum = 0;
    for (let i = 1; i <= n; i++) {
      const a = x + (dx * i) / n,
        b = y + (dy * i) / n;
      if (this.clear(a, b) < margin) return Infinity;
      const t = this.cell(this.level.node(a, b));
      sum += t || 1.8;
    }
    this.work += n * 0.1;
    return (sum / n) * l * 3;
  }
  // Closest connected free cell to a point.
  access(x, y, dist = 1.6) {
    if (!(Math.abs(x) < 47 && y > -50 && y < 72)) return -1;
    const id = this.level.node(clamp(x, -45, 45), clamp(y, -47.5, 69)),
      k = Math.ceil(dist * 3);
    let best = dist * dist * 9 + 0.01,
      found = -1;
    for (let j = -k; j <= k; j++)
      for (let i = -k; i <= k; i++) {
        const c = id + i + j * this.w,
          d = i * i + j * j;
        if (d < best && c >= 0 && c < this.gap.length && this.cell(c) && this.reach(c)) {
          best = d;
          found = c;
        }
      }
    return found;
  }
  // The flood fill that marks unreachable courtyards finishes in the background.
  reach(k) {
    return this.warm < 2 || this.zone[k] === 1;
  }
  xy(k) {
    return this.level.point(k);
  }
  push(node, d) {
    if (this.size === this.heapN.length) {
      const n = new Int32Array(this.size * 2),
        q = new Float32Array(this.size * 2);
      n.set(this.heapN);
      q.set(this.heapD);
      this.heapN = n;
      this.heapD = q;
    }
    const N = this.heapN,
      D = this.heapD;
    let i = this.size++;
    while (i) {
      const j = (i - 1) >> 1;
      if (D[j] <= d) break;
      N[i] = N[j];
      D[i] = D[j];
      i = j;
    }
    N[i] = node;
    D[i] = d;
  }
  pop() {
    const N = this.heapN,
      D = this.heapD,
      top = N[0],
      n = --this.size,
      node = N[n],
      d = D[n];
    let i = 0;
    while (i * 2 + 1 < n) {
      let j = i * 2 + 1;
      if (j + 1 < n && D[j + 1] < D[j]) j++;
      if (D[j] >= d) break;
      N[i] = N[j];
      D[i] = D[j];
      i = j;
    }
    N[i] = node;
    D[i] = d;
    return top;
  }
  far(k) {
    const dx = Math.abs((k % this.w) - this.ex),
      dy = Math.abs(Math.floor(k / this.w) - this.ey);
    return 1.16 * (Math.max(dx, dy) + 0.4142 * Math.min(dx, dy));
  }
  // Starts a search. Nearby targets in plain sight are answered at once.
  begin(x, y, tx, ty) {
    this.path = null;
    this.stage = "none";
    const b = this.access(tx, ty, 2.2);
    if (b < 0) return false;
    this.from = [x, y];
    // Keep the exact spot when it is comfortable to stand on, otherwise take the free cell beside it.
    this.to = this.level.signed(tx, ty) > 0.42 && this.level.height(tx, ty) < 0.62 ? [tx, ty] : this.xy(b);
    if (Math.hypot(tx - x, ty - y) < 9 && this.line(x, y, ...this.to) < Math.hypot(tx - x, ty - y) * 3 * 1.5 + 0.5) {
      this.path = [...this.to];
      this.stage = "ready";
      return true;
    }
    const a = this.access(x, y, 2.6);
    if (a < 0) return false;
    if (++this.run > 65000) {
      this.mark.fill(0);
      this.shut.fill(0);
      this.run = 1;
    }
    this.size = 0;
    this.a = a;
    this.b = b;
    this.ex = b % this.w;
    this.ey = Math.floor(b / this.w);
    this.score[a] = 0;
    this.mark[a] = this.run;
    this.prev[a] = a;
    this.push(a, 0);
    this.stage = "search";
    return true;
  }
  search(limit) {
    const { run, w, dirs, score, mark, shut, prev } = this;
    while (this.work < limit) {
      if (!this.size) {
        this.stage = "none";
        return;
      }
      const k = this.pop();
      if (shut[k] === run) continue;
      shut[k] = run;
      this.work += 0.9;
      if (k === this.b) {
        this.nodes.length = 0;
        for (let p = k; ; p = prev[p]) {
          this.nodes.push(p);
          if (p === prev[p]) break;
        }
        this.nodes.reverse();
        this.pull = 0;
        this.path = [];
        this.px = this.from[0];
        this.py = this.from[1];
        this.stage = "pull";
        return;
      }
      for (let j = 0; j < 8; j++) {
        const p = k + dirs[j];
        if (p < 0 || p >= this.gap.length || shut[p] === run) continue;
        const c = this.cell(p);
        if (!c) continue;
        if (j > 3 && (!this.cell(k + dirs[j > 5 ? 3 : 2]) || !this.cell(k + dirs[j & 1 ? 1 : 0]))) continue;
        const f = score[k] + c * (j > 3 ? 1.4142 : 1);
        if (mark[p] === run && f >= score[p]) continue;
        mark[p] = run;
        score[p] = f;
        prev[p] = k;
        this.push(p, f + this.far(p));
      }
    }
  }
  // Pulls the string tight. A shortcut has to be about as cheap as the cells it replaces.
  tighten(limit) {
    const n = this.nodes,
      last = n.length - 1;
    while (this.work < limit) {
      const i = this.pull,
        base = this.score[n[i]];
      const free = (j) => {
        const [x, y] = j === last ? this.to : this.xy(n[j]);
        return this.line(this.px, this.py, x, y) < (this.score[n[j]] - base) * 1.05 + 1.3;
      };
      let good = Math.min(i + 1, last),
        step = 2;
      while (good < last && free(Math.min(last, good + step))) {
        good = Math.min(last, good + step);
        step *= 2;
      }
      for (step >>= 1; step >= 1; step >>= 1) if (good + step <= last && free(good + step)) good += step;
      const [x, y] = good === last ? this.to : this.xy(n[good]);
      this.path.push(x, y);
      this.px = x;
      this.py = y;
      this.pull = good;
      if (good === last) {
        this.stage = "ready";
        return;
      }
    }
  }
  // Up to `budget` microseconds of work, roughly. True when the search has an answer.
  step(budget) {
    this.work = 0;
    if (this.stage === "search") this.search(budget);
    if (this.stage === "pull") this.tighten(budget);
    if (this.stage !== "search" && this.stage !== "pull") return true;
    return false;
  }
  // Idle work: clearances first, then which cells are connected, then the visitor's own occupancy grid.
  idle(budget) {
    this.work = 0;
    const n = this.gap.length;
    while (this.work < budget && this.warm < 3) {
      const i = this.warmAt || 0;
      if (this.warm === 0) {
        this.cell(i);
        this.work += 0.03;
        this.warmAt = i + 1;
        if (i + 1 >= n) {
          this.warm = 1;
          this.warmAt = 0;
          const s = this.access(CAT_PLACES[0].x, CAT_PLACES[0].y);
          this.zone[s] = 1;
          this.flood = new Int32Array(n);
          this.flood[0] = s;
          this.floodN = 1;
        }
      } else if (this.warm === 1) {
        const k = this.flood[i];
        for (let j = 0; j < 4; j++) {
          const p = k + this.dirs[j];
          if (p >= 0 && p < n && !this.zone[p] && this.toll[p]) {
            this.zone[p] = 1;
            this.flood[this.floodN++] = p;
          }
        }
        this.work += 0.12;
        this.warmAt = i + 1;
        if (i + 1 >= this.floodN) {
          this.warm = 2;
          this.warmAt = 0;
          this.flood = null;
        }
      } else {
        // The first long walk of the visitor used to wait for this grid.
        this.work += this.level.occ[i] === -1 ? 3 : 0.03;
        this.level.cost(i);
        this.warmAt = i + 1;
        if (i + 1 >= n) this.warm = 3;
      }
    }
  }
}

// Pose channels. Everything between the gait and the skeleton is a flat list, so any gesture can start,
// stop or interrupt another one, and the difference simply decays.
const catCh = {
  px: 0, py: 1, pz: 2, hx: 3, hy: 4, hz: 5, tx: 6, ty: 7, tz: 8, nx: 9, ny: 10, nz: 11,
  L: 12, R: 21, ears: 30, earSpread: 31, brow: 32, frown: 33, shut: 34, jaw: 35, count: 36,
}; // prettier-ignore

// Tail shapes, degrees above the horizontal backwards direction from the root to the tip.
const CAT_TAILS = {
  calm: [-24, -20, 2, 34, 66, 88, 92, 78],
  walk: [-14, -10, 6, 30, 58, 80, 86, 72],
  happy: [20, 50, 78, 94, 94, 66, 14, -42],
  proud: [18, 44, 68, 84, 92, 96, 92, 70],
  run: [6, 16, 22, 20, 14, 8, 12, 24],
  shy: [-46, -34, -14, -4, 2, 6, 10, 16],
  sly: [-20, -8, 14, 44, 74, 92, 80, 40],
  flick: [10, 34, 60, 78, 74, 50, 30, 20],
  crouch: [-6, 4, 14, 24, 40, 60, 80, 88],
};
// Speeds the gait is described at, then cycle length, support share, foot lift, bounce and crouch.
const CAT_GAIT = {
  v: [0, 0.75, 1.6, 2.9, 4.8],
  stride: [0.34, 0.5, 0.86, 1.34, 1.98],
  duty: [0.66, 0.59, 0.43, 0.29, 0.21],
  lift: [0.03, 0.05, 0.085, 0.12, 0.14],
  bob: [0.003, 0.008, -0.014, -0.042, -0.05],
  crouch: [0.004, 0.012, 0.02, 0.03, 0.036],
};
function catGait(name, v) {
  const a = CAT_GAIT.v,
    b = CAT_GAIT[name];
  for (let i = 1; i < 5; i++) if (v < a[i]) return b[i - 1] + ((b[i] - b[i - 1]) * (v - a[i - 1])) / (a[i] - a[i - 1]);
  return b[4];
}

/* Gestures. Each one writes over the gait channels as a function of its own time.
   Arms are described by where the wrist goes in the space of the hoodie: outwards, forward, up. */
const catArm = (C, at, w, out, fwd, up, pOut, pFwd, pUp, twist = 0, bend = 0, dev = 0) => {
  const v = catArm.v;
  v[0] = out;
  v[1] = fwd;
  v[2] = up;
  v[3] = pOut;
  v[4] = pFwd;
  v[5] = pUp;
  v[6] = twist;
  v[7] = bend;
  v[8] = dev;
  for (let i = 0; i < 9; i++) C[at + i] += (v[i] - C[at + i]) * w;
};
catArm.v = new Float64Array(9);
const CAT_ACTS = {
  wave: {
    length: 2.7,
    pose(C, t) {
      const { L, R, ny, nx, ty, brow, px, hy } = catCh,
        k = catHold(t, 0.02, 0.4, 2.2, 2.7),
        a = Math.sin((t - 0.34) * 13.2) * catHold(t, 0.3, 0.45, 2.0, 2.3);
      // A small dip before the paw goes up.
      const dip = catHold(t, 0, 0.12, 0.12, 0.34);
      catArm(C, R, k, 0.355 + 0.05 * a, 0.1, 0.872 - 0.018 * Math.abs(a), 0.7, -0.35, -1, 0.1, -0.34 * a, 0.16);
      catArm(C, L, k * 0.5, 0.235, 0.09, 0.47, 0.6, -1, 0);
      C[px] += k * 0.016 - 0.01 * dip;
      C[hy] += k * 0.035;
      C[ty] += -0.085 * k + 0.05 * dip + 0.02 * a;
      C[ny] += 0.17 * k - 0.035 * a;
      C[nx] += 0.05 * k + 0.03 * Math.sin(t * 6.6) * k;
      C[brow] += 0.9 * k;
    },
    tail: "happy",
  },
  thumb: {
    length: 2.4,
    pose(C, t) {
      const { L, R, nx, ny, tx, tz, brow, pz } = catCh,
        k = catKeys(t, [0.03, 0, 0.16, -0.18, 0.46, 1.1, 0.62, 1, 1.85, 1, 2.35, 0]),
        nod = Math.sin((t - 0.5) * 9) * catHold(t, 0.5, 0.65, 1.2, 1.45);
      catArm(C, R, clamp(k, 0, 1), 0.255, 0.255 + 0.05 * (k - 1), 0.665 + 0.05 * (k - 1), 0.9, -0.5, -0.7, -0.15, -0.1, 0.25);
      catArm(C, L, clamp(k, 0, 1) * 0.75, 0.225, -0.01, 0.475, 1, -0.7, 0.1, -0.5, 0.3);
      C[tx] += 0.05 * k;
      C[tz] += 0.09 * k;
      C[ny] += 0.12 * k;
      C[nx] += 0.05 * k - 0.075 * nod;
      C[pz] -= 0.012 * catHold(t, 0, 0.14, 0.16, 0.42);
      C[brow] += 0.7 * k;
    },
    tail: "proud",
  },
  throw: {
    length: 1.25,
    still: true,
    release: 0.55,
    pose(C, t) {
      const { L, R, hz, tx, ty, tz, nz, nx, pz, py, frown, ears } = catCh;
      const w = catHold(t, 0, 0.22, 0.86, 1.25);
      // Wind-up over the shoulder, whip with the torso leading the paw, long follow-through across the body.
      catArm(
        C, R, w,
        catKeys(t, [0.08, 0.26, 0.38, 0.315, 0.46, 0.33, 0.55, 0.23, 0.74, -0.02, 1, 0.06]),
        catKeys(t, [0.05, 0.02, 0.38, -0.165, 0.46, -0.08, 0.55, 0.235, 0.74, 0.225, 1, 0.16]),
        catKeys(t, [0.05, 0.5, 0.38, 0.86, 0.47, 0.93, 0.56, 0.865, 0.74, 0.5, 1, 0.47]),
        catKeys(t, [0.2, 1, 0.55, 0.9, 0.74, 0.5]), catKeys(t, [0.38, -0.5, 0.5, 0.3, 0.74, -0.8]), -0.55,
        0.1, catKeys(t, [0.38, -0.45, 0.5, -0.5, 0.6, 0.65, 1, 0.1]), 0,
      ); // prettier-ignore
      catArm(
        C, L, w,
        catKeys(t, [0, 0.24, 0.36, 0.13, 0.5, 0.2, 0.7, 0.25]), catKeys(t, [0, 0.02, 0.36, 0.265, 0.5, 0.12, 0.7, -0.07]),
        catKeys(t, [0, 0.45, 0.36, 0.75, 0.5, 0.62, 0.7, 0.5]), 0.9, -0.6, -0.5,
      ); // prettier-ignore
      const turn = catKeys(t, [0, 0, 0.36, -0.6, 0.42, -0.58, 0.57, 0.5, 0.76, 0.58, 1.25, 0]);
      C[hz] += turn * 0.42;
      C[tz] += turn * 0.72;
      C[nz] -= turn * 0.92;
      C[tx] += catKeys(t, [0, 0, 0.36, 0.13, 0.57, -0.26, 0.76, -0.3, 1.25, 0]);
      C[nx] += catKeys(t, [0, 0, 0.36, -0.04, 0.57, 0.18, 0.76, 0.2, 1.25, 0]);
      C[ty] += catKeys(t, [0, 0, 0.36, 0.1, 0.57, -0.13, 1.25, 0]);
      C[py] += catKeys(t, [0, 0, 0.36, -0.045, 0.57, 0.06, 0.8, 0.05, 1.25, 0]);
      C[pz] -= catKeys(t, [0, 0, 0.3, 0.03, 0.5, 0.012, 0.7, 0.032, 1.25, 0]);
      C[frown] += 0.5 * w;
      C[ears] -= 0.35 * w;
    },
    tail: "crouch",
  },
  dodge: {
    length: 0.8,
    still: true,
    start(cat) {
      // Leap to the side with more room. The body really leaves the line of fire.
      const s = Math.sin(cat.yaw),
        c = Math.cos(cat.yaw);
      const room = (k) => cat.paths.clear(cat.x + c * 0.45 * k, cat.y - s * 0.45 * k);
      const a = room(1),
        b = room(-1),
        k = Math.abs(a - b) < 0.3 && Math.min(a, b) > 0.5 ? (cat.rand() < 0.5 ? 1 : -1) : a > b ? 1 : -1;
      cat.act.side = k;
      const way = Math.max(a, b) > 0.42 ? 1.02 : 0;
      cat.hop(0.075, 0.4, c * k * way, -s * k * way);
    },
    pose(C, t, cat) {
      const { L, R, ty, ny, hy, nx, brow, ears, pz } = catCh,
        s = cat.act.side || 1,
        k = catKeys(t, [0, 0, 0.12, 1, 0.34, 0.8, 0.46, -0.25, 0.8, 0]),
        up = catHold(t, 0, 0.14, 0.4, 0.75);
      C[hy] += 0.16 * s * k;
      C[ty] += 0.27 * s * k;
      C[ny] -= 0.24 * s * k;
      C[nx] += 0.06 * up;
      catArm(C, R, up, 0.33, 0.06, 0.64 + 0.07 * s * k, 0.7, -0.8, -0.2, 0, -0.4);
      catArm(C, L, up, 0.33, 0.06, 0.64 - 0.07 * s * k, 0.7, -0.8, -0.2, 0, -0.4);
      C[brow] += 1.1 * up;
      C[ears] -= 0.3 * up;
      C[pz] -= 0.03 * catHold(t, 0.38, 0.44, 0.46, 0.7);
    },
    tail: "flick",
  },
  hit: {
    length: 1.7,
    still: true,
    start(cat, at) {
      const a = at ? nearAngle(Math.atan2(at[0] - cat.x, at[1] - cat.y) - cat.yaw) : 0;
      cat.act.side = Math.sin(a);
      cat.act.front = Math.cos(a);
      cat.whip(2.6);
    },
    pose(C, t, cat) {
      const { L, R, nx, ny, nz, tx, ty, tz, shut, ears, earSpread, frown, brow, py, pz } = catCh;
      const f = cat.act.front ?? 1,
        s = cat.act.side || 0,
        k = catKeys(t, [0, 0, 0.09, 1, 0.24, 0.62, 0.5, 0]);
      C[nx] += 0.34 * k * f;
      C[ny] -= 0.3 * k * s;
      C[tx] += 0.17 * k * f;
      C[ty] -= 0.16 * k * s;
      C[py] -= 0.035 * k * f;
      C[pz] -= 0.022 * k;
      // Shakes the snow off, then an indignant look.
      const q = catHold(t, 0.42, 0.56, 0.95, 1.2),
        a = Math.sin((t - 0.42) * 38);
      C[nz] += 0.3 * a * q;
      C[ny] += 0.1 * Math.sin((t - 0.42) * 38 + 1.2) * q;
      C[tz] += 0.11 * Math.sin((t - 0.46) * 38) * q;
      C[nx] -= 0.1 * q;
      C[shut] = Math.max(C[shut], catHold(t, 0, 0.05, 1.02, 1.16));
      const flat = catHold(t, 0, 0.07, 1.05, 1.6);
      C[ears] -= 0.9 * flat;
      C[earSpread] += 0.5 * flat + 0.3 * a * q;
      C[frown] += 0.9 * catHold(t, 0.05, 0.2, 1.3, 1.7);
      C[brow] -= 0.3 * flat;
      const g = catHold(t, 0, 0.1, 0.3, 0.62);
      catArm(C, R, g, 0.33, 0.13, 0.6, 0.7, -0.9, 0, 0, -0.3);
      catArm(C, L, g, 0.33, 0.13, 0.6, 0.7, -0.9, 0, 0, -0.3);
    },
    tail: "flick",
  },
  cheer: {
    length: 2.3,
    still: true,
    step(cat, a, b) {
      for (const t of [0.24, 0.92]) if (a <= t && b > t) cat.hop(t < 0.5 ? 0.15 : 0.12, 0.42, 0, 0);
    },
    pose(C, t) {
      const { L, R, pz, tx, nx, ny, brow, jaw, ears } = catCh,
        k = catHold(t, 0.12, 0.36, 1.75, 2.3),
        a = Math.sin(t * 15),
        dip = catHold(t, 0, 0.16, 0.2, 0.3) + 0.8 * catHold(t, 0.66, 0.8, 0.84, 0.98) + 0.6 * catHold(t, 1.34, 1.42, 1.44, 1.66);
      C[pz] -= 0.042 * dip;
      C[tx] += -0.12 * dip + 0.07 * k;
      C[nx] += 0.17 * k - 0.05 * dip;
      C[ny] += 0.05 * a * k;
      catArm(C, R, k, 0.33 + 0.018 * a, 0.075, 0.885, 0.9, -0.6, -0.5, 0.1, -0.2 + 0.2 * a);
      catArm(C, L, k, 0.33 - 0.018 * a, 0.075, 0.885, 0.9, -0.6, -0.5, 0.1, -0.2 - 0.2 * a);
      C[brow] += 1.2 * k;
      C[jaw] = Math.max(C[jaw], 0.62 * k);
      C[ears] += 0.4 * k;
    },
    tail: "happy",
  },
  // Four eight-beat figures: raise the roof, paw rolls with a twist, disco pointing, spins and a shimmy.
  dance: {
    loop: true,
    still: true,
    step(cat, a, b) {
      const n = Math.floor(b);
      if (Math.floor(b / 8) !== Math.floor(a / 8) || (((n >> 3) & 3) === 2 && Math.floor(b / 4) !== Math.floor(a / 4)) || (((n >> 3) & 3) === 3 && Math.floor(b / 2) !== Math.floor(a / 2))) cat.cut = true; // prettier-ignore
      if (n === Math.floor(a) || b - a > 1) return;
      const fig = (n >> 3) & 3,
        k = n & 7,
        beat = 60 / CAT_BPM;
      if (fig === 3 && (k === 0 || k === 4)) cat.hop(0.13, beat * 1.05, 0, 0, ((k ? -1 : 1) * TAU) / (beat * 1.05));
      else if (fig === 3 && k === 6) cat.hop(0.17, beat * 0.95, 0, 0);
      else if (fig === 0) cat.tap(k & 1, 0.045, 0.02, 0.07);
      else if (fig === 1) cat.tap(k & 1, 0.02, 0.05 - 0.03 * (k & 2), 0.045);
      else if (fig === 2) cat.tap(k & 1 ? 0 : 1, 0.05, 0, 0.055);
      else if (fig === 3 && (k === 2 || k === 3)) cat.tap(k & 1, 0.05, 0, 0.05);
    },
    pose(C, t, cat) {
      const { L, R, px, pz, hy, hz, tx, ty, tz, nx, ny, nz, brow, jaw, shut, ears } = catCh,
        { sin, cos, PI, floor, abs } = Math,
        b = cat.beat,
        fig = (floor(b) >> 3) & 3,
        k = b - floor(b / 8) * 8,
        down = 0.5 + 0.5 * cos(b * TAU),
        two = sin(b * PI + 0.35),
        start = catEase(t / 0.35);
      // The whole body lands on every beat, the hips draw a figure of eight over two.
      C[pz] -= (0.012 + 0.03 * down) * start;
      C[nx] += (0.05 - 0.13 * down) * start;
      C[brow] += 0.8;
      if (fig === 0) {
        C[px] += 0.05 * two;
        C[hy] += 0.12 * two;
        C[ty] -= 0.24 * two;
        C[ny] += 0.24 * two;
        const push = 0.045 * cos(b * TAU + PI);
        catArm(C, R, start, 0.33, 0.1, 0.835 + push + 0.03 * two, 1, -0.3, -0.7, 0, -0.75);
        catArm(C, L, start, 0.33, 0.1, 0.835 + push - 0.03 * two, 1, -0.3, -0.7, 0, -0.75);
        C[jaw] = Math.max(C[jaw], 0.35);
      } else if (fig === 1) {
        const a = b * TAU,
          s = sin(b * PI);
        C[pz] -= 0.02;
        C[hz] += 0.38 * s;
        C[tz] -= 0.6 * s;
        C[nz] += 0.3 * s;
        C[ty] += 0.12 * cos(b * PI);
        C[ny] -= 0.2 * cos(b * PI);
        C[px] += 0.03 * cos(b * PI);
        catArm(C, R, start, 0.1, 0.235 + 0.045 * sin(a), 0.63 + 0.06 * cos(a), 1, -0.25, -0.1, 0.5, 0.75);
        catArm(C, L, start, 0.1, 0.235 - 0.045 * sin(a), 0.63 - 0.06 * cos(a), 1, -0.25, -0.1, 0.5, 0.75);
      } else if (fig === 2) {
        // Up to the sky, down across to the other hip. Sides change after four beats.
        const left = k >= 4,
          u = catEase((cos(b * PI) + 0.62) / 1.24),
          s = left ? -1 : 1;
        C[px] -= 0.055 * s * (2 * u - 1);
        C[hy] -= 0.13 * s * (2 * u - 1);
        C[ty] += s * (0.06 + 0.2 * (1 - u) - 0.12 * u);
        C[tz] += s * (0.42 * (1 - u) - 0.18 * u);
        C[nz] -= s * (0.42 * u + 0.05);
        C[nx] += 0.24 * u - 0.12 * (1 - u);
        catArm(C, left ? L : R, start, 0.345 * u - 0.05 * (1 - u), 0.1 + 0.13 * (1 - u) + 0.13 * u * (1 - u), 0.9 * u + 0.5 * (1 - u), 0.9, -0.4, -0.5, 0.15, 0.1); // prettier-ignore
        catArm(C, left ? R : L, start, 0.215, -0.03, 0.5, 1, -0.75, 0.15, -0.9, 0.5);
        C[jaw] = Math.max(C[jaw], 0.3 * u);
      } else if (k < 2 || (k >= 4 && k < 6)) {
        // Jump spin with the paws held out like a skater.
        const o = catHold(k & 3, 0, 0.3, 0.9, 1.3);
        C[ty] += 0.06 * sin(b * PI);
        catArm(C, R, start, 0.345 - 0.12 * o, 0.05 + 0.13 * o, 0.7 - 0.05 * o, 0.8, -0.9, -0.3, 0, -0.35);
        catArm(C, L, start, 0.345 - 0.12 * o, 0.05 + 0.13 * o, 0.7 - 0.05 * o, 0.8, -0.9, -0.3, 0, -0.35);
        C[shut] = Math.max(C[shut], 0.9 * o);
        C[ears] -= 0.4 * o;
      } else if (k < 4) {
        const a = sin(b * TAU * 2);
        C[tz] += 0.24 * a;
        C[nz] -= 0.2 * a;
        C[px] += 0.03 * two;
        C[tx] += 0.12;
        C[nx] -= 0.04;
        catArm(C, R, start, 0.33, 0.14 + 0.05 * a, 0.57, 0.8, -1, 0.1, 0.4, -0.7);
        catArm(C, L, start, 0.33, 0.14 - 0.05 * a, 0.57, 0.8, -1, 0.1, 0.4, -0.7);
      } else {
        // Final leap and a pose held until the figure starts again.
        const q = catHold(k, 6.05, 6.35, 7.8, 8);
        catArm(C, R, start * q, 0.34, 0.09, 0.9, 0.8, -0.4, -0.6, 0.1, 0.1);
        catArm(C, L, start * q, k > 7 ? 0.215 : 0.34, k > 7 ? -0.03 : 0.09, k > 7 ? 0.5 : 0.9, 1, -0.7, k > 7 ? 0.15 : -0.6, k > 7 ? -0.9 : 0.1, k > 7 ? 0.5 : 0.1); // prettier-ignore
        C[ty] -= 0.12 * q;
        C[ny] += 0.24 * q;
        C[nx] += 0.16 * q;
        C[jaw] = Math.max(C[jaw], 0.6 * q);
      }
      C[ears] += 0.25 * abs(two);
    },
    tail: "happy",
  },
  pet: {
    loop: true,
    still: true,
    pose(C, t) {
      const { L, R, nx, ny, nz, tx, ty, px, hy, shut, brow, ears, earSpread, pz } = catCh,
        k = catEase(t / 0.55),
        s = Math.sin(t * 1.75),
        c = Math.sin(t * 1.75 + 1.3),
        a = Math.sin(t * 3.5);
      // Pushes the crown up into the palm and rolls it from one cheek to the other.
      C[ny] += k * (0.13 + 0.13 * s);
      C[nx] += k * (0.13 + 0.05 * c);
      C[nz] += k * 0.12 * c;
      C[tx] -= k * 0.05;
      C[ty] += k * 0.05 * s;
      C[px] += k * 0.012 * s;
      C[hy] += k * 0.03 * c;
      C[pz] += k * 0.004 * a;
      C[shut] = Math.max(C[shut], 0.97 * catEase((t - 0.2) / 0.4));
      C[brow] += 0.75 * k;
      C[ears] -= 0.3 * k;
      C[earSpread] += 0.24 * k;
      // Kneads the air.
      catArm(C, R, k * 0.92, 0.135, 0.215 + 0.025 * a, 0.585 + 0.026 * a, 0.95, -0.8, -0.35, 1.45, 0.1, 0.35 + 0.35 * a);
      catArm(C, L, k * 0.92, 0.135, 0.215 - 0.025 * a, 0.585 - 0.026 * a, 0.95, -0.8, -0.35, 1.45, 0.1, 0.35 - 0.35 * a);
    },
    tail: "happy",
  },
  cover: {
    loop: true,
    still: true,
    pose(C, t) {
      const { L, R, nx, ny, nz, tx, ty, pz, shut, ears, brow } = catCh,
        k = catKeys(t, [0, 0, 0.14, -0.05, 0.5, 1]),
        u = clamp(k, 0, 1),
        m = t % 6.4,
        // Every now and then one paw slides off and one honest eye checks how things are going.
        peek = t > 6.4 ? catHold(m, 0.5, 0.78, 1.65, 1.85) : 0,
        beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 3);
      C[nx] -= 0.58 * k - 0.05 * beat * u - 0.12 * peek;
      C[tx] -= 0.1 * k;
      C[ty] += 0.03 * Math.sin(t * 1.6) * u;
      C[ny] += 0.04 * Math.sin(t * 1.6 + 0.6) * u + 0.13 * peek;
      C[nz] += 0.03 * Math.sin(t * 0.9) * u - 0.14 * peek;
      C[pz] -= 0.008 * u - 0.006 * beat * u;
      catArm(C, R, u, 0.128 + 0.07 * peek, 0.316 - 0.01 * peek, 0.85 - 0.09 * peek, 1, 0.1, -0.42, 0.1, -0.12, 1.25 - 0.6 * peek);
      catArm(C, L, u, 0.128, 0.316, 0.85, 1, 0.1, -0.42, 0.1, -0.12, 1.25);
      C[shut] = Math.max(C[shut], catEase((t - 0.15) / 0.25) * (1 - 0.86 * peek));
      C[ears] -= 0.18 * u - 0.5 * peek;
      C[brow] += 0.7 * peek;
    },
    tail: "sly",
  },
  point: {
    length: 2.3,
    pose(C, t, cat) {
      const { L, R, tz, nx, nz, ty, brow } = catCh,
        a = clamp(cat.act.angle || 0, -1.2, 1.2),
        left = a < -0.12,
        s = left ? -1 : 1,
        k = catKeys(t, [0, 0, 0.14, -0.12, 0.48, 1.12, 0.62, 1, 1.8, 1, 2.3, 0]),
        w = clamp(k, 0, 1),
        o = Math.sin(Math.abs(a)),
        f = Math.cos(a),
        rise = clamp(cat.act.pitch || 0, -0.4, 0.7),
        jab = 0.012 * Math.sin((t - 0.6) * 11) * catHold(t, 0.6, 0.7, 1.3, 1.5);
      catArm(C, left ? L : R, w, 0.15 + 0.29 * o * k, 0.27 * f * k + jab, 0.7 + 0.24 * Math.sin(rise) * k, 0.6, -0.2, -1, 0.95, 0, 0.05);
      catArm(C, left ? R : L, w * 0.6, 0.225, -0.01, 0.475, 1, -0.7, 0.1, -0.5, 0.3);
      C[tz] -= 0.17 * k * s * (0.4 + o);
      C[ty] += 0.03 * k * s;
      C[nz] -= 0.12 * k * s;
      C[nx] += 0.05 * k;
      C[brow] += 0.8 * w;
    },
    tail: "proud",
  },
  shrug: {
    length: 1.9,
    pose(C, t) {
      const { L, R, nx, ny, tx, brow, frown, pz, jaw } = catCh,
        k = catKeys(t, [0, 0, 0.13, -0.1, 0.4, 1.12, 0.55, 1, 1.25, 1, 1.85, 0]),
        w = clamp(k, 0, 1);
      // Palms turn up, the head sinks between the shoulders.
      catArm(C, R, w, 0.33, 0.13, 0.665 + 0.04 * (k - 1), 0.55, -0.75, -0.9, -2.1, -0.35, 0.2);
      catArm(C, L, w, 0.33, 0.13, 0.665 + 0.04 * (k - 1), 0.55, -0.75, -0.9, -2.1, -0.35, 0.2);
      C[ny] += 0.25 * k;
      C[nx] += 0.05 * k;
      C[tx] += 0.05 * k;
      C[pz] -= 0.008 * k;
      C[brow] += 1.25 * w;
      C[frown] -= 0.35 * w;
      C[jaw] = Math.max(C[jaw], 0.1 * w);
    },
    tail: "sly",
  },
  // Small moments of his own life between the walks.
  shake: {
    length: 1.45,
    still: true,
    start: (cat) => cat.whip(1.5),
    pose(C, t) {
      const { L, R, nx, ny, nz, tx, tz, hz, pz, shut, ears, earSpread } = catCh,
        k = catHold(t, 0.12, 0.36, 0.95, 1.35),
        a = t * 41;
      C[nz] += 0.33 * Math.sin(a) * k;
      C[ny] += 0.12 * Math.sin(a + 1.1) * k;
      C[tz] += 0.2 * Math.sin(a - 0.8) * k;
      C[hz] += 0.09 * Math.sin(a - 1.6) * k;
      C[nx] -= 0.14 * catHold(t, 0, 0.2, 1, 1.4);
      C[tx] -= 0.1 * catHold(t, 0, 0.2, 1, 1.4);
      C[pz] -= 0.022 * catHold(t, 0, 0.2, 1, 1.4);
      C[shut] = Math.max(C[shut], catHold(t, 0.05, 0.16, 1.05, 1.2));
      C[ears] -= 0.45 * k;
      C[earSpread] += (0.35 + 0.5 * Math.sin(a - 0.6)) * k;
      for (const [at, s] of [[L, -1], [R, 1]]) catArm(C, at, k, 0.31 + 0.02 * s * Math.sin(a - 1), 0.05, 0.5, 0.8, -0.8, 0.1, 0, -0.3 + 0.3 * s * Math.sin(a - 1.4)); // prettier-ignore
    },
    tail: "flick",
  },
  stretch: {
    length: 3.5,
    still: true,
    pose(C, t) {
      const { L, R, nx, ny, tx, ty, pz, shut, jaw, ears, brow } = catCh,
        k = catKeys(t, [0, 0, 0.35, -0.1, 1.15, 1, 2.35, 1.06, 3.1, 0]),
        w = clamp(k, 0, 1),
        s = Math.sin(t * 2.1);
      catArm(C, R, w, 0.33 + 0.02 * s, 0.02, 0.895, 1, -0.7, -0.2, 0, -0.3);
      catArm(C, L, w, 0.33 - 0.02 * s, 0.02, 0.895, 1, -0.7, -0.2, 0, -0.3);
      C[tx] += 0.17 * k;
      C[ty] += 0.07 * s * w;
      C[nx] += 0.26 * k;
      C[ny] += 0.05 * s * w;
      C[pz] += 0.012 * k;
      C[jaw] = Math.max(C[jaw], 0.95 * catHold(t, 0.8, 1.3, 1.95, 2.4));
      C[shut] = Math.max(C[shut], catHold(t, 0.7, 1.1, 2.3, 2.6));
      C[ears] -= 0.5 * catHold(t, 0.8, 1.3, 2, 2.6);
      C[brow] += 0.7 * w;
    },
    tail: "proud",
  },
  // Follows one snowflake down and tries to catch it.
  gaze: {
    length: 5.6,
    still: true,
    pose(C, t) {
      const { R, nx, nz, ny, tx, ty, brow, jaw, shut } = catCh,
        w = catHold(t, 0, 0.7, 5, 5.6);
      C[nx] += catKeys(t, [0, 0, 0.8, 0.42, 1.6, 0.4, 3.3, 0.02, 3.6, -0.1, 4.6, -0.12, 5.6, 0]);
      C[nz] += w * (0.3 * Math.sin(t * 1.35) - 0.06);
      C[ny] += w * 0.08 * Math.sin(t * 1.35 + 0.8);
      C[tx] += 0.06 * w;
      const k = catHold(t, 2.7, 3.35, 4.7, 5.4);
      catArm(C, R, k, 0.17, 0.265, 0.68, 0.7, -0.6, -0.8, -1.7, 0.1, 0.35);
      C[ty] -= 0.05 * k;
      C[brow] += 0.9 * w;
      C[jaw] = Math.max(C[jaw], 0.22 * catHold(t, 0.7, 1, 2.9, 3.4));
      C[shut] = Math.max(C[shut], catHold(t, 3.42, 3.48, 3.5, 3.62));
    },
    tail: "calm",
  },
  // Bends to a lit window, paw at the chin.
  peer: {
    length: 5,
    still: true,
    pose(C, t) {
      const { L, R, nx, ny, nz, tx, py, pz, brow, frown, ears } = catCh,
        k = catHold(t, 0, 0.7, 4.2, 5),
        h = catHold(t, 1.1, 1.7, 3.9, 4.6);
      C[tx] -= 0.17 * k;
      C[py] += 0.02 * k;
      C[pz] -= 0.01 * k;
      C[nx] += 0.1 * k - 0.08 * catHold(t, 3.1, 3.3, 3.35, 3.6) - 0.08 * catHold(t, 3.55, 3.75, 3.8, 4.05);
      C[nz] += k * catKeys(t, [0.6, 0, 1.2, 0.26, 2, 0.24, 2.6, -0.22, 3.1, -0.03]);
      C[ny] += k * (0.1 * Math.sin(t * 1.1) + 0.1 * h);
      catArm(C, R, h, 0.075, 0.25, 0.735, 0.95, -0.2, -0.75, 0.3, 0.2);
      catArm(C, L, h * 0.9, 0.02, 0.205, 0.545, 1, -0.5, -0.2, 0.4, 0.5);
      C[brow] += 0.8 * k;
      C[frown] += 0.3 * h;
      C[ears] += 0.3 * k;
    },
    tail: "sly",
  },
  // Head up to the star on the tree.
  admire: {
    length: 4.6,
    still: true,
    pose(C, t) {
      const { L, R, nx, ny, tx, brow, jaw } = catCh,
        k = catHold(t, 0, 0.8, 3.7, 4.6),
        h = catHold(t, 1, 1.6, 3.5, 4.2);
      C[nx] += 0.18 * k;
      C[tx] += 0.1 * k;
      C[ny] += 0.12 * Math.sin(t * 0.9) * k;
      catArm(C, R, h, 0.075, 0.22, 0.665, 0.9, -0.6, -0.6, 0.35, 0.4);
      catArm(C, L, h, 0.075, 0.215, 0.65, 0.9, -0.6, -0.6, 0.35, 0.4);
      C[brow] += 1.1 * k;
      C[jaw] = Math.max(C[jaw], 0.3 * catHold(t, 0.6, 1, 2.4, 3));
    },
    tail: "happy",
  },
};

const CAT_ROOM = 0.4, // his own radius on the map
  CAT_APART = 0.78; // and the distance he keeps from the visitor
class StreetCat {
  constructor(level, source) {
    this.level = level;
    this.source = source;
    const p = (this.pivots = source.pivots);
    this.paths = new CatPaths(level);
    this.enabled = true;
    this.hold = false;
    this.onStep = this.onRelease = this.onArrive = this.onGreet = null;
    this.rig = new Float32Array(p.length * 12);
    this.local = new Float64Array(24 * 12);
    this.root = new Float64Array(12);
    this.shadow = new Float32Array(12);
    this.head = [0, 0, 0];
    this.hand = [0, 0, 0];
    this.light = [0.5, 0.52, 0.58];
    this.key = [0, 0, 1];
    this.C = new Float64Array(catCh.count);
    this.out = new Float64Array(catCh.count);
    this.pace = new Float64Array(catCh.count);
    this.gapC = new Float64Array(catCh.count);
    this.gapV = new Float64Array(catCh.count);
    this.lamps = (level.obstacles || []).filter((o) => o[0] === "post").map((o) => [o[1], o[2]]);
    // Rest frames of the limbs.
    const span = (a, b) => [p[b][0] - p[a][0], p[b][1] - p[a][1], p[b][2] - p[a][2]];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const rest = (d, n) => {
      const f = new Float64Array(9);
      const l = CatMath.unit(d);
      CatMath.frame(f, d, n);
      f.l = l;
      return f;
    };
    this.legRest = [6, 10].map((j) => [rest(span(j, j + 1), [1, 0, 0]), rest(span(j + 1, j + 2), [1, 0, 0])]);
    this.armRest = [14, 18].map((j) => {
      const n = cross(span(j, j + 1), span(j + 1, j + 2));
      CatMath.unit(n);
      return [rest(span(j, j + 1), n), rest(span(j + 1, j + 2), n)];
    });
    // The tail: eight joints and the tip, extended along the last bend.
    this.links = [];
    for (let i = 24; i < 32; i++) {
      const a = p[i],
        b = p[i + 1] || p[i].map((v, k) => 3 * v - 3 * p[i - 1][k] + p[i - 2][k]),
        d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = CatMath.unit(d);
      this.links.push({ l, rest: d, r: [0.04, 0.038, 0.037, 0.037, 0.039, 0.043, 0.046, 0.045][i - 24] });
    }
    this.tail = {
      P: new Float64Array(27),
      D: new Float64Array(24),
      V: new Float64Array(24),
      A: new Float64Array(3),
      base: new Float64Array(12),
      last: new Float64Array(12),
      speed: new Float64Array(3),
      bend: Float64Array.from(CAT_TAILS.calm),
      phase: 0,
      sway: 0.2,
      rate: 1.6,
      rise: 0,
      live: false,
    };
    this.feet = [0, 1].map(() => ({
      pos: [0, 0, 0], lift: 0, yaw: 0, slope: 0, heel: 0, q: 1, swing: false, rate: 3, high: 0.04, turnFrom: 0, heelFrom: 0,
      from: [0, 0, 0], free: [0, 0], cycle: -1,
    })); // prettier-ignore
    this.reset();
  }
  rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  reset() {
    this.seed = 20261230;
    this.mode = "stroll";
    this.mood = "calm";
    this.clock = this.phase = this.w = this.v = this.speed = this.beat = 0;
    this.vx = this.vy = this.ex = this.ey = this.duck = 0;
    this.gait = this.flow = 0;
    this.look = this.lookV = this.tilt = this.tiltV = 0;
    this.lean = this.bank = 0;
    this.sink = this.dip = this.dipV = 0;
    this.blink = this.talk = 0;
    this.nextBlink = 1.4;
    this.blinkAt = -1;
    this.gazeAt = this.eyes = null;
    this.facing = this.turned = null;
    this.turning = this.going = false;
    this.act = null;
    this.cut = false;
    this.air = { on: false, t: 0, T: 1, h: 0, vx: 0, vy: 0, w: 0, z: 0 };
    this.path = null;
    this.leg = 0;
    this.goal = null;
    this.planning = this.waiting = false;
    this.want = 0.8;
    this.brake = true;
    this.halt = this.stuck = this.tries = this.think0 = this.lag = this.idle = 0;
    this.pass = 0;
    this.then = null;
    this.arrived = false;
    this.heroAt = null;
    this.hvx = this.hvy = 0;
    this.nextHello = 0.7;
    this.nextIdle = 6;
    this.glance = 0;
    this.side = 1;
    this.visits = CAT_PLACES.map((_, i) => -400 - 7 * i);
    this.at = 0;
    this.visits[0] = 0;
    // The first encounter is by the tree, in the opening view.
    this.pause = 4;
    this.halt = 1.2;
    this.todo = ["admire"];
    this.lightAt = 0;
    this.teleport(2.35, -4.4, Math.PI + 0.27);
    this.cut = false;
  }
  // Instant relocation: everything that remembers the old spot is settled at the new one.
  teleport(x, y, yaw = this.yaw) {
    this.x = x;
    this.y = y;
    this.yaw = nearAngle(yaw);
    this.z = this.level.smooth(x, y);
    this.v = this.speed = this.vx = this.vy = this.ex = this.ey = this.w = 0;
    this.air.on = false;
    this.air.z = 0;
    this.path = null;
    this.planning = false;
    this.going = false;
    this.feet.forEach((f, i) => {
      f.free[0] = f.free[1] = 0;
      this.rest(i, this.x, this.y, this.yaw, f.pos);
      f.pos[2] = this.level.height(f.pos[0], f.pos[1]);
      f.yaw = this.yaw;
      f.lift = f.heel = 0;
      f.q = 1;
      f.swing = false;
      f.slope = this.slope(f.pos[0], f.pos[1], f.yaw);
    });
    this.tail.live = false;
    this.pose(0, null);
    this.settleTail();
    this.updateLight();
  }
  // Ground point below the ankle at rest, for a body standing at (x,y,yaw).
  rest(i, x, y, yaw, out, narrow = 1) {
    const p = this.pivots[8 + i * 4],
      f = this.feet[i],
      s = Math.sin(yaw),
      c = Math.cos(yaw),
      u = p[0] * narrow + (i ? f.free[0] : -f.free[0]),
      v = p[1] + f.free[1];
    out[0] = x + c * u + s * v;
    out[1] = y - s * u + c * v;
    return out;
  }
  slope(x, y, yaw) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    return clamp(
      Math.atan2(this.level.height(x + s * 0.085, y + c * 0.085) - this.level.height(x - s * 0.055, y - c * 0.055), 0.14),
      -0.45,
      0.45,
    );
  }
  distanceTo(h) {
    return Math.hypot(h.x - this.x, h.y - this.y);
  }
  place() {
    let best = Infinity,
      key = "";
    for (const p of CAT_PLACES) {
      const d = (p.x - this.x) ** 2 + (p.y - this.y) ** 2;
      if (d < best) {
        best = d;
        key = p.key;
      }
    }
    return key;
  }

  // ------------------------------------------------------------ orders
  order(mode) {
    this.mode = mode;
    this.enabled = true;
    this.path = null;
    this.goal = null;
    this.planning = this.waiting = this.arrived = false;
    this.halt = this.stuck = this.tries = this.think0 = this.lag = this.idle = 0;
    this.pause = 0;
    this.todo = [];
    this.then = null;
    this.eyes = null;
    this.facing = this.turned = null;
    this.brake = true;
    if (this.act && this.act.own) this.gesture(null);
  }
  stroll() {
    this.order("stroll");
    this.pause = 0.25;
  }
  stay() {
    this.order("stay");
  }
  follow(hero) {
    this.order("follow");
    this.note(hero);
  }
  call(hero) {
    this.order("call");
    this.note(hero);
    const s = this.spot(hero);
    this.aimed = [hero.x, hero.y];
    if (Math.hypot(s[0] - this.x, s[1] - this.y) < 0.55 && this.distanceTo(hero) < 1.8) {
      this.near();
      return true;
    }
    return this.plan(...s);
  }
  near() {
    this.order("near");
    this.arrived = true;
    this.halt = 0;
    if (!this.act) {
      this.gesture("wave", null, true);
      this.nextHello = this.clock + 40;
    }
  }
  lead(x, y, { then } = {}) {
    this.order("lead");
    this.then = then || null;
    return this.plan(x, y);
  }
  goTo(x, y, { run = false, then } = {}) {
    this.order("errand");
    this.then = then || null;
    this.hurry = run;
    // A leap that has just begun goes towards the new place.
    if (this.air.on && this.act?.name === "dodge" && this.act.t < 0.05) {
      const l = Math.hypot(x - this.x, y - this.y) || 1;
      this.air.vx = ((x - this.x) / l) * 1.15;
      this.air.vy = ((y - this.y) / l) * 1.15;
      this.act.side = Math.sin(nearAngle(Math.atan2(x - this.x, y - this.y) - this.yaw)) > 0 ? 1 : -1;
    }
    return this.plan(x, y);
  }
  // Keeps the body turned to a heading while he stands. Any new order forgets it.
  face(yaw) {
    this.turned = yaw;
    this.facing = yaw;
  }
  // Seconds from the start of a throw to the moment the snowball leaves the paw.
  get release() {
    return CAT_ACTS.throw.release;
  }
  lookAt(x, y, z) {
    this.gazeAt = x === null || x === undefined ? null : [x, y, z ?? this.z + 1];
  }
  /* One-shot gestures return their length in seconds, loops return Infinity, null stops the current one.
     `at` is an optional world point: where to point or throw, or where a snowball came from. */
  gesture(name, at = null, own = false) {
    if (!name) {
      if (this.act) {
        this.cut = true;
        this.act = null;
      }
      for (const f of this.feet) f.free[0] = f.free[1] = 0;
      return 0;
    }
    const def = CAT_ACTS[name];
    if (!def) return 0;
    if (def.loop && this.act?.name === name) return Infinity;
    for (const f of this.feet) f.free[0] = f.free[1] = 0;
    if (at && !Array.isArray(at)) at = [at.x, at.y, at.z ?? 1.4];
    this.act = { name, def, at, own, t: 0, last: name === "dance" ? this.beat : 0, side: 0, angle: 0, pitch: 0 };
    this.cut = true;
    def.start?.(this, at);
    this.idle = 0;
    return def.loop ? Infinity : def.length;
  }
  get acting() {
    return this.act ? this.act.name : null;
  }
  // 0..1 through a one-shot, whole loops for a looping gesture.
  get actPhase() {
    return !this.act ? 0 : this.act.name === "dance" ? this.beat / 32 : this.act.t / (this.act.def.length || 6.4);
  }
  get busy() {
    return !!this.act && !this.act.own;
  }
  // Leaves the ground with both feet. Gestures use it, so does the snowball fight.
  hop(h, T, vx = 0, vy = 0, spin = 0) {
    Object.assign(this.air, { on: true, t: 0, T, h, vx, vy, w: spin });
    for (const f of this.feet) this.swing(f, 1 / T, 0.02);
  }
  swing(f, rate, high) {
    f.swing = true;
    f.q = 0;
    f.rate = rate;
    f.high = high;
    for (let k = 0; k < 3; k++) f.from[k] = f.pos[k];
    f.from[2] += f.lift;
    f.turnFrom = f.yaw;
    f.heelFrom = f.heel;
  }
  // A dance step: one foot goes to an offset from its natural place.
  tap(i, out, fwd, high) {
    const f = this.feet[i];
    if (this.air.on) return;
    f.free[0] = out;
    f.free[1] = fwd;
    this.swing(f, 1 / 0.25, high);
  }
  whip(k) {
    const { V } = this.tail,
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      a = this.rand() < 0.5 ? -1 : 1;
    for (let i = 0; i < 8; i++) {
      V[i * 3] += c * a * k * (2 + i);
      V[i * 3 + 1] -= s * a * k * (2 + i);
      V[i * 3 + 2] += k * (1.4 + 0.5 * i);
    }
  }
  hitTest(ox, oy, oz, dx, dy, dz) {
    if (!this.enabled) return Infinity;
    const o = [ox, oy, oz],
      d = [dx, dy, dz],
      R = this.rig,
      at = (i, p) => CatMath.point(R, i, p, [0, 0, 0]);
    return Math.min(
      CatMath.capsule(o, d, at(2, [-0.05, 0.03, 0.99]), at(2, [0.05, 0.03, 0.99]), 0.235),
      CatMath.capsule(o, d, at(0, [0, 0, 0.36]), at(1, [0, -0.01, 0.7]), 0.18),
      CatMath.capsule(o, d, at(8, [-0.087, 0.02, 0.06]), at(6, [-0.087, 0, 0.33]), 0.09),
      CatMath.capsule(o, d, at(12, [0.087, 0.02, 0.06]), at(10, [0.087, 0, 0.33]), 0.09),
      CatMath.capsule(o, d, at(14, this.pivots[14]), at(16, this.pivots[16]), 0.07),
      CatMath.capsule(o, d, at(18, this.pivots[18]), at(20, this.pivots[20]), 0.07),
    );
  }

  // ------------------------------------------------------------ decisions
  note(h) {
    if (h) this.heroAt = [h.x, h.y];
  }
  plan(x, y) {
    this.goal = [x, y];
    this.planning = this.paths.begin(this.x, this.y, x, y);
    return this.planning;
  }
  track(points) {
    this.path = points;
    this.leg = 0;
    this.stuck = 0;
  }
  // A free place around the visitor, preferably in front of him and in plain sight.
  spot(h, dist = 1.7, ahead = 0) {
    const g = this.paths;
    let best = Infinity,
      out = [this.x, this.y];
    for (let j = 0; j < 16; j++)
      for (let r = dist; r > 0.95; r -= 0.35) {
        const a = h.yaw + ahead + (j * TAU) / 16,
          x = h.x + Math.sin(a) * r,
          y = h.y + Math.cos(a) * r;
        const gap = g.clear(x, y);
        if (gap < 0.46 || this.level.height(x, y) > 0.5) continue;
        const s =
          (g.line(x, y, h.x, h.y, 0.3) < Infinity ? 0 : 4) +
          0.95 * (1 - Math.cos(a - h.yaw - ahead)) +
          Math.abs(r - dist) +
          0.35 * Math.max(0, 0.8 - gap) +
          2 * this.level.height(x, y) +
          0.05 * Math.hypot(x - this.x, y - this.y);
        if (s < best) {
          best = s;
          out = [x, y];
        }
      }
    return out;
  }
  think(dt, h) {
    const d = h ? this.distanceTo(h) : 99,
      toHero = h ? Math.atan2(h.x - this.x, h.y - this.y) : this.yaw,
      act = this.act;
    this.near2 = d;
    if (this.planning) {
      if (this.paths.step(700)) {
        this.planning = false;
        if (this.paths.stage === "ready") this.track(this.paths.path);
        else this.lost();
      }
    } else this.paths.idle(100);
    this.halt = Math.max(0, this.halt - dt);
    this.think0 -= dt;
    this.idle = act && !act.own ? 0 : this.idle + dt;
    switch (this.mode) {
      case "stroll":
        this.wander(dt, h, d, toHero);
        break;
      case "stay":
        this.facing = this.turned ?? (h && d < 5 ? toHero : this.facing);
        this.fidget();
        break;
      case "near":
        this.facing = toHero;
        this.fidget();
        // The visitor has walked away, or nothing has happened for a while.
        this.lag = d > 6.5 ? this.lag + dt : 0;
        if (!this.hold && !this.busy && (this.lag > 3 || this.idle > 45)) this.stroll();
        break;
      case "call": {
        if (!h) break;
        this.want = d > 24 ? 4.5 : d > 7 ? 3.3 : d > 3.6 ? 2 : 1.25;
        if (!this.planning && this.think0 <= 0) {
          this.think0 = 0.45;
          if (Math.hypot(h.x - this.aimed[0], h.y - this.aimed[1]) > 0.9) {
            this.aimed = [h.x, h.y];
            const s = this.spot(h);
            if (!this.direct(s)) this.plan(...s);
          }
        }
        if (!this.path && !this.planning) {
          if (d < 3.4 || ++this.tries > 6) this.near();
          else if (this.think0 < 0.05) this.plan(...this.spot(h));
        }
        break;
      }
      case "follow":
        if (h) this.accompany(dt, h, d, toHero);
        break;
      case "lead": {
        const hv = Math.hypot(this.hvx, this.hvy);
        this.want = clamp(Math.max(hv, 1.15) + (3.1 - d) * 0.45, 0.85, 3.4);
        if (d > 7.5) this.waiting = true;
        else if (d < 4.4) this.waiting = false;
        if (this.waiting) {
          this.facing = toHero;
          if (this.idle > 3.5 && !act) {
            this.gesture("wave", null, true);
            this.idle = 0;
          }
        }
        break;
      }
      case "errand":
        this.want = this.hurry ? 3.2 : 1.15;
        break;
    }
    // Aim of a directed gesture. A thrower turns with the whole body, a pointing paw covers most of the angle itself.
    if (act && (act.at || act.name === "throw" || act.name === "point" || act.name === "pet")) {
      const p = act.name === "hit" ? null : act.at || this.gazeAt || (h ? [h.x, h.y, h.z] : null);
      if (p) {
        const a = Math.atan2(p[0] - this.x, p[1] - this.y);
        act.angle = nearAngle(a - this.yaw);
        act.pitch = Math.atan2((p[2] ?? 1.2) - this.z - 0.75, Math.hypot(p[0] - this.x, p[1] - this.y));
        if (!this.path || act.def.still) this.facing = act.name === "point" ? (Math.abs(act.angle) > 0.75 ? a : this.facing) : a;
      }
    }
  }
  lost() {
    // Nowhere to go from here. Try a neighbouring spot a few times, then settle for the present one.
    if (this.mode === "stroll") {
      this.pause = 0.4;
      this.goal = null;
    } else if (this.mode === "lead" || this.mode === "errand") {
      if (++this.tries < 4 && this.goal) this.plan(this.goal[0] + this.rand() - 0.5, this.goal[1] + this.rand() - 0.5);
      else this.finish(false);
    }
  }
  finish(ok = true) {
    const { mode, then } = this;
    this.path = null;
    this.goal = null;
    if (mode === "stroll") return this.linger();
    if (mode === "call") return this.near();
    if (mode === "lead" || mode === "errand") {
      this.order(mode === "lead" ? "near" : "stay");
      this.arrived = ok;
      this.onArrive?.(mode, ok);
      then?.(ok);
    }
  }
  // Walks straight to a point when nothing is in the way.
  direct([x, y]) {
    const l = Math.hypot(x - this.x, y - this.y);
    if (l > 14 || this.paths.line(this.x, this.y, x, y, 0.42) > l * 5.5 + 0.8) return false;
    this.planning = false;
    if (this.path && this.path.length === 2) {
      this.path[0] = x;
      this.path[1] = y;
      this.leg = 0;
    } else this.track([x, y]);
    this.goal = [x, y];
    return true;
  }
  wander(dt, h, d, toHero) {
    // Notices the visitor, stops and waves. Once in a while, so that it stays a pleasure.
    if (h && d < 6 && this.clock > this.nextHello && !this.act && Math.abs(nearAngle(toHero - this.yaw)) < 2.1 && this.sees(h)) {
      this.halt = 3.1;
      this.nextHello = this.clock + 38 + 26 * this.rand();
      this.gesture("wave", null, true);
      this.onGreet?.();
    }
    if (this.halt > 0) {
      this.facing = toHero;
      return;
    }
    this.want = 0.76 + 0.07 * Math.sin(this.clock * 0.61);
    if (this.path || this.planning) return;
    if (this.pause > 0) {
      const p = CAT_PLACES[this.at];
      this.facing = Math.atan2(p.look[0] - this.x, p.look[1] - this.y);
      if (this.act || Math.abs(nearAngle(this.facing - this.yaw)) > 0.3) return;
      this.pause -= dt;
      if (this.todo.length) {
        const name = this.todo.shift();
        this.eyes = name === "admire" ? [0.66, -0.77, 6] : name === "peer" ? [p.look[0], p.look[1], this.z + 1.15] : null;
        this.gesture(name, null, true);
        this.pause += 0.7;
      } else this.eyes = null;
      return;
    }
    // Next stop. Fresh places first, closer ones and those near the visitor more often.
    let best = -1,
      next = 0;
    CAT_PLACES.forEach((p, i) => {
      if (i === this.at) return;
      let w = Math.min(1, (this.clock - this.visits[i]) / 260) / (1 + Math.hypot(p.x - this.x, p.y - this.y) / 34);
      if (h) {
        const q = Math.hypot(p.x - h.x, p.y - h.y);
        if (q > 2.5 && q < 22) w *= 1.5;
      }
      w *= 0.4 + this.rand();
      if (w > best) {
        best = w;
        next = i;
      }
    });
    this.at = next;
    this.eyes = null;
    this.facing = null;
    if (!this.plan(CAT_PLACES[next].x, CAT_PLACES[next].y)) this.visits[next] = this.clock;
  }
  linger() {
    const p = CAT_PLACES[this.at];
    this.visits[this.at] = this.clock;
    const some = {
      tree: ["admire", "cheer", "shake"],
      shop: ["peer", "shrug", "thumb"],
      cafe: ["peer", "thumb", "stretch"],
      bench: ["stretch", "shake", "gaze"],
      open: ["gaze", "stretch", "shake"],
    }[p.kind];
    this.todo = [some[0]];
    if (this.rand() < 0.6) this.todo.push(some[this.rand() < 0.5 ? 1 : 2]);
    this.pause = 0.9 + 1.6 * this.rand();
  }
  sees(h) {
    const n = 12;
    for (let i = 1; i < n; i++)
      if (this.paths.clear(this.x + ((h.x - this.x) * i) / n, this.y + ((h.y - this.y) * i) / n) < 0.02) return false;
    return true;
  }
  // Something small to do while standing next to the visitor.
  fidget() {
    if (this.act || this.path || this.clock < this.nextIdle || this.speed > 0.05) return;
    this.nextIdle = this.clock + 9 + 9 * this.rand();
    if (this.idle > 6) {
      const list = ["shake", "stretch", "gaze"];
      this.gesture(list[Math.floor(this.rand() * 3)], null, true);
    } else this.whip(0.7);
  }
  accompany(dt, h, d, toHero) {
    const hv = Math.hypot(this.hvx, this.hvy);
    this.walks = hv > 0.45 ? Math.min(1, (this.walks || 0) + dt * 3) : Math.max(0, (this.walks || 0) - dt * 1.6);
    this.lag = d > 16 ? this.lag + dt : 0;
    if (this.lag > 1.6 && this.vanish(h, d)) return;
    if (this.walks < 0.1 && d < 2.7 && d > 1 && !this.planning) {
      // Together and standing: he comes round into view once, then just keeps company.
      const seen = d > 1.9 && Math.abs(nearAngle(toHero + Math.PI - h.yaw)) < 0.72,
        there = this.stood && !this.path && Math.hypot(this.aim[0] - this.x, this.aim[1] - this.y) < 0.3;
      if (seen || there || this.settled) {
        this.settled = true;
        this.path = null;
        this.facing = toHero;
        this.fidget();
        return;
      }
    }
    if (this.walks >= 0.1) {
      this.settled = this.stood = false;
      this.idle = 0;
      this.nextIdle = Math.max(this.nextIdle, this.clock + 6);
    }
    if (this.think0 > 0) {
      this.chase(hv, d);
      return;
    }
    this.think0 = d < 9 ? 0.12 : 0.6;
    let target;
    if (this.walks >= 0.1) {
      const a = Math.atan2(this.hvx, this.hvy),
        s = Math.sin(a),
        c = Math.cos(a),
        f = 0.75 + 0.5 * hv;
      const at = (k) => [h.x + s * f + c * 1.15 * k, h.y + c * f - s * 1.15 * k];
      const room = (k) => {
        const [x, y] = at(k);
        return Math.min(0.9, this.paths.clear(x, y)) - 0.8 * this.level.height(x, y) - 0.05 * Math.hypot(x - this.x, y - this.y);
      };
      if (room(-this.side) > room(this.side) + 0.16) this.side *= -1;
      target = at(this.side);
      if (this.paths.clear(...target) < 0.45) target = this.spot(h, 1.5);
    } else target = this.spot(h, 2.25);
    this.aim = target;
    this.stood = this.walks < 0.1;
    if (this.direct(target)) this.brake = this.walks < 0.1;
    else if (!this.planning && (!this.path || !this.goal || Math.hypot(this.goal[0] - target[0], this.goal[1] - target[1]) > 1)) {
      this.brake = this.walks < 0.1;
      this.plan(...target);
    }
    this.chase(hv, d);
  }
  chase(hv, d) {
    if (!this.aim) return;
    const a = this.path && this.path.length > 2 ? d : Math.hypot(this.aim[0] - this.x, this.aim[1] - this.y);
    // Matches the visitor's pace and closes the gap. A sprint is faster than the visitor's run.
    this.want = clamp(hv * 0.96 + 1.35 * (a - 0.25), this.walks > 0.1 ? 0 : 0.8, d > 5 || hv > 2.8 ? 4.9 : 3.6);
  }
  // Hopelessly behind: catches up around the corner, never in view.
  vanish(h, d) {
    const hidden = (x, y, r) => r > 35 || Math.abs(nearAngle(Math.atan2(x - h.x, y - h.y) - h.yaw)) > 1.95;
    if (!hidden(this.x, this.y, d)) return false;
    for (const r of [7, 5.5, 9, 4, 12])
      for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.1, -1.1]) {
        const t = h.yaw + Math.PI + a,
          x = h.x + Math.sin(t) * r,
          y = h.y + Math.cos(t) * r;
        if (this.paths.clear(x, y) < 0.5 || this.level.height(x, y) > 0.45 || this.paths.line(x, y, h.x, h.y, 0.3) === Infinity) continue;
        this.teleport(x, y, t + Math.PI);
        this.lag = 0;
        this.think0 = 0;
        return true;
      }
    return false;
  }

  // ------------------------------------------------------------ walking
  steer(dt, h) {
    const act = this.act,
      still = (act && act.def.still) || this.air.on;
    let heading = null,
      want = 0;
    if (this.path && !still && !this.waiting && this.halt <= 0) {
      const p = this.path,
        n = p.length;
      let d = Math.hypot(p[this.leg] - this.x, p[this.leg + 1] - this.y);
      while (
        this.leg + 2 < n &&
        (d < 0.2 || (d < 1.3 && this.paths.line(this.x, this.y, p[this.leg + 2], p[this.leg + 3], 0.43) < Infinity))
      ) {
        this.leg += 2;
        d = Math.hypot(p[this.leg] - this.x, p[this.leg + 1] - this.y);
      }
      let left = d;
      for (let i = this.leg + 2; i < n && left < 9; i += 2) left += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
      if (left < 0.07 || (left < 0.24 && this.v < 0.12)) {
        if (this.mode === "follow") this.path = null;
        else this.finish();
        return this.settleTurn(dt);
      }
      heading = Math.atan2(p[this.leg] - this.x, p[this.leg + 1] - this.y);
      // Walks around the visitor, keeping to the side he has already chosen.
      if (h) {
        const r = this.distanceTo(h),
          rel = nearAngle(Math.atan2(h.x - this.x, h.y - this.y) - heading);
        if (r < 2 && r < d + 0.5 && Math.abs(rel) < 1.35) {
          const room = (k) => this.paths.clear(this.x + Math.sin(heading + k * 1.1) * 0.8, this.y + Math.cos(heading + k * 1.1) * 0.8);
          if (!this.pass) this.pass = Math.abs(rel) > 0.25 ? -Math.sign(rel) : room(1) > room(-1) ? 1 : -1;
          if (room(this.pass) < 0.4 && room(-this.pass) > 0.45) this.pass *= -1;
          const need = Math.asin(Math.min(1, 1.12 / Math.max(r, 0.01))) + 0.12;
          heading += this.pass * clamp(need + rel * this.pass, 0, 1.75) * clamp((2 - r) * 1.7, 0, 1);
        } else this.pass = 0;
      }
      const err = nearAngle(heading - this.yaw);
      want = this.want * clamp(1.32 - Math.abs(err) * 1.05, 0, 1);
      if (this.brake || this.leg + 2 < n) want = Math.min(want, Math.sqrt(2 * (0.7 + want) * Math.max(0.004, left - 0.03)));
    } else if (this.facing !== null && !this.air.on) {
      const e = Math.abs(nearAngle(this.facing - this.yaw));
      this.turning = e > (this.turning ? 0.05 : 0.32) || (act && act.name === "throw" && e > 0.05);
      if (this.turning) heading = this.facing;
    }
    const err = heading === null ? 0 : nearAngle(heading - this.yaw),
      fast = 2.7 + 0.75 * this.v,
      goal = clamp(err * 5.4, -fast, fast);
    this.w += clamp(goal - this.w, -30 * dt, 30 * dt);
    this.v += clamp(want - this.v, -(3.2 + 1.2 * this.v) * dt, (1.9 + this.want) * dt);
    if (still) this.v *= Math.exp(-dt * 12);
    if (this.v < 0.004) this.v = 0;
  }
  settleTurn(dt) {
    this.w *= Math.exp(-dt * 12);
    this.v *= Math.exp(-dt * 12);
  }
  move(dt, h) {
    this.steer(dt, h);
    const air = this.air;
    let landed = false,
      dx = Math.sin(this.yaw) * this.v * dt,
      dy = Math.cos(this.yaw) * this.v * dt;
    if (air.on) {
      const q = Math.min(dt, air.T - air.t);
      air.t += q;
      this.yaw += air.w * q;
      dx += air.vx * q;
      dy += air.vy * q;
      const s = air.t / air.T;
      air.z = 4 * air.h * s * (1 - s);
      if (s >= 0.9999) {
        air.on = false;
        air.z = 0;
        this.dipV -= 5.5 * Math.sqrt(air.h);
        landed = true;
      }
    }
    if (h) this.evade(dt, h);
    dx += this.ex * dt;
    dy += this.ey * dt;
    this.yaw = nearAngle(this.yaw + this.w * dt);
    let x = this.x + dx,
      y = this.y + dy;
    // Yields to the visitor first, walls have the last word. Pinched between the two, he slips out sideways.
    const g = this.level;
    let near = Infinity;
    // Jostled onto a snowdrift, he slides back down instead of standing on its crest.
    const deep = this.z - 0.3;
    if (deep > 0 && !air.on) {
      const e = 0.3,
        sx = g.smooth(x + e, y) - g.smooth(x - e, y),
        sy = g.smooth(x, y + e) - g.smooth(x, y - e),
        l = Math.hypot(sx, sy),
        s = Math.min(1.7, deep * 6) * Math.min(1, l * 6) * dt;
      if (l > 0.02) {
        x -= (sx / l) * s;
        y -= (sy / l) * s;
      }
    }
    for (let k = 0; k < 7; k++) {
      let ok = true,
        ax = 0,
        ay = 0;
      if (h) {
        ax = x - h.x;
        ay = y - h.y;
        near = Math.hypot(ax, ay);
        if (near < 1e-5) ((ax = 1), (ay = 0), (near = 1e-5));
        ax /= near;
        ay /= near;
        if (near < CAT_APART) {
          ok = false;
          x += ax * (CAT_APART + 0.001 - near);
          y += ay * (CAT_APART + 0.001 - near);
        }
      }
      // Far from every wall the interpolated field already answers.
      if (this.paths.clear(x, y) < 0.75) {
        const gap = g.signed(x, y);
        if (gap < CAT_ROOM) {
          const nx = g.normalX,
            ny = g.normalY;
          x += nx * (CAT_ROOM + 0.0006 - gap);
          y += ny * (CAT_ROOM + 0.0006 - gap);
          if (!ok) {
            const s = Math.sign(-ny * ax + nx * ay) || this.side;
            x -= ny * s * 0.05;
            y += nx * s * 0.05;
          }
          ok = false;
        }
      }
      if (ok) break;
    }
    // Cornered: takes the closest free place around the visitor, so he slips out along the wall.
    const shut = g.signed(x, y) < CAT_ROOM - 0.002,
      close = h && Math.hypot(x - h.x, y - h.y) < CAT_APART - 0.002;
    if (h && (shut || close || Math.hypot(x - this.x, y - this.y) > 9 * dt + 0.02)) {
      const a = Math.atan2(this.x - h.x, this.y - h.y);
      let best = Infinity,
        bx = this.x,
        by = this.y;
      for (let i = 0; i < 100; i++) {
        const t = a + (i & 1 ? -1 : 1) * Math.ceil(i / 2) * 0.063,
          px = h.x + Math.sin(t) * (CAT_APART + 0.001),
          py = h.y + Math.cos(t) * (CAT_APART + 0.001),
          d = Math.hypot(px - this.x, py - this.y);
        if (d < best && g.signed(px, py) > CAT_ROOM - 0.002) {
          best = d;
          bx = px;
          by = py;
        }
        if (best < Infinity && i > 6 && d > best + 0.1) break;
      }
      if (best < Infinity && (shut || close || best < Math.hypot(x - this.x, y - this.y))) {
        x = bx;
        y = by;
      } else if (shut) {
        x = this.x;
        y = this.y;
      }
    } else if (shut) {
      x = this.x;
      y = this.y;
    }
    const gone = Math.hypot(x - this.x, y - this.y);
    // Walking on the spot against something invisible to the planner.
    if (this.path && this.want > 0.2 && this.halt <= 0 && !this.waiting && !(this.act && this.act.def.still)) {
      this.stuck = gone < 0.1 * dt && Math.abs(this.w) < 0.5 ? this.stuck + dt : Math.max(0, this.stuck - dt);
      if (this.stuck > 0.9 && this.goal && !this.planning) {
        this.stuck = 0;
        if (++this.tries > 4) {
          this.tries = 0;
          if (this.mode === "follow") this.path = null;
          else this.finish(false);
        } else this.plan(...this.goal);
      } else if (gone > 0.4 * dt) this.tries = Math.max(0, this.tries - dt * 0.3);
    }
    const q = 1 - Math.exp(-dt * 24);
    this.vx += ((x - this.x) / dt - this.vx) * q;
    this.vy += ((y - this.y) / dt - this.vy) * q;
    this.x = x;
    this.y = y;
    this.z += (g.smooth(x, y) - this.z) * (1 - Math.exp(-dt * (9 + 5 * this.v)));
    this.speed = Math.hypot(this.vx, this.vy);
    if (this.speed < 0.003) this.speed = 0;
    if (landed) this.touchDown();
    this.walkFeet(dt);
  }
  // Steps aside in time when the visitor is heading straight at him.
  evade(dt, h) {
    const v = Math.hypot(this.hvx, this.hvy),
      ux = this.hvx / (v || 1),
      uy = this.hvy / (v || 1),
      rx = this.x - h.x,
      ry = this.y - h.y,
      along = rx * ux + ry * uy,
      side = rx * uy - ry * ux;
    let k = 0;
    if (v > 0.6 && !this.air.on && along > 0.1 && along < 0.9 + v * 0.75 && Math.abs(side) < 0.98) {
      const room = (s) => {
        const px = this.x + uy * s * 0.6,
          py = this.y - ux * s * 0.6;
        // A deep snowdrift is as good as a wall.
        return this.paths.clear(px, py) - 1.5 * Math.max(0, this.level.height(px, py) - this.z - 0.12);
      };
      if (!this.duck) this.duck = Math.abs(side) > 0.12 ? Math.sign(side) : room(1) > room(-1) ? 1 : -1;
      if (room(this.duck) < 0.42 && room(-this.duck) > room(this.duck) + 0.1) this.duck *= -1;
      k = this.duck * clamp((0.98 - side * this.duck) * 4.5, 0, 0.8 + v * 0.7);
    } else this.duck = 0;
    const q = 1 - Math.exp(-dt * 13);
    this.ex += (uy * k - this.ex) * q;
    this.ey += (-ux * k - this.ey) * q;
  }
  // Both feet meet the snow right under the body.
  touchDown() {
    this.vx = this.vy = this.speed = 0;
    this.going = false;
    this.feet.forEach((f, i) => {
      this.rest(i, this.x, this.y, this.yaw, f.pos);
      f.pos[2] = this.level.height(f.pos[0], f.pos[1]);
      f.yaw = this.yaw;
      f.slope = this.slope(f.pos[0], f.pos[1], f.yaw);
      f.swing = false;
      f.lift = 0;
      f.q = 1;
      this.onStep?.(f.pos[0], f.pos[1], f.pos[2], i ? 1 : -1, f.yaw, 2.4);
    });
  }
  // Feet live in the world. While one carries weight neither its place nor its heading changes.
  walkFeet(dt) {
    const g = this.level,
      v = this.speed,
      air = this.air,
      moving = !air.on && (v > 0.07 || Math.abs(this.w) > 0.3),
      stride = catGait("stride", v),
      duty = catGait("duty", v),
      sw = 1 - duty;
    let freq = moving ? clamp(Math.max(v / stride, Math.abs(this.w) * 0.36), 1.05, 3.1) : 0;
    if (moving && !this.going) {
      // Start with the foot that trails behind or stands on the inside of the turn.
      const back = (i) => {
        const f = this.feet[i].pos;
        return (f[0] - this.x) * this.vx + (f[1] - this.y) * this.vy + (i ? 1 : -1) * this.w * -0.02;
      };
      this.phase = Math.ceil(this.phase) + (back(0) < back(1) ? 0 : 0.5);
    }
    this.going = moving;
    this.freq = freq;
    this.phase += freq * dt;
    const narrow = 1 - 0.32 * clamp((v - 0.6) / 2.2, 0, 1),
      goal = StreetCat.spot,
      lift = catGait("lift", v);
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i],
        other = this.feet[1 - i],
        cycle = Math.floor(this.phase + i * 0.5),
        ph = this.phase + i * 0.5 - cycle;
      if (air.on) {
        // Both paws travel with the body and are gathered under it.
        if (!f.swing) this.swing(f, 1 / air.T, 0.02);
        const s = clamp(air.t / air.T, 0, 1),
          k = catEase(s * 2.6);
        this.rest(i, this.x, this.y, this.yaw, goal);
        f.pos[0] = f.from[0] + (goal[0] - f.from[0]) * k;
        f.pos[1] = f.from[1] + (goal[1] - f.from[1]) * k;
        f.pos[2] = g.height(f.pos[0], f.pos[1]);
        f.lift = air.z + 0.035 * Math.sin(Math.PI * s);
        f.yaw = f.turnFrom + nearAngle(this.yaw - f.turnFrom) * k;
        if (k >= 1) f.turnFrom = this.yaw;
        f.heel = 0.75 * Math.sin(Math.PI * s) ** 2;
        f.q = s;
        continue;
      }
      if (f.swing && f.rate && f.q === 1) f.swing = false;
      if (!f.swing) {
        this.rest(i, this.x, this.y, this.yaw, goal, narrow);
        const off = Math.hypot(f.pos[0] - goal[0], f.pos[1] - goal[1]),
          twist = Math.abs(nearAngle(f.yaw - this.yaw));
        if (moving && ph < sw * 0.55 && f.cycle !== cycle) {
          this.swing(f, freq / sw, lift);
          f.cycle = cycle;
          f.q = Math.min(0.5, ph / sw);
        } else if (!moving && !other.swing && (off > 0.028 || twist > 0.16)) this.swing(f, 1 / 0.3, 0.032);
        else if ((off > 0.3 || twist > 1.1) && (!other.swing || other.q > 0.6)) this.swing(f, 1 / 0.2, 0.06);
      }
      if (f.swing) {
        // Landing is tied to the gait clock, so an extra step taken in a hurry cannot throw the feet out of rhythm.
        if (moving && !f.free[0] && !f.free[1]) {
          if (ph < sw * 0.55) f.cycle = cycle;
          f.rate = f.cycle === cycle && ph < sw ? Math.min(14, ((1 - f.q) * freq) / Math.max(0.03, sw - ph)) : Math.max(f.rate, 7);
        }
        f.q = Math.min(1, f.q + f.rate * dt);
        // Aim where the body will be when this foot is in the middle of its support.
        const T = moving ? (1 - f.q) / f.rate + (0.5 * duty) / freq : 0,
          yaw = this.yaw + clamp(this.w * T, -0.7, 0.7);
        this.rest(i, this.x + this.vx * T, this.y + this.vy * T, yaw, goal, narrow);
        const k = catEase(f.q),
          up = Math.sin(Math.PI * Math.pow(f.q, 0.86));
        f.pos[0] = f.from[0] + (goal[0] - f.from[0]) * k;
        f.pos[1] = f.from[1] + (goal[1] - f.from[1]) * k;
        const ground = g.height(f.pos[0], f.pos[1]),
          far = g.height(goal[0], goal[1]),
          path = f.from[2] + (far - f.from[2]) * k;
        f.pos[2] = ground;
        f.lift = Math.max(0, path - ground) * (1 - f.q ** 6) + f.high * up;
        f.yaw = f.turnFrom + nearAngle(yaw - f.turnFrom) * k;
        f.slope += (this.slope(f.pos[0], f.pos[1], f.yaw) - f.slope) * Math.max(f.q ** 3, 1 - Math.exp(-dt * 12));
        if (f.q >= 1) {
          f.swing = false;
          f.lift = 0;
          f.slope = this.slope(f.pos[0], f.pos[1], f.yaw);
          this.onStep?.(f.pos[0], f.pos[1], f.pos[2], i ? 1 : -1, f.yaw, v);
        }
      }
    }
  }

  // ------------------------------------------------------------ pose
  pose(dt, h) {
    const { sin, cos, exp, abs, hypot, PI } = Math,
      { px, py, pz, hx, hy, hz, tx, ty, tz, nx, ny, nz, L, R, ears, earSpread, brow, frown, shut, jaw } = catCh,
      C = this.C,
      t = this.clock,
      v = this.speed,
      p = this.pivots,
      S = this.local;
    const ease = (k) => 1 - exp(-dt * k);
    this.gait += ((this.going ? clamp(0.35 + v * 1.1, 0, 1) : 0) - this.gait) * ease(9);
    this.flow += (v - this.flow) * ease(9);
    const m = this.gait,
      f = this.flow,
      run = catEase((f - 1.25) / 1.5),
      duty = catGait("duty", f),
      u = this.phase * TAU,
      mid = u + PI * duty,
      ahead = -cos(u); // left foot in front +1, behind -1
    const forward = this.vx * sin(this.yaw) + this.vy * cos(this.yaw);
    const push = dt > 0 ? clamp((forward - (this.was ?? forward)) / dt, -6, 6) : 0;
    this.was = forward;
    this.lean += (push - this.lean) * ease(5);
    this.bank += (this.w * v - this.bank) * ease(8);
    // Landing spring.
    const om = 17,
      steps = Math.max(1, Math.ceil(dt * 120));
    for (let i = 0; i < steps; i++) {
      const q = dt / steps;
      this.dipV += (-om * om * this.dip - 0.62 * 2 * om * this.dipV) * q;
      this.dip += this.dipV * q;
    }
    C.fill(0);
    const breath = sin(t * 2.05),
      shift = sin(t * 0.53) * (1 - m);
    C[px] = -m * (0.02 - 0.012 * run) * cos(mid) + 0.007 * shift;
    C[pz] = m * catGait("bob", f) * cos(2 * mid) - m * catGait("crouch", f) - 0.003 + 0.0016 * breath * (1 - m) + clamp(this.dip, -0.09, 0.04);
    C[hx] = -0.13 * run;
    C[hy] = m * (0.026 + 0.01 * run) * cos(mid) + 0.018 * shift + 0.4 * clamp(this.bank * 0.05, -0.12, 0.12);
    C[hz] = -m * (0.09 + 0.11 * run) * ahead;
    C[tx] = -0.022 * m - 0.11 * run - 0.014 * this.lean + 0.013 * breath * (1 - run) + run * 0.04 * cos(2 * mid);
    C[ty] = -0.8 * C[hy] + clamp(this.bank * 0.05, -0.12, 0.12);
    C[tz] = m * (0.19 + 0.2 * run) * ahead;
    C[nx] = -0.75 * (C[hx] + C[tx]) + 0.02 * sin(t * 1.27) * (1 - m) - 0.035 * run * cos(2 * mid - 0.5);
    C[ny] = 0.035 * sin(t * 0.77) * (1 - run) - 0.5 * (C[hy] + C[ty]);
    C[nz] = -(C[hz] + C[tz]) * 0.9;
    for (let i = 0; i < 2; i++) {
      const at = i ? R : L,
        s = p[14 + i * 4],
        w = p[16 + i * 4],
        a = (i ? 1 : -1) * ahead,
        th = m * (0.42 + 0.1 * run) * a + 0.03 * sin(t * 1.9 + i) * (1 - m),
        o = abs(w[0]) - 0.02 * m,
        z = w[2] - s[2],
        pull = 1 - 0.035 * m;
      // Arms hang and swing in a walk, pump with bent elbows in a run.
      const fwd = (w[1] * cos(th) - z * sin(th)) * pull + 0.018,
        up = s[2] + (z * cos(th) + w[1] * sin(th)) * pull;
      C[at] = o + (0.258 - 0.055 * Math.max(0, a) - o) * run;
      C[at + 1] = fwd + (0.092 + 0.155 * a - fwd) * run;
      C[at + 2] = up + (0.585 + 0.085 * a - up) * run;
      C[at + 3] = 0.42 + 0.25 * run;
      C[at + 4] = -0.95;
      C[at + 5] = 0.12;
      C[at + 7] = 0.09;
      C[at + 8] = -0.1 + 0.05 * sin(t * 1.4 + 2 * i);
    }
    C[ears] = 0.06 * sin(t * 0.9) - 0.45 * run + 0.1 * run * cos(2 * mid);
    // The mood shows in the ears, the brows and the way he holds his head.
    const e = this.moods || (this.moods = { happy: 0, sly: 0, shy: 0 });
    for (const k in e) e[k] += ((this.mood === k ? 1 : 0) - e[k]) * ease(4);
    C[brow] = 0.75 * e.happy + 0.5 * e.shy - 0.15 * e.sly + 0.25 * this.talk;
    C[frown] = 0.55 * e.sly - 0.6 * e.shy;
    C[ears] += 0.25 * e.happy - 0.75 * e.shy;
    C[earSpread] = 0.3 * e.shy;
    C[nx] += -0.13 * e.shy + 0.035 * e.happy - 0.05 * e.sly;
    C[ny] += 0.1 * e.sly * sin(t * 0.8) + 0.07 * e.shy;
    C[tx] -= 0.04 * e.shy;
    // Speech: the jaw follows the sound, the head nods in phrases.
    C[jaw] = this.talk;
    this.chat = (this.chat || 0) + (clamp(this.talk * 2.2, 0, 1) - (this.chat || 0)) * ease(this.talk > 0.05 ? 9 : 2.5);
    C[nx] += this.chat * (0.035 * sin(t * 6.1) + 0.03 * sin(t * 3.7 + 1)) + 0.03 * this.talk;
    C[ny] += this.chat * 0.045 * sin(t * 2.6);
    C[tz] += this.chat * 0.03 * sin(t * 1.9);

    if (this.act) this.act.def.pose(C, this.act.t, this);
    // Whatever changed abruptly (a gesture began, ended or was cut short) is carried over and fades with its own velocity.
    const O = this.out,
      G = this.gapC,
      GV = this.gapV,
      PV = this.pace,
      la = 12.5,
      dec = exp(-la * dt);
    for (let i = 0; i < C.length; i++) {
      if (this.cut) {
        G[i] = O[i] - C[i];
        GV[i] = clamp(PV[i], -3, 3);
      }
      const j = GV[i] + la * G[i];
      G[i] = (G[i] + j * dt) * dec;
      GV[i] = (GV[i] - j * la * dt) * dec;
      if (abs(G[i]) < 1e-6) G[i] = 0;
      const o = C[i] + G[i];
      if (dt > 0) PV[i] = (o - O[i]) / dt;
      O[i] = C[i] = o;
    }
    this.cut = false;

    // Eyes and head. A second-order follower gives the glance a start and a stop.
    let aim = this.gazeAt || this.eyes;
    const act = this.act;
    if (!aim && act && act.at && act.name !== "hit") aim = act.at;
    if (act && (act.name === "cover" || act.name === "dance" || act.name === "gaze" || act.name === "stretch")) aim = null;
    let yawTo = 0,
      tiltTo = 0.02;
    if (!aim && h && !(act && act.def.still && act.own && act.name !== "wave")) {
      const d = this.distanceTo(h),
        a = nearAngle(Math.atan2(h.x - this.x, h.y - this.y) - this.yaw);
      this.glance -= dt;
      if (this.glance < -4 - 3 * sin(t)) this.glance = 2.6 + sin(t * 3);
      const always = this.mode !== "stroll" && (v < 1.4 || d < 3.5);
      if (d < 6.5 && abs(a) < 2.2 && act?.name !== "cover" && act?.name !== "dance" && (always || this.glance > 0 || this.halt > 0))
        aim = [h.x, h.y, h.z ?? this.z + 1.6];
    }
    if (aim) {
      const X = aim[0] - this.x,
        Y = aim[1] - this.y;
      yawTo = nearAngle(Math.atan2(X, Y) - this.yaw);
      if (abs(yawTo) > 2.5) yawTo = 0;
      tiltTo = Math.atan2(aim[2] - this.z - 1.0, Math.max(0.3, hypot(X, Y)));
    } else if (!(act && act.def.still)) {
      yawTo = (0.3 * sin(t * 0.71) + 0.16 * sin(t * 1.63 + 1)) * (1 - 0.7 * run) + clamp(this.w * 0.22, -0.5, 0.5);
      tiltTo = 0.02 + 0.07 * sin(t * 0.47) - 0.05 * m;
    }
    yawTo = clamp(yawTo, -1.22, 1.22);
    tiltTo = clamp(tiltTo, -0.34, 0.72);
    const k = 8.5,
      kd = exp(-k * dt),
      j1 = this.lookV + k * (this.look - yawTo),
      j2 = this.tiltV + k * (this.tilt - tiltTo);
    this.look = yawTo + (this.look - yawTo + j1 * dt) * kd;
    this.lookV = (this.lookV - j1 * k * dt) * kd;
    this.tilt = tiltTo + (this.tilt - tiltTo + j2 * dt) * kd;
    this.tiltV = (this.tiltV - j2 * k * dt) * kd;
    // Eyelids.
    if (this.blinkAt < 0 && t > this.nextBlink) {
      this.blinkAt = t;
      this.nextBlink = t + (this.rand() < 0.16 ? 0.34 : 2.2 + 3.6 * this.rand());
    }
    let lid = 0;
    if (this.blinkAt >= 0) {
      const q = t - this.blinkAt;
      lid = clamp(Math.min(q / 0.06, (0.19 - q) / 0.11), 0, 1);
      if (q > 0.19) this.blinkAt = -1;
    }
    this.blink = clamp(Math.max(lid, C[shut], 0.16 * e.sly), 0, 1);

    // ---- skeleton in his own space
    const { id, rx, ry, rz, joint } = CatMath,
      W = this.root,
      sy = sin(this.yaw),
      cy = cos(this.yaw);
    W[0] = cy;
    W[1] = sy;
    W[3] = this.x;
    W[4] = -sy;
    W[5] = cy;
    W[7] = this.y;
    W[10] = 1;
    W[11] = this.z;
    // Where the ankles are, and how far down the hips have to go to reach them.
    const J = StreetCat.ankles;
    let sink = 0;
    const base = p[0][2] + C[pz] + this.air.z;
    for (let i = 0; i < 2; i++) {
      const foot = this.feet[i],
        a = J[i],
        wx = foot.pos[0] - this.x,
        wy = foot.pos[1] - this.y,
        lx = wx * cy - wy * sy,
        ly = wx * sy + wy * cy,
        lz = foot.pos[2] + foot.lift - this.z,
        back = ly - p[8 + i * 4][1] - foot.free[1];
      // The heel comes up under a trailing leg, the toes under a leading one.
      const contact = back < -0.035 ? 1.05 * catEase((-back - 0.035) / 0.2) : -0.3 * catEase((back - 0.06) / 0.13);
      if (!foot.swing) {
        // The sole passes through flat contact on its way from the heel to the ball, whatever the frame rate.
        const next = foot.heel + (contact - foot.heel) * (dt > 0 ? ease(30) : 1);
        foot.heel = next * foot.heel < 0 ? 0 : next;
      } else if (!this.air.on) {
        const q = foot.q,
          fold = (0.55 + 0.75 * run) * sin(PI * Math.min(1, q * 1.45)) * (q < 0.69 ? 1 : 0) * clamp(foot.high / 0.05, 0.3, 1.4),
          land = -0.2 * m * catHold(q, 0.55, 0.85, 1.2, 1.3);
        foot.heel = foot.heelFrom * (1 - catEase(q * 2.2)) + fold + land;
      }
      const al = foot.heel,
        by = al >= 0 ? 0.075 : -0.055,
        ank = p[8][2],
        cy2 = by - by * cos(al) + ank * sin(al), // ankle after the sole turned about the ball or the heel
        cz2 = by * sin(al) + ank * cos(al);
      const dyaw = foot.yaw - this.yaw,
        sl = foot.slope,
        ay = cy2 * cos(sl) - cz2 * sin(sl),
        az = cy2 * sin(sl) + cz2 * cos(sl);
      a[0] = lx + sin(dyaw) * ay;
      a[1] = ly + cos(dyaw) * ay;
      a[2] = lz + az;
      a[3] = dyaw;
      a[4] = sl - al;
      if (!foot.swing) {
        const hipx = p[6 + i * 4][0] + C[px],
          reach = 0.0795 - (a[0] - hipx) ** 2 - (a[1] - C[py]) ** 2;
        sink = Math.max(sink, base + (p[6][2] - p[0][2]) - a[2] - Math.sqrt(Math.max(0.0016, reach)));
      }
    }
    this.sink += (clamp(sink, 0, 0.1) - this.sink) * ease(sink > this.sink ? 26 : 12);
    id();
    rz(C[hz]);
    ry(C[hy]);
    rx(C[hx]);
    CatMath.put(S, 0, p[0], [p[0][0] + C[px], p[0][1] + C[py], base - this.sink]);
    // Part of a long glance comes from the shoulders.
    id();
    rz(C[tz] - 0.2 * this.look * (1 - run));
    ry(C[ty]);
    rx(C[tx] + 0.16 * Math.max(0, this.tilt));
    joint(S, 1, 0, p[1]);
    id();
    rz(C[nz] - 0.8 * this.look);
    rx(C[nx] + 0.86 * this.tilt);
    ry(C[ny]);
    joint(S, 2, 1, p[2]);
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        flick = Math.max(0, sin(t * 2.52 + PI * i + 0.6 * sin(t * 0.7))) ** 31,
        back = Math.max(0, -C[ears]);
      id();
      ry(s * (0.5 * back + 0.35 * C[earSpread] + 0.14 * flick - 0.06 * Math.max(0, C[ears])));
      rx(0.62 * back - 0.16 * Math.max(0, C[ears]) - 0.13 * flick);
      joint(S, 3 + i, 2, p[3 + i]);
      id();
      ry(s * 0.3 * C[frown]);
      joint(S, 22 + i, 2, p[22 + i]);
      const lift = 0.0125 * C[brow] - 0.004 * C[frown];
      S[22 * 12 + i * 12 + 3] += S[26] * lift;
      S[22 * 12 + i * 12 + 7] += S[30] * lift;
      S[22 * 12 + i * 12 + 11] += S[34] * lift;
    }
    id();
    rx(-(this.source.mouth?.jaw ?? 0.12) * clamp(C[jaw], 0, 1.1));
    joint(S, 5, 2, p[5]);
    this.mouth = clamp(C[jaw], 0, 1);
    this.legs(S);
    this.arms(S, C);
    // ---- world
    const M = this.rig;
    for (let i = 0; i < 288; i += 12)
      for (let c = 0; c < 4; c++) {
        const a = S[i + c],
          b = S[i + 4 + c];
        M[i + c] = cy * a + sy * b + (c === 3 ? this.x : 0);
        M[i + 4 + c] = cy * b - sy * a + (c === 3 ? this.y : 0);
        M[i + 8 + c] = S[i + 8 + c] + (c === 3 ? this.z : 0);
      }
    CatMath.point(M, 2, StreetCat.skull, this.head);
    CatMath.point(M, 21, StreetCat.palm, this.hand);
    const q = this.shadow;
    q[0] = this.x;
    q[1] = this.y;
    q[2] = sy;
    q[3] = cy;
    this.feet.forEach((foot, i) => {
      q[4 + i * 4] = foot.pos[0];
      q[5 + i * 4] = foot.pos[1];
      q[6 + i * 4] = foot.lift;
    });
  }
  legs(S) {
    const { id, rx, rz, put, point, unit, frame, between } = CatMath,
      p = this.pivots,
      { hip: A, knee: B, d, e, F } = StreetCat.limb;
    for (let i = 0; i < 2; i++) {
      const j = 6 + i * 4,
        a = StreetCat.ankles[i],
        foot = this.feet[i],
        [up, low] = this.legRest[i],
        most = (up.l + low.l) * 0.997;
      point(S, 0, p[j], A);
      for (let k = 0; k < 3; k++) d[k] = a[k] - A[k];
      let l = Math.hypot(d[0], d[1], d[2]);
      if (l > most) {
        // A lifted foot is pulled in. A planted one never moves, the thigh gives a little under the hoodie instead.
        const k = (l - most) / l;
        for (let c = 0; c < 3; c++) foot.swing ? (a[c] -= d[c] * k) : (A[c] += d[c] * k);
        l = most;
      }
      for (let k = 0; k < 3; k++) d[k] = a[k] - A[k];
      l = Math.max(0.03, unit(d));
      const along = (l * l + up.l ** 2 - low.l ** 2) / (2 * l),
        side = Math.sqrt(Math.max(0, up.l ** 2 - along ** 2)),
        // Knees point between the hips and the foot.
        tw = (nearAngle(a[3]) * 0.5) || 0;
      e[0] = Math.sin(tw);
      e[1] = Math.cos(tw);
      e[2] = 0.12;
      const k = e[0] * d[0] + e[1] * d[1] + e[2] * d[2];
      for (let c = 0; c < 3; c++) e[c] -= k * d[c];
      unit(e);
      for (let c = 0; c < 3; c++) B[c] = A[c] + d[c] * along + e[c] * side;
      const hinge = StreetCat.axis;
      hinge[0] = Math.cos(tw);
      hinge[1] = -Math.sin(tw);
      hinge[2] = 0;
      for (let c = 0; c < 3; c++) e[c] = (B[c] - A[c]) / up.l;
      frame(F, e, hinge);
      between(up, F);
      put(S, j, p[j], A);
      for (let c = 0; c < 3; c++) e[c] = a[c] - B[c];
      unit(e);
      frame(F, e, hinge);
      between(low, F);
      put(S, j + 1, p[j + 1], B);
      id();
      rz(-a[3]);
      rx(a[4]);
      put(S, j + 2, p[j + 2], a);
      put(S, j + 3, p[j + 2], a);
    }
  }
  arms(S, C) {
    const { id, rx, ry, rz, put, chain, joint, unit, frame, between } = CatMath,
      p = this.pivots,
      { hip: A, knee: B, wrist: W, d, e, F } = StreetCat.limb,
      n = StreetCat.axis;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        c = i ? catCh.R : catCh.L,
        j = 14 + i * 4,
        [up, low] = this.armRest[i],
        most = (up.l + low.l) * 0.984;
      W[0] = s * C[c];
      W[1] = C[c + 1];
      W[2] = C[c + 2];
      for (let k = 0; k < 3; k++) {
        A[k] = p[j][k];
        d[k] = W[k] - A[k];
      }
      let l = Math.max(0.001, unit(d));
      if (l > most) {
        // The shoulder follows a long reach, the paw stops where the arm ends.
        const give = Math.min(0.07, l - most);
        for (let k = 0; k < 3; k++) A[k] += d[k] * give;
        l = most;
      }
      l = Math.max(l, 0.075);
      for (let k = 0; k < 3; k++) W[k] = A[k] + d[k] * l;
      const along = (l * l + up.l ** 2 - low.l ** 2) / (2 * l),
        side = Math.sqrt(Math.max(1e-6, up.l ** 2 - along ** 2));
      e[0] = s * C[c + 3];
      e[1] = C[c + 4];
      e[2] = C[c + 5];
      const k = e[0] * d[0] + e[1] * d[1] + e[2] * d[2];
      for (let q = 0; q < 3; q++) e[q] -= k * d[q];
      unit(e);
      for (let q = 0; q < 3; q++) B[q] = A[q] + d[q] * along + e[q] * side;
      // Hinge of the elbow, the same for both bones: no twist can appear between them.
      n[0] = d[1] * e[2] - d[2] * e[1];
      n[1] = d[2] * e[0] - d[0] * e[2];
      n[2] = d[0] * e[1] - d[1] * e[0];
      n[0] = -n[0];
      n[1] = -n[1];
      n[2] = -n[2];
      for (let q = 0; q < 3; q++) e[q] = (B[q] - A[q]) / up.l;
      frame(F, e, n);
      between(up, F);
      put(S, j, p[j], A);
      chain(S, j, 1);
      for (let q = 0; q < 3; q++) e[q] = W[q] - B[q];
      unit(e);
      frame(F, e, n);
      between(low, F);
      put(S, j + 1, p[j + 1], B);
      chain(S, j + 1, 1);
      id();
      rz(s * C[c + 6]);
      ry(s * C[c + 7]);
      rx(C[c + 8]);
      joint(S, j + 2, j + 1, p[j + 2]);
      for (let q = 0; q < 12; q++) S[(j + 3) * 12 + q] = S[(j + 2) * 12 + q];
    }
  }

  // ------------------------------------------------------------ tail
  // Eight directions in world space on damped springs. Each link aims at the shape of the current mood
  // carried along by the link before it, so a push at the root travels to the tip.
  tailBase(out) {
    const S = this.local,
      W = this.root;
    for (let c = 0; c < 4; c++) {
      out[c] = W[0] * S[c] + W[1] * S[4 + c] + (c === 3 ? W[3] : 0);
      out[4 + c] = W[4] * S[c] + W[5] * S[4 + c] + (c === 3 ? W[7] : 0);
      out[8 + c] = S[8 + c] + (c === 3 ? W[11] : 0);
    }
  }
  tailShape(dt) {
    const T = this.tail,
      act = this.act,
      v = this.flow,
      e = 1 - Math.exp(-dt * (act ? 5.5 : 3.2));
    let name = act ? act.def.tail : v > 1.9 ? "run" : v > 0.25 ? "walk" : "calm";
    if (!act && this.mood !== "calm" && CAT_TAILS[this.mood] && v < 1.9) name = this.mood;
    // Near a friend the tail goes up by itself.
    if (name === "walk" && this.near2 < 4 && this.mode !== "stroll") name = "proud";
    const goal = CAT_TAILS[name];
    for (let i = 0; i < 8; i++) T.bend[i] += (goal[i] - T.bend[i]) * e;
    let sway = 0.17,
      rate = 1.5;
    if (act?.name === "dance") ((sway = 0.62), (rate = (CAT_BPM / 60) * Math.PI));
    else if (act?.name === "pet") ((sway = 0.2), (rate = 2.6));
    else if (name === "happy" || name === "proud") ((sway = 0.24), (rate = 3.1));
    else if (this.mood === "sly") ((sway = 0.34), (rate = 2.6));
    else if (this.mood === "shy") sway = 0.06;
    else if (v > 1.9) sway = 0.1;
    else if (v > 0.25) ((sway = 0.15), (rate = 0));
    T.sway += (sway - T.sway) * e;
    T.rate += (rate - T.rate) * e;
    // Over a bank behind him the tail is carried higher.
    const back = Math.max(
      this.level.height(this.x - Math.sin(this.yaw) * 0.34, this.y - Math.cos(this.yaw) * 0.34),
      this.level.height(this.x - Math.sin(this.yaw) * 0.5, this.y - Math.cos(this.yaw) * 0.5),
    );
    T.rise += (clamp((back - this.z - 0.04) * 2.6, 0, 1) - T.rise) * (1 - Math.exp(-dt * 9));
    // While walking the tail answers the steps, otherwise it has its own slow clock.
    T.phase += (T.rate + (this.going ? this.freq * TAU * clamp(1 - T.rate / 1.5, 0, 1) : 0)) * dt;
    if (act?.name === "dance") T.phase += nearAngle(this.beat * Math.PI - T.phase) * Math.min(1, dt * 4);
  }
  // Wanted direction of link i in the space of the pelvis.
  tailWant(i, out) {
    const T = this.tail,
      a = T.bend[i] * DEG + T.rise * (1 - i * 0.09),
      q = (i + 0.6) / 8,
      s = T.sway * (0.35 + 1.25 * q) * Math.sin(T.phase - i * 0.62),
      tip = this.mood === "sly" && i > 4 ? 0.35 * Math.sin(this.clock * 5.3) * (i - 4) * 0.33 : 0;
    // The swing happens across the link itself, so a raised tail sways sideways too.
    const l = s + tip,
      c = Math.cos(l);
    out[0] = Math.sin(l);
    out[1] = -Math.cos(a) * c;
    out[2] = Math.sin(a) * c;
    return out;
  }
  settleTail() {
    const T = this.tail,
      B = T.base,
      { want: g, d } = StreetCat.limb;
    this.tailBase(B);
    T.last.set(B);
    T.V.fill(0);
    T.A.fill(0);
    T.speed.fill(0);
    for (let i = 0; i < 8; i++) {
      this.tailWant(i, g);
      for (let r = 0; r < 3; r++) d[r] = B[r * 4] * g[0] + B[r * 4 + 1] * g[1] + B[r * 4 + 2] * g[2];
      CatMath.unit(d);
      for (let r = 0; r < 3; r++) T.D[i * 3 + r] = d[r];
    }
    T.live = true;
    this.tailSpace();
    this.tailLay(1);
    this.tailRig();
  }
  // Inverse of the hoodie and the leg segments, once per frame, for the collisions.
  tailSpace() {
    const { knees } = StreetCat,
      M = this.rig,
      p = this.pivots;
    for (let i = 0; i < 2; i++) {
      const j = 6 + i * 4;
      CatMath.point(M, j, p[j], knees[i * 4]);
      CatMath.point(M, j, p[j + 1], knees[i * 4 + 1]);
      CatMath.point(M, j + 2, p[j + 2], knees[i * 4 + 2]);
      StreetCat.heel[0] = p[j + 2][0];
      StreetCat.heel[1] = p[j + 2][1] - 0.04;
      StreetCat.heel[2] = 0.045;
      CatMath.point(M, j + 2, StreetCat.heel, knees[i * 4 + 3]);
    }
  }
  tailLay(h) {
    const T = this.tail,
      { P, D, V } = T,
      B = T.now || T.base,
      M = this.rig,
      p = this.pivots[24],
      n = StreetCat.limb.d,
      knees = StreetCat.knees;
    for (let r = 0; r < 3; r++) P[r] = B[r * 4] * p[0] + B[r * 4 + 1] * p[1] + B[r * 4 + 2] * p[2] + B[r * 4 + 3];
    for (let i = 0; i < 8; i++) {
      const a = i * 3,
        L = this.links[i],
        r0 = L.r;
      let hit = false;
      n[0] = P[a] + D[a] * L.l;
      n[1] = P[a + 1] + D[a + 1] * L.l;
      n[2] = P[a + 2] + D[a + 2] * L.l;
      for (let pass = 0; pass < 4; pass++) {
        let moved = false;
        // Snow.
        if (n[2] - this.z < 0.42) {
          const g = this.level.height(n[0], n[1]) + r0 + 0.012;
          if (n[2] < g) {
            n[2] = g;
            moved = true;
          }
        }
        // Hoodie and hips: an ellipse around the spine that leans together with the torso, wider at the hood.
        const k = n[2] - M[11] > 0.45 ? 12 : 0,
          x = n[0] - M[k + 3],
          y = n[1] - M[k + 7],
          z = n[2] - M[k + 11],
          X = M[k] * x + M[k + 4] * y + M[k + 8] * z,
          Y = M[k + 1] * x + M[k + 5] * y + M[k + 9] * z,
          Zz = M[k + 2] * x + M[k + 6] * y + M[k + 10] * z;
        if (Zz > 0.24 && Zz < 0.92) {
          const gap = i ? r0 + 0.012 : r0 * 0.35,
            rx = 0.182 + gap,
            ry = 0.152 + 0.055 * Math.exp(-(((Zz - 0.7) / 0.13) ** 2)) + gap,
            q = Math.hypot(X / rx, Y / ry);
          if (q < 1 && q > 1e-6) {
            // Slides out backwards rather than around the side.
            const wide = Math.sqrt(Math.max(0, 1 - (X / rx) ** 2)),
              Y1 = Y > -0.02 ? Y / q : -ry * wide,
              X1 = Y > -0.02 ? X / q : X,
              ex = X1 - X,
              ey = Y1 - Y;
            n[0] += M[k] * ex + M[k + 1] * ey;
            n[1] += M[k + 4] * ex + M[k + 5] * ey;
            n[2] += M[k + 8] * ex + M[k + 9] * ey;
            moved = true;
          }
        }
        // Thighs, shins and heels.
        if (i && n[2] - this.z < 0.5)
          for (let s = 0; s < 8; s++) {
            if ((s & 3) === 3) continue;
            const A = knees[s],
              E = knees[s + 1],
              rr = [0.09, 0.076, 0.05][s & 3] + r0 + 0.008,
              ux = E[0] - A[0],
              uy = E[1] - A[1],
              uz = E[2] - A[2],
              t = clamp(((n[0] - A[0]) * ux + (n[1] - A[1]) * uy + (n[2] - A[2]) * uz) / (ux * ux + uy * uy + uz * uz || 1), 0, 1);
            let ex = n[0] - A[0] - t * ux,
              ey = n[1] - A[1] - t * uy,
              ez = n[2] - A[2] - t * uz;
            const l = Math.hypot(ex, ey, ez);
            if (l < rr && l > 1e-6) {
              const f = (rr - l) / l;
              n[0] += ex * f;
              n[1] += ey * f;
              n[2] += ez * f;
              moved = true;
            }
          }
        if (!moved) break;
        hit = true;
        // Back to the exact length of the link.
        const ex = n[0] - P[a],
          ey = n[1] - P[a + 1],
          ez = n[2] - P[a + 2],
          l = Math.hypot(ex, ey, ez) || 1;
        n[0] = P[a] + (ex / l) * L.l;
        n[1] = P[a + 1] + (ey / l) * L.l;
        n[2] = P[a + 2] + (ez / l) * L.l;
      }
      // Above the snow in any case, whatever the last correction was. The joint before this one already is,
      // so raising the link towards the vertical always ends in the clear, even against a steep drift.
      for (let k = 0; k < 6; k++) {
        const floor = this.level.height(n[0], n[1]) + r0 * 0.8 - P[a + 2];
        if (n[2] - P[a + 2] >= floor - 1e-6) break;
        hit = true;
        const ex = n[0] - P[a],
          ey = n[1] - P[a + 1],
          up = L.l * (k > 4 ? 0.9999 : Math.min(0.995, Math.max(floor / L.l, (n[2] - P[a + 2]) / L.l + 0.12 * k))),
          q = Math.sqrt(Math.max(0, L.l * L.l - up * up)) / (Math.hypot(ex, ey) || 1);
        n[0] = P[a] + ex * q;
        n[1] = P[a + 1] + ey * q;
        n[2] = P[a + 2] + up;
      }
      if (hit)
        for (let r = 0; r < 3; r++) {
          const now = (n[r] - P[a + r]) / L.l;
          V[a + r] = clamp((V[a + r] + (now - D[a + r]) / h) * 0.6, -30, 30);
          D[a + r] = now;
        }
      P[a + 3] = n[0];
      P[a + 4] = n[1];
      P[a + 5] = n[2];
    }
  }
  tailStep(dt, sky) {
    const T = this.tail,
      { D, V, A, last, base: B, speed } = T,
      { want: g, d, e: ideal, F: R } = StreetCat.limb;
    last.set(B);
    this.tailBase(B);
    const jump = Math.hypot(B[3] - last[3], B[7] - last[7]);
    if (!T.live || jump > 1.2 + 6 * dt) return this.settleTail();
    this.tailShape(dt);
    this.tailSpace();
    // Inertia: acceleration of the root, softened so that it does not depend on the frame rate.
    for (let r = 0; r < 3; r++) {
      const s = (B[r * 4 + 3] - last[r * 4 + 3]) / dt,
        a = clamp((s - speed[r]) / dt, -22, 22);
      A[r] += (a - A[r]) * (1 - Math.exp(-dt * 16));
      speed[r] = s;
    }
    const wx = (sky?.vel?.[0] || 0) * 0.55 - speed[0],
      wy = (sky?.vel?.[1] || 0) * 0.55 - speed[1],
      gust = (sky?.gust || 0) * (0.4 + 0.3 * Math.sin(this.clock * 7.3 + this.x)),
      steps = Math.max(1, Math.ceil(dt * 120 - 1e-6)),
      h = dt / steps,
      now = (T.now = StreetCat.now);
    for (let step = 1; step <= steps; step++) {
      const q = step / steps;
      for (let k = 0; k < 12; k++) now[k] = last[k] + (B[k] - last[k]) * q;
      R.fill(0);
      R[0] = R[4] = R[8] = 1;
      for (let i = 0; i < 8; i++) {
        const a = i * 3;
        this.tailWant(i, g);
        for (let r = 0; r < 3; r++) ideal[r] = now[r * 4] * g[0] + now[r * 4 + 1] * g[1] + now[r * 4 + 2] * g[2];
        CatMath.unit(ideal);
        // Carry the bend of the previous link over, partly.
        for (let r = 0; r < 3; r++) d[r] = R[r * 3] * ideal[0] + R[r * 3 + 1] * ideal[1] + R[r * 3 + 2] * ideal[2];
        for (let r = 0; r < 3; r++) d[r] = ideal[r] + 0.62 * (d[r] - ideal[r]);
        CatMath.unit(d);
        const om = 19 - 1.35 * i,
          k = om * om,
          c = 2 * 0.52 * om,
          free = 0.35 + 0.12 * i;
        let ax = k * (d[0] - D[a]) - c * V[a] - A[0] * free * 1.5 + (wx + gust * wx) * free * 1.7,
          ay = k * (d[1] - D[a + 1]) - c * V[a + 1] - A[1] * free * 1.5 + (wy + gust * wy) * free * 1.7,
          az = k * (d[2] - D[a + 2]) - c * V[a + 2] - A[2] * free * 1.1;
        V[a] += ax * h;
        V[a + 1] += ay * h;
        V[a + 2] += az * h;
        const along = V[a] * D[a] + V[a + 1] * D[a + 1] + V[a + 2] * D[a + 2],
          fast = Math.min(1, 26 / (Math.hypot(V[a], V[a + 1], V[a + 2]) || 1));
        for (let r = 0; r < 3; r++) V[a + r] = (V[a + r] - along * D[a + r]) * fast;
        for (let r = 0; r < 3; r++) g[r] = D[a + r] + V[a + r] * h;
        CatMath.unit(g);
        for (let r = 0; r < 3; r++) D[a + r] = g[r];
        StreetCat.arc(ideal, g, R);
      }
      this.tailLay(h);
    }
    T.now = null;
    this.tailRig();
  }
  // Rotation by the shortest arc from a to b.
  static arc(a, b, R) {
    const x = a[1] * b[2] - a[2] * b[1],
      y = a[2] * b[0] - a[0] * b[2],
      z = a[0] * b[1] - a[1] * b[0],
      c = Math.max(-0.999, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]),
      k = 1 / (1 + c);
    R[0] = c + k * x * x;
    R[1] = k * x * y - z;
    R[2] = k * x * z + y;
    R[3] = k * x * y + z;
    R[4] = c + k * y * y;
    R[5] = k * y * z - x;
    R[6] = k * x * z - y;
    R[7] = k * y * z + x;
    R[8] = c + k * z * z;
  }
  tailRig() {
    const { P, D, base: B } = this.tail,
      M = this.rig,
      { e: a, d: b, F: R } = StreetCat.limb,
      K = StreetCat.carry;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) K[r * 3 + c] = B[r * 4 + c];
    for (let i = 0; i < 8; i++) {
      const j = (24 + i) * 12,
        p = this.pivots[24 + i],
        u = this.links[i].rest;
      for (let r = 0; r < 3; r++) {
        a[r] = K[r * 3] * u[0] + K[r * 3 + 1] * u[1] + K[r * 3 + 2] * u[2];
        b[r] = D[i * 3 + r];
      }
      CatMath.unit(a);
      StreetCat.arc(a, b, R);
      for (let c = 0; c < 3; c++) {
        const x = K[c],
          y = K[3 + c],
          z = K[6 + c];
        for (let r = 0; r < 3; r++) K[r * 3 + c] = R[r * 3] * x + R[r * 3 + 1] * y + R[r * 3 + 2] * z;
      }
      for (let r = 0; r < 3; r++) {
        M[j + r * 4] = K[r * 3];
        M[j + r * 4 + 1] = K[r * 3 + 1];
        M[j + r * 4 + 2] = K[r * 3 + 2];
        M[j + r * 4 + 3] = P[i * 3 + r] - K[r * 3] * p[0] - K[r * 3 + 1] * p[1] - K[r * 3 + 2] * p[2];
      }
    }
  }

  // ------------------------------------------------------------ light and frame
  /* Pass a function (x,y)->[r,g,b] once and he keeps sampling it. Without one the street lamps,
     the shop windows and the tree are estimated from the plan. */
  updateLight(sample) {
    if (sample) this.sample = sample;
    const get = this.sample || ((x, y) => this.glow(x, y)),
      r = 1.3,
      c = get(this.x, this.y),
      l = (a) => 0.35 * a[0] + 0.5 * a[1] + 0.15 * a[2];
    const [cr, cg, cb] = c,
      gx = l(get(this.x + r, this.y)) - l(get(this.x - r, this.y)),
      gy = l(get(this.x, this.y + r)) - l(get(this.x, this.y - r)),
      k = 1.9 / (0.25 + l([cr, cg, cb])),
      n = Math.hypot(gx * k, gy * k, 0.95);
    this.lightTo = [Math.min(1.4, cr), Math.min(1.4, cg), Math.min(1.4, cb), (gx * k) / n, (gy * k) / n, 0.95 / n];
    if (!sample && !this.lit) this.shine(1);
    this.lit = true;
  }
  shine(q) {
    const a = this.lightTo;
    for (let i = 0; i < 3; i++) {
      this.light[i] += (a[i] - this.light[i]) * q;
      this.key[i] += (a[3 + i] - this.key[i]) * q;
    }
    CatMath.unit(this.key);
  }
  glow(x, y) {
    const o = [0.3, 0.315, 0.35];
    for (const [u, v, r, g, b, s] of StreetCat.lamps) {
      const k = 1 / (1 + ((x - u) ** 2 + (y - v) ** 2) / s);
      o[0] += r * k;
      o[1] += g * k;
      o[2] += b * k;
    }
    for (const [u, v] of this.lamps) {
      const k = 0.62 / (1 + ((x - u) ** 2 + (y - v) ** 2) / 5);
      o[0] += k;
      o[1] += 0.92 * k;
      o[2] += 0.8 * k;
    }
    return o;
  }
  // Once per frame, before either eye is drawn.
  update(dt, h, sky) {
    if (!this.enabled || !(dt > 0) || sky?.hold) return;
    dt = Math.min(dt, 0.25);
    this.clock += dt;
    if (h) {
      const [x, y] = this.heroAt || [h.x, h.y],
        vx = (h.x - x) / dt,
        vy = (h.y - y) / dt,
        // A jump on the map is not a run.
        q = Math.hypot(vx, vy) > 9 ? 0 : 1 - Math.exp(-dt * 7);
      this.hvx += (vx - this.hvx) * q;
      this.hvy += (vy - this.hvy) * q;
      if (this.heroAt) ((this.heroAt[0] = h.x), (this.heroAt[1] = h.y));
      else this.note(h);
    }
    this.think(dt, h);
    const act = this.act;
    let thrown = false;
    if (act) {
      act.t += dt;
      if (act.name === "dance") {
        this.beat += (dt * CAT_BPM) / 60;
        act.def.step(this, act.last, this.beat);
        act.last = this.beat;
      } else if (act.def.step) act.def.step(this, act.t - dt, act.t);
      thrown = act.def.release && act.t >= act.def.release && act.t - dt < act.def.release;
      if (!act.def.loop && act.t >= act.def.length) {
        this.act = null;
        this.cut = true;
      }
    }
    for (let i = 0, n = Math.ceil(dt * 60 - 1e-6); i < n; i++) this.move(dt / n, h);
    this.pose(dt, h);
    this.tailStep(dt, sky);
    if (thrown) this.onRelease?.(this.hand[0], this.hand[1], this.hand[2], this.yaw);
    this.lightAt -= dt;
    if (this.lightAt <= 0) {
      this.lightAt = 0.09;
      this.updateLight();
    }
    this.shine(1 - Math.exp(-dt * 7));
  }
}
// Scratch space shared by every frame, nothing below is state.
Object.assign(StreetCat, {
  spot: [0, 0],
  ankles: [new Float64Array(5), new Float64Array(5)],
  limb: Object.fromEntries(["hip", "knee", "wrist", "want", "d", "e"].map((k) => [k, new Float64Array(3)]).concat([["F", new Float64Array(9)]])),
  axis: new Float64Array(3),
  heel: new Float64Array(3),
  knees: Array.from({ length: 8 }, () => new Float64Array(3)),
  now: new Float64Array(12),
  carry: new Float64Array(9),
  skull: [0, 0.02, 1.0],
  palm: [0.262, 0.035, 0.345],
  // Shop windows and the tree: x, y, colour, squared reach.
  lamps: [
    [0.66, -0.77, 0.95, 0.56, 0.24, 9],
    [-8.7, 3.5, 0.18, 0.55, 0.42, 5],
    [-8.7, 9.5, 0.2, 0.45, 0.36, 5],
    [-8.7, 16.4, 0.6, 0.24, 0.32, 5],
    [-8.7, 24.8, 0.55, 0.42, 0.24, 5],
    [-8.7, 31.2, 0.4, 0.45, 0.58, 5],
    [-8.7, 37.4, 0.2, 0.55, 0.42, 5],
    [-8.7, 43.7, 0.55, 0.32, 0.5, 5],
    [8.7, 3.6, 0.62, 0.5, 0.32, 6],
    [8.7, 10.5, 0.55, 0.46, 0.36, 5],
    [8.7, 18, 0.6, 0.42, 0.28, 5],
    [8.7, 26, 0.6, 0.47, 0.3, 5],
    [8.7, 32.4, 0.6, 0.46, 0.27, 5],
    [8.7, 45, 0.62, 0.46, 0.32, 5],
  ],
});
