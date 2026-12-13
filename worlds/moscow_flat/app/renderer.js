function perspective(fov, aspect) {
  const y = 1 / Math.tan(fov * 0.5),
    z = 0.033,
    f = 750;
  return [y / aspect, 0, 0, 0, 0, y, 0, 0, 0, 0, -(f + z) / (f - z), -1, 0, 0, (-2 * f * z) / (f - z), 0];
}
class HouseGPU {
  constructor(canvas, data, gl) {
    this.canvas = canvas;
    this.data = data;
    this.gl = gl;
    this.cpu = false;
    this.w = this.h = 0;
    this.textures = {};
    this.prog = {};
    this.empty = gl.createVertexArray();
    this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    this.program("world", WORLD_VS, WORLD_FS);
    this.program("screen", SCREEN_VS, SCREEN_FS);
    this.model = gl.createVertexArray();
    gl.bindVertexArray(this.model);
    this.attribBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.attribBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, data.vertices, gl.STATIC_DRAW);
    this.index = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
    let k = 0;
    for (const [i, n] of [3, 3, 2, 2, 1].entries()) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, 4 * k);
      k += n;
    }
    gl.bindVertexArray(null);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    // Shared 1024 px array for boards and stone. This leaves three sampler
    // slots for fabric, the specimens and room probes on a 16-unit device.
    this.wood = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.wood);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 11, gl.RGBA8, 1024, 1024, 4);
    // A separate array keeps the outdoor photo sheets at native resolution.
    this.street=gl.createTexture();
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.street);
    // Store small printed artwork as another slice rather than using an
    // extra sampler. The fragment shader already uses all 16 units.
    const sheets = [7, 15, 16, 17, 18, 19, 20];
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,11,gl.RGBA8,1254,1254,sheets.length);
    for(const [k,i] of sheets.entries()){
      const im=data.images[i];
      if(im.width!==1254||im.height!==1254)throw Error("Размер карты фасада "+i);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,k,1254,1254,1,gl.RGBA,gl.UNSIGNED_BYTE,im);
    }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    if(this.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY,this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(6,gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.activeTexture(gl.TEXTURE0);
    // Separate outdoor lighting and combine the two interior exposures.
    gl.activeTexture(gl.TEXTURE13);
    this.indoor=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,this.indoor);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,data.world.width,data.world.height,2);
    for(let i=0;i<2;i++){
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,data.world.width,data.world.height,1,gl.RGBA,gl.UNSIGNED_BYTE,data.images[data.maps.length+i]);
    }
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    for (const [i, im] of data.images.entries()) {
      if(i===data.maps.length||i===data.maps.length+1)continue;
      if(i===data.maps.length+2){
        this.tex("district",im.width,im.height,gl.RGBA8,gl.UNSIGNED_BYTE,im,{mips:true,aniso:true});
        continue;
      }
      if(i===7 || (i>=15&&i<data.maps.length)) continue;
      if (i < 3 || i === 4) {
        if (im.width !== 1024 || im.height !== 1024) throw Error("Размер текстуры дерева");
        gl.texSubImage3D(
          gl.TEXTURE_2D_ARRAY,
          0,
          0,
          0,
          i === 4 ? 3 : i,
          1024,
          1024,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          im,
        );
        continue;
      }
      this.tex("m" + i, im.width, im.height, gl.RGBA8, gl.UNSIGNED_BYTE, im, {
        mips: i < data.maps.length,
        repeat: i < 6 || i === 7 || i === 12,
        aniso: i < data.maps.length,
      });
    }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    if (this.aniso)
      gl.texParameterf(
        gl.TEXTURE_2D_ARRAY,
        this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
    const atlas = data.radiance;
    if (atlas)
      this.tex("gloss", atlas.width, atlas.height, gl.RGBA8, gl.UNSIGNED_BYTE, atlas, { mips: true });
    this.probeParams = new Float32Array(data.world.probes.flat());
    // Static frustum bounds use the same index ranges as the rasterizer.
    this.bounds = new Map();
    for (const range of data.world.ranges) {
      const [layer, zone, first, count] = range;
      if (layer === "sky" || layer === "city") continue;
      const lo = [Infinity, Infinity, Infinity],
        hi = [-Infinity, -Infinity, -Infinity];
      for (let i = first; i < first + count; i++) {
        const idx = 11 * data.indices[i];
        for (let k = 0; k < 3; k++) {
          const x = data.vertices[idx + k];
          if (x < lo[k]) lo[k] = x;
          if (x > hi[k]) hi[k] = x;
        }
      }
      this.bounds.set(range, [
        ...lo.map((x, i) => (x + hi[i]) * 0.5),
        ...lo.map((x, i) => (hi[i] - x) * 0.5 + 0.036),
      ]);
    }
    this.lampIndex = Array.from({ length: 9 }, () => []);
    this.lampData = new Float32Array(64 * 4);
    for (const [x, y, z, r, red, green, blue] of data.world.lights) {
      const region = data.world.rooms.find(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
      if (region) this.lampIndex[region[4]].push(x, y, z, r, red, green, blue, 0);
    }
    let start = 0;
    this.lampIndex = this.lampIndex.map((lamps) => {
      this.lampData.set(lamps, 8 * start);
      let pair = [start, lamps.length / 8];
      start += pair[1];
      return pair;
    });
    this.tex("palette", 4, data.world.materials.length, gl.RGBA32F, gl.FLOAT, data.params, {
      nearest: true,
    });
    this.tex("dummy", 1, 1, gl.RGBA8, gl.UNSIGNED_BYTE, new Uint8Array([114, 112, 117, 255]), {
      nearest: true,
    });
    if (gl.getError() || gl.isContextLost()) throw Error("Загрузка текстур не завершена");
  }
  program(name, vs, fs) {
    const gl = this.gl,
      p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, GLHEAD + source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(name + " · " + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + " · " + gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const key = gl.getActiveUniform(p, i).name;
      u[key.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, key);
    }
    this.prog[name] = { p, u };
  }
  use(name) {
    const gl = this.gl,
      { p, u } = this.prog[name];
    gl.useProgram(p);
    if (u.eye) gl.uniform3fv(u.eye, this.eye);
    if (u.basis) gl.uniformMatrix3fv(u.basis, false, this.basis);
    if (u.projection) gl.uniformMatrix4fv(u.projection, false, this.proj);
    if (u.timeS) gl.uniform1f(u.timeS, this.time);
    if (u.noon) gl.uniform1f(u.noon, this.noon);
    return u;
  }
  bind(i, name) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[name]);
  }
  tex(name, w, h, format, type, source, options = {}) {
    const g = this.gl,
      t = (this.textures[name] = g.createTexture()),
      f = options.nearest ? g.NEAREST : g.LINEAR;
    g.bindTexture(g.TEXTURE_2D, t);
    for (let k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
      g.texParameteri(g.TEXTURE_2D, k, options.repeat ? g.REPEAT : g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, options.mips ? g.LINEAR_MIPMAP_LINEAR : f);
    if (options.aniso && this.aniso) {
      g.texParameterf(
        g.TEXTURE_2D,
        this.aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, g.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
    }
    if (source?.width) g.texImage2D(g.TEXTURE_2D, 0, format, g.RGBA, type, source);
    else g.texImage2D(g.TEXTURE_2D, 0, format, w, h, 0, g.RGBA, type, source);
    if (options.mips) g.generateMipmap(g.TEXTURE_2D);
    return t;
  }
  xrFiltering(inXR) {
    this.inXR = inXR;
  }
  target(name, w, h, aa = 0, depth = true) {
    const g = this.gl;
    const f = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, f);
    const bufs = [];
    const rb = (attachment, type) => {
      const b = g.createRenderbuffer();
      g.bindRenderbuffer(g.RENDERBUFFER, b);
      bufs.push(b);
      if (aa) g.renderbufferStorageMultisample(g.RENDERBUFFER, aa, type, w, h);
      else g.renderbufferStorage(g.RENDERBUFFER, type, w, h);
      g.framebufferRenderbuffer(g.FRAMEBUFFER, attachment, g.RENDERBUFFER, b);
    };
    if (aa) rb(g.COLOR_ATTACHMENT0, g.RGBA8);
    else
      g.framebufferTexture2D(
        g.FRAMEBUFFER,
        g.COLOR_ATTACHMENT0,
        g.TEXTURE_2D,
        this.tex(name, w, h, g.RGBA8, g.UNSIGNED_BYTE, null),
        0,
      );
    const hasViewDepth=name==="picture"&&!aa;
    let z=null;
    if(hasViewDepth){
      z=this.textures.sceneDepth=g.createTexture();
      g.bindTexture(g.TEXTURE_2D,z);
      g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,w,h);
      for(const key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,key,g.NEAREST);
      for(const key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE);
      g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,z,0);
    }else if (depth) rb(g.DEPTH_ATTACHMENT, g.DEPTH_COMPONENT24);
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Видеокарте не хватает памяти для кадра");
    return {
      f,
      w,
      h,
      release: () => {
        g.deleteFramebuffer(f);
        if(z)g.deleteTexture(z);
        for (const b of bufs) g.deleteRenderbuffer(b);
        if (!aa) g.deleteTexture(this.textures[name]);
      },
    };
  }
  resize(w, h, kind = "screen") {
    const g = this.gl;
    let aa = kind === "xr" || w * h > 3400000 || this.low ? 0 : Math.min(4, g.getParameter(g.MAX_SAMPLES));
    if (this.w === w && this.h === h && aa === this.samples && this.main) return;
    this.w = w;
    this.h = h;
    this.samples = aa;
    this.main?.release();
    this.mirror?.release();
    this.resolve?.release();
    this.resolve = null;
    this.mirror = null;
    g.activeTexture(g.TEXTURE0);
    this.main = this.target("picture", w, h, aa);
    if (aa) this.resolve = this.target("picture", w, h, 0, false);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  setWorld(clipped) {
    const g = this.gl,
      u = this.use("world");
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D_ARRAY, this.wood);
    g.uniform1i(u.wood, 0);
    this.bind(1, "m13");
    g.uniform1i(u.fibres, 1);
    this.bind(2, this.data.radiance ? "gloss" : "dummy");
    g.uniform1i(u.gloss, 2);
    g.uniform1i(u.hasProbes, this.data.radiance ? 1 : 0);
    g.uniform3fv(u.probes, this.probeParams);
    g.uniform4fv(u.lamps, this.lampData);
    g.activeTexture(g.TEXTURE13);
    g.bindTexture(g.TEXTURE_2D_ARRAY,this.indoor);
    g.uniform1i(u.indoorLight,13);
    this.bind(14,"district");g.uniform1i(u.streetLight,14);
    for (let i = 3; i < 13; i++) {
      if(i===7){
        g.activeTexture(g.TEXTURE7);
        g.bindTexture(g.TEXTURE_2D_ARRAY,this.street);
        g.uniform1i(u.street,7);
        continue;
      }
      this.bind(i, "m" + (i===4?14:i));
      g.uniform1i(u["t" + i], i);
    }
    this.bind(16, "palette"); // vertex stage, the sixteen fragment units are occupied
    g.uniform1i(u.palette, 16);
    this.bind(15, clipped || !this.mirror ? "dummy" : "reflect");
    g.uniform1i(u.reflected, 15);
    g.uniform2f(u.pixelScale, 1 / this.w, 1 / this.h);
    g.uniform4fv(u.clipPlane, clipped ? this.clip : [0, 0, 0, 1]);
    let dog = this.dog;
    if (dog && dog.show) {
      g.uniform3f(u.dogpos, dog.x, dog.y, 0);
      g.uniform3fv(u.paws, dog.paws.flat());
      g.uniform3f(u.dogdir, Math.sin(dog.yaw), Math.cos(dog.yaw), 0);
    } else g.uniform3f(u.dogpos, 200, 200, 200);
    g.bindVertexArray(this.model);
    return u;
  }
  inFrustum(b) {
    if (!b) return true;
    const p = this.proj,
      a = this.basis;
    const x = b[0] - this.eye[0],
      y = b[1] - this.eye[1],
      z = b[2] - this.eye[2];
    for (let j = 0; j < 4; j++) {
      const i = (j >> 1) * 3,
        s = j % 2 === 0 ? 1 : -1,
        k = s * p[j < 2 ? 0 : 5],
        f = 1 - s * p[j < 2 ? 8 : 9];
      const nx = k * a[i] + f * a[6],
        ny = k * a[i + 1] + f * a[7],
        nz = k * a[i + 2] + f * a[8];
      if (nx * x + ny * y + nz * z + Math.abs(nx) * b[3] + Math.abs(ny) * b[4] + Math.abs(nz) * b[5] < 0)
        return false;
    }
    return true;
  }
  mirrorBounds(mirror) {
    const [x, y, z, w, h, nx, ny, zone] = mirror,
      [ex, ey, ez] = this.eye,
      a = this.basis,
      p = this.proj;
    // Keep a view through an open bathroom door, including glancing rays
    // that only reach the far rim. Two eyes may have different footprints.
    if (zone === 6 && ey > -3.82) {
      const at = (dy) => ex + ((x - ex) * (-3.86 - ey)) / (dy - ey);
      if (at(y - w / 2) > 1.4 || at(y + w / 2) < 0.55) return null;
    }
    if (zone === 6 && (ey < -5.68 || ex > 2.04 || ex < -0.91)) return null;
    if (zone === 5 && ex < 1.03) {
      const at = (dx) => ey + ((y - ey) * (1.05 - ex)) / (dx - ex);
      const l = at(x - w / 2),
        r = at(x + w / 2);
      if (Math.min(l, r) > -1.48 || Math.max(l, r) < -2.34) return null;
    }
    if (zone === 5 && ex >= 1.03 && (ey > -0.66 || ey < -2.45)) return null;
    if (zone === 7 && (ey > -2.15 || ex < -1.1 || (ex < 2.04 && ey < -3.79) || (ex > 1.015 && ey > -2.44)))
      return null;
    let near = 0,
      lo = Infinity,
      hi = -Infinity,
      bottom = Infinity,
      top = -Infinity;
    for (const u of [-w / 2, w / 2])
      for (const v of [-h / 2, h / 2]) {
        const X = x - ny * u - ex,
          Y = y + nx * u - ey,
          Z = z + v - ez;
        const d = X * a[6] + Y * a[7] + Z * a[8];
        if (d < 0.025) {
          near++;
          continue;
        }
        const sx = (p[0] * (X * a[0] + Y * a[1] + Z * a[2])) / d - p[8];
        const sy = (p[5] * (X * a[3] + Y * a[4] + Z * a[5])) / d - p[9];
        lo = Math.min(lo, sx);
        hi = Math.max(hi, sx);
        bottom = Math.min(bottom, sy);
        top = Math.max(top, sy);
      }
    if (near === 4) return null;
    if (near) return [0, 0, this.w, this.h];
    const x0 = Math.max(0, Math.floor((lo + 1) * 0.5 * this.w) - 3);
    const y0 = Math.max(0, Math.floor((bottom + 1) * 0.5 * this.h) - 3);
    const x1 = Math.min(this.w, Math.ceil((hi + 1) * 0.5 * this.w) + 3);
    const y1 = Math.min(this.h, Math.ceil((top + 1) * 0.5 * this.h) + 3);
    if (x1 <= x0 || y1 <= y0) return null;
    return [x0, y0, x1 - x0, y1 - y0];
  }
  reflectRoom(mirrorId) {
    const m = this.data.world.mirrors[mirrorId];
    if (!m) return false;
    const view = mirrorView(this.eye, this.basis, m);
    if (!view) return false;
    const bounds = this.mirrorBounds(m);
    if (!bounds) return false;
    // Limit shading to the projected glass, but keep one texel per output pixel.
    if (!this.mirror) this.mirror = this.target("reflect", this.w, this.h);
    const eye = this.eye,
      basis = this.basis;
    this.eye = view.origin;
    this.basis = view.basis;
    this.clip = view.plane;
    this.draw(this.mirror, true, null, bounds);
    this.eye = eye;
    this.basis = basis;
    const g = this.gl;
    g.disable(g.SCISSOR_TEST);
    g.bindFramebuffer(g.FRAMEBUFFER, this.main.f);
    g.viewport(0, 0, this.w, this.h);
    return true;
  }
  draw(target, clipped, rays, bounds) {
    const g = this.gl;
    g.bindFramebuffer(g.FRAMEBUFFER, target.f);
    g.viewport(0, 0, target.w, target.h);
    if (bounds) {
      g.enable(g.SCISSOR_TEST);
      g.scissor(...bounds);
    } else g.disable(g.SCISSOR_TEST);
    g.enable(g.DEPTH_TEST);
    g.depthMask(true);
    g.depthFunc(g.LEQUAL);
    g.disable(g.BLEND);
    g.disable(g.CULL_FACE);
    g.clearColor(0.71, 0.81, 0.88, 1);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    let u = this.setWorld(clipped);
    for (const range of this.data.world.ranges) {
      const [k, zone, first, count] = range;
      if (k === "glass" || (clipped && k === "mirror")) continue;
      if (!this.inFrustum(this.bounds.get(range))) continue;
      if (k === "mirror") {
        if (!this.reflectRoom(range[4])) continue;
        u = this.setWorld(false);
      }
      g.uniform1i(u.zone, zone);
      g.uniform2iv(u.lampRange, this.lampIndex[zone]);
      g.uniform1i(u.layer, { home: 0, mirror: 1, city: 2, sky: 3 }[k]);
      g.drawElements(g.TRIANGLES, count, g.UNSIGNED_INT, first * 4);
    }
    if (this.dog?.show) {
      this.actor.render(this, clipped);
      u = this.setWorld(clipped);
    }
    g.enable(g.BLEND);
    g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.depthMask(false);
    g.uniform1i(u.layer, 4);
    for (const [k, z, start, n] of this.data.world.ranges)
      if (k === "glass") {
        g.uniform1i(u.zone, z);
        g.drawElements(g.TRIANGLES, n, g.UNSIGNED_INT, start * 4);
      }
    g.depthMask(true);
    g.disable(g.BLEND);
    if (rays?.length) drawPointers(this, rays);
    g.bindVertexArray(null);
  }
  render(cam, env = {}, output = {}) {
    const g = this.gl;
    this.eye = output.eye || [cam.eyeX ?? cam.x, cam.y, cam.z];
    this.basis = output.basis || basisOf(cam.yaw, cam.pitch);
    this.proj = output.proj || perspective(cam.fov, this.w / this.h);
    this.time = env.t || 0;
    this.noon = env.noon || 0;
    this.draw(this.main, false, output.rays);
    if (this.resolve) {
      g.bindFramebuffer(g.READ_FRAMEBUFFER, this.main.f);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.resolve.f);
      g.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT, g.NEAREST);
    }
    const vp = output.viewport || {
      x: 0,
      y: 0,
      width: g.drawingBufferWidth,
      height: g.drawingBufferHeight,
    };
    g.bindFramebuffer(g.FRAMEBUFFER, output.buffer || null);
    g.viewport(vp.x, vp.y, vp.width, vp.height);
    g.disable(g.DEPTH_TEST);
    const u = this.use("screen");
    this.bind(14, "picture");
    g.uniform1i(u.picture, 14);
    this.bind(15,"sceneDepth");
    g.uniform1i(u.sceneDepth,15);
    g.uniform1i(u.stereo,this.inXR?1:0);
    g.uniform2f(u.pixel, 1 / this.w, 1 / this.h);
    g.uniform1f(u.sharp,this.inXR?.035:.021);
    g.bindVertexArray(this.empty);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindVertexArray(null);
  }
}
