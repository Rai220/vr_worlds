/* The fallback draws the exact same spatial batches into a normal 2D canvas.
 * It uses no GPU operations and does not require changing Chrome preferences. */
class StreetCPU {
  constructor(canvas) {
    this.canvas = canvas;
    this.cpu = true;
    this.ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
    if (!this.ctx) throw Error("Не удалось создать Canvas 2D");
    this.center = [0, 0];
    this.prints = [];
    this.fxScale = 0.79;
    this.mobile = innerWidth < 780;
    this.large = this.mobile ? 2048 : 3072;
    this.ms = null;
    this.cache = null;
    this.frames = 0;
    this.cat = this.fx = null;
    this.spots = Array.from({ length: 8 }, () => [0, 0, 0]);
    this.spot = 0;
  }
  reserve(len) {
    const adr = this.end;
    this.end += (len + 15) & ~15;
    const m = this.c.memory,
      remaining = this.end - m.buffer.byteLength;
    if (remaining > 0) m.grow(Math.ceil(remaining / 65536));
    return adr;
  }
  push(arr) {
    const off = this.reserve(arr.byteLength);
    new Uint8Array(this.c.memory.buffer, off, arr.byteLength).set(
      new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength),
    );
    return off;
  }
  async init(pack, progress) {
    const module = await WebAssembly.instantiate(keyBytes(pack.software));
    this.c = module.instance.exports;
    this.end = this.c.__heap_base.value;
    progress(0.15);
    const scene = await unpack(pack.mesh);
    this.info = scene;
    const C = this.c,
      ctx = document.createElement("canvas"),
      p = ctx.getContext("2d", { willReadFrequently: true });
    async function read(name, w, h) {
      const im = await loadImage(pack[name]);
      ctx.width = w;
      ctx.height = h;
      p.drawImage(im, 0, 0, w, h);
      return p.getImageData(0, 0, w, h).data;
    }
    const raw = await read("display", 2304, 48),
      lut = new Uint8Array(8192 + 1024),
      linear = new Float32Array(lut.buffer, 0, 256);
    for (let i = 0; i < 256; i++) {
      const n = i / 255;
      linear[i] = n <= 0.04045 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
    }
    for (let i = 0; i < 8192; i++) {
      const x = Math.log2(1 + i / 32) * 4.7,
        j = Math.floor(x),
        d = x - j;
      const tone = (k) => raw[((47 - k) * 2304 + k * 49) * 4 + 1];
      lut[1024 + i] = Math.round(tone(j) * (1 - d) + tone(j + 1) * d);
    }
    detailLevels(scene);
    const count = scene.materials.byteLength / 48;
    this.nLed = scene.led.byteLength / 20;
    this.nBalls = scene.balls.byteLength / 24;
    this.nGlints = scene.glints.byteLength / 32;
    const streams = ["vertices", "indices", "materials", "fieldBytes", "stems", "balls", "led", "glints"].map(
      (a) => {
        const off = this.push(scene[a]);
        if (a !== "fieldBytes") delete scene[a];
        return off;
      },
    );
    C.bindData(...streams, count, this.push(lut));
    progress(0.38);
    const upload = (n, w, h, data, levels = 1) => {
      let offset = this.reserve(w * h * 4);
      if (data) new Uint8Array(C.memory.buffer, offset, w * h * 4).set(data);
      C.texture(n, 0, offset, w, h);
      if (n === 2) C.bakeGround();
      for (let i = 1; i < levels; i++) {
        w >>= 1;
        h >>= 1;
        offset = this.reserve(w * h * 4);
        C.texture(n, i, offset, w, h);
      }
    };
    const k = this.large;
    upload(0, k, k, await read("shops", k, k), 6);
    progress(0.51);
    upload(1, k, k, await read("facades", k, k), 6);
    progress(0.68);
    upload(3, 1536, 2304, await read("lamps", 1536, 2304));
    upload(4, 1728, 1152, await read("snowdetail", 1728, 1152));
    upload(2, k, k * 1.5, null, 6);
    const r = rng32(68481),
      noise = new Uint8Array(256 * 256 * 4);
    const noiseData = [4, 8, 16, 32, 64, 128, 256].map((n) =>
      Float32Array.from({ length: n * n }, () => r() - 0.5),
    );
    for (let x = 0; x < 256; x++)
      for (let y = 0; y < 256; y++) {
        let l = 0.5;
        noiseData.forEach((p, j) => {
          const n = 4 << j,
            px = (x * n) / 256,
            py = (y * n) / 256,
            a = px | 0,
            b = py | 0,
            s = px - a,
            v = py - b;
          const f = (i, k) => p[(i % n) + n * (k % n)];
          l +=
            ((f(a, b) * (1 - s) + s * f(a + 1, b)) * (1 - v) +
              (f(a, b + 1) * (1 - s) + s * f(a + 1, b + 1)) * v) *
            0.47 *
            Math.pow(0.61, j);
        });
        noise[(y * 256 + x) * 4] = Math.round(clamp(l, 0, 1) * 255);
      }
    upload(5, 256, 256, noise);
    this.carAddresses = {};
    for (const [type, list] of Object.entries(scene.cars))
      this.carAddresses[type] = this.push(new Float32Array(list.flat()));
    this.pos = this.reserve(80);
    this.motionCar = this.reserve(52);
    this.carData = new Float32Array(13);
    this.canvasStart = this.end;
    ctx.width = ctx.height = 1;
    progress(0.95);
    return this;
  }
  resize(width, height, output = "mono") {
    const maxPixels = this.fxScale < 0.71 ? 315000 : this.mobile ? 481000 : 795000;
    const views = output === "split" ? 2 : 1;
    const k = Math.min(1, Math.sqrt(maxPixels / (width * height * views)));
    width = Math.floor(width * k);
    height = Math.floor(height * k);
    if (this.w === width && this.h === height && this.canvas.width === width * views) return;
    this.w = width;
    this.canvas.width = views * width;
    this.h = this.canvas.height = height;
    this.layout();
  }
  // Frame buffers live after the scene data, so they move when the cat arrives.
  layout() {
    const { w: width, h: height } = this;
    this.cache = null;
    const len = width * height * 4;
    this.end = this.canvasStart;
    const p = this.reserve(len),
      d = this.reserve(len),
      c = this.reserve(len),
      z = this.reserve(len);
    this.c.output(p, d, c, z, width, height, 1);
    this.rgb = new ImageData(new Uint8ClampedArray(this.c.memory.buffer, p, len), width, height);
    this.vars = new Float32Array(this.c.memory.buffer, this.pos, 20);
    this.motion = new Float32Array(this.c.memory.buffer, this.motionCar, 13);
    if (this.adopted) {
      this.rig = new Float32Array(this.c.memory.buffer, this.rigAt, this.adopted.pivots.length * 12);
      this.pose = new Float32Array(this.c.memory.buffer, this.poseAt, 61);
      this.bulk = this.pose.subarray(33);
    }
  }
  // The far level of the mesh is enough here. It keeps its own vertices, the rest is not copied.
  adopt(source) {
    const { first, count } = source.lods[2],
      index = source.indices.slice(first, first + count);
    let a = Infinity,
      b = 0;
    for (const i of index) {
      if (i < a) a = i;
      if (i > b) b = i;
    }
    for (let i = 0; i < count; i++) index[i] -= a;
    const n = b - a + 1,
      mesh = source.vertices.slice(a * 16, (b + 1) * 16),
      place = new Int16Array(mesh.buffer);
    // Here this level is seen from close by. The upper edge of the hem goes under the hoodie.
    for (let i = 0; i < n; i++) {
      const z = place[i * 8 + 2] / 16384;
      if (mesh[i * 16 + 6] !== 5 || mesh[i * 16 + 11] || mesh[i * 16 + 15] || z < 0.405 || z > 0.421) continue;
      place[i * 8] *= 0.955;
      place[i * 8 + 1] *= 0.955;
    }
    this.end = this.canvasStart;
    const points = this.push(mesh),
      links = this.push(index);
    this.c.catMesh(points, links, this.reserve(n * 32), n, count);
    this.rigAt = this.reserve(source.pivots.length * 48);
    this.poseAt = this.reserve(256);
    const m = source.mouth || { z: 0.9165, curve: 3.3777, slope: 0.38, inset: 0.02, ramp: 0.12 };
    this.lips = [m.z, m.curve, m.slope, m.inset, m.ramp];
    this.canvasStart = this.end;
    this.adopted = source;
    if (this.w) this.layout();
  }
  drawCat(cat) {
    const p = this.pose,
      f = this.fx?.flash || this.flash;
    this.rig.set(cat.rig);
    p.set(cat.shadow);
    p.set(cat.key, 12);
    p.set(cat.light, 15);
    p[18] = cat.blink;
    p[19] = cat.talk;
    p[20] = cat.z;
    p[21] = 1 / 1400;
    p[22] = f ? f.x : 0;
    p[23] = f ? f.y : 0;
    p[24] = f ? f.z : 0;
    p[25] = f ? f.r : 0;
    p[26] = f ? f.g : 0;
    p[27] = f ? f.b : 0;
    p.set(this.lips, 28);
    StreetCatGL.shade(cat.rig, this.bulk);
    this.c.sberkot(this.rigAt, this.poseAt);
  }
  // Pixel coordinates and the distance along the view, or null behind the eye.
  project(x, y, z) {
    const b = this.basis,
      e = this.eye,
      f = this.ly * this.h * 0.5;
    x -= e[0];
    y -= e[1];
    z -= e[2];
    const d = x * b[6] + y * b[7] + z * b[8];
    if (d < 0.07) return null;
    const p = this.spots[(this.spot = (this.spot + 1) & 7)];
    p[0] = this.w * 0.5 + ((x * b[0] + y * b[1] + z * b[2]) * f) / d;
    p[1] = this.h * 0.5 - ((x * b[3] + y * b[4] + z * b[5]) * f) / d;
    p[2] = d;
    return p;
  }
  // A soft round spot of linear light, hidden by everything closer than "depth" metres.
  disc(px, py, depth, r, color, alpha = 1) {
    this.c.disc(px, py, depth, r, color[0], color[1], color[2], alpha);
  }
  leavePrint(x, y, yaw, left, t, paw = false) {
    this.prints.push([x, y, yaw + left * 0.1, paw ? 1 : 0, t]);
    if (this.prints.length > 110) this.prints.shift();
  }
  redrawPrints() {}
  onScreen(...a) {
    return StreetGPU.prototype.onScreen.call(this, ...a);
  }
  vis(o) {
    return StreetGPU.prototype.vis.call(this, o);
  }
  ground() {
    const [x, y] = this.eye;
    for (let b = -48; b < 96; b += 8)
      for (let a = -48; a < 48; a += 8) {
        const i = a + 4,
          j = b + 4;
        if (!this.onScreen(i, j, 0.16, 5.94)) continue;
        const d = Math.hypot(i - x, j - y);
        let k = d < 11 ? 40 : d < 19 ? 24 : d < 31 ? 14 : d < 44 ? 8 : 4;
        this.c.tile(a, b, 8, this.fxScale < 0.7 ? Math.ceil(k * 0.7) : k);
      }
    for (let a = -288; a < 288; a += 48)
      for (let b = -432; b < 384; b += 48) {
        if (a >= -48 && a < 48 && b >= -48 && b < 96) continue;
        if (this.onScreen(a + 24, b + 24, 0, 34)) this.c.tile(a, b, 48, 4);
      }
  }
  structures() {
    const data = this.info;
    for (const item of data.chunks) {
      if (item.tag === "cars") {
        const list = data.cars[item.id],
          addr = this.carAddresses[item.id];
        for (let j = 0; j < list.length; j++) {
          const m = list[j];
          if (this.onScreen(m[3], m[7], m[11] + 0.82, 3.2)) {
            const d = Math.hypot(m[3] - this.eye[0], m[7] - this.eye[1]);
            const lod = d < 18 ? item : d < 39 ? item.lod[0] : item.lod[1];
            this.c.draw(lod.first, lod.count, addr + 52 * j, data.keys.paint0, 1);
          }
        }
      } else if (this.vis(item)) {
        const p = item.center;
        const d = Math.hypot(p[0] - this.eye[0], p[1] - this.eye[1]);
        if (item.tag === "close" && d > 12) continue;
        const dist = Math.max(d - item.radius * 0.55, 0);
        const lod =
          item.tag === "towers" || item.tag === "block" || item.tag === "city"
            ? d < 38
              ? item.lod[0]
              : item.lod[1]
            : dist < (item.tag === "close" ? 4 : 11)
              ? item
              : dist < 32
                ? item.lod[0]
                : item.lod[1];
        this.c.draw(lod.first, lod.count, 0, 0, d > 38 ? 1 : 0);
      }
    }
  }
  render(p, w, target) {
    const cat = this.cat?.enabled ? this.cat : null;
    if (cat && this.adopted !== cat.source) this.adopt(cat.source);
    const ca = Math.cos(p.yaw),
      sa = Math.sin(p.yaw),
      ce = Math.cos(p.pitch),
      se = Math.sin(p.pitch);
    const b = (this.basis = [ca, -sa, 0, -sa * se, -ca * se, ce, sa * ce, ca * ce, se]);
    this.eye = [p.x, p.y, p.z];
    this.ly = 1 / Math.tan(p.fov * 0.5);
    this.lx = (this.ly * this.h) / this.w;
    this.rx = Math.hypot(1, this.lx);
    this.ry = Math.hypot(1, this.ly);
    const cam = [p.x, p.y, p.z, p.yaw, p.pitch, p.fov];
    let redraw = !this.cache || cam.some((v, i) => Math.abs(v - this.cache[i]) > (i < 3 ? 0.00072 : 0.00009));
    if (!redraw) {
      this.eye = this.cache.slice(0, 3);
    }
    this.vars.set([...this.eye, ...b, this.ly * this.h * 0.5, w.t, ...w.vel, w.fx, w.fy, w.gust, w.snow]);
    const c = this.c;
    c.setView(this.pos);
    if (redraw) {
      c.clear();
      this.structures();
      this.ground();
      c.background(1);
      this.cache = cam;
    } else c.background(0);
    // Prints lie on the ground, the cat stands on them, twigs and snow may cover him.
    for (const a of this.prints) if (w.t - a[4] < 116) c.tracks(a[0], a[1], a[2], a[3]);
    if (cat && this.onScreen(cat.x, cat.y, cat.z + 0.65, 1.6)) this.drawCat(cat);
    c.skyFill();
    c.reset();
    for (const seg of this.info.segments) {
      if (!this.vis(seg)) continue;
      const d = Math.hypot(this.eye[0] - seg.center[0], this.eye[1] - seg.center[1]);
      if (d > seg.far + seg.radius) continue;
      const sk = seg.mode === 2 ? (d < 19 ? 1 : 3) : seg.mode <= 1 ? (d < 10 ? 1 : 3) : 1;
      c.twigs(seg.first, seg.count, sk);
    }
    for (const o of this.info.chunks) {
      if (o.tag !== "cars" || (!o.id.includes("SUV") && !o.id.includes("sedan"))) continue;
      const forward = o.id.includes("sedan"),
        a = forward ? 1 : -1;
      const k = w.t * (forward ? 6.24 : -4.41) + (forward ? 68 : 103);
      const x = (((k % 172) + 172) % 172) - 86,
        y = forward ? 76.6 : 79.9;
      if (!this.onScreen(x, y, 0.7, 3)) continue;
      this.motion.set([
        0,
        -a,
        0,
        x,
        a,
        0,
        0,
        y,
        0,
        0,
        1,
        0.14,
        this.info.keys[forward ? "paint8" : "paint2"],
      ]);
      c.draw(o.first, o.count, this.motionCar, this.info.keys.paint0, 1);
    }
    c.decorations(this.nBalls, this.nLed, this.nGlints);
    if (w.snow > 0.004) c.snowfall();
    this.fx?.drawCPU?.(this);
    c.glow();
    this.ctx.putImageData(this.rgb, target?.viewport.x || 0, 0);
    this.frames++;
  }
}
