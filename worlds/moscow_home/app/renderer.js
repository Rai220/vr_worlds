/* Shared by the self-contained viewer and the GitHub Pages release. */
const TAU = Math.PI * 2,
  DEG = Math.PI / 180,
  clamp = (v, a, b) => Math.min(b, Math.max(v, a));
function rng32(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function keyBytes(s) {
  if (s instanceof Uint8Array) return s;
  if (typeof Uint8Array.fromBase64 === "function") return Uint8Array.fromBase64(s);
  const a = atob(s),
    d = new Uint8Array(a.length);
  for (let j = 0; j < d.length; ++j) d[j] = a.charCodeAt(j);
  return d;
}
async function unpack(s) {
  const response = new Response(
    new Blob([keyBytes(s)]).stream().pipeThrough(new DecompressionStream("gzip")),
  );
  const buf = await response.arrayBuffer(),
    header = new DataView(buf).getUint32(0, true);
  const scene = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, header)));
  for (const [k, [offset, count, width, shuffle]] of Object.entries(scene.streams)) {
    let src = new Uint8Array(buf, 4 + header + offset, count * width);
    if (shuffle) {
      const dst = new Uint8Array(src.length);
      for (let col = 0, m = 0; col < width; col++) {
        for (let j = col; j < dst.length; j += width) dst[j] = src[m++];
      }
      if (k === "field") scene.fieldBytes = dst;
      else scene[k] = dst;
    } else scene[k] = src;
  }
  if (scene.delta) {
    const a = new Uint32Array(scene.indices.buffer, scene.indices.byteOffset, scene.indices.byteLength / 4);
    for (let i = 1; i < a.length; i++) a[i] += a[i - 1];
  }
  return scene;
}
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error("Невозможно открыть текстуру"));
    im.src = src;
  });
}
function needlePattern() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const p = canvas.getContext("2d"),
    r = rng32(1084);
  p.fillStyle = "#000";
  p.fillRect(0, 0, 128, 256);
  p.lineWidth = 8;
  p.strokeStyle = "#aaa";
  p.beginPath();
  p.moveTo(64, 256);
  p.lineTo(64, 25);
  p.stroke();
  for (let i = 0; i < 240; i++) {
    const k = r(),
      y = 254 - k * 228,
      w = (r() - 0.5) * 105 * (1 - 0.23 * k);
    const t = 145 + Math.floor(107 * r());
    p.lineWidth = 0.985 + r() * 3.25;
    p.strokeStyle = "rgb(" + t + "," + t + "," + t + ")";
    p.beginPath();
    p.moveTo(64, y);
    p.quadraticCurveTo(64 + w * 0.54, y - 10 * r(), 64 + w, y - 18 - r() * 25);
    p.stroke();
  }
  return canvas;
}
function detailLevels(scene) {
  // Keep the full mesh for the foreground. Compact index sets for distant groups
  // let the same car body and facade meshes be reused for stereo rendering and on machines without a GPU.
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

class StreetGPU {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = (this.gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: true,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    }));
    if (!gl) throw Error("WebGL 2 недоступен в этом браузере");
    if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) throw Error("Размер текстур на устройстве ограничен");
    const driver = gl.getExtension("WEBGL_debug_renderer_info");
    if (
      driver &&
      /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL))
    )
      throw Error("Программная графика");
    this.float = !!gl.getExtension("EXT_color_buffer_float");
    let supported = Array.from(
      gl.getInternalformatParameter(gl.RENDERBUFFER, this.float ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES),
    );
    const dSamples = Array.from(
      gl.getInternalformatParameter(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, gl.SAMPLES),
    );
    this.samples = supported.filter((n) => n <= 4 && dSamples.includes(n)).sort((a, b) => b - a)[0] || 0;
    this.antialias = true;
    this.ms = null;
    this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    this.prog = {};
    this.allocated = [];
    this.textures = {};
    this.empty = gl.createVertexArray();
    this.envTime = 0;
    this.fxScale = 1;
  }
  shader(kind, s) {
    const g = this.gl,
      sh = g.createShader(kind);
    g.shaderSource(sh, StreetShaders.common + s);
    g.compileShader(sh);
    return sh;
  }
  program(name, v, f) {
    const g = this.gl,
      p = g.createProgram(),
      sh = [this.shader(g.VERTEX_SHADER, v), this.shader(g.FRAGMENT_SHADER, f)];
    sh.forEach((s) => g.attachShader(p, s));
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS))
      throw Error(name + " " + sh.map((s) => g.getShaderInfoLog(s)).join(" ") + g.getProgramInfoLog(p));
    sh.forEach((s) => g.deleteShader(s));
    const u = {};
    for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) {
      const k = g.getActiveUniform(p, i).name;
      u[k] = g.getUniformLocation(p, k);
    }
    this.prog[name] = { p, u };
  }
  use(name) {
    const g = this.gl,
      { p, u } = this.prog[name];
    g.useProgram(p);
    if (u.basis) g.uniformMatrix3fv(u.basis, false, this.basis);
    if (u.eye) g.uniform3fv(u.eye, this.eye);
    if (u.resolution) g.uniform2f(u.resolution, this.w, this.h);
    if (u.lens) g.uniform2f(u.lens, this.lx, this.ly);
    if (u.projShift) g.uniform2f(u.projShift, this.shiftX || 0, this.shiftY || 0);
    if (u.air) g.uniform4fv(u.air, this.air);
    if (u.breeze) g.uniform2fv(u.breeze, this.breeze);
    if (u.tm) g.uniform1f(u.tm, this.tm);
    return u;
  }
  tex(name, w, h, format, type, content, opts = {}) {
    const g = this.gl,
      t = g.createTexture();
    this.textures[name] = t;
    g.bindTexture(g.TEXTURE_2D, t);
    const ext = opts.ext || g.RGBA;
    if (content && !(content instanceof Uint8Array) && !(content instanceof Float32Array)) {
      g.texImage2D(g.TEXTURE_2D, 0, format, ext, type, content);
    } else g.texImage2D(g.TEXTURE_2D, 0, format, w, h, 0, ext, type, content);
    const wrapping = opts.repeat ? g.REPEAT : g.CLAMP_TO_EDGE;
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrapping);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrapping);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, opts.point ? g.NEAREST : g.LINEAR);
    g.texParameteri(
      g.TEXTURE_2D,
      g.TEXTURE_MIN_FILTER,
      opts.point ? g.NEAREST : opts.mips ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR,
    );
    if (opts.mips) g.generateMipmap(g.TEXTURE_2D);
    if (this.aniso && opts.sharp)
      g.texParameterf(
        g.TEXTURE_2D,
        this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, g.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
    return t;
  }
  bind(unit, name) {
    const g = this.gl;
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, this.textures[name]);
  }
  xrFiltering(active) {
    const g = this.gl;
    if (!this.aniso) return;
    const n = Math.min(active ? 8 : 4, g.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
    for (const name of ["walls", "photos", "detail", "costume", "baloo"]) {
      if (!this.textures[name]) continue;
      this.bind(11, name);
      g.texParameterf(g.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, n);
    }
  }
  setupUnits() {
    const g = this.gl;
    this.slots = [
      "surface",
      "lightfield",
      "walls",
      "photos",
      "mats",
      "detail",
      "env",
      "needles",
      "footprints",
      "sceneDepth",
      "grade",
    ];
    for (const [name, { p, u }] of Object.entries(this.prog)) {
      g.useProgram(p);
      this.slots.forEach((k, i) => {
        if (u[k]) g.uniform1i(u[k], i);
      });
      if (name === "blur") g.uniform1i(u.inputImg, 11);
      if (name === "post") {
        g.uniform1i(u.raw, 11);
        g.uniform1i(u.smallGlow, 12);
        g.uniform1i(u.wideGlow, 13);
      }
    }
  }
  buffer(data, index = false, type) {
    const g = this.gl,
      b = g.createBuffer(),
      target = index ? g.ELEMENT_ARRAY_BUFFER : g.ARRAY_BUFFER;
    g.bindBuffer(target, b);
    g.bufferData(target, data, type || g.STATIC_DRAW);
    return b;
  }
  attr(id, sz, type, bytes, offset, instance = 0, normalized = false, int = false) {
    const g = this.gl;
    g.enableVertexAttribArray(id);
    if (int) g.vertexAttribIPointer(id, sz, type, bytes, offset);
    else g.vertexAttribPointer(id, sz, type, normalized, bytes, offset);
    if (instance) g.vertexAttribDivisor(id, instance);
  }
  vao() {
    const g = this.gl,
      o = g.createVertexArray();
    g.bindVertexArray(o);
    return o;
  }
  async init(pack, progress = () => {}) {
    const g = this.gl,
      u = StreetShaders,
      t = StreetWeather;
    const raw = unpack(pack.mesh),
      images = Promise.all(
        ["lamps", "facades", "shops", "reflection", "snowdetail", "display"].map((k) => loadImage(pack[k])),
      );
    this.program("sky", u.full, u.sky);
    this.program("scene", u.objVS, u.objFS);
    this.program("ground", u.terrainVS, u.terrainFS);
    this.program("sprigs", u.stemVS, u.stemFS);
    this.program("ornaments", u.ornamentVS, u.ornamentFS);
    this.program("glints", t.glintVS, t.glintFS);
    this.program("snow", t.snowVS, t.snowFS);
    this.program("blur", u.full, t.blurFS);
    this.program("post", u.full, t.postFS);
    progress(0.3);
    const scene = await raw;
    this.info = scene;
    g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    this.tex("surface", ...scene.field, g.RGBA8, g.UNSIGNED_BYTE, scene.fieldData || scene.fieldBytes, {});
    this.tex(
      "mats",
      3,
      scene.materials.byteLength / 48,
      g.RGBA32F,
      g.FLOAT,
      new Float32Array(scene.materials.buffer, scene.materials.byteOffset, scene.materials.byteLength / 4),
      { point: true },
    );
    this.mesh = this.vao();
    this.vbo = this.buffer(scene.vertices);
    this.attr(0, 3, g.INT, 20, 0, 0, false, true);
    this.attr(1, 3, g.BYTE, 20, 12, 0, true);
    this.attr(2, 1, g.UNSIGNED_BYTE, 20, 15, 0, false, true);
    this.attr(3, 2, g.UNSIGNED_SHORT, 20, 16, 0, true);
    detailLevels(scene);
    this.ebo = this.buffer(scene.indices, true);
    this.cars = {};
    for (const key in scene.cars) {
      const data = scene.cars[key],
        arr = new Float32Array((data.length + 2) * 13);
      arr.set(data.flat());
      this.cars[key] = { buf: this.buffer(arr, false, g.DYNAMIC_DRAW), arr, n: data.length };
    }
    this.stemVA = this.vao();
    this.stemBuffer = this.buffer(scene.stems);
    this.ballVA = this.vao();
    this.ballCount = scene.balls.byteLength / 24;
    this.buffer(scene.balls);
    this.attr(0, 3, g.FLOAT, 24, 0, 1);
    this.attr(1, 3, g.FLOAT, 24, 12, 1);
    this.ledVA = this.vao();
    this.ledCount = scene.led.byteLength / 20;
    this.buffer(scene.led);
    this.attr(0, 3, g.FLOAT, 20, 0);
    this.attr(1, 2, g.FLOAT, 20, 12);
    this.glowVA = this.vao();
    this.lightCount = scene.glints.byteLength / 32;
    this.buffer(scene.glints);
    this.attr(0, 3, g.FLOAT, 32, 0);
    this.attr(1, 3, g.FLOAT, 32, 12);
    this.attr(2, 2, g.FLOAT, 32, 24);
    for (const k of ["vertices", "indices", "glints", "materials", "stems", "balls", "led"]) delete scene[k];
    this.tiles = [64, 32, 16, 8, 4].map((n) => this.groundTile(n));
    this.flakeVA = this.vao();
    const rand = rng32(97234),
      seeds = new Float32Array(46592 * 8);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rand();
    this.buffer(seeds);
    this.attr(0, 4, g.FLOAT, 32, 0);
    this.attr(1, 4, g.FLOAT, 32, 16);
    g.bindVertexArray(null);
    progress(0.56);
    const loaded = await images;
    ["lightfield", "walls", "photos", "env", "detail", "grade"].forEach((name, i) => {
      const img = loaded[i];
      this.tex(name, img.width, img.height, i < 4 ? g.SRGB8_ALPHA8 : g.RGBA8, g.UNSIGNED_BYTE, img, {
        mips: i < 5,
        sharp: i === 2 || i === 4 || i === 1,
        repeat: i === 3,
      });
    });
    this.tex("needles", 128, 256, g.RGBA8, g.UNSIGNED_BYTE, needlePattern(), { mips: true });
    this.tracks = document.createElement("canvas");
    this.tracks.width = this.tracks.height = 768;
    this.tctx = this.tracks.getContext("2d", { alpha: false });
    this.tctx.fillRect(0, 0, 768, 768);
    this.tex("footprints", 768, 768, g.RGBA8, g.UNSIGNED_BYTE, this.tracks, { mips: true });
    this.center = [0, -9];
    this.prints = [];
    if (pack.rig) this.actor = new RizziGPU(this, pack.rig, await loadImage(pack.rizzi));
    if (pack.baloo && pack.rig) this.bear = new BalooGPU(this, await loadImage(pack.baloo));
    this.setupUnits();
    progress(0.93);
    const err = g.getError();
    if (err) throw Error("WebGL " + err + " при загрузке сцены");
    return this;
  }
  groundTile(n) {
    const g = this.gl,
      va = this.vao();
    const coord = new Float32Array(((n + 1) * (n + 1) + 4 * (n + 1)) * 3),
      idx = new Uint16Array(n * n * 6 + 24 * n);
    let j = 0,
      k = 0;
    for (let y = 0; y <= n; y++)
      for (let x = 0; x <= n; x++) {
        let i = x + y * (n + 1);
        coord[j++] = x / n;
        coord[j++] = y / n;
        coord[j++] = 0;
        if (x < n && y < n) {
          idx[k++] = i;
          idx[k++] = i + 1;
          idx[k++] = i + n + 2;
          idx[k++] = i;
          idx[k++] = i + n + 2;
          idx[k++] = i + n + 1;
        }
      }
    // Thin skirts meet the next coarser patch without gaps at the snow banks.
    for (let side = 0; side < 4; side++) {
      let prev, low;
      for (let i = 0; i <= n; i++) {
        const x = side < 2 ? i : n * (side - 2),
          y = side < 2 ? n * side : i,
          bottom = j / 3,
          top = y * (n + 1) + x;
        coord[j++] = x / n;
        coord[j++] = y / n;
        coord[j++] = -0.54;
        if (i > 0) {
          idx[k++] = prev;
          idx[k++] = top;
          idx[k++] = bottom;
          idx[k++] = bottom;
          idx[k++] = low;
          idx[k++] = prev;
        }
        prev = top;
        low = bottom;
      }
    }
    this.buffer(coord);
    this.attr(0, 3, g.FLOAT, 12, 0);
    this.buffer(idx, true);
    const data = new Float32Array(8192);
    const buf = this.buffer(data, false, g.DYNAMIC_DRAW);
    this.attr(1, 3, g.FLOAT, 12, 0, 1);
    return { va, n, count: idx.length, data, buf, batches: 0 };
  }
  target(name, w, h, depth = false) {
    const g = this.gl;
    const col = this.tex(
      name,
      w,
      h,
      this.float ? g.RGBA16F : g.RGBA8,
      this.float ? g.HALF_FLOAT : g.UNSIGNED_BYTE,
      null,
    );
    const fb = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, col, 0);
    this.allocated.push([fb, col]);
    if (depth) {
      const dep = this.tex("sceneDepth", w, h, g.DEPTH_COMPONENT24, g.UNSIGNED_INT, null, {
        ext: g.DEPTH_COMPONENT,
        point: true,
      });
      g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, dep, 0);
      const after = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, after);
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, col, 0);
      this.allocated.push([after, dep]);
      this.effects = after;
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
    }
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Недоступен буфер рендера");
    return { fb, w, h, name };
  }
  resize(w, h, output = "mono") {
    if (output !== "xr") {
      const width = output === "split" ? w * 2 : w;
      if (this.canvas.width !== width) this.canvas.width = width;
      if (this.canvas.height !== h) this.canvas.height = h;
    }
    if (this.w === w && this.h === h && this.prevAA === this.antialias) return;
    this.prevAA = this.antialias;
    this.w = w;
    this.h = h;
    const g = this.gl;
    this.allocated.forEach(([f, t]) => {
      g.deleteFramebuffer(f);
      g.deleteTexture(t);
    });
    this.allocated = [];
    g.activeTexture(g.TEXTURE0);
    this.main = this.target("color", w, h, true);
    if (this.ms) {
      g.deleteFramebuffer(this.ms.fb);
      this.ms.rb.forEach((v) => g.deleteRenderbuffer(v));
      this.ms = null;
    }
    if (this.antialias && this.samples && w * h < 3400000) {
      const fb = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      const rb = [this.float ? g.RGBA16F : g.RGBA8, g.DEPTH_COMPONENT24].map((fmt, i) => {
        let r = g.createRenderbuffer();
        g.bindRenderbuffer(g.RENDERBUFFER, r);
        g.renderbufferStorageMultisample(g.RENDERBUFFER, this.samples, fmt, w, h);
        g.framebufferRenderbuffer(
          g.FRAMEBUFFER,
          i ? g.DEPTH_ATTACHMENT : g.COLOR_ATTACHMENT0,
          g.RENDERBUFFER,
          r,
        );
        return r;
      });
      if (g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE) this.ms = { fb, w, h, rb };
      else {
        rb.forEach((v) => g.deleteRenderbuffer(v));
        g.deleteFramebuffer(fb);
      }
    }
    this.ray = this.target("ray", w >> 2, h >> 2);
    this.glow = this.target("glow", w >> 2, h >> 2);
    this.temp = this.target("temp", w >> 3, h >> 3);
    this.wide = this.target("wide", w >> 3, h >> 3);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    this.slots.forEach((k, i) => this.bind(i, k));
  }
  attach(v) {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, v.fb);
    this.gl.viewport(0, 0, v.w, v.h);
  }
  onScreen(x, y, z, r) {
    const a = this.basis;
    x -= this.eye[0];
    y -= this.eye[1];
    z -= this.eye[2];
    const dz = x * a[6] + y * a[7] + z * a[8];
    if (dz < -r) return false;
    return (
      Math.abs((x * a[0] + y * a[1] + z * a[2]) * this.lx + (this.shiftX || 0) * dz) < dz + r * this.rx &&
      Math.abs((x * a[3] + y * a[4] + z * a[5]) * this.ly + (this.shiftY || 0) * dz) < dz + r * this.ry
    );
  }
  vis(o) {
    const a = o.a,
      b = o.b;
    if (!o.center) {
      o.center = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
      o.radius = 0.58 * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 0.17;
    }
    const [x, y, z] = o.center;
    return (
      Math.abs(this.eye[0] - x) < o.far + o.radius &&
      Math.abs(this.eye[1] - y) < o.far + o.radius &&
      this.onScreen(x, y, z, o.radius)
    );
  }
  leavePrint(x, y, yaw, left, t) {
    this.prints.push([x, y, yaw, left, t]);
    if (this.prints.length > 118) this.prints.shift();
    this.redrawPrints(t);
  }
  redrawPrints(t) {
    const p = this.tctx;
    if (Math.hypot(this.eye[0] - this.center[0], this.eye[1] - this.center[1]) > 4.2)
      this.center = this.eye.slice(0, 2);
    p.fillStyle = "#000";
    p.fillRect(0, 0, 768, 768);
    for (const [x, y, yaw, sign, age] of this.prints) {
      const sx = (x - this.center[0]) * 55 + 384,
        sy = (y - this.center[1]) * 55 + 384;
      if (sx < 12 || sy < 12 || sx > 756 || sy > 756) continue;
      p.save();
      p.translate(sx, sy);
      p.rotate(-yaw + sign * 0.1);
      p.globalAlpha = 0.67 * clamp(1 - (t - age) / 205, 0, 1);
      p.fillStyle = "#aaa";
      p.beginPath();
      p.ellipse(0, 3.3, 3, 5.16, 0, 0, TAU);
      p.ellipse(0, -4.95, 2.6, 2.85, 0, 0, TAU);
      p.fill();
      p.fillStyle = "#fafafa";
      for (let i = -6; i < 8; i += 2.15) p.fillRect(-2, i, 4, 0.97);
      p.restore();
    }
    const g = this.gl;
    this.bind(8, "footprints");
    g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, this.tracks);
    g.generateMipmap(g.TEXTURE_2D);
  }
  ground() {
    const g = this.gl,
      u = this.use("ground");
    g.uniform4f(u.printMap, this.center[0], this.center[1], 55 / 768, 0);
    const r = this.companion;
    if (this.baloo) g.uniform4fv(u.bearFeet, this.baloo.shadow);
    else g.uniform4f(u.bearFeet, -300, -300, -300, -300);
    if (r) g.uniform4fv(u.soles, r.rig.soles);
    else g.uniform4f(u.soles, -300, -300, -300, -300);
    const tiles = this.tiles,
      ratio = this.fxScale;
    for (let t of tiles) t.batches = 0;
    const [x, y] = this.eye;
    const tile = (a, b, r, k) => {
      const t = tiles[k];
      const i = t.batches++ * 3;
      t.data[i] = a;
      t.data[i + 1] = b;
      t.data[i + 2] = r;
    };
    for (let b = -48; b < 96; b += 8)
      for (let a = -48; a < 48; a += 8) {
        const px = a + 4,
          py = b + 4;
        if (!this.onScreen(px, py, 0.16, 5.94)) continue;
        const len = Math.hypot(px - x, py - y);
        let k = len < 14 ? 0 : len < 30 ? 1 : len < 50 ? 2 : 3;
        if (ratio < 0.72 && k < 3) k++;
        tile(a, b, 8, k);
      }
    for (let b = -432; b < 432; b += 48)
      for (let a = -384; a < 384; a += 48) {
        if (a >= -48 && a < 48 && b >= -48 && b < 96) continue;
        if (this.onScreen(a + 24, b + 24, 0.08, 34)) tile(a, b, 48, 4);
      }
    for (const t of tiles) {
      if (!t.batches) continue;
      g.bindVertexArray(t.va);
      g.bindBuffer(g.ARRAY_BUFFER, t.buf);
      g.bufferSubData(g.ARRAY_BUFFER, 0, t.data, 0, t.batches * 3);
      g.drawElementsInstanced(g.TRIANGLES, t.count, g.UNSIGNED_SHORT, 0, t.batches);
      this.tris += (t.batches * t.count) / 3;
    }
  }
  vehicle(chunk) {
    const g = this.gl,
      o = this.cars[chunk.id],
      arr = o.arr;
    let n = 0;
    for (const m of this.info.cars[chunk.id]) {
      if (this.onScreen(m[3], m[7], m[11] + 0.83, 3.45)) arr.set(m, 13 * n++);
    }
    if (chunk.id.includes("sedan") || chunk.id.includes("SUV")) {
      const q = chunk.id.includes("sedan");
      const k = this.tm * (q ? 6.24 : -4.41) + (q ? 68 : 103);
      const x = (((k % 172) + 172) % 172) - 86,
        angle = q ? 1.5708 : -1.5708;
      const y = q ? 76.6 : 79.9;
      arr.set(
        [
          Math.cos(angle),
          -Math.sin(angle),
          0,
          x,
          Math.sin(angle),
          Math.cos(angle),
          0,
          y,
          0,
          0,
          1,
          0.14,
          this.info.keys[q ? "paint8" : "paint2"],
        ],
        n * 13,
      );
      n++;
    }
    if (!n) return;
    g.bindBuffer(g.ARRAY_BUFFER, o.buf);
    g.bufferSubData(g.ARRAY_BUFFER, 0, arr);
    for (let i = 0; i < 3; i++) this.attr(4 + i, 4, g.FLOAT, 52, i * 16, 1);
    this.attr(7, 1, g.FLOAT, 52, 48, 1);
    let draw = chunk;
    if (this.stereo) {
      let nearest = Infinity;
      for (let j = 0; j < n; j++)
        nearest = Math.min(
          nearest,
          Math.hypot(arr[13 * j + 3] - this.midpoint[0], arr[13 * j + 7] - this.midpoint[1]),
        );
      if (nearest > 16) draw = chunk.lod[nearest > 37 ? 1 : 0];
    }
    g.drawElementsInstanced(g.TRIANGLES, draw.count, g.UNSIGNED_INT, draw.first * 4, n);
    this.tris += (n * draw.count) / 3;
  }
  structures() {
    const g = this.gl,
      u = this.use("scene");
    g.bindVertexArray(this.mesh);
    g.uniform1i(u.carMat, this.info.keys.paint0);
    g.uniform1i(u.vehicle, 0);
    for (const batch of this.info.chunks) {
      if (batch.tag === "cars" || !this.vis(batch)) continue;
      g.uniform1i(u.fir, batch.tag === "fir" ? 1 : 0);
      let draw = batch;
      if (this.stereo) {
        // Choose a shared level for both eyes. Keep the spruce and nearby signs at full detail.
        const d = Math.hypot(batch.center[0] - this.midpoint[0], batch.center[1] - this.midpoint[1]);
        const distant = batch.tag === "city" || batch.tag === "block" || batch.tag === "towers";
        const distance = d - (distant ? 0 : 0.6 * batch.radius);
        if (batch.tag === "close" && distance > 14) continue;
        if (distance > (distant ? 16 : 12)) draw = batch.lod[distance > (distant ? 52 : 34) ? 1 : 0];
      }
      g.drawElements(g.TRIANGLES, draw.count, g.UNSIGNED_INT, draw.first * 4);
      this.tris += draw.count / 3;
    }
    g.uniform1i(u.vehicle, 1);
    g.uniform1i(u.fir, 0);
    for (const batch of this.info.chunks) if (batch.tag === "cars") this.vehicle(batch);
    for (let a = 4; a <= 7; a++) {
      g.disableVertexAttribArray(a);
      g.vertexAttribDivisor(a, 0);
    }
  }
  landscape() {
    const g = this.gl;
    this.use("sprigs");
    g.bindVertexArray(this.stemVA);
    g.bindBuffer(g.ARRAY_BUFFER, this.stemBuffer);
    for (const o of this.info.segments) {
      if (!this.vis(o)) continue;
      const [x, y, z] = o.center,
        dist = Math.hypot(x - this.eye[0], y - this.eye[1]);
      if (o.mode < 2 && dist > o.far * this.fxScale + o.radius) continue;
      const sparse =
        (dist > 26 && o.mode === 2) || (o.mode < 2 && (this.fxScale < 0.68 || dist > 17)) ? 2 : 1;
      const start = o.first * 40;
      this.attr(0, 3, g.FLOAT, 40 * sparse, start, 1);
      this.attr(1, 3, g.FLOAT, 40 * sparse, start + 12, 1);
      this.attr(2, 4, g.FLOAT, 40 * sparse, start + 24, 1);
      g.drawArraysInstanced(g.TRIANGLES, 0, 6, Math.ceil(o.count / sparse));
      this.tris += (2 * o.count) / sparse;
    }
    if (this.onScreen(0.65, -0.77, 3, 3.3)) {
      this.use("ornaments");
      g.bindVertexArray(this.ballVA);
      g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.ballCount);
    }
  }
  flakes() {
    const g = this.gl;
    g.bindFramebuffer(g.FRAMEBUFFER, this.effects);
    // Keep the cel mask in the HDR target while adding foreground weather.
    g.colorMask(true, true, true, false);
    g.disable(g.DEPTH_TEST);
    g.enable(g.BLEND);
    g.blendEquation(g.FUNC_ADD);
    g.blendFunc(g.ONE, g.ONE);
    const h = this.use("glints");
    g.uniform1i(h.isLed, 0);
    g.bindVertexArray(this.glowVA);
    g.drawArrays(g.POINTS, 0, this.lightCount);
    if (this.onScreen(0.65, -0.77, 3, 3.34)) {
      g.uniform1i(h.isLed, 1);
      g.bindVertexArray(this.ledVA);
      g.drawArrays(g.POINTS, 0, this.ledCount);
    }
    g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    if (this.air[3] > 0.005) {
      const u = this.use("snow");
      g.bindVertexArray(this.flakeVA);
      const layers = [
        [15, 15, 12, 5900],
        [45, 45, 23, 15800],
        [88, 88, 45, 19300],
        [21, 21, 4, 3430],
      ];
      let offset = 0;
      for (let i = 0; i < 4; i++) {
        const [x, y, z, c] = layers[i];
        g.uniform3f(u.region, x, y, z);
        g.uniform1i(u.layer, i);
        g.drawArrays(
          g.POINTS,
          offset,
          Math.min(c, Math.ceil(c * this.air[3] * 0.59 * (this.fxScale < 0.73 ? 0.77 : 1))),
        );
        offset += c;
      }
    }
    g.disable(g.BLEND);
    g.colorMask(true, true, true, true);
  }
  post(target) {
    const g = this.gl;
    g.bindVertexArray(this.empty);
    const u = this.use("blur");
    const pass = (input, dest, x, y, q = 0) => {
      this.attach(dest);
      this.bind(11, input.name);
      g.uniform2f(u.stepSize, x / input.w, y / input.h);
      g.uniform1f(u.threshold, q);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    pass(this.main, this.ray, 3.37, 0.08, 1);
    pass(this.ray, this.glow, 0, 0.86);
    pass(this.glow, this.temp, 3.84, 0);
    pass(this.temp, this.wide, 0, 1.93);
    g.bindFramebuffer(g.FRAMEBUFFER, target?.buffer || null);
    const v = target?.viewport;
    if (v) g.viewport(v.x, v.y, v.width, v.height);
    else g.viewport(0, 0, this.w, this.h);
    this.bind(11, "color");
    this.bind(12, "glow");
    this.bind(13, "wide");
    const f = this.use("post");
    g.uniform1f(f.bloom, this.float ? 1 : 0.3);
    g.uniform1f(f.exposure, 1);
    g.uniform1f(f.headset, target?.proj ? 1 : 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  render(p, climate, target) {
    const g = this.gl;
    this.tris = 0;
    this.stereo = !!target;
    this.midpoint = [p.x, p.y];
    const ca = Math.cos(p.yaw),
      sa = Math.sin(p.yaw),
      ce = Math.cos(p.pitch),
      se = Math.sin(p.pitch);
    this.basis = new Float32Array([ca, -sa, 0, -sa * se, -ca * se, ce, sa * ce, ca * ce, se]);
    this.eye = [p.x, p.y, p.z];
    this.ly = 1 / Math.tan(p.fov * 0.5);
    this.lx = (this.ly * this.h) / this.w;
    this.shiftX = this.shiftY = 0;
    if (target?.basis) {
      this.basis = target.basis;
      this.eye = target.eye;
      this.lx = target.proj[0];
      this.ly = target.proj[5];
      // Our local Z points forward, whereas WebXR looks down negative Z.
      this.shiftX = -target.proj[8];
      this.shiftY = -target.proj[9];
    }
    this.rx = Math.hypot(1 + Math.abs(this.shiftX), this.lx);
    this.ry = Math.hypot(1 + Math.abs(this.shiftY), this.ly);
    this.tm = climate.t;
    this.breeze = climate.vel;
    this.air = [climate.fx, climate.fy, climate.gust, climate.snow];
    this.attach(this.ms || this.main);
    g.disable(g.BLEND);
    g.disable(g.CULL_FACE);
    g.disable(g.DEPTH_TEST);
    g.depthMask(true);
    g.clearDepth(1);
    g.clear(g.DEPTH_BUFFER_BIT);
    g.bindVertexArray(this.empty);
    this.use("sky");
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.enable(g.DEPTH_TEST);
    g.depthFunc(g.LEQUAL);
    this.ground();
    this.structures();
    this.landscape();
    if (this.companion) this.actor.draw(this, this.companion);
    if (this.baloo) this.bear.draw(this, this.baloo);
    if (target?.rays?.length) drawPointers(this, target.rays);
    if (this.ms) {
      g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms.fb);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.main.fb);
      g.blitFramebuffer(
        0,
        0,
        this.w,
        this.h,
        0,
        0,
        this.w,
        this.h,
        g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT,
        g.NEAREST,
      );
      g.invalidateFramebuffer(g.READ_FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT]);
    }
    this.flakes();
    this.post(target);
    g.bindVertexArray(null);
  }
}
