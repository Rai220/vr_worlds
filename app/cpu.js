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
    this.buildDetail(scene);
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
    if (pack.rig) {
      const rig = pack.rig;
      upload(6, 2048, 2048, await read("rizzi", 2048, 2048), 6);
      this.actorData = this.push(rig.vertices);
      this.actorIndices = this.push(rig.indices);
      this.actorPalette = this.reserve(rig.palette.byteLength);
      this.posed = this.reserve(24 * rig.n);
    }
    this.canvasStart = this.end;
    ctx.width = ctx.height = 1;
    progress(0.95);
    return this;
  }
  buildDetail(scene) {
    // Keep the full mesh for the foreground. Compact index sets for distant groups
    // let the same car body and facade meshes be reused on machines without a GPU.
    const buf = scene.vertices,
      xyz = new Int32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
    const idx = new Uint32Array(scene.indices.buffer, scene.indices.byteOffset, scene.indices.byteLength / 4);
    const packed = new Uint32Array(idx.length * 3);
    packed.set(idx);
    let cursor = idx.length;
    const surf = new Float32Array(idx.length / 3);
    const keep = [scene.keys.pearlLight, scene.keys.bakeryLight];
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k] * 5,
        b = idx[k + 1] * 5,
        c = idx[k + 2] * 5;
      const x = xyz[b] - xyz[a],
        y = xyz[b + 1] - xyz[a + 1],
        z = xyz[b + 2] - xyz[a + 2];
      const u = xyz[c] - xyz[a],
        v = xyz[c + 1] - xyz[a + 1],
        w = xyz[c + 2] - xyz[a + 2];
      const p = y * w - z * v,
        q = z * u - x * w,
        r = x * v - y * u;
      surf[k / 3] = keep.includes(buf[a * 4 + 15]) ? 1 : Math.sqrt(p * p + q * q + r * r) / 33554432;
    }
    const thresholds = {
      cars: [0.0027, 0.011],
      towers: [0.019, 0.057],
      city: [0.002, 0.034],
      furniture: [0.0004, 0.0028],
      close: [0.00004, 0.00014],
      shops: [0.00014, 0.001],
      block: [0.009, 0.046],
      outer: [0, 0],
      fir: [0.000025, 0.000068],
    };
    for (const batch of scene.chunks) {
      batch.lod = [];
      for (const cutoff of thresholds[batch.tag] || [0, 0]) {
        const first = cursor;
        for (let k = batch.first; k < batch.first + batch.count; k += 3)
          if (surf[k / 3] >= cutoff) {
            packed[cursor++] = idx[k];
            packed[cursor++] = idx[k + 1];
            packed[cursor++] = idx[k + 2];
          }
        batch.lod.push({ first, count: cursor - first });
      }
    }
    scene.indices = packed.subarray(0, cursor);
  }
  resize(width, height, output = "mono") {
    const maxPixels = this.fxScale < 0.71 ? 315000 : this.mobile ? 481000 : 795000;
    const views = output === "split" ? 2 : 1;
    const k = Math.min(1, Math.sqrt(maxPixels / (width * height * views)));
    width = Math.floor(width * k);
    height = Math.floor(height * k);
    if (this.w === width && this.h === height && this.canvas.width === width * views) return;
    this.cache = null;
    this.w = width;
    this.canvas.width = views * width;
    this.h = this.canvas.height = height;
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
  }
  leavePrint(x, y, yaw, left, t) {
    this.prints.push([x, y, yaw + left * 0.1, t]);
    if (this.prints.length > 58) this.prints.shift();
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
    const r = this.companion;
    if (r && this.onScreen(r.x, r.y, r.z + 0.87, 1.24)) {
      const rig = r.rig,
        feet = rig.soles;
      new Float32Array(c.memory.buffer, this.actorPalette, rig.palette.length).set(rig.palette);
      c.contact(r.x, r.y, 0.75, 0.21);
      c.contact(feet[0], feet[1], 0.23, 0.38);
      c.contact(feet[2], feet[3], 0.23, 0.38);
      c.actor(
        this.actorData,
        this.actorIndices,
        rig.n,
        rig.indexCount,
        this.actorPalette,
        rig.blink,
        this.posed,
      );
    }
    c.decorations(this.nBalls, this.nLed, this.nGlints);
    if (w.snow > 0.004) c.snowfall();
    for (const a of this.prints) if (w.t - a[3] < 116) c.tracks(...a);
    c.glow();
    this.ctx.putImageData(this.rgb, target?.viewport.x || 0, 0);
    this.frames++;
  }
}
