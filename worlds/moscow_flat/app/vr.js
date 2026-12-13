/* Sony PS VR2 via the PC adapter, SteamVR/OpenXR and desktop WebXR.
   The local-floor lifecycle and per-hand inputs follow ps_vr2_room.
   WebXR uses the same depth-tested world as the desktop view. Each XRView
   supplies its own optical centre, pose and viewport, including headset roll. */
function drawPointers(gpu, rays) {
  const gl = gpu.gl;
  if (!gpu.prog.pointer)
    gpu.program(
      "pointer",
      `
uniform vec3 origin,hit;
out float endCap;
void main(){
 int i=gl_VertexID, j=i%6;
 float t=j==0||j==1||j==3?0.:1.;
 float side=(j==0||j==3||j==5)?-1.:1.;
 vec3 p;
 if(i<6){
  vec3 offset=normalize(cross(hit-origin,eye-origin)+vec3(.000001))*side;
  p=mix(origin,hit,t)+offset*mix(.0023,.011,t);
  endCap=0.;
 }else{
  float a=(float(i/6-1)+t)*(2.*PI/48.);
  vec2 xy=hit.xy+vec2(cos(a),sin(a))*(.146+side*.013);
  p=vec3(xy,groundHeight(xy)+.031);
  endCap=1.;
 }
 gl_Position=projectP(p);
}`,
      `
uniform vec3 tint;
in float endCap; out vec4 frag;
void main(){frag=vec4(tint*(1.+endCap),1.);}`,
    );
  const u = gpu.use("pointer");
  gl.bindVertexArray(gpu.empty);
  gl.disable(gl.CULL_FACE);
  for (const r of rays) {
    gl.uniform3fv(u.origin, r.origin);
    gl.uniform3fv(u.hit, r.hit);
    gl.uniform3fv(u.tint, r.valid ? [0.12, 0.93, 0.76] : [0.94, 0.18, 0.08]);
    gl.drawArrays(gl.TRIANGLES, 0, r.valid ? 294 : 6);
  }
}

const VR_SCALES = [100, 125, 80];
const VR_PREF = "moscow_flat.psvr2.percent";
function createVRLayer(session, gl) {
  // Keep the runtime recommendation when it exceeds the native scale.
  let factor = 1;
  try {
    const native = XRWebGLLayer.getNativeFramebufferScaleFactor?.(session);
    if (Number.isFinite(native) && native > 1) factor = native;
  } catch {}
  const create = (framebufferScaleFactor) =>
    new XRWebGLLayer(session, gl, {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      ignoreDepthValues: true,
      framebufferScaleFactor,
    });
  try {
    return create(factor);
  } catch (err) {
    if (factor === 1 || gl.isContextLost()) throw err;
    return create(1);
  }
}

