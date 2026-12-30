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
// Decodes away from the main thread, the page stays responsive while the 4k atlases open.
async function loadBitmap(src) {
  try {
    const inline = src.startsWith("data:");
    const blob = inline
      ? new Blob([keyBytes(src.slice(src.indexOf(",") + 1))], { type: src.slice(5, src.indexOf(";")) })
      : await fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(r.status)));
    return await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  } catch {
    return loadImage(src);
  }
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
  const pearl = scene.keys.pearlLight,
    bakery = scene.keys.bakeryLight;
  for (let k = 0, i = 0; k < idx.length; k += 3, i++) {
    const a = idx[k] * 5,
      b = idx[k + 1] * 5,
      c = idx[k + 2] * 5,
      tag = buf[a * 4 + 15];
    if (tag === pearl || tag === bakery) {
      surf[i] = 1;
      continue;
    }
    const x = xyz[b] - xyz[a],
      y = xyz[b + 1] - xyz[a + 1],
      z = xyz[b + 2] - xyz[a + 2],
      u = xyz[c] - xyz[a],
      v = xyz[c + 1] - xyz[a + 1],
      w = xyz[c + 2] - xyz[a + 2];
    const p = y * w - z * v,
      q = z * u - x * w,
      r = x * v - y * u;
    surf[i] = Math.sqrt(p * p + q * q + r * r) / 33554432;
  }
  const thresholds = {
    cars: [0.0027, 0.011, 0.05],
    towers: [0.019, 0.057, 0.24],
    city: [0.002, 0.034, 0.16],
    furniture: [0.0004, 0.0028, 0.011],
    close: [0.00004, 0.00014],
    shops: [0.00014, 0.001, 0.014],
    block: [0.009, 0.046, 0.18],
    outer: [0, 0],
    fir: [0.000025, 0.000068],
  };
  for (const batch of scene.chunks) {
    batch.lod = [];
    // Largest triangle missing at each level, in square metres. See StreetGPU.level().
    batch.cut = thresholds[batch.tag] || [0, 0];
    for (const cutoff of batch.cut) {
      const first = cursor,
        last = batch.first + batch.count;
      for (let k = batch.first, i = k / 3; k < last; k += 3, i++)
        if (surf[i] >= cutoff) {
          packed[cursor++] = idx[k];
          packed[cursor++] = idx[k + 1];
          packed[cursor++] = idx[k + 2];
        }
      batch.lod.push({ first, count: cursor - first });
    }
  }
  scene.indices = packed.subarray(0, cursor);
}

/* What each quality tier draws. Resolution is chosen separately (quality.js, WebXR).
   0: integrated and mobile graphics, 1: the default, 2: strong graphics cards.
   "pixel" is the area in square pixels below which far triangles are left out. */
const STREET_TIERS = [
    { samples: 0, air: false, mirror: 0, rich: 0, pixel: 2.4 },
    { samples: 4, air: true, mirror: 0.34, rich: 1, pixel: 0.9 },
    { samples: 4, air: true, mirror: 0.6, rich: 2, pixel: 0.45 },
  ],
  // A headset draws twice at a high rate. Clean edges matter more there than soft occlusion.
  HEADSET_TIERS = [
    { samples: 0, air: false, mirror: 0, rich: 0, pixel: 2.4 },
    { samples: 2, air: false, mirror: 0.25, rich: 1, pixel: 1.2 },
    { samples: 4, air: true, mirror: 0.34, rich: 2, pixel: 0.6 },
  ];
const MIRROR_Z = 0.05, // height of the reflecting plane, the middle of the cleared paving
  PRINT_LIMIT = 260,
  PRINT_SIZE = 1536,
  PRINT_SCALE = 125, // texels per metre of the footprint map
  FLAKE_LAYERS = [
    [15, 15, 12, 5900],
    [45, 45, 23, 15800],
    [88, 88, 45, 19300],
    [21, 21, 4, 3430],
  ];

