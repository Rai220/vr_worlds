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
async function readAsset(name) {
  if (typeof resources !== "undefined") {
    const str = atob(resources[name]);
    const data = new Uint8Array(str.length);
    for (let i = 0; i < str.length; i++) data[i] = str.charCodeAt(i);
    return data;
  }
  const version = typeof resourceVersion==="undefined" ? "" : resourceVersion[name];
  const r = await fetch("assets/" + name + (version ? "?v=" + version : ""));
  if (!r.ok) throw new Error("Не получен ресурс " + name + " (" + r.status + ")");
  return new Uint8Array(await r.arrayBuffer());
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
async function loadWorld(progress = () => {}, baking = false) {
  const [world, maps] = await Promise.all([readData("world.json"), readData("maps.json")]);
  progress(10);
  let complete = 0;
  const pictures = [...maps, { name: "evening" }, { name: "day" }, {name:"district"}];
  const imgs = Promise.all(
    pictures.map(async (t) => {
      const im = await imageData(t.name);
      progress(10 + 4 * ++complete);
      return im;
    }),
  );
  const [raw, images, radiance] = await Promise.all([
    unpack("flat.gz"),
    imgs,
    baking ? null : imageData("gloss"),
  ]);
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
  progress(65);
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
