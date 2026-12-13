// One source of relative motion: mousemove on the locked document. Pointer
// events are reserved for touch and optional grab/drag navigation.
const lookMode = (() => {
  const pref = "moscow_flat.mouse.v2";
  const enabled = typeof HTMLCanvasElement.prototype.requestPointerLock === "function";
  let sensitivity = 100,
    invert = false,
    capture = enabled;
  let fallback = false,
    waiting = null,
    faultToken = 0,
    quietUntil = 0;
  const current = () => !!renderer && document.pointerLockElement === renderer.canvas;
  function save() {
    try {
      localStorage.setItem(pref, JSON.stringify({ sensitivity, invert, capture, fov: desktopView }));
    } catch {}
  }
  function read() {
    try {
      let v = JSON.parse(localStorage.getItem(pref));
      if (Number.isFinite(v?.sensitivity)) sensitivity = clamp(v.sensitivity, 20, 250);
      if (typeof v?.capture === "boolean") capture = enabled && v.capture;
      if (Number.isFinite(v?.fov)) desktopView = clamp(v.fov, 52, 85);
      invert = v?.invert === true;
    } catch {}
  }
  function update() {
    $("#fovRange").value = String(desktopView);
    $("#fovValue").value = String(desktopView).replace(".", ",") + "°";
    $("#mouseGain").value = String(sensitivity);
    $("#mousePercent").value = sensitivity + "%";
    $("#invertY").checked = invert;
    $("#autoLock").checked = capture && !fallback;
    $("#autoLock").disabled = !enabled;
    $("#look").hidden = !enabled;
    sceneView.classList.toggle("fps", capture && !fallback);
    $("#hint").innerHTML =
      (capture && !fallback ? "Клик по сцене — обзор мышью" : "Тяните мышью для обзора") +
      " <i></i> WASD — идти <i></i> Esc — курсор";
  }
  function release() {
    waiting = null;
    if (document.pointerLockElement) document.exitPointerLock?.();
    releaseAll();
  }
  function failure(canvas, token) {
    if (!waiting || waiting !== canvas || token !== faultToken || current()) return;
    waiting = null;
    fallback = true;
    update();
    notify("Захват недоступен. Тяните мышью или нажмите L для повтора.", 3800);
  }
  function request() {
    if (!ready || switching || vr.session || vr.split || active || waiting || document.hidden) return;
    if (current()) {
      release();
      return;
    }
    if (!enabled) {
      notify("В этом браузере обзор работает перетаскиванием");
      return;
    }
    const c = renderer.canvas,
      token = ++faultToken;
    hero.stop();
    dismiss();
    held.clear();
    waiting = c;
    c.focus({ preventScroll: true });
    try {
      const promise = c.requestPointerLock();
      promise?.catch(() => failure(c, token));
    } catch {
      failure(c, token);
    }
  }
  function handleDown(e) {
    const mouse = e.pointerType === "mouse" && !vr.split && !vr.session;
    if (!mouse) return false;
    if (current()) {
      e.preventDefault();
      if (e.button === 2) release();
      if (e.button === 0) {
        hero.stop();
        aimFloor(innerWidth * 0.5, innerHeight * 0.5);
      }
      return true;
    }
    if (e.button !== 0 || !capture || fallback || e.shiftKey) return false;
    e.preventDefault();
    request();
    return true;
  }
  function sync() {
    if (
      document.pointerLockElement &&
      (!current() || waiting !== renderer.canvas || vr.session || vr.split || active || document.hidden)
    ) {
      release();
      return;
    }
    let was = locked;
    locked = current();
    waiting = null;
    held.clear();
    sceneView.classList.toggle("looking", locked);
    $("#look").setAttribute("aria-pressed", String(locked));
    $("#hud").inert = locked || $("#hud").classList.contains("hide");
    if (locked) {
      fallback = false;
      update();
      quietUntil = performance.now() + 95;
      notify("WASD — идти  ·  Esc — вернуть курсор", 2000);
    } else if (was) {
      releaseAll();
      $("#notice").hidden = true;
      if (!active && !vr.session && !vr.split && !document.hidden && !switching)
        notify("Курсор свободен", 800);
    }
  }
  function move(e) {
    if (!current() || !ready || active || vr.split || vr.session || document.hidden || switching) return;
    const dx = e.movementX,
      dy = e.movementY;
    if (!Number.isFinite(dx + dy) || !(dx || dy)) return;
    // Some window systems report a recenter event during the transition.
    if (performance.now() < quietUntil && Math.hypot(dx, dy) > Math.max(290, innerWidth * 0.34)) return;
    const k =
      ((0.0024 * sensitivity) / 100) *
      clamp(Math.tan(hero.fov / 2) / Math.tan(normalFov() / 2), 0.092, 1.34);
    if (hero.tour) hero.stop();
    hero.turn(k * dx, (invert ? 1 : -1) * k * dy);
    hero.activeStop = -1;
    if (zoomTitle && Math.abs(dx) + Math.abs(dy) > 1) {
      zoomTitle = "Приближение";
      $("#peek span").textContent = zoomTitle;
    }
  }
  function wire() {
    read();
    update();
    $("#look").onclick = request;
    $("#fovRange").oninput = (e) => {
      desktopView = Number(e.target.value);
      resetFov();
      update();
      save();
    };
    $("#mouseGain").oninput = (e) => {
      sensitivity = Number(e.target.value);
      update();
      save();
    };
    $("#invertY").onchange = (e) => {
      invert = e.target.checked;
      save();
    };
    $("#autoLock").onchange = (e) => {
      capture = e.target.checked;
      fallback = false;
      save();
      update();
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("pointerlockchange", sync);
    document.addEventListener("pointerlockerror", () => failure(waiting, faultToken));
    addEventListener("blur", release);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) release();
    });
  }
  return { wire, handleDown, request, release, current };
})();
