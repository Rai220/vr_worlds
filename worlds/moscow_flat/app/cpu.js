// The fallback uses the same world and animated mesh. No WebGL context required.
class HouseCPU {
  static async create(canvas, data) {
    let wasm = await WebAssembly.instantiate(await readAsset("cpu.wasm"), {});
    return new HouseCPU(canvas, data, wasm.instance.exports);
  }
  constructor(canvas, data, wasm) {
    this.cpu = true;
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.data = data;
    this.wasm = wasm;
    this.mem = wasm.memory;
    this.end = wasm.__heap_base.value;
    this.w = this.h = 0;
    const put = (a) => this.alloc(a.byteLength, a);
    let v = put(data.vertices),
      i = put(data.indices),
      s = this.alloc(data.world.nv * 28),
      tags = put(data.params),
      mask = this.alloc(data.world.nv);
    let response = new Uint8Array(65536);
    for (let a = 0; a < 256; a++)
      for (let k = 0; k < 256; k++) {
        const w = (a / 255) ** 2.2 * 6.4 * (k / 255) ** (1 / 0.38);
        const c = (0.46 * 1.35 * w) / (0.74 + 0.86 * w) + (0.54 * 1.17 * w) / (0.69 + w);
        response[256 * a + k] = Math.round(255 * clamp(1.07 * c ** (1 / 2.2) - 0.034, 0, 1));
      }
    wasm.init(v, i, s, tags, data.world.materials.length, put(response), mask);
    let buffer = document.createElement("canvas");
    let ctx = buffer.getContext("2d", { willReadFrequently: true, colorSpace: "srgb" });
    data.images.forEach((pic, index) => {
      let w = (buffer.width = pic.width),
        h = (buffer.height = pic.height);
      ctx.drawImage(pic, 0, 0);
      const slot =
        index===data.maps.length+2?22:index < 10 ? index : index < data.maps.length ? index + 2 : index - (data.maps.length - 10);
      wasm.texture(slot, 0, put(ctx.getImageData(0, 0, w, h).data), w, h);
      if (index < data.maps.length)
        for (let l = 1; l < 5; l++) {
          w >>= 1;
          h >>= 1;
          wasm.texture(slot, l, this.alloc(4 * w * h), w, h);
        }
    });
    buffer.width = buffer.height = 1;
    let m = data.animal;
    this.dv = put(m.vertices);
    this.di = put(m.indices);
    this.tmp = this.alloc(m.n * 28);
    this.rig = this.alloc(30 * 48);
    this.state = this.alloc(16 * 4);
    this.fixed = this.end;
  }
  alloc(bytes, a) {
    let k = (this.end + 15) & ~15;
    this.end = k + bytes;
    if (this.end > this.mem.buffer.byteLength)
      this.mem.grow(Math.ceil((this.end - this.mem.buffer.byteLength) / 65536));
    if (a)
      new Uint8Array(this.mem.buffer, k, bytes).set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
    return k;
  }
  resize(w, h) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.end = this.fixed;
    this.key = "";
    let n = 4 * w * h;
    let p = this.alloc(n),
      d = this.alloc(n),
      b = this.alloc(n),
      e = this.alloc(n);
    this.wasm.screen(p, d, b, e, w, h, this.alloc(n));
    this.im = new ImageData(new Uint8ClampedArray(this.mem.buffer, p, n), w, h);
  }
  render(cam, env, output = {}) {
    let list = [
      cam.eyeX ?? cam.x,
      cam.y,
      cam.z,
      ...basisOf(cam.yaw, cam.pitch),
      (0.5 * this.h) / Math.tan(0.5 * cam.fov),
      env.noon,
    ];
    let key = list.map((x) => Math.round(x * 100000)).join(",");
    let same = key === this.key;
    const w = this.wasm,
      world = this.data.world,
      d = this.dog;
    const pose = new Float32Array(this.mem.buffer, this.state, 16);
    const start = (vals, restore) => {
      pose.set(vals);
      w.view(this.state, world.nv, restore ? 1 : 0);
    };
    const paint = (mirrored) => {
      for (const [name, z, start, size, surfaceId] of world.ranges) {
        if (name === "glass" || (mirrored && name === "mirror")) continue;
        w.batch(start, size, { home: 0, mirror: 1, city: 2, sky: 3 }[name], surfaceId ?? z);
      }
    };
    if (d?.show) new Float32Array(this.mem.buffer, this.rig, d.rig.length).set(d.rig);
    const dog = () => {
      if (d?.show) w.dog(this.dv, this.di, d.source.n, d.source.ni, this.rig, this.tmp, d.blink, d.x, d.y);
    };
    if (!same) {
      start(list, false);
      paint(false);
      w.save();
      this.key = key;
    }
    // Keep the unreflected static layer cached, even when the dog moves.
    let fresh = false;
    for (const [index, mirror] of world.mirrors.entries()) {
      const view = mirrorView(list, list.slice(3, 12), mirror);
      if (!view || !w.beginMirror(index)) continue;
      start([...view.origin, ...view.basis, list[12], list[13]], false);
      paint(true);
      dog();
      w.finishMirror();
      fresh = true;
    }
    if (same || fresh) start(list, true);
    dog();
    this.ctx.putImageData(this.im, output.viewport?.x || 0, 0);
  }
}
