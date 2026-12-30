/* Walking with WASD and looking with the mouse. The first click on the scene captures the
 * cursor, Esc or the right button frees it. Where capture is refused or switched off,
 * dragging keeps working. Only relative motion of a captured mouse is read here. */
const looking = (() => {
  const pref = "varshavskaya.mouse.v1";
  const supported =
    typeof HTMLCanvasElement === "function" &&
    typeof HTMLCanvasElement.prototype.requestPointerLock === "function";
  const GAIN = 0.00224; // radians per count at 100 %
  const COOLDOWN = 1350; // Chrome refuses a new capture for a while after Esc
  let sensitivity = 100,
    invert = false,
    wanted = supported,
    denied = false,
    raw = true,
    promised = false;
  let waiting = null,
    ticket = 0,
    timer = 0,
    retried = false,
    leaving = false,
    captured = false,
    greeted = 0;
  let quietUntil = 0,
    freedAt = -1e9,
    lastMove = 0,
    doubt = null;

  const locked = () => !!canvas && document.pointerLockElement === canvas;
  const allowed = () =>
    ready && !overlay && !switching && !vr.session && !vr.split && !vr.pending && !document.hidden;
  const byClick = () => wanted && !denied;

  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(pref));
      if (Number.isFinite(v?.sensitivity)) sensitivity = clamp(v.sensitivity, 20, 250);
      if (typeof v?.capture === "boolean") wanted = supported && v.capture;
      invert = v?.invert === true;
    } catch {}
  }
  function save() {
    try {
      localStorage.setItem(pref, JSON.stringify({ sensitivity, invert, capture: wanted }));
    } catch {}
  }
  // Keep every hint in step with what a click does right now.
  function paint() {
    const on = byClick(),
      mouse = on && !matchMedia("(pointer: coarse)").matches;
    $("#mouseGain").value = String(sensitivity);
    $("#mouseVal").textContent = sensitivity + " %";
    $("#invertY").checked = invert;
    $("#autoLock").checked = wanted;
    $("#captureSetting").hidden = $("#lock").hidden = !supported;
    street.classList.toggle("fps", on);
    $("#lookHint").textContent = on ? "Щёлкните, чтобы смотреть мышью" : "Тяните, чтобы осмотреться";
    $("#lookHelp").textContent = on ? "Щёлкните и ведите мышь" : "Тяните мышью";
    $("#lookKey").textContent = on ? "Esc" : "L";
    $("#walkHelp").textContent =
      (mouse
        ? "С захваченной мышью средняя кнопка ведёт к месту под точкой. "
        : "Нажмите на снег, чтобы подойти к месту. ") + "Управление вручную останавливает маршрут.";
    $("#lookKeyHelp").textContent = on ? "Вернуть курсор" : "Захватить мышь";
    canvas.setAttribute(
      "aria-label",
      "Трёхмерный бульвар. Ходите клавишами WASD. " +
        (on
          ? "Щёлкните по сцене, чтобы осматриваться мышью. Esc возвращает курсор."
          : "Потяните мышью или пальцем, чтобы осмотреться."),
    );
  }
  function forget() {
    ticket++;
    clearTimeout(timer);
    waiting = null;
  }
  function release() {
    forget();
    if (!document.pointerLockElement) return;
    leaving = true;
    document.exitPointerLock?.();
  }
  function ask() {
    const id = ++ticket;
    clearTimeout(timer);
    // Some shells neither grant nor refuse the request.
    timer = setTimeout(() => refuse(id), 1500);
    try {
      const p = raw
        ? canvas.requestPointerLock({ unadjustedMovement: true })
        : canvas.requestPointerLock();
      promised = !!p;
      p?.catch?.((error) => refuse(id, error));
    } catch (error) {
      refuse(id, error);
    }
  }
  function refuse(id, error) {
    if (id !== ticket || !waiting || locked()) return;
    if (raw && error?.name === "NotSupportedError") {
      // Raw input is missing on some systems. Ask again with the system acceleration.
      raw = false;
      ask();
      return;
    }
    const rest = COOLDOWN - (performance.now() - freedAt);
    if (rest > 0 && !retried) {
      retried = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (waiting && allowed() && !menu) ask();
        else forget();
      }, rest);
      return;
    }
    forget();
    denied = true;
    paint();
    // A button that is still down continues as an ordinary drag, but not as a click to walk.
    fingers.forEach((f) => {
      f.capture = false;
      f.d = Math.max(f.d, 7);
    });
    notify("Браузер не отдал мышь. Осматривайтесь, потянув за сцену. L — попробовать ещё раз.", 4200);
  }
  function request() {
    if (!allowed() || waiting || locked()) return;
    if (!supported) {
      notify("В этом браузере осматривайтесь, потянув за сцену", 2600);
      return;
    }
    if (menu) panel("");
    waiting = canvas;
    retried = false;
    canvas.focus({ preventScroll: true });
    ask();
  }
  // L and the button in the help panel. A deliberate request clears an earlier refusal.
  function toggle() {
    if (locked()) {
      release();
      return;
    }
    denied = false;
    paint();
    request();
  }
  function sync() {
    const now = locked();
    if (document.pointerLockElement && (!now || !allowed())) {
      release();
      return;
    }
    if (now === captured) return;
    captured = now;
    forget();
    fingers.clear();
    canvas.classList.remove("dragging");
    street.classList.toggle("locked", now);
    $("#lock").setAttribute("aria-pressed", String(now));
    doubt = null;
    // Keys are left alone on purpose. A step that began before the click goes on.
    if (now) {
      denied = false;
      leaving = false;
      lastMove = performance.now();
      quietUntil = lastMove + 95;
      paint();
      hideTips();
      if (greeted++ < 2)
        notify(
          greeted === 1 ? "Мышь — смотреть  ·  WASD — идти  ·  Esc — вернуть курсор" : "Esc — вернуть курсор",
          greeted === 1 ? 3200 : 1500,
        );
    } else {
      if (!leaving) freedAt = performance.now();
      leaving = false;
      $("#notice").classList.remove("show");
    }
  }
  function move(e) {
    if (!locked() || !hero || !allowed()) return;
    let dx = e.movementX,
      dy = e.movementY;
    if (!Number.isFinite(dx + dy) || !(dx || dy)) return;
    const now = performance.now(),
      size = Math.hypot(dx, dy),
      gap = clamp(now - lastMove, 8, 35);
    lastMove = now;
    // Window systems report the recentring of the cursor as motion right after the capture.
    if (now < quietUntil && size > 48) return;
    // A rare driver fault sends a single huge step. A real flick is confirmed by the next event.
    if (size > 180 && size / gap > 9) {
      if (!doubt || doubt[0] * dx + doubt[1] * dy <= 0) {
        doubt = [dx, dy];
        return;
      }
      dx += doubt[0];
      dy += doubt[1];
    }
    doubt = null;
    // The same hand movement covers the same part of the picture at any zoom.
    const k = GAIN * (sensitivity / 100) * (Math.tan(hero.fov / 2) / Math.tan(hero.fov / hero.zoom / 2));
    hero.turn(k * dx, (invert ? k : -k) * dy);
  }
  // Returns true when the press belongs to the mouse look and must not start a drag.
  function down(e) {
    if (e.pointerType !== "mouse" || e.button !== 0 || !byClick() || !allowed()) return false;
    request();
    return !!waiting;
  }
  function wire() {
    read();
    paint();
    $("#lock").onclick = toggle;
    $("#mouseGain").oninput = (e) => {
      sensitivity = Number(e.target.value);
      paint();
      save();
    };
    $("#invertY").onchange = (e) => {
      invert = e.target.checked;
      save();
    };
    $("#autoLock").onchange = (e) => {
      wanted = supported && e.target.checked;
      denied = false;
      paint();
      save();
    };
    document.addEventListener("mousemove", move);
    document.addEventListener("pointerlockchange", sync);
    // Browsers without promises report a refusal only here.
    document.addEventListener("pointerlockerror", () => {
      if (!promised) refuse(ticket);
    });
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) release();
    });
  }
  return {
    wire,
    down,
    request,
    toggle,
    release,
    get locked() {
      return locked();
    },
    get waiting() {
      return !!waiting;
    },
    get byClick() {
      return byClick();
    },
    get denied() {
      return denied;
    },
    get sensitivity() {
      return sensitivity;
    },
    get invert() {
      return invert;
    },
  };
})();