class FlatVR {
  constructor() {
    this.session = null;
    this.pending = this.split = false;
    this.available = false;
    this.resolution = null;
    this.noticeUntil = 0;
    this.percent = 100;
    this.activeRays = new Set();
    this.frames = 0;
    this.eyeViews = [];
    this.imu = (e) => this.orient(e);
    this.compat = () => this.check();
    this.onFrame = (t, frame) => {
      if (!this.session || this.session !== frame.session) return;
      try {
        this.draw(t, frame);
        if (this.session) this.session.requestAnimationFrame(this.onFrame);
      } catch (err) {
        console.error("WebXR", err);
        this.failure = "Показ в шлеме прерван. " + err.message;
        this.finish();
      }
    };
  }
  setPercent(percent, save = true) {
    if (!VR_SCALES.includes(percent)) percent = 100;
    this.percent = percent;
    $("#vrQuality").value = String(percent);
    $("#vrScaleHint").textContent = {
      100: "Полное разрешение WebXR. Прогулка сохраняет его и при падении частоты кадров.",
      125: "Дополнительная детализация за счёт рендера в большем размере. Нагрузка на видеокарту возрастёт.",
      80: "Снижает нагрузку на видеокарту. Изображение будет мягче.",
    }[percent];
    if (save) {
      try {
        localStorage.setItem(VR_PREF, String(percent));
      } catch {}
    }
    if (this.session) {
      this.roomLabel = "";
      this.notice = null;
      this.noticeUntil = performance.now() + 3100;
    }
  }
  wire() {
    let saved = 100;
    try {
      saved = Number(localStorage.getItem(VR_PREF));
    } catch {}
    const override = Number(new URLSearchParams(location.search).get("vr"));
    this.setPercent(VR_SCALES.includes(override) ? override : saved, false);
    $("#vrQuality").onchange = (event) => this.setPercent(Number(event.target.value));
    $("#enterXR").onclick = () => this.enter();
    $("#splitStart").onclick = () => this.startSplit();
    $("#splitEnd").onclick = () => this.stopSplit();
    $("#recenter").onclick = () => {
      this.angles = null;
      hero.pitch = 0;
    };
    $("#checkXR").onclick = () => this.check();
    $("#vrBtn").addEventListener("click", () => this.check());
    navigator.xr?.addEventListener?.("devicechange", this.compat);
    document.addEventListener("fullscreenchange", () => {
      if (this.split && this.wentFull && !document.fullscreenElement) this.stopSplit();
    });
  }
  async check() {
    if (this.pending || this.session) return;
    let ok = false,
      status = "";
    if (!window.isSecureContext) status = "Откройте прогулку на ПК по HTTPS для подключения PS VR2.";
    else if (!renderer?.gl || renderer.cpu)
      status = "Сейчас включён просмотр без WebGL. Для PS VR2 нужны WebGL 2 и WebXR на игровом ПК.";
    else if (!navigator.xr)
      status = "WebXR недоступен. Откройте сайт на ПК с Windows в Chrome или Edge после запуска SteamVR.";
    else {
      try {
        ok = await navigator.xr.isSessionSupported("immersive-vr");
      } catch (e) {}
      if (this.pending || this.session) return;
      status = ok
        ? "WebXR готов. Встаньте в центре игровой зоны и посмотрите прямо."
        : "Шлем не найден. Подключите PS VR2 к ПК, запустите SteamVR и проверьте подключение ещё раз.";
    }
    this.available = ok;
    $("#vrStatus").textContent = status;
    $("#vrRender").hidden = !ok && !this.resolution;
    $("#enterXR").hidden = !ok;
    $("#checkXR").hidden = ok;
    $("#psSetup").hidden = ok;
    $("#xrControls").hidden = false;
    $("#vrBtn").classList.toggle("supported", ok);
  }
  async enter() {
    if (!ready || this.pending || this.session || this.split || renderer.cpu) return;
    this.pending = true;
    this.failure = "";
    $("#enterXR").disabled = true;
    let session;
    try {
      // Keep requestSession directly inside the user-activation handler.
      session = await navigator.xr.requestSession("immersive-vr", {
        requiredFeatures: ["local-floor"],
      });
      this.session = session;
      session.addEventListener("end", () => this.restore(session), { once: true });
      cancelAnimationFrame(raf);
      raf = 0;
      panel("");
      hero.stop();
      releaseAll();
      if (document.pointerLockElement) document.exitPointerLock();
      this.savedSway = hero.sway;
      hero.sway = 0;
      const gl = renderer.gl;
      if (gl.makeXRCompatible) await gl.makeXRCompatible();
      if (session !== this.session) return;
      if (gl.isContextLost() || renderer.gl !== gl)
        throw Error("Не удалось подключить графический процессор.");
      const layer = createVRLayer(session, gl);
      const dims = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
      const maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      this.maxSize = [Math.min(dims[0], maxTexture), Math.min(dims[1], maxTexture)];
      this.layer = layer;
      session.updateRenderState({ baseLayer: layer, depthNear: 0.035, depthFar: 760 });
      this.space = await session.requestReferenceSpace("local-floor");
      if (session !== this.session) return;
      this.space.addEventListener("reset", () => {
        this.previous = null;
      });
      session.addEventListener("selectstart", (e) => this.activeRays.add(e.inputSource));
      session.addEventListener("selectend", (e) => this.activeRays.delete(e.inputSource));
      session.addEventListener("select", (e) => {
        if (!this.previous) return;
        const aim = this.aim(e.frame, e.inputSource);
        if (aim?.valid) this.land(aim.hit);
      });
      session.addEventListener("squeeze", (event) => {
        if (event.inputSource.handedness === "right")
          changeDog(dog.mode === "follow" ? "stroll" : "follow", false);
        else setDay(sky.target < 0.5, false);
      });
      session.addEventListener("inputsourceschange", (e) => {
        for (const s of e.removed) this.activeRays.delete(s);
      });
      session.addEventListener("visibilitychange", () => {
        this.last = 0;
        this.previous = null;
        releaseAll();
        sound.pause(session.visibilityState !== "visible");
      });
      this.previous = null;
      this.last = this.frames = 0;
      this.turnLatch = this.homeRequested = false;
      this.nextRoom = false;
      this.roomNumber = Math.max(0, hero.activeStop);
      this.roomLabel = "";
      this.buttons = new WeakMap();
      this.noticeUntil = 0;
      this.sizingKey = "";
      this.notice = null;
      this.activeRays.clear();
      this.eyeViews = [];
      renderer.xrFiltering(true);
      this.pending = false;
      session.requestAnimationFrame(this.onFrame);
    } catch (err) {
      this.failure =
        err.name === "NotAllowedError"
          ? "Доступ к шлему не разрешён."
          : "Не удалось войти в VR. " + err.message;
      if (session && this.session === session) await this.finish();
      else {
        $("#vrStatus").textContent = this.failure;
        this.pending = false;
      }
    } finally {
      $("#enterXR").disabled = false;
    }
  }
  async finish() {
    const s = this.session;
    if (!s) return;
    try {
      await s.end();
    } catch (e) {
      console.info(e.message);
    }
    this.restore(s);
  }
  restore(session) {
    if (!session || session !== this.session) return;
    this.activeRays.clear();
    this.pending = false;
    this.session = this.previous = this.layer = this.space = null;
    this.noticeUntil = 0;
    this.notice = null;
    if (renderer.gl && !renderer.gl.isContextLost()) renderer.xrFiltering(false);
    if (this.resolution) {
      const el = $("#vrResult");
      el.hidden = false;
      el.textContent = "Последний сеанс · " + this.resolution.label;
    }
    releaseAll();
    hero.sway = this.savedSway ?? 0.76;
    hero.pitch = clamp(hero.pitch, -1.4, 1.4);
    hero.z = hero.ground + hero.eyeHeight;
    last = 0;
    paused = document.hidden;
    sound.pause(paused);
    if (ready && !switching) {
      fit();
      play();
      this.check();
      if (this.failure) {
        panel("vr");
        $("#vrStatus").textContent = this.failure;
        $("#psSetup").hidden = false;
        notify(this.failure, 4600);
      }
    }
  }
  // Transform a direction in the headset's right-handed Y-up reference space.
  axis(x, y, z) {
    return [this.cs * x - this.sn * z, -this.sn * x - this.cs * z, y];
  }
  basis(m) {
    return [
      ...this.axis(m[0], m[1], m[2]),
      ...this.axis(m[4], m[5], m[6]),
      ...this.axis(-m[8], -m[9], -m[10]),
    ];
  }
  point(m) {
    const [x, y, z] = this.axis(m[12] - this.previous[0], m[13], m[14] - this.previous[1]);
    return [hero.eyeX + x, hero.y + y, hero.ground + z];
  }
  aim(frame, source) {
    if (!source?.targetRaySpace || !this.previous) return null;
    const m = frame.getPose(source.targetRaySpace, this.space)?.transform.matrix;
    if (!m) return null;
    const origin = this.point(m),
      dir = this.axis(-m[8], -m[9], -m[10]);
    const at = (d) => origin.map((n, i) => n + d * dir[i]);
    const ray = { origin, hit: at(2.4), valid: false };
    if (dir[2] > -0.039 || origin[2] < 0.065) return ray;
    const distance = (origin[2] - 0.031) / -dir[2];
    if (distance > 8.5) return ray;
    const [x, y] = at(distance);
    ray.hit = [x, y, 0.032];
    ray.valid =
      level.signed(x, y) > 0.214 &&
      (!dog.show || dog.dist(x, y) > 0.52) &&
      level.visible(hero.x, hero.y, x, y, 0.053) &&
      level.visible(origin[0], origin[1], x, y, 0.018);
    return ray;
  }
  land([x, y]) {
    hero.stop();
    hero.resetInput();
    hero.x = x;
    hero.y = y;
    hero.lean = 0;
    hero.ground = level.smooth(x, y);
    hero.activeStop = -1;
  }
  input() {
    let move = [0, 0],
      turn = 0;
    const dead = (x) => (Math.abs(x) > 0.18 ? x : 0);
    for (const src of this.session.inputSources) {
      const gp = src.gamepad;
      if (!gp) continue;
      // SteamVR can expose a generic profile. Never gate on a vendor ID.
      const a = gp.axes,
        i = a.length >= 4 ? 2 : 0;
      const ax = a[i] || 0,
        ay = a[i + 1] || 0;
      if (src.handedness === "right") {
        if (Math.abs(ax) >= Math.abs(ay)) turn = ax;
      } else if (src.handedness === "left") move = [0.74 * dead(ax), 0.74 * dead(ay)];
      // Sense lower faces are Cross and Square, upper faces Circle and Triangle.
      // As in the room, act once per rising edge. Triggers/grips use WebXR events.
      if (gp.mapping === "xr-standard" && gp.buttons.length >= 4) {
        const down =
          (gp.buttons[4]?.pressed ? 1 : 0) |
          (gp.buttons[5]?.pressed ? 2 : 0) |
          (src.handedness === "right" && gp.buttons[3]?.pressed ? 4 : 0) |
          (src.handedness === "left" && gp.buttons[3]?.pressed ? 8 : 0);
        const edge = down & ~(this.buttons.get(src) || 0);
        if (edge & 8) this.nextRoom = true;
        if (edge & 1) freeze();
        if (edge & 2) this.homeRequested = true;
        if (edge & 4)
          this.setPercent(VR_SCALES[(VR_SCALES.indexOf(this.percent) + 1) % VR_SCALES.length]);
        this.buttons.set(src, down);
      }
    }
    if (Math.abs(turn) < 0.31) this.turnLatch = false;
    if (!this.turnLatch && Math.abs(turn) > 0.72) {
      this.yaw = nearAngle(this.yaw + (Math.sign(turn) * Math.PI) / 6);
      this.turnLatch = true;
    }
    hero.stick = this.activeRays.size ? [0, 0] : move;
  }
  // Briefly show the measured sizes after a deliberate R3 press. A single
  // plane in head space gives both eyes the same text at the same depth.
  prepareNotice(head) {
    const gpu = renderer,
      g = gpu.gl;
    if (!gpu.prog.xrNotice) {
      gpu.program(
        "xrNotice",
        `
        uniform vec3 headPos;
        uniform mat3 headBasis;
        out vec2 uv;
        void main(){
          vec2 q=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));
          uv=vec2(q.x,1.-q.y);
          vec3 offset=vec3((q.x-.5)*1.20,(q.y-.5)*.206-.46,1.82);
          gl_Position=projectP(headPos+headBasis*offset);
        }`,
        `
        uniform sampler2D noticeTex;
        in vec2 uv;
        out vec4 frag;
        void main(){frag=texture(noticeTex,uv);}`,
      );
    }
    if (!this.notice) {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 176;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "rgba(13,24,25,.93)";
      ctx.beginPath();
      ctx.roundRect(1, 1, 1022, 174, 32);
      ctx.fill();
      const {
        render: [w, h],
        output,
        percent,
        requested,
      } = this.resolution;
      ctx.textAlign = "center";
      ctx.fillStyle = "#e1eabc";
      ctx.font = "600 56px system-ui";
      ctx.fillText(this.roomLabel || percent + "%   ·   " + w + " × " + h + " на глаз", 512, 76, 978);
      ctx.fillStyle = "#fffdf7";
      ctx.font = "38px system-ui";
      ctx.fillText(
        this.roomLabel
          ? "L3   ·   Следующая точка"
          : "Вывод WebXR   " + output + (requested !== percent ? "   ·   предел GPU" : ""),
        512,
        139,
        975,
      );
      g.activeTexture(g.TEXTURE11);
      if (!gpu.textures.xrNotice)
        gpu.tex("xrNotice", c.width, c.height, g.RGBA8, g.UNSIGNED_BYTE, c, { mips: true });
      else {
        gpu.bind(11, "xrNotice");
        g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, c);
        g.generateMipmap(g.TEXTURE_2D);
      }
      this.notice = {};
    }
    this.notice.axes = this.basis(head);
    this.notice.pos = [hero.eyeX, hero.y, hero.z];
  }
  drawNotice() {
    const gpu = renderer,
      g = gpu.gl,
      u = gpu.use("xrNotice");
    g.uniformMatrix3fv(u.headBasis, false, this.notice.axes);
    g.uniform3fv(u.headPos, this.notice.pos);
    gpu.bind(11, "xrNotice");
    g.uniform1i(u.noticeTex, 11);
    g.bindVertexArray(gpu.empty);
    g.disable(g.DEPTH_TEST);
    g.disable(g.CULL_FACE);
    g.enable(g.BLEND);
    g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.disable(g.BLEND);
    g.bindVertexArray(null);
  }
  sizeEyes(views) {
    const width = Math.max(...views.map(({ vp }) => vp.width)),
      height = Math.max(...views.map(({ vp }) => vp.height));
    const key = this.percent + "@" + views.map(({ vp }) => vp.width + "×" + vp.height).join("/");
    if (key === this.sizingKey) return;
    const k = Math.min(this.percent / 100, this.maxSize[0] / width, this.maxSize[1] / height);
    const w = Math.round(width * k),
      h = Math.round(height * k);
    // No monitor pixel budget or frame-time adaptation applies in a headset.
    // Only explicit quality choices and GL texture/viewport limits affect size.
    renderer.resize(w, h, "xr");
    this.sizingKey = key;
    const output = [...new Set(views.map(({ vp }) => vp.width + " × " + vp.height))].join(" / ");
    const actual = Math.round(100 * k);
    const label = actual + "% · Рендер " + w + " × " + h + " · Вывод WebXR " + output + " на глаз";
    this.resolution = { percent: actual, requested: this.percent, render: [w, h], output, label };
    this.notice = null;
    if (actual !== this.percent) this.noticeUntil = performance.now() + 4000;
  }
  draw(t, frame) {
    const session = this.session;
    if (session.visibilityState === "hidden" || !session.renderState.baseLayer) return;
    const pose = frame.getViewerPose(this.space);
    if (!pose?.views.length) {
      this.last = 0;
      this.previous = null;
      return;
    }
    const ms = this.last ? t - this.last : 13.9;
    const dt = clamp(ms * 0.001, 0, 0.085);
    this.last = t;
    const head = pose.transform.matrix;
    if (this.homeRequested || this.nextRoom) {
      this.roomNumber = this.homeRequested ? 0 : (this.roomNumber + 1) % stops.length;
      this.homeRequested = this.nextRoom = false;
      this.activeRays.clear();
      teleport(this.roomNumber + 1);
      this.roomLabel = stops[this.roomNumber][0];
      this.notice = null;
      this.noticeUntil = performance.now() + 1900;
      this.previous = null;
    }
    if (!this.previous) {
      this.yaw = hero.yaw - Math.atan2(-head[8], head[10]);
      this.previous = [head[12], head[14]];
    }
    this.input();
    this.cs = Math.cos(this.yaw);
    this.sn = Math.sin(this.yaw);
    const [dx, dy] = this.axis(head[12] - this.previous[0], 0, head[14] - this.previous[1]);
    this.previous = [head[12], head[14]];
    if (Math.hypot(dx, dy) < 1.5) {
      hero.step(dx, dy, head[13]);
    }
    const forward = this.axis(-head[8], -head[9], -head[10]);
    hero.yaw = Math.atan2(forward[0], forward[1]);
    hero.pitch = Math.asin(clamp(forward[2], -1, 1));
    simulate(dt, t);
    hero.z = hero.ground + head[13];
    const layer = this.layer;
    // The sequential eye passes share a full-size target. Always cover the larger
    // viewport, even if the runtime returns asymmetric eye rectangles.
    const views = Array.from(pose.views, (v) => ({ v, vp: layer.getViewport(v) })).filter(
      ({ vp }) => vp?.width && vp.height,
    );
    if (!views.length) return;
    this.sizeEyes(views);
    const showSize = performance.now() < this.noticeUntil;
    if (showSize) this.prepareNotice(head);
    const rays = Array.from(this.activeRays, (s) => this.aim(frame, s)).filter(Boolean);
    this.rays = rays;
    this.eyeViews = [];
    for (const { v, vp } of views) {
      const m = v.transform.matrix;
      const target = {
        buffer: layer.framebuffer,
        viewport: vp,
        proj: v.projectionMatrix,
        basis: this.basis(m),
        eye: this.point(m),
        rays,
      };
      if (!target.viewport) continue;
      this.eyeViews.push({
        side: v.eye,
        eye: target.eye,
        basis: target.basis,
        viewport: target.viewport,
      });
      renderer.render(hero, sky, target);
      if (showSize) this.drawNotice();
    }
    renderer.gl.bindFramebuffer(renderer.gl.FRAMEBUFFER, null);
    this.frames++;
  }

  async startSplit() {
    if (this.session || this.split || !ready) return;
    const request = window.DeviceOrientationEvent?.requestPermission;
    const gyro = $("#gyro").checked && "DeviceOrientationEvent" in window;
    const permission =
      gyro && request ? request.call(window.DeviceOrientationEvent).catch(() => "denied") : null;
    this.split = true;
    this.angles = null;
    this.wentFull = false;
    this.oldPitch = hero.pitch;
    this.savedSway = hero.sway;
    hero.sway = 0;
    hero.pitch = 0;
    hero.stop();
    panel("");
    releaseAll();
    if (locked) document.exitPointerLock();
    sceneView.classList.add("split");
    $("#splitTools").hidden = false;
    $("#marker").hidden = true;
    fit();
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      try {
        await document.documentElement.requestFullscreen();
        this.wentFull = true;
      } catch (e) {}
    }
    if (gyro && (!permission || (await permission) === "granted") && this.split)
      window.addEventListener("deviceorientation", this.imu);
  }
  orient(e) {
    if (!this.split || e.beta === null || e.gamma === null) return;
    const a = (e.alpha || 0) * DEG,
      b = e.beta * DEG,
      c = e.gamma * DEG;
    const x = -Math.sin(c),
      y = Math.sin(b) * Math.cos(c),
      z = -Math.cos(b) * Math.cos(c);
    const yaw = Math.atan2(x, y) - a,
      pitch = Math.asin(clamp(z, -1, 1));
    if (this.angles && Math.abs(z) < 0.989) {
      hero.turn(nearAngle(yaw - this.angles.yaw), pitch - this.angles.pitch);
    }
    this.angles = { yaw, pitch };
  }
  drawSplit() {
    const dx = 0.032 * Math.cos(hero.yaw),
      dy = -0.032 * Math.sin(hero.yaw);
    const w = renderer.w,
      h = renderer.h;
    for (const sign of [-1, 1]) {
      const p = {
        x: hero.eyeX + dx * sign,
        y: hero.y + dy * sign,
        z: hero.z,
        yaw: hero.yaw,
        pitch: hero.pitch,
        fov: 84 * DEG,
      };
      renderer.render(p, sky, { viewport: { x: sign === -1 ? 0 : w, y: 0, width: w, height: h } });
    }
  }
  stopSplit() {
    if (!this.split) return;
    this.split = false;
    window.removeEventListener("deviceorientation", this.imu);
    sceneView.classList.remove("split");
    $("#splitTools").hidden = true;
    releaseAll();
    hero.stop();
    hero.sway = this.savedSway;
    hero.pitch = this.oldPitch;
    if (this.wentFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    fit();
  }
}
