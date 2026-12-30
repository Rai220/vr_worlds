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
  vec2 xy=hit.xy+vec2(cos(a),sin(a))*(.232+side*.018);
  p=vec3(xy,groundHeight(xy)+.031);
  endCap=1.;
 }
 gl_Position=projectP(p);
}`,
      `
uniform vec3 tint;
in float endCap; out vec4 frag;
void main(){frag=emit(tint*(1.+endCap));}`,
    );
  const u = gpu.use("pointer");
  gl.bindVertexArray(gpu.empty);
  gl.disable(gl.CULL_FACE);
  for (const r of rays) {
    if (r.ball) continue;
    gl.uniform3fv(u.origin, r.origin);
    gl.uniform3fv(u.hit, r.hit);
    gl.uniform3fv(u.tint, r.pick ? [2.2, 1.5, 0.28] : r.valid ? [0.12, 2.7, 2.3] : [1.8, 0.18, 0.08]);
    gl.drawArrays(gl.TRIANGLES, 0, r.valid ? 294 : 6);
  }
  if (rays.some((r) => r.ball)) drawHeldBalls(gpu, rays);
}
// A snowball in the hand. A quad towards the eye with the relief of a packed sphere.
function drawHeldBalls(gpu, rays) {
  const gl = gpu.gl;
  if (!gpu.prog.heldBall)
    gpu.program(
      "heldBall",
      `
uniform vec4 ball;
out vec2 at;
void main(){
 at=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 vec3 f=normalize(ball.xyz-eye),r=normalize(vec3(f.y,-f.x,0.)+vec3(.0001,0.,0.));
 gl_Position=projectP(ball.xyz+(r*at.x+cross(r,f)*at.y)*ball.w);
}`,
      `
uniform vec4 ball;
in vec2 at; out vec4 frag;
void main(){
 float d=dot(at,at)+.09*(noise(at*7.+ball.xy)-.5);
 if(d>1.)discard;
 float lump=noise(at*9.+3.)*.6+noise(at*23.)*.4;
 float up=.5+.5*at.y*.8+.3*(lump-.5);
 vec3 light=spill(ball.xy)*mix(.55,1.35,up)*(1.-.35*smoothstep(.55,1.,d));
 frag=emit(vec3(.86,.9,.95)*light);
}`,
    );
  const u = gpu.use("heldBall");
  gl.uniform1i(u.lightfield, gpu.slots.indexOf("lightfield"));
  for (const { ball } of rays) {
    if (!ball) continue;
    gl.uniform4fv(u.ball, ball);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

/* A flat card in the world, turned to the viewer around the vertical. Both eyes see the same
 * plane. The picture is a canvas and is uploaded again only when its content changes. */
class WorldCard {
  constructor(name, width, height) {
    this.name = name;
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;
    this.key = null;
    this.visible = false;
  }
  // paint(ctx) draws from the top and returns the used height in pixels.
  update(key, paint) {
    if (key === this.key) return;
    this.key = key;
    const c = this.canvas,
      ctx = c.getContext("2d"),
      gpu = renderer,
      g = gpu.gl;
    ctx.clearRect(0, 0, c.width, c.height);
    this.used = Math.min(c.height, paint(ctx));
    if (!gpu.prog.worldCard)
      gpu.program(
        "worldCard",
        `
uniform vec3 centre,side;
uniform vec3 span; // width, height, used part of the canvas
out vec2 uv;
void main(){
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
 uv=vec2(q.x,(1.-q.y)*span.z);
 gl_Position=projectP(centre+side*(q.x-.5)*span.x+vec3(0.,0.,(q.y-.5)*span.y));
}`,
        `
