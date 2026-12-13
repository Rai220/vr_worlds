"use strict";
const DEG = Math.PI / 180,
  TAU = Math.PI * 2,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const nearAngle = (t) => Math.atan2(Math.sin(t), Math.cos(t));
const $ = (s) => document.querySelector(s);
function basisOf(yaw, pitch) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    u = Math.sin(pitch),
    v = Math.cos(pitch);
  return [c, -s, 0, -s * u, -c * u, v, s * v, c * v, u];
}
// Only the page build has a manifest with transfer sizes. Drafts, bakes and
// the self-contained file can still load without any network machinery.
const packedMesh =
  (typeof resources !== "undefined" && !!resources["mesh.gz"]) ||
  (typeof resourceVersion !== "undefined" && !!resourceVersion["mesh.gz"]);
let reportTransfer;
function trackTransfer(progress) {
  if (typeof assetSizes === "undefined") return;
  const total = Object.values(assetSizes).reduce((a, b) => a + b, 0);
  const measured = new Map();
  let bytes = 0, last = -1;
  reportTransfer = (name, size) => {
    if (!assetSizes[name]) return;
    const before = measured.get(name) || 0;
    const next = Math.min(size, assetSizes[name]);
    if (next <= before) return;
    measured.set(name, next);
    bytes += next - before;
    const percent = Math.floor((bytes / total) * 90);
    if (percent <= last) return;
    last = percent;
    progress(percent);
    const format = n => (n / 1000000).toFixed(1).replace(".", ",");
    $("#status").textContent = bytes === total ? "Готовим сцену" :
      "Загрузка · " + format(bytes) + " из " + format(total) + " МБ";
  };
}
async function download(name, url) {
  // Timeout for inactivity, not for the total time on a slow connection.
  const controller = new AbortController();
  let timer;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(), 45000);
  };
  try {
    arm();
    const r = await fetch(url, {signal: controller.signal});
    if (!r.ok) throw new Error(String(r.status));
    if (!reportTransfer || !r.body || !assetSizes[name]) {
      const data = new Uint8Array(await r.arrayBuffer());
      reportTransfer?.(name, data.length);
      return data;
    }
    const reader = r.body.getReader();
    const chunks = [];
    let length = 0;
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      arm();
      chunks.push(value);
      length += value.byteLength;
      reportTransfer(name, length);
    }
    if (length !== assetSizes[name] && !(name.endsWith(".gz") && length > assetSizes[name]))
      throw Error("Incomplete response");
    const bin = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bin.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bin;
  } finally {
    clearTimeout(timer);
  }
}
async function readAsset(name) {
  if (typeof resources !== "undefined") {
    const str = atob(resources[name]);
    const data = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) data[i] = str.charCodeAt(i);
    return data;
  }
  const version = typeof resourceVersion === "undefined" ? "" : resourceVersion[name];
  const url = "assets/" + name + (version ? "?v=" + version : "");
  for (let attempt = 0; ; attempt++) {
    try {
      return await download(name, url);
    } catch (e) {
      if (attempt === 2 || /^(400|401|403|404)$/.test(e.message)) {
        throw Error("Не удалось загрузить " + name + ". Проверьте соединение и повторите попытку.");
      }
      await new Promise(resolve => setTimeout(resolve, 480 * (attempt + 1)));
    }
  }
}
async function unpack(name) {
  const data = await readAsset(name);
  if (data[0] === 31 && data[1] === 139)
    return new Response(
      new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
  return data.buffer;
}
async function readData(name) {
  return JSON.parse(new TextDecoder().decode(await readAsset(name)));
}
async function imageData(name) {
  const bin = await readAsset(name + ".webp");
  const blob = new Blob([bin], { type: "image/webp" });
  if (typeof createImageBitmap !== "undefined")
    return createImageBitmap(blob, { colorSpaceConversion: "none" });
  const pic = new Image();
  const url = URL.createObjectURL(blob);
  try {
    pic.src = url;
    await pic.decode();
    return pic;
  } finally {
    URL.revokeObjectURL(url);
  }
}
// Inverse of transport.py. Use integer math on the raw float bits so the
// WebXR, software and desktop renderers see byte-identical geometry.
function restoreMesh(raw, n, ni) {
  if (raw.byteLength !== 4 * (n * 11 + ni)) throw Error("Размер 3D-модели изменился. Обновите страницу.");
  const planes = new Uint8Array(raw, 0, n * 44);
  const out = new Uint32Array(raw.byteLength / 4);
  for (let c = 0; c < 11; c++) {
    let word = 0;
    for (let start = c * n * 4, a = start, dest = c; a < start + n; a++, dest += 11) {
      const diff = planes[a] | (planes[a+n] << 8) | (planes[a+2*n] << 16) | (planes[a+3*n] << 24);
      word = (word + diff) >>> 0;
      out[dest] = word;
    }
  }
  const steps = new Uint32Array(raw, n * 44);
  let index = 0;
  for (let j = 0; j < ni; j++) {
    index = (index + steps[j]) >>> 0;
    out[n * 11 + j] = index;
  }
  return out.buffer;
}
async function loadWorld(progress = () => {}, baking = false) {
  trackTransfer(progress);
  const textures = Promise.all([readData("world.json"), readData("maps.json")]).then(async ([world, maps]) => {
    const pictures = [...maps, {name: "evening"}, {name: "day"}, {name: "district"}];
    let complete = 0;
    const images = await Promise.all(pictures.map(async t => {
      const im = await imageData(t.name);
      if (!reportTransfer) progress(Math.round(6 + 57 * ++complete / pictures.length));
      return im;
    }));
    return {world, maps, images};
  });
  const [wire, {world, maps, images}, radiance] = await Promise.all([
    unpack(packedMesh ? "mesh.gz" : "flat.gz"),
    textures,
    baking ? null : imageData("gloss"),
  ]);
  const raw = packedMesh ? restoreMesh(wire, world.nv, world.ni) : wire;
  if (raw.byteLength !== 4 * (world.nv * 11 + world.ni))
    throw Error("Версии геометрии и материалов различаются. Обновите страницу.");
  const vertices = new Float32Array(raw, 0, world.nv * 11);
  const indices = new Uint32Array(raw, world.nv * 44, world.ni);
  const styles = [
    "",
    "glass",
    "mirror",
    "leaf",
    "fabric",
    "drape",
    "print",
    "screen",
    "trees",
    "sky",
    "decal",
    "frost",
  ];
  let mat = [];
  for (let m of world.materials) {
    const tex = maps.findIndex((mp) => mp.name === m.tex);
    const avg = m.mean || (tex >= 0 && (tex < 6 || tex === 12) ? maps[tex].avg : [1, 1, 1]);
    mat.push(
      ...m.color,
      m.rough,
      tex,
      m.metal,
      m.em,
      m.mix,
      m.opacity,
      styles.indexOf(m.style),
      0,
      0,
      ...avg,
      1,
    );
  }
  if (!reportTransfer) progress(65);
  return { world, maps, images, vertices, indices, radiance, params: new Float32Array(mat) };
}

// Each mirror is defined by its centre and the unit normal into the room.
// Reflect three camera axes independently, preserving the XR asymmetry and handedness.
function mirrorView(eye, axes, mirror) {
  const [x, y, z, width, height, nx, ny, zone] = mirror;
  const signed = (eye[0] - x) * nx + (eye[1] - y) * ny;
  if (signed < 0.001) return null;
  const origin = [eye[0] - 2 * signed * nx, eye[1] - 2 * signed * ny, eye[2]];
  const basis = Array.from(axes);
  for (let i = 0; i < 9; i += 3) {
    const d = basis[i] * nx + basis[i + 1] * ny;
    basis[i] -= 2 * d * nx;
    basis[i + 1] -= 2 * d * ny;
  }
  return { origin, basis, plane: [nx, ny, 0, -nx * x - ny * y], zone };
}