class StreetGPU {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = (this.gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    }));
    if (!gl) throw Error("WebGL 2 недоступен в этом браузере");
    if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) throw Error("Размер текстур на устройстве ограничен");
    const driver = gl.getExtension("WEBGL_debug_renderer_info");
    this.driver = driver ? String(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL)) : "";
    if (/swiftshader|llvmpipe|software rasterizer/i.test(this.driver)) throw Error("Программная графика");
    this.float = !!gl.getExtension("EXT_color_buffer_float");
    // The encoded scene fits 10 bits per channel, linear passes use shared-exponent floats.
    this.lightFormat = this.float ? gl.R11F_G11F_B10F : gl.RGBA8;
    const counts = (format) => Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES));
    const depths = counts(gl.DEPTH_COMPONENT24);
    this.sampleCounts = counts(gl.RGB10_A2)
      .filter((n) => n > 1 && n <= 4 && depths.includes(n))
      .sort((a, b) => b - a);
    this.samples = this.sampleCounts[0] || 0;
    this.antialias = true;
    this.ms = null;
    this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    this.timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    this.query = null;
    this.gpuMs = 0; // smoothed cost of a monitor frame, 0 until measured
    this.prog = {};
    this.allocated = [];
    this.textures = {};
    this.empty = gl.createVertexArray();
    this.fxScale = 1;
    this.tier = 1;
    this.headsetTier = 1; // the monitor setting does not touch the picture in a headset
    this.stage = "opaque";
    this.output = "";
    this.present = null; // window size in pixels when it exceeds the drawing size
    this.cat = this.catGL = this.fx = this.flash = null;
    this.eye = [0, -9, 1.6];
    this.eye2 = [0, -9, -1.5];
    this.midpoint = [0, -9];
    this.view = new Float32Array(9);
    this.view2 = new Float32Array(9);
    this.basis = this.view;
    this.air = new Float32Array(4);
    this.catBody = new Float32Array(4);
    this.catFeet = new Float32Array(8);
    this.catKey = new Float32Array([0, 0, 1]);
    this.flashAt = new Float32Array(4);
    this.flashTint = new Float32Array(3);
    this.lampAt = new Float32Array(32);
    this.lampTint = new Float32Array(24);
    this.shiftX = this.shiftY = this.outMode = 0;
    this.printsChanged = true;
  }
  get features() {
    return this.output === "xr" ? HEADSET_TIERS[this.headsetTier] : STREET_TIERS[this.tier];
  }
  shader(kind, s) {
    const g = this.gl,
      sh = g.createShader(kind);
    g.shaderSource(sh, StreetShaders.common + s);
    g.compileShader(sh);
    return sh;
  }
  // Starts compilation without waiting, so that the driver can work on the queue in parallel.
  compile(name, v, f) {
    const g = this.gl,
      p = g.createProgram(),
      sh = [this.shader(g.VERTEX_SHADER, v), this.shader(g.FRAGMENT_SHADER, f)];
    sh.forEach((s) => g.attachShader(p, s));
    g.linkProgram(p);
    return { name, p, sh };
  }
  finish({ name, p, sh }) {
    const g = this.gl;
    if (!g.getProgramParameter(p, g.LINK_STATUS))
      throw Error(name + " " + sh.map((s) => g.getShaderInfoLog(s)).join(" ") + g.getProgramInfoLog(p));
    sh.forEach((s) => g.deleteShader(s));
    const u = {};
    for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) {
      const k = g.getActiveUniform(p, i).name;
      u[k.replace("[0]", "")] = u[k] = g.getUniformLocation(p, k);
    }
    this.prog[name] = { p, u };
    if (this.slots) this.wire(name);
  }
  program(name, v, f) {
    this.finish(this.compile(name, v, f));
  }
  use(name) {
    const g = this.gl,
      { p, u } = this.prog[name];
    g.useProgram(p);
    if (u.basis) g.uniformMatrix3fv(u.basis, false, this.basis);
    if (u.eye) g.uniform3fv(u.eye, this.eye);
    if (u.resolution) g.uniform2f(u.resolution, this.vw, this.vh);
    if (u.lens) g.uniform2f(u.lens, this.lx, this.ly);
    if (u.projShift) g.uniform2f(u.projShift, this.shiftX, this.shiftY);
    if (u.air) g.uniform4fv(u.air, this.air);
    if (u.breeze) g.uniform2fv(u.breeze, this.breeze);
    if (u.tm) g.uniform1f(u.tm, this.tm);
    if (u.outMode) g.uniform1i(u.outMode, this.outMode);
    if (u.rich) g.uniform1i(u.rich, this.features.rich);
    if (u.soften) g.uniform1i(u.soften, this.soften);
    if (u.catBody) g.uniform4fv(u.catBody, this.catBody);
    if (u.catFeet) g.uniform4fv(u.catFeet, this.catFeet);
    if (u.catKey) g.uniform3fv(u.catKey, this.catKey);
    if (u.flashAt) g.uniform4fv(u.flashAt, this.flashAt);
    if (u.flashTint) g.uniform3fv(u.flashTint, this.flashTint);
    if (u.lampAt) g.uniform4fv(u.lampAt, this.lampAt);
    if (u.lampTint) g.uniform3fv(u.lampTint, this.lampTint);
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
    } else if (content) g.texImage2D(g.TEXTURE_2D, 0, format, w, h, 0, ext, type, content);
    else g.texStorage2D(g.TEXTURE_2D, opts.levels || 1, format, w, h);
    const wrapping = opts.repeat ? g.REPEAT : g.CLAMP_TO_EDGE;
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrapping);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrapping);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, opts.point ? g.NEAREST : g.LINEAR);
    g.texParameteri(
      g.TEXTURE_2D,
      g.TEXTURE_MIN_FILTER,
      opts.point ? g.NEAREST : opts.mips || opts.levels > 1 ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR,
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
    g.bindTexture(name === "grade" ? g.TEXTURE_3D : g.TEXTURE_2D, this.textures[name]);
  }
  xrFiltering(active) {
    this.filterFor(active ? 8 : [2, 4, 8][this.tier]);
  }
  filterFor(wanted) {
    const g = this.gl;
    if (!this.aniso || this.filtered === wanted) return;
    this.filtered = wanted;
    const n = Math.min(wanted, g.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
    for (const name of ["walls", "photos", "detail"]) {
      if (!this.textures[name]) continue;
      this.bind(11, name);
      g.texParameterf(g.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, n);
    }
  }
  /* Units 0..10 keep their textures for the whole session, 11 is free for anyone,
     12..15 are bound right before the pass that reads them. */
  setupUnits() {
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
    this.passUnits = { raw: 11, micro: 12, mirror: 13, wider: 13, strips: 14, slopes: 14, half1: 15, glow: 15 };
    for (const name of Object.keys(this.prog)) this.wire(name);
  }
  wire(name) {
    const g = this.gl,
      { p, u } = this.prog[name];
    g.useProgram(p);
    this.slots.forEach((k, i) => {
      if (u[k]) g.uniform1i(u[k], i);
    });
    for (const k in this.passUnits) if (u[k]) g.uniform1i(u[k], this.passUnits[k]);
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
        ["lamps", "facades", "shops", "reflection", "snowdetail", "display"].map((k) => loadBitmap(pack[k])),
      );
    // A failure is reported at the await below, not as an unhandled rejection.
    images.catch(() => {});
    const queue = [
      ["sky", u.full, u.sky],
      ["scene", u.objVS, u.objFS],
      ["mirrored", u.objVS, "#define MIRROR\n" + u.objFS],
      ["ground", u.terrainVS, u.terrainFS],
      ["sprigs", u.stemVS, u.stemFS],
      ["ornaments", u.ornamentVS, u.ornamentFS],
      ["glints", t.glintVS, t.glintFS],
      ["snow", t.snowVS, t.snowFS],
      ["air", u.full, t.airFS],
      ["airBlur", u.full, t.airBlurFS],
      ["compose", u.full, t.composeFS],
      ["shrink", u.full, t.shrinkFS],
      ["blur", u.full, t.blurFS],
      ["post", u.full, t.postFS],
      ["micro", u.full, u.microFS],
      ["slopes", u.full, u.slopeFS],
      ["prints", u.printVS, u.printFS],
    ].map((a) => this.compile(...a));
    progress(0.3);
    const scene = await raw;
    this.info = scene;
    g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    this.tex("surface", ...scene.field, g.RGBA8, g.UNSIGNED_BYTE, scene.fieldData || scene.fieldBytes, {});
    this.findLamps(scene);
    this.materialTable(scene);
    detailLevels(scene);
    this.mesh = this.vao();
    this.vbo = this.buffer(scene.vertices);
    this.meshAttributes();
    this.ebo = this.buffer(scene.indices, true);
    this.cars = {};
    for (const key in scene.cars) {
      const rows = scene.cars[key].map((m) => Float32Array.from(m)),
        arr = new Float32Array((rows.length + 2) * 13),
        va = this.vao();
      g.bindBuffer(g.ARRAY_BUFFER, this.vbo);
      this.meshAttributes();
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.ebo);
      const buf = this.buffer(arr, false, g.DYNAMIC_DRAW);
      for (let i = 0; i < 3; i++) this.attr(4 + i, 4, g.FLOAT, 52, i * 16, 1);
      this.attr(7, 1, g.FLOAT, 52, 48, 1);
      this.cars[key] = { va, buf, arr, rows, sedan: key.includes("sedan"), suv: key.includes("SUV") };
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
    this.order = scene.chunks.filter((c) => c.tag !== "cars");
    this.carChunks = scene.chunks.filter((c) => c.tag === "cars");
    this.tiles = [64, 32, 16, 8, 4].map((n) => this.groundTile(n));
    this.flakeVA = this.vao();
    const rand = rng32(97234),
      seeds = new Float32Array(46592 * 8);
    for (let i = 0; i < seeds.length; i++) seeds[i] = rand();
    this.buffer(seeds);
    this.attr(0, 4, g.FLOAT, 32, 0);
    this.attr(1, 4, g.FLOAT, 32, 16);
    this.prints = [];
    this.center = [0, -9];
    this.printVA = this.vao();
    this.printData = new Float32Array(PRINT_LIMIT * 8);
    this.printBuffer = this.buffer(this.printData, false, g.DYNAMIC_DRAW);
    this.attr(0, 4, g.FLOAT, 32, 0, 1);
    this.attr(1, 4, g.FLOAT, 32, 16, 1);
    g.bindVertexArray(null);
    progress(0.56);
    const loaded = await images;
    ["lightfield", "walls", "photos", "env", "detail"].forEach((name, i) => {
      const img = loaded[i];
      this.tex(name, img.width, img.height, i < 4 ? g.SRGB8_ALPHA8 : g.RGBA8, g.UNSIGNED_BYTE, img, {
        mips: true,
        sharp: i === 2 || i === 4 || i === 1,
        repeat: i === 3,
      });
    });
    this.gradeCube(loaded[5]);
    loaded.forEach((img) => img.close?.());
    this.tex("needles", 128, 256, g.RGBA8, g.UNSIGNED_BYTE, needlePattern(), { mips: true });
    progress(0.8);
    queue.forEach((q) => this.finish(q));
    this.setupUnits();
    this.bake();
    progress(0.93);
    const err = g.getError();
    if (err) throw Error("WebGL " + err + " при загрузке сцены");
    return this;
  }
  meshAttributes() {
    const g = this.gl;
    this.attr(0, 3, g.INT, 20, 0, 0, false, true);
    this.attr(1, 3, g.BYTE, 20, 12, 0, true);
    this.attr(2, 1, g.UNSIGNED_BYTE, 20, 15, 0, false, true);
    this.attr(3, 2, g.UNSIGNED_SHORT, 20, 16, 0, true);
  }
  findLamps(scene) {
    const a = new Float32Array(scene.glints.buffer, scene.glints.byteOffset, scene.glints.byteLength / 4);
    this.lamps = [];
    for (let i = 0; i < a.length; i += 8)
      if (a[i + 6] > 0.2)
        this.lamps.push({
          x: a[i],
          y: a[i + 1],
          z: a[i + 2],
          r: a[i + 3],
          g: a[i + 4],
          b: a[i + 5],
          power: Math.pow(a[i + 7] / 233, 0.6),
          d: 0,
        });
  }
  /* One float texture for lookups by index. Columns 0..2 describe materials, column 3 is the
     atlas window of a shop photo, columns 4..51 hold the closest street lamp for 2 m cells. */
  materialTable(scene) {
    const g = this.gl,
      m = scene.materials,
      src = new Float32Array(m.buffer, m.byteOffset, m.byteLength / 4),
      count = src.length / 12,
      wide = 52,
      high = Math.max(count, 72),
      table = new Float32Array(wide * high * 4),
      shop = new Uint8Array(256);
    for (let i = 0; i < count; i++) {
      table.set(src.subarray(i * 12, i * 12 + 12), i * wide * 4);
      if (src[i * 12 + 3] === 1) {
        shop[i] = 1;
        table.set([1, 1, 0, 0], (i * wide + 3) * 4);
      }
    }
    const v = scene.vertices,
      uv = new Uint16Array(v.buffer, v.byteOffset, v.byteLength / 2);
    for (let i = 15, k = 8; i < v.length; i += 20, k += 10)
      if (shop[v[i]]) {
        const o = (v[i] * wide + 3) * 4,
          x = uv[k] / 65535,
          y = uv[k + 1] / 65535;
        if (x < table[o]) table[o] = x;
        if (y < table[o + 1]) table[o + 1] = y;
        if (x > table[o + 2]) table[o + 2] = x;
        if (y > table[o + 3]) table[o + 3] = y;
      }
    for (let j = 0; j < 72; j++)
      for (let i = 0; i < 48; i++) {
        let best = null,
          most = 0;
        for (const l of this.lamps) {
          const dx = l.x - i * 2 + 47,
            dy = l.y - j * 2 + 47,
            k = l.power / (dx * dx + dy * dy + 4);
          if (k > most) {
            most = k;
            best = l;
          }
        }
        if (best) table.set([best.x, best.y, best.z, best.power], (j * wide + 4 + i) * 4);
      }
    this.tex("mats", wide, high, g.RGBA32F, g.FLOAT, table, { point: true });
  }
  // The 48-level colour transform as a volume: one filtered lookup instead of four.
  gradeCube(img) {
    const g = this.gl,
      n = 48,
      c = document.createElement("canvas");
    c.width = n * n;
    c.height = n;
    const p = c.getContext("2d", { willReadFrequently: true });
    p.drawImage(img, 0, 0);
    const src = p.getImageData(0, 0, n * n, n).data,
      dst = new Uint8Array(n * n * n * 4),
      row = n * n * 4;
    for (let b = 0; b < n; b++) dst.set(src.subarray((n - 1 - b) * row, (n - b) * row), 0 + b * row);
    // Atlas rows run along red + green * 48, which is the texel order of a volume slice.
    const t = (this.textures.grade = g.createTexture());
    g.bindTexture(g.TEXTURE_3D, t);
    g.texImage3D(g.TEXTURE_3D, 0, g.RGBA8, n, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, dst);
    for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R])
      g.texParameteri(g.TEXTURE_3D, k, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MAG_FILTER, g.LINEAR);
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
  /* Small static textures are produced by the GPU, which keeps the start-up short:
     snow grain, filtered slopes, and flat views of the facades and the spruce for reflections. */
  bake() {
    const g = this.gl;
    g.disable(g.BLEND);
    g.disable(g.DEPTH_TEST);
    g.disable(g.CULL_FACE);
    const paint = (name, w, h, program, opts) => {
      g.activeTexture(g.TEXTURE11);
      const levels = Math.floor(Math.log2(Math.max(w, h))) + 1;
      const t = this.tex(name, w, h, g.RGBA8, g.UNSIGNED_BYTE, null, { levels, ...opts });
      const fb = this.frameFor(t);
      g.viewport(0, 0, w, h);
      this.slots.forEach((k, i) => this.textures[k] && this.bind(i, k));
      g.bindVertexArray(this.empty);
      this.use(program);
      g.drawArrays(g.TRIANGLES, 0, 3);
      this.bind(11, name);
      g.generateMipmap(g.TEXTURE_2D);
      g.deleteFramebuffer(fb);
    };
    this.vw = this.vh = 512;
    this.lx = this.ly = this.tm = 1;
    this.breeze = [0, 0];
    this.soften = 0;
    paint("micro", 512, 512, "micro", { repeat: true, sharp: true });
    paint("slopes", ...this.info.field, "slopes");
    g.activeTexture(g.TEXTURE11);
    this.tex("footprints", PRINT_SIZE, PRINT_SIZE, g.RG8, g.UNSIGNED_BYTE, null, {
      levels: Math.floor(Math.log2(PRINT_SIZE)) + 1,
    });
    this.printFrame = this.frameFor(this.textures.footprints);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    this.bind(11, "footprints");
    g.generateMipmap(g.TEXTURE_2D);
    this.bakeViews();
    this.slots.forEach((k, i) => this.textures[k] && this.bind(i, k));
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.bindVertexArray(null);
  }
  frameFor(texture) {
    const g = this.gl,
      fb = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, texture, 0);
    return fb;
  }
  bakeViews() {
    const g = this.gl,
      W = 2048,
      H = 1024;
    this.slots.forEach((k, i) => this.textures[k] && this.bind(i, k));
    g.activeTexture(g.TEXTURE11);
    const t = this.tex("strips", W, H, g.RGBA8, g.UNSIGNED_BYTE, null, { levels: 8 }),
      flat = this.frameFor(t),
      fb = g.createFramebuffer(),
      samples = Array.from(g.getInternalformatParameter(g.RENDERBUFFER, g.RGBA8, g.SAMPLES)).includes(4) ? 4 : 0;
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    const rb = [g.RGBA8, g.DEPTH_COMPONENT24].map((format, i) => {
      const r = g.createRenderbuffer();
      g.bindRenderbuffer(g.RENDERBUFFER, r);
      g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, format, W, H);
      g.framebufferRenderbuffer(g.FRAMEBUFFER, i ? g.DEPTH_ATTACHMENT : g.COLOR_ATTACHMENT0, g.RENDERBUFFER, r);
      return r;
    });
    g.clearColor(0, 0, 0, 0);
    g.clearDepth(1);
    g.depthMask(true);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.enable(g.DEPTH_TEST);
    g.depthFunc(g.LEQUAL);
    this.outMode = 2;
    this.air.fill(0);
    this.flashTint.fill(0);
    // Seen from 300 m away the perspective is close to a drawing of the elevation.
    const from = 300;
    const look = (eye, basis, halfW, halfH, x, y, w, h) => {
      this.eye = eye;
      this.basis = new Float32Array(basis);
      this.lx = from / halfW;
      this.ly = from / halfH;
      this.vw = w;
      this.vh = h;
      g.viewport(x, y, w, h);
    };
    const draw = (chunks) => {
      const u = this.use("mirrored");
      g.uniform1f(u.floorZ, -9);
      g.uniform1i(u.vehicle, 0);
      g.uniform1i(u.fir, 0);
      g.bindVertexArray(this.mesh);
      for (const c of chunks) g.drawElements(g.TRIANGLES, c.count, g.UNSIGNED_INT, c.first * 4);
    };
    for (const side of [1, -1]) {
      look([(8.66 - from) * side, 25.6, 3.1], [0, 1, 0, 0, 0, 1, side, 0, 0], 27, 3.2, 0, side > 0 ? 4 : 260, W, 248);
      draw(
        this.order.filter((c) => {
          const x = 0.5 * (c.a[0] + c.b[0]) * side;
          return (c.tag === "shops" || c.tag === "close") && x > 7 && x < 24;
        }),
      );
    }
    look([0.656, -0.767 - from, 3.25], [1, 0, 0, 0, 0, 1, 0, 1, 0], 1.8, 3.25, 0, 512, 256, 512);
    draw(this.order.filter((c) => c.tag === "fir"));
    this.spruceNeedles(1);
    this.use("ornaments");
    g.bindVertexArray(this.ballVA);
    g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.ballCount);
    this.lightPoints(-5, true);
    g.bindFramebuffer(g.READ_FRAMEBUFFER, fb);
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER, flat);
    g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST);
    this.bind(11, "strips");
    g.generateMipmap(g.TEXTURE_2D);
    rb.forEach((r) => g.deleteRenderbuffer(r));
    g.deleteFramebuffer(fb);
    g.deleteFramebuffer(flat);
    g.disable(g.DEPTH_TEST);
    this.outMode = 0;
    this.eye = [0, -9, 1.6];
    this.basis = this.view;
  }
  target(name, w, h, format, levels = 1) {
    const g = this.gl;
    g.activeTexture(g.TEXTURE11);
    const texture = this.tex(name, w, h, format, 0, null, { levels }),
      fb = this.frameFor(texture);
    this.allocated.push([fb, texture]);
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Недоступен буфер рендера");
    return { fb, w, h, name };
  }
  /* Sets the drawing size. Buffers and the canvas follow at the start of the next frame, so that
     a change of quality never shows an empty one. */
  resize(w, h, output = "mono") {
    const turned = output !== this.output;
    this.w = w;
    this.h = h;
    this.output = output;
    if (turned) this.fitCanvas();
  }
  fitCanvas() {
    const { w, h, output, present, canvas } = this;
    if (output === "xr") return;
    let width = output === "split" ? w * 2 : w,
      height = h;
    if (output === "mono" && present && present[0] >= w && Math.abs(present[0] * h - present[1] * w) < present[0] * 4)
      [width, height] = present;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
  }
  prepare() {
    this.fitCanvas();
    const f = this.features,
      wanted = this.output === "xr" || this.antialias ? f.samples : 0,
      { w, h } = this;
    let samples = 0;
    for (const n of this.sampleCounts) if (n <= wanted && w * h * n < 34e6 && !samples) samples = n;
    const mirror = this.float ? f.mirror : 0,
      now = this.made;
    if (now && now.w === w && now.h === h && now.samples === samples && now.mirror === mirror && now.air === f.air)
      return;
    this.made = { w, h, samples, mirror, air: f.air };
    this.xrFiltering(this.output === "xr");
    const g = this.gl;
    this.allocated.forEach(([f, t]) => {
      g.deleteFramebuffer(f);
      if (t) g.deleteTexture(t);
    });
    this.allocated = [];
    if (this.ms) {
      g.deleteFramebuffer(this.ms.fb);
      this.ms.rb.forEach((v) => g.deleteRenderbuffer(v));
      this.ms = null;
    }
    if (this.mirrorDepth) g.deleteRenderbuffer(this.mirrorDepth);
    this.mirrorDepth = this.mirror = null;
    this.main = this.target("color", w, h, g.RGB10_A2);
    const depth = this.tex("sceneDepth", w, h, g.DEPTH_COMPONENT24, 0, null, { point: true });
    g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, depth, 0);
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Недоступен буфер рендера");
    this.allocated.push([null, depth]);
    if (samples) {
      const fb = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      const rb = [g.RGB10_A2, g.DEPTH_COMPONENT24].map((format, i) => {
        const r = g.createRenderbuffer();
        g.bindRenderbuffer(g.RENDERBUFFER, r);
        g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, format, w, h);
        g.framebufferRenderbuffer(g.FRAMEBUFFER, i ? g.DEPTH_ATTACHMENT : g.COLOR_ATTACHMENT0, g.RENDERBUFFER, r);
        return r;
      });
      if (g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE)
        this.ms = { fb, w, h, rb, samples, parts: [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT] };
      else {
        rb.forEach((v) => g.deleteRenderbuffer(v));
        g.deleteFramebuffer(fb);
      }
    }
    this.light = this.target("light", w, h, this.lightFormat);
    if (f.air) {
      this.airRaw = this.target("airRaw", (w + 1) >> 1, (h + 1) >> 1, g.RGBA8);
      this.airSoft = this.target("airSoft", (w + 1) >> 1, (h + 1) >> 1, g.RGBA8);
    }
    if (mirror) {
      const mw = Math.max(64, Math.round(w * mirror)),
        mh = Math.max(64, Math.round(h * mirror));
      this.mirror = this.target("mirrorSharp", mw, mh, g.R11F_G11F_B10F);
      const r = (this.mirrorDepth = g.createRenderbuffer());
      g.bindRenderbuffer(g.RENDERBUFFER, r);
      g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, mw, mh);
      g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, r);
      this.mirrorSoft = this.target("mirror", mw >> 1, mh >> 1, g.R11F_G11F_B10F);
    }
    const small = (name, k) =>
      this.target(name, Math.max(8, w >> k), Math.max(8, h >> k), this.lightFormat);
    this.glow = [small("glow", 2), small("glowSide", 2)];
    this.wide = [small("wide", 4), small("wideSide", 4)];
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    this.slots.forEach((k, i) => this.bind(i, k));
  }
  attach(v) {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, v.fb);
    this.gl.viewport(0, 0, v.w, v.h);
    this.vw = v.w;
    this.vh = v.h;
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
  /* A level is used only where its largest missing triangle covers less than "pixel" square
     pixels, so details fade out below visibility instead of popping. Both eyes share the choice. */
  level(batch, distance, pixel = this.features.pixel) {
    if (!batch.lod) return batch;
    const f = 0.5 * this.ly * this.vh,
      k = (pixel * distance * distance) / (f * f),
      { cut, lod } = batch;
    return k <= cut[0] ? batch : k <= cut[1] ? lod[0] : k <= cut[2] || !lod[2] ? lod[1] : lod[2];
  }
  // Distance from the middle of the head to the closest point of a bounding box.
  gap(o) {
    const { a, b } = o,
      [x, y] = this.midpoint,
      dx = Math.max(a[0] - x, 0, x - b[0]),
      dy = Math.max(a[1] - y, 0, y - b[1]);
    return Math.hypot(dx, dy);
  }
  leavePrint(x, y, yaw, left, t, paw = false) {
    this.prints.push([x, y, yaw, left, t, paw]);
    if (this.prints.length > PRINT_LIMIT) this.prints.shift();
    this.redrawPrints(t);
  }
  redrawPrints(t) {
    this.printTime = t;
    this.printsChanged = true;
    const [x, y] = this.eye;
    if (Math.hypot(x - this.center[0], y - this.center[1]) > 3.4) {
      // Snap to texels, otherwise the older prints would crawl when the map moves.
      this.center[0] = Math.round(x * PRINT_SCALE) / PRINT_SCALE;
      this.center[1] = Math.round(y * PRINT_SCALE) / PRINT_SCALE;
    }
  }
  drawPrints() {
    const g = this.gl,
      a = this.printData,
      t = this.printTime || 0;
    this.printsChanged = false;
    let n = 0;
    for (const p of this.prints) {
      const strength = 0.9 * clamp(1 - (t - p[4]) / 205, 0, 1);
      if (strength <= 0) continue;
      const o = n++ * 8;
      a[o] = p[0];
      a[o + 1] = p[1];
      a[o + 2] = p[2];
      a[o + 3] = p[3];
      a[o + 4] = strength;
      a[o + 5] = p[5] ? 1 : 0;
    }
    g.bindFramebuffer(g.FRAMEBUFFER, this.printFrame);
    g.viewport(0, 0, PRINT_SIZE, PRINT_SIZE);
    g.disable(g.DEPTH_TEST);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    if (n) {
      const u = this.use("prints");
      g.uniform4f(u.printMap, this.center[0], this.center[1], PRINT_SCALE / PRINT_SIZE, 0);
      g.bindVertexArray(this.printVA);
      g.bindBuffer(g.ARRAY_BUFFER, this.printBuffer);
      g.bufferSubData(g.ARRAY_BUFFER, 0, a, 0, n * 8);
      g.enable(g.BLEND);
      g.blendEquation(g.MAX);
      g.blendFunc(g.ONE, g.ONE);
      g.drawArraysInstanced(g.TRIANGLES, 0, 6, n);
      g.blendEquation(g.FUNC_ADD);
      g.disable(g.BLEND);
    }
    this.bind(8, "footprints");
    g.generateMipmap(g.TEXTURE_2D);
  }
  ground() {
    const g = this.gl,
      u = this.use("ground");
    this.bind(12, "micro");
    this.bind(14, "slopes");
    if (this.mirror) this.bind(13, "mirror");
    g.uniform4f(u.printMap, this.center[0], this.center[1], PRINT_SCALE / PRINT_SIZE, 0);
    g.uniform3f(u.mirrorMap, this.mirror && this.mirrored ? 0.92 : 0, 1.6 / this.w, MIRROR_Z);
    const tiles = this.tiles;
    for (const t of tiles) t.batches = 0;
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
        if (this.fxScale < 0.72 && k < 3) k++;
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
    let n = 0,
      nearest = Infinity;
    const [mx, my] = this.midpoint;
    for (const m of o.rows)
      if (this.onScreen(m[3], m[7], m[11] + 0.83, 3.45)) {
        arr.set(m, 13 * n++);
        nearest = Math.min(nearest, Math.hypot(m[3] - mx, m[7] - my));
      }
    if (o.sedan || o.suv) {
      const q = o.sedan;
      const k = this.tm * (q ? 6.24 : -4.41) + (q ? 68 : 103),
        i = n * 13;
      const x = (((k % 172) + 172) % 172) - 86,
        s = q ? 1 : -1,
        y = q ? 76.6 : 79.9;
      if (this.onScreen(x, y, 0.97, 3.45)) {
        arr.fill(0, i, i + 13);
        arr[i + 1] = -s;
        arr[i + 3] = x;
        arr[i + 4] = s;
        arr[i + 7] = y;
        arr[i + 10] = 1;
        arr[i + 11] = 0.14;
        arr[i + 12] = this.info.keys[q ? "paint8" : "paint2"];
        nearest = Math.min(nearest, Math.hypot(x - mx, y - my));
        n++;
      }
    }
    if (!n) return;
    g.bindVertexArray(o.va);
    g.bindBuffer(g.ARRAY_BUFFER, o.buf);
    g.bufferSubData(g.ARRAY_BUFFER, 0, arr, 0, n * 13);
    const draw = this.level(chunk, Math.max(0, nearest - 2.4));
    g.drawElementsInstanced(g.TRIANGLES, draw.count, g.UNSIGNED_INT, draw.first * 4, n);
    this.tris += (n * draw.count) / 3;
  }
  structures() {
    const g = this.gl,
      mirrored = this.stage === "mirror",
      u = this.use(mirrored ? "mirrored" : "scene"),
      order = this.order;
    this.bind(12, "micro");
    this.bind(14, "strips");
    if (mirrored) g.uniform1f(u.floorZ, MIRROR_Z - 0.03);
    g.bindVertexArray(this.mesh);
    g.uniform1i(u.carMat, this.info.keys.paint0);
    g.uniform1i(u.vehicle, 0);
    // Front to back. The order hardly changes between frames, one insertion pass keeps it.
    for (let i = 0; i < order.length; i++) {
      const o = order[i];
      o.gap = this.gap(o);
      let j = i - 1;
      for (; j >= 0 && order[j].gap > o.gap; j--) order[j + 1] = order[j];
      order[j + 1] = o;
    }
    let fir = -1;
    for (const batch of order) {
      if (!this.vis(batch)) continue;
      // Below the pavement only the street around matters.
      if (mirrored && (batch.tag === "close" || batch.gap > (batch.tag === "furniture" ? 45 : 130))) continue;
      const turn = batch.tag === "fir" ? 1 : 0;
      if (turn !== fir) g.uniform1i(u.fir, (fir = turn));
      const draw = this.level(batch, batch.gap, mirrored ? 9 : undefined);
      if (!draw.count) continue;
      g.drawElements(g.TRIANGLES, draw.count, g.UNSIGNED_INT, draw.first * 4);
      this.tris += draw.count / 3;
    }
    g.uniform1i(u.vehicle, 1);
    g.uniform1i(u.fir, 0);
    for (const batch of this.carChunks) this.vehicle(batch);
  }
  spruceNeedles(sparse) {
    const g = this.gl;
    this.use("sprigs");
    g.bindVertexArray(this.stemVA);
    g.bindBuffer(g.ARRAY_BUFFER, this.stemBuffer);
    for (const o of this.info.segments) if (o.mode === 2) this.stems(o, sparse);
  }
  stems(o, sparse) {
    const g = this.gl,
      start = o.first * 40;
    this.attr(0, 3, g.FLOAT, 40 * sparse, start, 1);
    this.attr(1, 3, g.FLOAT, 40 * sparse, start + 12, 1);
    this.attr(2, 4, g.FLOAT, 40 * sparse, start + 24, 1);
    g.drawArraysInstanced(g.TRIANGLES, 0, 6, Math.ceil(o.count / sparse));
    this.tris += (2 * o.count) / sparse;
  }
  landscape() {
    const g = this.gl;
    if (this.soften) g.enable(g.SAMPLE_ALPHA_TO_COVERAGE);
    this.use("sprigs");
    g.bindVertexArray(this.stemVA);
    g.bindBuffer(g.ARRAY_BUFFER, this.stemBuffer);
    for (const o of this.info.segments) {
      if (!this.vis(o)) continue;
      const [x, y] = o.center,
        dist = Math.hypot(x - this.eye[0], y - this.eye[1]);
      if (o.mode < 2 && dist > o.far * this.fxScale + o.radius) continue;
      this.stems(o, (dist > 26 && o.mode === 2) || (o.mode < 2 && (this.fxScale < 0.68 || dist > 17)) ? 2 : 1);
    }
    if (this.onScreen(0.65, -0.77, 3, 3.3)) {
      this.use("ornaments");
      g.bindVertexArray(this.ballVA);
      g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.ballCount);
    }
    if (this.soften) g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
  }
  // Lamps and the garland. floorZ above -9 draws them against a depth buffer, for reflections.
  lightPoints(floorZ = -99, ledOnly = false) {
    const g = this.gl,
      h = this.use("glints");
    g.enable(g.BLEND);
    g.blendEquation(g.FUNC_ADD);
    g.blendFunc(g.ONE, g.ONE);
    g.depthMask(false);
    g.uniform1f(h.floorZ, floorZ);
    if (!ledOnly) {
      g.uniform1i(h.isLed, 0);
      g.bindVertexArray(this.glowVA);
      g.drawArrays(g.POINTS, 0, this.lightCount);
    }
    if (ledOnly || this.onScreen(0.65, -0.77, 3, 3.34)) {
      g.uniform1i(h.isLed, 1);
      g.bindVertexArray(this.ledVA);
      g.drawArrays(g.POINTS, 0, this.ledCount);
    }
    g.depthMask(true);
    g.disable(g.BLEND);
  }
  flakes() {
    const g = this.gl;
    g.disable(g.DEPTH_TEST);
    this.lightPoints();
    if (this.fx) this.fx.drawGlow(this);
    if (this.air[3] > 0.005) {
      const u = this.use("snow");
      g.enable(g.BLEND);
      g.blendEquation(g.FUNC_ADD);
      g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
      g.bindVertexArray(this.flakeVA);
      const share = this.air[3] * 0.59 * (this.fxScale < 0.73 ? 0.77 : 1);
      let offset = 0;
      for (let i = 0; i < 4; i++) {
        const [x, y, z, c] = FLAKE_LAYERS[i];
        g.uniform3f(u.region, x, y, z);
        g.uniform1i(u.layer, i);
        g.drawArrays(g.POINTS, offset, Math.min(c, Math.ceil(c * share)));
        offset += c;
      }
      g.disable(g.BLEND);
    }
  }
  /* The street below the pavement. Reflecting the eye and its axes instead of the scene keeps every
     program, culling test and asymmetric headset projection as they are, only handedness changes. */
  mirrorPass() {
    const g = this.gl,
      m = this.mirror,
      eye = this.eye,
      basis = this.basis;
    this.mirrored = false;
    if (!m) return;
    // Rows above the horizon never receive a reflection.
    let top = -1;
    for (const side of [-1, 1]) {
      const x = (side - this.shiftX) / this.lx,
        down = basis[5];
      const y = Math.abs(down) < 0.05 ? 9 : -(basis[8] + basis[2] * x) / down;
      top = Math.max(top, down < 0.05 ? 1 : y * this.ly + this.shiftY);
    }
    top = Math.min(1, top + 0.04);
    if (top <= -1) return;
    this.mirrored = true;
    this.stage = "mirror";
    this.outMode = 1;
    for (let i = 0; i < 9; i++) this.view2[i] = i % 3 === 2 ? -basis[i] : basis[i];
    this.eye2[0] = eye[0];
    this.eye2[1] = eye[1];
    this.eye2[2] = 2 * MIRROR_Z - eye[2];
    this.basis = this.view2;
    this.eye = this.eye2;
    this.attach(m);
    g.enable(g.SCISSOR_TEST);
    g.scissor(0, 0, m.w, Math.ceil((top * 0.5 + 0.5) * m.h));
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.enable(g.DEPTH_TEST);
    const soften = this.soften;
    this.soften = 0;
    this.structures();
    if (this.cat?.enabled && this.catGL && this.catNear()) this.catGL.draw(this, this.cat, { mirror: true });
    if (this.onScreen(0.65, -0.77, 3, 3.3)) {
      this.spruceNeedles(this.features.rich > 1 ? 2 : 4);
      this.use("ornaments");
      g.bindVertexArray(this.ballVA);
      g.drawArraysInstanced(g.TRIANGLES, 0, 6, this.ballCount);
    }
    this.backdrop();
    this.lightPoints(MIRROR_Z);
    this.soften = soften;
    g.disable(g.SCISSOR_TEST);
    // Ice is never a clean mirror: one filtered half-size copy replaces a mip chain.
    g.disable(g.DEPTH_TEST);
    g.bindVertexArray(this.empty);
    const u = this.cover(this.mirrorSoft, "shrink", m);
    g.uniform2f(u.stepSize, 1 / m.w, 1 / m.h);
    g.uniform1f(u.threshold, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
    this.basis = basis;
    this.eye = eye;
    this.outMode = 0;
    this.stage = "opaque";
  }
  backdrop() {
    const g = this.gl;
    g.bindVertexArray(this.empty);
    this.use("sky");
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  catNear() {
    const c = this.cat;
    return this.onScreen(c.x, c.y, c.z + 0.65, 1.05);
  }
  // One full-screen triangle.
  cover(target, name, input) {
    const g = this.gl;
    this.attach(target);
    if (input) this.bind(11, input.name);
    return this.use(name);
  }
  // Occlusion and lit snow at half size, then the encoded scene becomes linear light.
  compose() {
    const g = this.gl,
      air = this.made.air;
    g.disable(g.DEPTH_TEST);
    g.disable(g.BLEND);
    g.bindVertexArray(this.empty);
    if (air) {
      let u = this.cover(this.airRaw, "air");
      g.uniform2i(u.depthSize, this.w, this.h);
      g.drawArrays(g.TRIANGLES, 0, 3);
      this.cover(this.airSoft, "airBlur", this.airRaw);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    const u = this.cover(this.light, "compose", this.main);
    if (air) this.bind(15, "airSoft");
    g.uniform1i(u.lit, air ? 1 : 0);
    g.uniform1i(u.smoothing, this.ms ? 0 : 1);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  post(target) {
    const g = this.gl,
      k = this.h / 1080;
    g.disable(g.DEPTH_TEST);
    g.bindVertexArray(this.empty);
    const shrink = (input, dest, threshold) => {
      const u = this.cover(dest, "shrink", input);
      g.uniform2f(u.stepSize, 1 / input.w, 1 / input.h);
      g.uniform1f(u.threshold, threshold);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    const blur = (input, dest, x, y, carry = 0) => {
      const u = this.cover(dest, "blur", input);
      g.uniform2f(u.stepSize, (x * k) / input.w, (y * k) / input.h);
      g.uniform1f(u.carry, carry);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    const [a, b] = this.glow,
      [c, d] = this.wide;
    shrink(this.light, a, 1);
    shrink(a, c, 0);
    // The filter always has a second input. Keep the target of these passes out of it.
    this.bind(13, "light");
    blur(c, d, 1, 0);
    blur(d, c, 0, 1);
    this.bind(13, "wide");
    blur(a, b, 0.86, 0);
    blur(b, a, 0, 0.86, 0.84);
    const v = target?.viewport,
      { width, height } = v || (this.output === "mono" ? this.canvas : { width: this.w, height: this.h });
    g.bindFramebuffer(g.FRAMEBUFFER, target?.buffer || null);
    g.viewport(v?.x || 0, v?.y || 0, width, height);
    this.bind(11, "light");
    this.bind(15, "glow");
    const f = this.use("post"),
      stretch = Math.max(width / this.w, height / this.h);
    g.uniform1f(f.bloom, this.float ? 0.152 : 0.05);
    g.uniform1f(f.exposure, 1);
    g.uniform1f(f.headset, target?.proj ? 1 : 0);
    g.uniform1f(f.sharpen, target?.proj ? 0.11 : clamp(0.1 + (stretch - 1) * 0.09, 0.1, 0.17));
    g.uniform1f(f.stretch, stretch);
    g.uniform2f(f.inputSize, this.w, this.h);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  // Values shared by all programs of the frame.
  surroundings(climate) {
    this.tm = climate.t;
    this.breeze = climate.vel;
    this.air[0] = climate.fx;
    this.air[1] = climate.fy;
    this.air[2] = climate.gust;
    this.air[3] = climate.snow;
    const cat = this.cat,
      body = this.catBody;
    if (cat?.enabled && cat.shadow) {
      for (let i = 0; i < 4; i++) body[i] = cat.shadow[i];
      for (let i = 0; i < 8; i++) this.catFeet[i] = cat.shadow[4 + i];
      if (cat.key) this.catKey.set(cat.key);
    } else body.fill(0);
    const f = this.flash;
    if (f) {
      this.flashAt[0] = f.x;
      this.flashAt[1] = f.y;
      this.flashAt[2] = f.z;
      this.flashAt[3] = 1 / 1400;
      this.flashTint[0] = f.r;
      this.flashTint[1] = f.g;
      this.flashTint[2] = f.b;
    } else this.flashTint.fill(0);
    // The eight closest lamps light the air. The ninth sets the distance where they fade to nothing.
    const list = this.lamps,
      [x, y] = this.midpoint;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      o.d = Math.hypot(o.x - x, o.y - y);
      let j = i - 1;
      for (; j >= 0 && list[j].d > o.d; j--) list[j + 1] = list[j];
      list[j + 1] = o;
    }
    const edge = list[8]?.d || 60;
    for (let i = 0; i < 8; i++) {
      const o = list[i],
        k = o ? clamp((edge - o.d) / (edge * 0.3), 0, 1) : 0;
      this.lampAt[i * 4] = o?.x || 0;
      this.lampAt[i * 4 + 1] = o?.y || 0;
      this.lampAt[i * 4 + 2] = o?.z || 0;
      this.lampAt[i * 4 + 3] = o ? k * o.power : 0;
      this.lampTint[i * 3] = o ? o.r * k * o.power : 0;
      this.lampTint[i * 3 + 1] = o ? o.g * k * o.power : 0;
      this.lampTint[i * 3 + 2] = o ? o.b * k * o.power : 0;
    }
  }
  camera(p, target) {
    const ca = Math.cos(p.yaw),
      sa = Math.sin(p.yaw),
      ce = Math.cos(p.pitch),
      se = Math.sin(p.pitch),
      b = this.view;
    if (target?.basis) {
      for (let i = 0; i < 9; i++) b[i] = target.basis[i];
      for (let i = 0; i < 3; i++) this.eye[i] = target.eye[i];
      this.lx = target.proj[0];
      this.ly = target.proj[5];
      // Our local Z points forward, whereas WebXR looks down negative Z.
      this.shiftX = -target.proj[8];
      this.shiftY = -target.proj[9];
    } else {
      b[0] = ca;
      b[1] = -sa;
      b[2] = 0;
      b[3] = -sa * se;
      b[4] = -ca * se;
      b[5] = ce;
      b[6] = sa * ce;
      b[7] = ca * ce;
      b[8] = se;
      this.eye[0] = p.x;
      this.eye[1] = p.y;
      this.eye[2] = p.z;
      this.ly = 1 / Math.tan(p.fov * 0.5);
      this.lx = (this.ly * this.h) / this.w;
      this.shiftX = this.shiftY = 0;
    }
    this.basis = b;
    this.rx = Math.hypot(1 + Math.abs(this.shiftX), this.lx);
    this.ry = Math.hypot(1 + Math.abs(this.shiftY), this.ly);
  }
  // GPU time of monitor frames, read back later without stalling. Feeds QualityGovernor.
  clock(start) {
    const g = this.gl,
      T = this.timer;
    if (!T || !this.timing) return;
    if (!start) {
      if (this.query && !this.query.closed) {
        g.endQuery(T.TIME_ELAPSED_EXT);
        this.query.closed = true;
      }
      return;
    }
    if (this.query?.closed) {
      if (!g.getQueryParameter(this.query.q, g.QUERY_RESULT_AVAILABLE)) return;
      const ms = g.getQueryParameter(this.query.q, g.QUERY_RESULT) / 1e6;
      g.deleteQuery(this.query.q);
      this.query = null;
      if (!g.getParameter(T.GPU_DISJOINT_EXT) && ms > 0.05 && ms < 400)
        this.gpuMs = this.gpuMs ? this.gpuMs * 0.8 + ms * 0.2 : ms;
    }
    if (!this.query) {
      this.query = { q: g.createQuery(), closed: false };
      g.beginQuery(T.TIME_ELAPSED_EXT, this.query.q);
    }
  }
  render(p, climate, target) {
    const g = this.gl;
    this.tris = 0;
    this.stereo = !!target;
    this.midpoint[0] = p.x;
    this.midpoint[1] = p.y;
    this.prepare();
    if (!target) this.clock(true);
    this.camera(p, target);
    this.surroundings(climate);
    if (this.printsChanged) this.drawPrints();
    g.disable(g.BLEND);
    g.disable(g.CULL_FACE);
    g.depthMask(true);
    g.depthFunc(g.LEQUAL);
    g.clearDepth(1);
    g.clearColor(0, 0, 0, 0);
    this.soften = this.ms ? 1 : 0;
    this.mirrorPass();
    // Opaque scene, front to back: buildings, then the ground, the sky fills what is left.
    this.attach(this.ms || this.main);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.enable(g.DEPTH_TEST);
    this.structures();
    if (this.cat?.enabled && this.catGL && this.catNear()) this.catGL.draw(this, this.cat, { mirror: false });
    if (this.fx) this.fx.drawOpaque(this);
    this.landscape();
    this.ground();
    if (target?.rays?.length) drawPointers(this, target.rays);
    this.backdrop();
    if (this.ms) {
      const { w, h } = this;
      g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms.fb);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.main.fb);
      g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT, g.NEAREST);
      g.invalidateFramebuffer(g.READ_FRAMEBUFFER, this.ms.parts);
    }
    this.compose();
    this.stage = "effects";
    this.flakes();
    this.stage = "opaque";
    this.post(target);
    if (!target) this.clock(false);
    g.bindVertexArray(null);
  }
}