uniform sampler2D card;
in vec2 uv; out vec4 frag;
void main(){frag=texture(card,uv);}`,
      );
    g.activeTexture(g.TEXTURE11);
    if (!gpu.textures[this.name])
      gpu.tex(this.name, c.width, c.height, g.RGBA8, g.UNSIGNED_BYTE, c, { mips: true });
    else {
      gpu.bind(11, this.name);
      g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, g.RGBA, g.UNSIGNED_BYTE, c);
      g.generateMipmap(g.TEXTURE_2D);
    }
  }
  height(width) {
    return (width * this.used) / this.canvas.width;
  }
  place(centre, side, width) {
    this.centre = centre;
    this.side = side;
    this.span = [width, this.height(width), this.used / this.canvas.height];
    this.visible = true;
  }
  // Where a ray meets the card, x and y from 0 to 1 starting at the upper left corner.
  hit(origin, dir) {
    if (!this.visible) return null;
    const [sx, sy] = this.side,
      down = dir[1] * sx - dir[0] * sy;
    if (Math.abs(down) < 0.02) return null;
    const t = ((this.centre[1] - origin[1]) * sx - (this.centre[0] - origin[0]) * sy) / down;
    if (t < 0.1) return null;
    const p = origin.map((v, i) => v + dir[i] * t),
      x = 0.5 + ((p[0] - this.centre[0]) * sx + (p[1] - this.centre[1]) * sy) / this.span[0],
      y = 0.5 - (p[2] - this.centre[2]) / this.span[1];
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { t, x, y, point: p } : null;
  }
  // Called after the finished eye image, over the scene.
  draw() {
    const gpu = renderer,
      g = gpu.gl,
      u = gpu.use("worldCard");
    g.uniform3fv(u.centre, this.centre);
    g.uniform3fv(u.side, this.side);
    g.uniform3fv(u.span, this.span);
    gpu.bind(11, this.name);
    g.uniform1i(u.card, 11);
    g.bindVertexArray(gpu.empty);
    g.disable(g.DEPTH_TEST);
    g.disable(g.CULL_FACE);
    g.enable(g.BLEND);
    g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.disable(g.BLEND);
    g.bindVertexArray(null);
  }
}
function wrapText(ctx, text, width) {
  const lines = [""];
  for (const word of text.split(/\s+/)) {
    const next = lines.at(-1) ? lines.at(-1) + " " + word : word;
    if (ctx.measureText(next).width > width && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

const VR_ROW = 100; // height of one reply on the card, in canvas pixels
function paintSpeech(c, text) {
  c.font = "500 54px system-ui";
  const lines = wrapText(c, text, 900).slice(0, 6),
    width = Math.max(...lines.map((l) => c.measureText(l).width)) + 96,
    height = lines.length * 68 + 58,
    x = (1024 - width) / 2;
  c.fillStyle = "#fffdf6";
  c.beginPath();
  c.roundRect(x, 2, width, height, 44);
  c.moveTo(486, height);
  c.quadraticCurveTo(502, height + 14, 512, height + 38);
  c.quadraticCurveTo(522, height + 14, 540, height);
  c.fill();
  c.fillStyle = "#1c2a25";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  lines.forEach((l, i) => c.fillText(l, 512, 81 + i * 68));
  return height + 42;
}
function paintReplies(c, items, chosen) {
  const height = items.length * VR_ROW + 28;
  c.fillStyle = "rgba(19,27,27,.95)";
  c.beginPath();
  c.roundRect(2, 2, 764, height - 4, 40);
  c.fill();
  c.textAlign = "left";
  c.textBaseline = "middle";
  items.forEach((o, i) => {
    const y = 14 + i * VR_ROW;
    if (i === chosen) {
      c.fillStyle = "#e1eabc";
      c.beginPath();
      c.roundRect(16, y + 5, 736, VR_ROW - 10, 28);
      c.fill();
    }
    c.fillStyle = i === chosen ? "#20332c" : "#fffdf7";
    c.font = "560 44px system-ui";
    c.fillText(o.label, 46, y + VR_ROW / 2 + 2, 680);
  });
  return height;
}
function paintScore(c, { title, text, score }) {
  c.fillStyle = "rgba(19,27,27,.95)";
  c.beginPath();
  c.roundRect(2, 2, 764, 252, 40);
  c.fill();
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.fillStyle = "#e1eabc";
  c.font = "600 50px system-ui";
  const value = scoreText(score),
    room = value ? 540 : 690;
  c.fillText(title || "", 38, 74, room);
  if (value) {
    c.textAlign = "right";
    c.font = "650 74px system-ui";
    c.fillText(value, 730, 88, 200);
    c.textAlign = "left";
  }
  c.fillStyle = "#fffdf7";
  c.font = "40px system-ui";
  wrapText(c, text || "", 690)
    .slice(0, 3)
    .forEach((l, i) => c.fillText(l, 38, 134 + i * 48, 690));
  return 256;
}

const VR_SCALES = [100, 125, 80];
const VR_PREF = "varshavskaya.psvr2.percent";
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

class WinterVR {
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
    this.hands = new Map();
    this.speech = new WorldCard("catSpeech", 1024, 512);
    this.replies = new WorldCard("catReplies", 768, 768);
    this.scoreboard = new WorldCard("catGame", 768, 256);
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
    if (this.session) this.noticeUntil = performance.now() + 3100;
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
      catUI.close();
      looking.release();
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
      session.updateRenderState({ baseLayer: layer, depthNear: 0.045, depthFar: 646 });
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
        if (aim?.pick) this.answer(aim.pick, e.inputSource);
        else if (aim?.valid) this.land(aim.hit);
      });
      // L1 calls the cat or lets him go, R1 packs a snowball and throws it on release.
      session.addEventListener("squeezestart", (e) => {
        if (!catUI.present) return;
        if (e.inputSource.handedness === "left") this.beckon(e.inputSource);
        else this.hand(e.inputSource).ball = true;
      });
      session.addEventListener("squeezeend", (e) => this.toss(e.inputSource));
      session.addEventListener("inputsourceschange", (e) => {
        for (const s of e.removed) {
          this.activeRays.delete(s);
          this.hands.delete(s);
        }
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
      this.buttons = new WeakMap();
      this.noticeUntil = 0;
      this.sizingKey = "";
      this.notice = null;
      this.activeRays.clear();
      this.hands.clear();
      this.eyeViews = [];
      renderer.antialias = false;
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
    this.hands.clear();
    catUI.close();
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
    hero.z = hero.ground + 1.595;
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
    return [hero.x + x, hero.y + y, hero.ground + z];
  }
  aim(frame, source) {
    if (!source?.targetRaySpace || !this.previous) return null;
    const m = frame.getPose(source.targetRaySpace, this.space)?.transform.matrix;
    if (!m) return null;
    const origin = this.point(m),
      dir = this.axis(-m[8], -m[9], -m[10]);
    const at = (d) => origin.map((n, i) => n + d * dir[i]);
    const ray = { origin, hit: at(2.4), valid: false, pick: null };
    const reply = catUI.open ? this.replies.hit(origin, dir) : null;
    if (reply) {
      ray.hit = reply.point;
      ray.pick = { reply: Math.floor((reply.y * this.replies.used - 14) / VR_ROW) };
      return ray;
    }
    const near = cat?.enabled ? cat.hitTest(...origin, ...dir) : Infinity;
    if (near < 14 && level.visible(hero.x, hero.y, cat.x, cat.y, 0.02, false)) {
      ray.hit = at(near);
      ray.pick = { cat: true };
      return ray;
    }
    if (dir[2] > -0.039) return ray;
    for (let d = 0.1; d <= 20; d += 0.065) {
      const [x, y, z] = at(d);
      const floor = level.height(x, y);
      if (z > floor + 0.018) continue;
      ray.hit = [x, y, floor + 0.035];
      ray.valid =
        level.signed(x, y) > 0.41 &&
        floor < 0.39 &&
        !(cat?.enabled && Math.hypot(cat.x - x, cat.y - y) < 0.85) &&
        level.visible(hero.x, hero.y, x, y, 0.315, false);
      break;
    }
    return ray;
  }
  land([x, y]) {
    hero.stop();
    hero.resetInput();
    hero.x = x;
    hero.y = y;
    hero.ground = level.smooth(x, y);
    hero.activeStop = -1;
    renderer.redrawPrints(sky.t);
  }
  /* The cat and the hands */
  hand(source) {
    if (!this.hands.has(source)) this.hands.set(source, { track: [], at: null, ball: false, touch: 0 });
    return this.hands.get(source);
  }
  pulse(source, strength, ms) {
    try {
      source.gamepad?.hapticActuators?.[0]?.pulse?.(strength, ms);
    } catch {}
  }
  beckon(source) {
    if (catUI.open || catUI.together) catUI.letGo();
    else catUI.call();
    this.pulse(source, 0.25, 40);
  }
  answer(pick, source) {
    this.pulse(source, 0.2, 30);
    if (pick.reply >= 0) catUI.choose(pick.reply);
    else if (catUI.open) catTalk.chat();
    else catUI.talk();
  }
  // The direction and force come from the path of the hand over the last 80 ms.
  toss(source) {
    const hand = this.hands.get(source);
    if (!hand?.ball) return;
    hand.ball = false;
    const track = hand.track;
    if (!hand.at || track.length < 2) return;
    const a = track[0],
      b = track.at(-1),
      dt = Math.max(0.004, (b.t - a.t) * 0.001);
    // A tracked hand is slower than a real throw, the ball leaves a bit faster than the hand.
    const v = this.axis((b.x - a.x) / dt, (b.y - a.y) / dt, (b.z - a.z) / dt).map((c) => c * 1.55);
    catUI.launch(hand.at.slice(), v);
    this.pulse(source, 0.45, 35);
  }
  track(frame, t, dt) {
    for (const source of this.session.inputSources) {
      const space = source.gripSpace || source.targetRaySpace,
        m = space && frame.getPose(space, this.space)?.transform.matrix;
      if (!m) continue;
      const hand = this.hand(source);
      hand.at = this.point(m);
      hand.track.push({ t, x: m[12], y: m[13], z: m[14] });
      while (hand.track.length > 2 && t - hand.track[0].t > 80) hand.track.shift();
      if (!cat?.enabled) continue;
      const gap = Math.hypot(...hand.at.map((v, i) => v - cat.head[i]));
      if (gap > 0.4) hand.touch = 0;
      else if (gap < 0.31 && !hand.ball) {
        // Hold the hand still for a moment to stroke him. He purrs through the controller.
        const before = hand.touch;
        hand.touch += dt;
        if (before < 0.4 && hand.touch >= 0.4) catGame.pet();
        if (hand.touch >= 0.4 && Math.floor(hand.touch / 0.16) !== Math.floor(before / 0.16))
          this.pulse(source, 0.13, 70);
      }
    }
  }
  prepareCards() {
    this.speech.visible = this.replies.visible = this.scoreboard.visible = false;
    if (!catUI.present) return;
    const state = catGame.active && catGame.status?.(),
      left = [...this.hands].find(([s, h]) => s.handedness === "left" && h.at)?.[1].at;
    if (state && left) {
      this.scoreboard.update(JSON.stringify(state), (c) => paintScore(c, state));
      this.scoreboard.place([left[0], left[1], left[2] + 0.13], this.across(left[0], left[1]), 0.27);
    }
    if (!cat.enabled || !level.visible(hero.x, hero.y, cat.x, cat.y, 0.02, false)) return;
    const d = Math.max(0.6, Math.hypot(cat.x - hero.x, cat.y - hero.y)),
      side = this.across(cat.x, cat.y),
      [x, y, z] = cat.head;
    if (catTalk.text && d < 24) {
      const w = clamp(d * 0.44, 0.66, 4.4);
      this.speech.update(catTalk.text, (c) => paintSpeech(c, catTalk.text));
      this.speech.place([x, y, z + 0.3 + this.speech.height(w) / 2], side, w);
    }
    if (catUI.open) {
      const w = clamp(d * 0.38, 0.6, 1.5),
        out = 0.42 + w / 2;
      this.replies.update(JSON.stringify([catUI.items, catUI.chosen]), (c) =>
        paintReplies(c, catUI.items, catUI.chosen),
      );
      this.replies.place(
        [cat.x + side[0] * out, cat.y + side[1] * out, Math.max(z, cat.z + this.replies.height(w) / 2 + 0.2)],
        side,
        w,
      );
    }
  }
  // Horizontal direction across the line of sight, from the middle between the eyes.
  across(x, y) {
    const dx = x - hero.x,
      dy = y - hero.y,
      d = Math.hypot(dx, dy) || 1;
    return [dy / d, -dx / d, 0];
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
      // As in the room, act once per rising edge. Triggers use WebXR events.
      if (gp.mapping === "xr-standard" && gp.buttons.length >= 4) {
        const down =
          (gp.buttons[4]?.pressed ? 1 : 0) |
          (gp.buttons[5]?.pressed ? 2 : 0) |
          (src.handedness === "right" && gp.buttons[3]?.pressed ? 4 : 0);
        const edge = down & ~(this.buttons.get(src) || 0);
        if (edge & 1) freeze();
        if (edge & 2) this.homeRequested = true;
        if (edge & 4) this.setPercent(VR_SCALES[(VR_SCALES.indexOf(this.percent) + 1) % VR_SCALES.length]);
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
      ctx.fillText(percent + "%   ·   " + w + " × " + h + " на глаз", 512, 76, 978);
      ctx.fillStyle = "#fffdf7";
      ctx.font = "38px system-ui";
      ctx.fillText(
        "Вывод WebXR   " + output + (requested !== percent ? "   ·   предел GPU" : ""),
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
    this.notice.pos = [hero.x, hero.y, hero.z];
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
    renderer.fxScale = this.percent < 100 ? 0.7 : 1;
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
    if (this.homeRequested) {
      this.homeRequested = false;
      this.activeRays.clear();
      teleport(1);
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
      [hero.x, hero.y] = level.slide(hero.x, hero.y, dx, dy);
      hero.distance += Math.hypot(dx, dy);
    }
    const forward = this.axis(-head[8], -head[9], -head[10]);
    hero.yaw = Math.atan2(forward[0], forward[1]);
    hero.pitch = Math.asin(clamp(forward[2], -1, 1));
    this.track(frame, t, dt);
    simulate(dt, t);
    hero.z = hero.ground + head[13];
    const layer = this.layer;
    // The sequential eye passes share an HDR target. Always cover the larger
    // viewport, even if the runtime returns asymmetric eye rectangles.
    const views = Array.from(pose.views, (v) => ({ v, vp: layer.getViewport(v) })).filter(
      ({ vp }) => vp?.width && vp.height,
    );
    if (!views.length) return;
    this.sizeEyes(views);
    const showSize = performance.now() < this.noticeUntil;
    if (showSize) this.prepareNotice(head);
    this.prepareCards();
    // A ray is drawn while the trigger is held and, with the replies open, wherever it can choose.
    const rays = [];
    for (const s of this.activeRays.size || catUI.open ? session.inputSources : []) {
      const ray = this.aim(frame, s);
      if (ray && (this.activeRays.has(s) || ray.pick)) rays.push(ray);
      if (ray?.pick?.reply >= 0) catUI.point(ray.pick.reply);
    }
    this.rays = rays;
    const drawn = [...rays];
    for (const { ball, at } of this.hands.values()) if (ball && at) drawn.push({ ball: [...at, 0.046] });
    const cards = [this.speech, this.replies, this.scoreboard].filter((c) => c.visible);
    this.eyeViews = [];
    for (const { v, vp } of views) {
      const m = v.transform.matrix;
      const target = {
        buffer: layer.framebuffer,
        viewport: vp,
        proj: v.projectionMatrix,
        basis: this.basis(m),
        eye: this.point(m),
        rays: drawn,
      };
      if (!target.viewport) continue;
      this.eyeViews.push({ side: v.eye, eye: target.eye, basis: target.basis, viewport: target.viewport });
      renderer.render(hero, sky, target);
      for (const card of cards) card.draw();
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
    looking.release();
    catUI.close();
    street.classList.add("split");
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
        x: hero.x + dx * sign,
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
    street.classList.remove("split");
    $("#splitTools").hidden = true;
    releaseAll();
    hero.stop();
    hero.sway = this.savedSway;
    hero.pitch = this.oldPitch;
    if (this.wentFull && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    fit();
  }
}
