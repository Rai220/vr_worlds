"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
let canvas = $("#world");
const street = $("#street"),
  sky = new Weather(),
  sound = new Ambience(),
  vr = new WinterVR();
let renderer,
  level,
  hero,
  rizzi,
  baloo,
  raf = 0,
  last = 0,
  ready = false,
  begin = 0,
  overlay = null,
  joystick = null;
let packData = null,
  switching = false,
  locked = false,
  quiet = false,
  menu = "",
  tips = true,
  quality = 1,
  resizing = 0,
  dynamic = true,
  frameEstimate = 16,
  qualityCheck = 0,
  lastMap = 0;
let goHeld = false,
  paused = false,
  seen = 0;
const fingers = new Map(),
  mapPins = $("#hotspots"),
  map = $("#miniMap"),
  pen = map.getContext("2d");
const motionKeys = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "KeyQ",
  "KeyE",
  "ArrowLeft",
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "ShiftLeft",
  "ShiftRight",
]);
const norm2 = (x, y) => Math.hypot(x, y);
const label = (el, title, ico) => {
  el.title = title;
  el.setAttribute("aria-label", title);
  if (ico) el.querySelector("use").setAttribute("href", "#ic-" + ico);
};
let noticeTimer;
function notify(text, ms = 2100) {
  const el = $("#notice");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => el.classList.remove("show"), ms);
}
function hideTips() {
  if (!tips) return;
  tips = false;
  $("#keys").hidden = true;
  $("#hint-touch").hidden = true;
  $("#local").hidden = false;
}
function compact(value) {
  quiet = value;
  street.classList.toggle("hiddenUI", value);
  $("#reveal").hidden = !value;
  panel("");
}
function panel(name) {
  const next = menu === name ? "" : name;
  if (quiet && next) {
    quiet = false;
    street.classList.remove("hiddenUI");
    $("#reveal").hidden = true;
  }
  if (locked && next) document.exitPointerLock();
  menu = next;
  $$(".panel").forEach((el) => (el.hidden = next !== el.id));
  $$("button[data-panel]").forEach((el) =>
    el.setAttribute("aria-expanded", String(next === el.dataset.panel)),
  );
  if (menu === "map") drawMap();
}
function changeCompanion(mode, close = true) {
  if (!rizzi) return;
  if (sky.hold) freeze();
  rizzi.setMode(mode);
  for (const el of $$("[data-companion]")) {
    const chosen = el.dataset.companion === mode;
    el.classList.toggle("chosen", chosen);
    el.setAttribute("aria-pressed", String(chosen));
  }
  $("#rState").textContent = {
    stroll: "Риззи гуляет сама. На карте она отмечена бирюзовой точкой.",
    follow: "Риззи подойдёт, поприветствует вас и пойдёт рядом.",
    wait: "Риззи останется на этом месте. Позовите её, чтобы продолжить прогулку вместе.",
  }[mode];
  if (close) {
    hideTips();
    panel("");
    notify({ stroll: "Риззи гуляет сама", follow: "Риззи идёт к вам", wait: "Риззи подождёт здесь" }[mode]);
  }
}
function changeBear(mode, close = true) {
  if (!baloo) return;
  if (sky.hold) freeze();
  baloo.setMode(mode);
  for (const el of $$("[data-bear]")) {
    const chosen = el.dataset.bear === mode;
    el.classList.toggle("chosen", chosen);
    el.setAttribute("aria-pressed", String(chosen));
  }
  $("#bState").textContent = {
    stroll: "Балу гуляет по площади. На карте он отмечен жёлтой точкой.",
    follow: "Балу подойдёт, поприветствует вас и отправится на прогулку вместе с вами.",
    wait: "Балу останется здесь. Позовите его, когда будете готовы идти дальше.",
  }[mode];
  if (close) {
    hideTips();
    panel("");
    notify({ stroll: "Балу гуляет сам", follow: "Балу идёт к вам", wait: "Балу подождёт здесь" }[mode]);
  }
}
function configureWeather() {
  sky.intensity = +$("#snow").value * 0.02;
  sky.wind = +$("#wind").value * 0.03;
  sky.direction = +$("#heading").value * DEG;
  $("#snowVal").textContent = $("#snow").value + " %";
  $("#windVal").textContent = $("#wind").value + " %";
  $("#headingVal").textContent = "→";
  $("#headingVal").style.transform = "rotate(" + -Number($("#heading").value) + "deg)";
  $$("[data-weather]").forEach((b) => {
    const [sn, wi] = presets[b.dataset.weather];
    b.classList.toggle("chosen", +$("#snow").value === sn && +$("#wind").value === wi);
  });
}
const presets = { still: [0, 0], normal: [59, 37], storm: [100, 92] };
function setWeather(which) {
  const [s, w] = presets[which];
  $("#snow").value = s;
  $("#wind").value = w;
  if (sky.hold) freeze();
  configureWeather();
}
function freeze() {
  sky.hold = !sky.hold;
  $("#freeze span").textContent = sky.hold ? "Продолжить" : "Остановить время";
  $("#freeze use").setAttribute("href", sky.hold ? "#ic-go" : "#ic-pause");
}
async function audio() {
  try {
    let playing = await sound.toggle();
    label($("#audio"), playing ? "Выключить звук" : "Включить звук", playing ? "sound" : "mute");
    $("#audio").setAttribute("aria-pressed", String(playing));
    notify(playing ? "Звук ветра и шагов включён" : "Звук выключен", 1400);
  } catch (e) {
    notify("Звук недоступен в этом браузере");
  }
}
function capture() {
  if (!canvas.requestPointerLock) {
    notify("Для обзора потяните мышью");
    return;
  }
  panel("");
  if (locked) document.exitPointerLock();
  else {
    try {
      const p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => notify("Потяните мышью для обзора"));
    } catch (e) {
      notify("Потяните мышью для обзора");
    }
  }
}
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch (e) {
    notify("Полноэкранный режим недоступен");
  }
}
function scale(mult) {
  if (!hero) return;
  hero.zoom = clamp(hero.zoom * mult, 0.53, 1.27);
  hero.newFov();
}
function noticePath(point) {
  const here = hero.go(point[0], point[1]);
  if (here) hideTips();
  else notify("Укажите свободное место на дорожке");
  return here;
}
function teleport(i) {
  if (!hero || !startViews[i]) return;
  panel("");
  releaseAll();
  hero.jump(i);
  rizzi.arrive(hero, i);
  baloo.arrive(hero, i);
  renderer.redrawPrints(sky.t);
  notify(startViews[i].title, 1400);
}
function auto() {
  panel("");
  hideTips();
  if (hero.path.length) {
    hero.stop();
    return;
  }
  hero.tour();
  notify("Любая клавиша движения остановит маршрут", 2050);
}
function releaseAll() {
  hero?.resetInput();
  fingers.clear();
  joystick = null;
  $("#thumb").style.transform = "";
  $("#stick").classList.remove("held");
  canvas.classList.remove("dragging");
  $$("#keys kbd").forEach((k) => k.classList.remove("down"));
}
function keydown(e) {

  if (overlay || !ready || e.metaKey || e.ctrlKey || e.altKey) return;
  const code = e.code;
  if (vr.session) {
    if (code === "Escape") vr.finish();
    else if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(code)) hero.keys.add(code);
    else if (!e.repeat && code === "KeyB") changeBear("follow", false);
    else if (!e.repeat && code === "KeyC") changeCompanion("follow", false);
    else if (!e.repeat && code === "KeyR") vr.homeRequested = true;
    return;
  }
  if (vr.split && code === "Escape") {
    vr.stopSplit();
    return;
  }
  if (vr.split && !motionKeys.has(code)) return;
  if (code === "Escape") {
    if (menu) panel("");
    else if (quiet) compact(false);
    else hero.stop();
    return;
  }
  if (
    menu &&
    e.target.matches("input,select") &&
    [
      "ArrowLeft",
      "ArrowDown",
      "ArrowUp",
      "ArrowRight",
      "PageDown",
      "PageUp",
      "Space",
      "Home",
      "End",
    ].includes(code)
  )
    return;
  if (motionKeys.has(code)) {
    e.preventDefault();
    if (!code.startsWith("Shift") && ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown"].includes(code))
      hero.stop();
    hero.keys.add(code);
    let k = $("[data-key=" + code + "]");
    if (k) k.classList.add("down");
    if (menu && !["map", "weather"].includes(menu)) panel("");
    return;
  }
  if (e.repeat) return;
  if (/^Digit[1-5]$/.test(code)) teleport(+code.slice(-1) - 1);
  else if (code === "KeyR" || code === "Home") teleport(1);
  else if (code === "KeyL") capture();
  else if (code === "KeyH") compact(!quiet);
  else if (code === "KeyV") audio();
  else if (code === "KeyF") full();
  else if (code === "KeyP") panel("weather");
  else if (code === "KeyM") panel("map");
  else if (code === "KeyG") auto();
  else if (code === "KeyC") changeCompanion("follow");
  else if (code === "KeyB") changeBear("follow");
  else if (code === "Slash" || e.key === "?") panel("help");
  else if (code === "Minus") scale(1.12);
  else if (code === "Equal") scale(0.89);
  else if (code === "Space" && !e.target.matches("button,input,select")) {
    e.preventDefault();
    hero.stop();
  }
}
function keyup(e) {
  if (!hero) return;
  hero.keys.delete(e.code);
  const k = $$("[data-key]").find((v) => v.dataset.key === e.code);
  if (k) k.classList.remove("down");
}
function pinch() {
  const [a, b] = [...fingers.values()];
  return norm2(a.x - b.x, a.y - b.y);
}
function look(x, y) {
  if (!hero) return;
  const factor = (2 * Math.tan(hero.fov * 0.5)) / innerHeight;
  hero.turn(-x * factor, y * factor);
}
function press(e) {
  if (!ready || overlay || vr.session) return;
  if (menu) {
    panel("");
    return;
  }
  if (locked) {
    if (e.button === 0) {
      const p = level.floorPick(innerWidth / 2, innerHeight / 2, renderer);
      if (p) noticePath(p);
    }
    return;
  }
  canvas.focus({ preventScroll: true });
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, d: 0, t: performance.now(), button: e.button });
  if (fingers.size >= 2) fingers.forEach((p) => (p.d = 50));
  canvas.classList.add("dragging");
}
function drag(e) {
  if (locked || !hero) return;
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const prior = fingers.size === 2 ? pinch() : 0;
  const dx = e.clientX - f.x,
    dy = e.clientY - f.y;
  f.x = e.clientX;
  f.y = e.clientY;
  f.d += norm2(dx, dy);
  if (prior > 0) {
    scale(prior / Math.max(1, pinch()));
    return;
  }
  if (f.d > 3) look(dx, dy);
  if (f.d > 26) hideTips();
}
function lift(e) {
  const f = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  if (!fingers.size) canvas.classList.remove("dragging");
  if (!f || e.type !== "pointerup" || locked) return;
  if (f.d < 6 && f.button === 0 && performance.now() - f.t < 410) {
    if (vr.split) {
      const [x, y] = level.slide(hero.x, hero.y, 0.85 * Math.sin(hero.yaw), 0.85 * Math.cos(hero.yaw));
      if (Math.hypot(x - hero.x, y - hero.y) > 0.24) hero.go(x, y);
      return;
    }
    const p = level.floorPick(f.x, f.y, renderer);
    if (p) noticePath(p);
    else if (hero.path.length) hero.stop();
    else notify("Нажмите на дорожку или потяните для обзора", 1750);
  }
}
function steer(e) {
  if (e.pointerId !== joystick || !hero) return;
  const r = $("#stick").getBoundingClientRect(),
    a = e.clientX - r.left - r.width / 2,
    b = e.clientY - r.top - r.height / 2,
    max = 0.33 * r.width;
  const d = norm2(a, b),
    k = Math.max(1, d / max);
  hero.stick = d < 4 ? [0, 0] : [a / k / max, b / k / max];
  hero.running = d > max * 1.52;
  $("#thumb").style.transform = "translate(" + a / k + "px," + b / k + "px)";
}
function stickEnd(e) {
  if (e.pointerId !== joystick) return;
  joystick = null;
  hero.stick = [0, 0];
  hero.running = false;
  $("#thumb").style.transform = "";
  $("#stick").classList.remove("held");
}
function canvasEvents() {
  canvas.onpointerdown = press;
  canvas.onpointermove = drag;
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = lift;
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onwheel = (e) => {
    if (!menu) {
      e.preventDefault();
      scale(Math.exp(clamp(e.deltaY, -125, 125) * 0.00125));
    }
  };
}
function wire() {
  vr.wire();
  $("#gyroSetting").hidden = !("DeviceOrientationEvent" in window) || !matchMedia("(pointer:coarse)").matches;
  $("#gyro").checked = !$("#gyroSetting").hidden;
  $("#callBear").onclick = () => changeBear("follow");
  $("#locateBear").onclick = () => panel("map");
  for (const el of $$("[data-bear]")) el.onclick = () => changeBear(el.dataset.bear, false);
  $("#summon").onclick = () => changeCompanion("follow");
  $("#locateRizzi").onclick = () => panel("map");
  for (const el of $$("[data-companion]")) el.onclick = () => changeCompanion(el.dataset.companion, false);
  $$("[data-panel]").forEach((el) => (el.onclick = () => panel(el.dataset.panel)));
  $$("[data-close]").forEach((el) => (el.onclick = () => panel("")));
  $$("[data-weather]").forEach((el) => (el.onclick = () => setWeather(el.dataset.weather)));
  for (const a of ["snow", "wind", "heading"])
    $("#" + a).oninput = () => {
      if (sky.hold) freeze();
      configureWeather();
    };
  $("#freeze").onclick = freeze;
  $("#resetWeather").onclick = () => {
    $("#heading").value = -14;
    setWeather("normal");
  };
  $("#audio").onclick = audio;
  $("#lock").onclick = capture;
  $("#resetView").onclick = () => teleport(1);
  $("#reveal").onclick = () => compact(false);
  $("#quality").onchange = () => {
    dynamic = $("#quality").value === "auto";
    quality = $("#quality").value === "low" ? 0.69 : 1;
    fit();
  };
  $("#compat").onchange = () => {
    if ($("#compat").checked) cpuSwitch();
    else {
      const u = new URL(location.href);
      u.searchParams.delete("mode");
      u.hash = "";
      if (u.search !== location.search) location.replace(u.href);
      else {
        location.hash = "";
        location.reload();
      }
    }
  };
  $("#sway").checked = !matchMedia("(prefers-reduced-motion:reduce)").matches;
  $("#sway").onchange = () => {
    hero.sway = $("#sway").checked ? 0.76 : 0;
  };
  $("#auto").onclick = auto;
  $("#fullscreen").onclick = full;
  if (!document.fullscreenEnabled) $("#fullscreen").hidden = true;
  document.onfullscreenchange = () =>
    label(
      $("#fullscreen"),
      document.fullscreenElement ? "Выйти из полного экрана" : "На весь экран",
      document.fullscreenElement ? "shrink" : "expand",
    );
  canvasEvents();
  document.onpointerlockchange = () => {
    locked = document.pointerLockElement === canvas;
    street.classList.toggle("locked", locked);
    releaseAll();
    if (locked) {
      hideTips();
      notify("Esc — освободить мышь");
    }
  };
  document.onmousemove = (e) => {
    if (locked && hero) hero.turn(e.movementX * 0.00224, -e.movementY * 0.00224);
  };
  const st = $("#stick");
  st.onpointerdown = (e) => {
    if (joystick !== null || !ready) return;
    if (menu) panel("");
    joystick = e.pointerId;
    st.setPointerCapture(joystick);
    st.classList.add("held");
    hideTips();
    hero.stop();
    steer(e);
  };
  st.onpointermove = steer;
  st.onpointerup = st.onpointercancel = st.onlostpointercapture = stickEnd;
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", () => {
    releaseAll();
    sound.pause(true);
  });
  window.addEventListener("focus", () => {
    if (!overlay) sound.pause(false);
  });
  document.addEventListener("visibilitychange", () => {
    releaseAll();
    paused = document.hidden;
    sound.pause(paused || !!overlay);
    if (!paused) {
      last = 0;
      play();
    }
  });
  window.onresize = () => {
    clearTimeout(resizing);
    resizing = setTimeout(fit, 92);
  };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (e.currentTarget === canvas && ready && !renderer?.cpu) cpuSwitch();
  });
  map.addEventListener("click", (e) => {
    const r = map.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 720) / r.width,
      y = ((e.clientY - r.top) * 870) / r.height;
    if (noticePath([(x - 360) / 7.1, (512 - y) / 7.1]) && innerWidth < 760) panel("");
  });
  startViews.forEach((v, i) => {
    const b = document.createElement("button");
    b.textContent = i + 1;
    b.title = v.title;
    b.setAttribute("aria-label", v.title);
    b.style.left = (360 + v.x * 7.1) / 7.2 + "%";
    b.style.top = (512 - v.y * 7.1) / 8.7 + "%";
    b.onclick = () => teleport(i);
    mapPins.appendChild(b);
  });
  configureWeather();
}
function drawMap() {
  if (!hero || !level) return;
  const p = pen,
    F = (x, y) => [360 + x * 7.1, 512 - y * 7.1];
  p.fillStyle = "#f7f3ea";
  p.fillRect(0, 0, 720, 870);
  p.lineJoin = "round";
  p.lineCap = "round";
  function poly(arr, fill, stroke, width = 1, close = true) {
    p.beginPath();
    arr.forEach((a, i) => {
      if (i === 0) p.moveTo(...a);
      else p.lineTo(...a);
    });
    if (close) p.closePath();
    if (fill) {
      p.fillStyle = fill;
      p.fill();
    }
    if (stroke) {
      p.strokeStyle = stroke;
      p.lineWidth = width;
      p.stroke();
    }
  }
  function label(x, y, text, size = 20, color = "#4e5e55", weight = 550) {
    p.font = weight + " " + size + "px -apple-system,Arial,sans-serif";
    p.fillStyle = color;
    p.textAlign = "center";
    p.textBaseline = "middle";
    p.fillText(text, ...F(x, y));
  }
  function path(a, b, c, d, w, tone = "#fffefb") {
    poly([F(a, b), F(c, d)], null, tone, w, false);
  }
  function dots(x, y, r, tone) {
    p.fillStyle = tone;
    p.beginPath();
    p.arc(...F(x, y), r, 0, TAU);
    p.fill();
  }
  function points(pts) {
    return Array.from({ length: pts.length / 2 }, (_, k) => F(pts[k * 2], pts[k * 2 + 1]));
  }
  poly(points(LIMITS), "#e4e8dd", "#c1ccc2", 2);
  path(5.54, -46, 5.54, 67, 24);
  path(-6.1, -2.93, -6.1, 67, 24);
  path(-45, -3, 42, -3, 31);
  path(-9, 53.2, 41, 53.2, 32);
  path(-42, 53.2, 0, 53.2, 32);
  path(0, -8, 0, 66, 36);
  path(8, -47, -43, 7, 19);
  path(12, -45, 44, 26, 18);
  for (const s of [-1, 1])
    for (const [a, b] of [
      [6, 16],
      [27, 34],
      [39, 41],
    ])
      path(s * 3.28, a, s * 3.28, b, 11, "#b6c69f");
  for (let i = 0; i < level.shapes.length; i++) {
    const b = level.shapes[i];
    if (b.pts) poly(points(b.pts), i < 2 ? "#c4c9bd" : "#aeb7af", i < 2 ? "#a0a99c" : null, 2);
    else if (b.r < 0.104) dots(b.x, b.y, 4, "#a9bf9b");
  }
  for (let f of [-1, 1])
    poly(
      [F(f * 12.15, 21.46), F(f * 38, 21.46), F(f * 38, 46.56), F(f * 12.15, 46.56)],
      "#b3bcaf",
      "#a0a99c",
    );
  label(-24.8, 34, "2А к1", 29);
  label(24.8, 34, "2А к2", 29);
  label(-19.3, 6, "Горздрав", 19);
  label(19.4, 6, "Пекарня", 19);
  label(-18.63, 16.3, "Ozon", 19);
  label(17.27, 45.6, "Cofix", 19);
  label(-21, -18, "Площадь", 24);
  label(-25, -22, "Улица между башнями", 15, "#738272", 450);
  label(-15, 60.5, "Бульвар", 23);
  label(-5.54, -0.4, "Ель", 17);
  const star = [];
  for (let k = 0; k < 10; k++) {
    const a = (k * TAU) / 10,
      r = k % 2 ? 0.85 : 1.93;
    star.push(F(0.656 + r * Math.sin(a), -0.767 + r * Math.cos(a)));
  }
  poly(star, "#c88523");
  if (hero.path.length) {
    p.setLineDash([11, 7]);
    poly([F(hero.x, hero.y), ...hero.path.map((a) => F(...a))], null, "#bd5827", 4, false);
    p.setLineDash([]);
    dots(...hero.target, 7, "#bf5838");
  }
  if (baloo) {
    dots(baloo.x, baloo.y, 12, "#fff");
    dots(baloo.x, baloo.y, 9.3, "#814b12");
    dots(baloo.x, baloo.y, 7, "#ffbd32");
    label(baloo.x - 2.8, baloo.y - 3.1, "Балу", 18, "#8b4700", 690);
  }
  if (rizzi) {
    dots(rizzi.x, rizzi.y, 12, "#fff");
    dots(rizzi.x, rizzi.y, 8.5, "#007b89");
    label(rizzi.x + 1.2, rizzi.y + 2.8, "Риззи", 18, "#006674", 650);
  }
  const [x, y] = F(hero.x, hero.y);
  p.save();
  p.translate(x, y);
  p.rotate(hero.yaw);
  poly(
    [
      [0, 0],
      [-44, -55],
      [0, -70],
      [44, -55],
    ],
    "#ba552a42",
  );
  poly(
    [
      [0, -20],
      [11, 9],
      [0, 5],
      [-11, 9],
    ],
    "#ba5126",
    "#fff",
    3.5,
  );
  p.restore();
  path(-41, -42, -31, -42, 3.2, "#4b5a55");
  label(-36, -39.6, "10 м", 17);
  // Offset the current position label so the direction marker is still visible.
  [...mapPins.children].forEach((b, i) => {
    const near = Math.hypot(startViews[i].x - hero.x, startViews[i].y - hero.y) < 5.8;
    b.style.transform = near ? "translate(15px,-50%)" : "translate(-50%,-50%)";
  });
}
function fit() {
  if (!renderer || !hero || vr.session) return;
  const area = Math.max(1, innerWidth * innerHeight),
    phone = innerWidth < 800;
  const high = $("#quality").value === "high",
    low = $("#quality").value === "low";
  const maxPixels = high ? 3120000 : low ? 860000 : phone ? 1180000 : 2140000;
  const ratio = Math.min(
    Math.min(devicePixelRatio || 1, phone ? 2 : 1.55) * quality,
    Math.sqrt(maxPixels / area) * quality,
  );
  renderer.fxScale = low ? 0.63 : quality;
  renderer.antialias = !(low || quality < 0.75 || vr.split);
  renderer.resize(
    Math.max(144, 2 * Math.round(innerWidth * ratio * (vr.split ? 0.25 : 0.5))),
    Math.max(158, 2 * Math.round(innerHeight * ratio * 0.5)),
    vr.split ? "split" : "mono",
  );
  hero.newFov();
  qualityCheck = performance.now() + 3800;
}
function where() {
  if (hero.activeStop >= 0) return startViews[hero.activeStop].title;
  const { x, y } = hero;
  if (Math.hypot(x - 0.656, y + 0.767) < 6) return "У ёлки";
  if (y < -19) return "У входа";
  if (y < 1) return Math.abs(x) < 4 ? "Перед ёлкой" : "На площади";
  if (y > 50.8) return "За кофейнями";
  if (x < -9 || x > 9) return "Вдоль фасада";
  if (x > 3 && y < 16) return "У пекарни";
  if (x < -3 && y < 14) return "У аптеки";
  if (y > 38) return "У кофеен";
  return "На бульваре";
}
function hud(t) {
  const a = $("#auto"),
    moving = !!hero.path.length;
  if (moving !== goHeld) {
    goHeld = moving;
    a.classList.toggle("active", moving);
    a.querySelector("span").textContent = moving ? "Остановиться" : "Автопрогулка";
    a.querySelector("use").setAttribute("href", moving ? "#ic-stop" : "#ic-route");
  }
  if (!tips && seen % 11 === 0) {
    const title = where();
    if ($("#placename").textContent !== title) $("#placename").textContent = title;
  }
  if (menu === "bear" && seen % 7 === 0)
    $("#bDistance").textContent = baloo.dist(hero.x, hero.y).toFixed(1).replace(".", ",") + " м";
  if (menu === "friend" && seen % 7 === 0)
    $("#rDistance").textContent = rizzi.dist(hero.x, hero.y).toFixed(1).replace(".", ",") + " м";
  if (menu === "map" && t - lastMap > 51) {
    drawMap();
    lastMap = t;
  }
  const marker = $("#marker");
  marker.hidden = true;
  if (hero.target && !hero.auto && !quiet) {
    const [x, y] = hero.target;
    const q = [x - hero.x, y - hero.y, level.height(x, y) + 0.064 - hero.z];
    const b = renderer.basis,
      dot = (i) => q[0] * b[i] + q[1] * b[i + 1] + q[2] * b[i + 2];
    const z = dot(6),
      u = (dot(0) * renderer.lx) / z,
      v = (dot(3) * renderer.ly) / z;
    if (z > 0.21 && Math.abs(u) < 1 && Math.abs(v) < 1 && level.visible(hero.x, hero.y, x, y, 0.03, false)) {
      marker.hidden = false;
      marker.style.left = 50 + 50 * u + "%";
      marker.style.top = 50 - 50 * v + "%";
    }
  }
}
function simulate(dt, t) {
  sky.update(dt);
  const count = Math.max(1, Math.ceil(dt / 0.024));
  for (let i = 0; i < count; i++) {
    hero.update(dt / count);
    rizzi.update(dt / count, hero, sky);
    baloo.update(dt / count, hero, sky);
  }
  rizzi.rig.pose(rizzi);
  baloo.face(hero);
  sound.update(t * 0.001, sky, hero);
}
function frame(t) {
  raf = 0;
  if (!ready || overlay || paused || vr.session) return;
  const elapsed = last ? t - last : 16.667;
  last = t;
  const dt = clamp(elapsed * 0.001, 0, 0.15);
  simulate(dt, t);
  if (vr.split) vr.drawSplit();
  else {
    renderer.render(hero, sky);
    hud(t);
  }
  seen++;
  if (t - begin > 12500 || hero.distance > 1.31) hideTips();
  frameEstimate = frameEstimate * 0.948 + 0.052 * Math.min(110, elapsed);
  if (dynamic && t > qualityCheck && seen > 30) {
    if (frameEstimate > 33 && quality > 0.6) {
      quality = Math.max(0.59, quality - 0.16);
      fit();
    } else if (frameEstimate < 18.7 && quality < 0.96) {
      quality = Math.min(1, quality + 0.11);
      fit();
    }
    qualityCheck = t + 4750;
  }
  play();
}
function play() {
  if (!raf && ready && !overlay && !paused && !vr.session) raf = requestAnimationFrame(frame);
}
function showFailure(text) {
  street.classList.remove("ready");
  $("#progress").hidden = true;
  $("#state").textContent = text;
  $("#retry").hidden = false;
  $("#retry").onclick = () => location.reload();

}
function progress(f) {
  const p = $("#progress i");
  p.style.width = Math.max(parseFloat(p.style.width) || 0, 100 * f) + "%";
}
async function cpuSwitch() {
  if (switching || renderer?.cpu) return;
  switching = true;
  if (vr.session) await vr.finish();
  if (vr.split) vr.stopSplit();
  const wasReady = ready;
  ready = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  if (locked) document.exitPointerLock();
  releaseAll();
  panel("");
  street.classList.remove("ready");
  $("#state").textContent = "Открываю прогулку без WebGL";
  progress(0.08);
  try {
    const old = renderer;
    const next = canvas.cloneNode(false);
    canvas.replaceWith(next);
    canvas = next;
    canvasEvents();
    const cpu = new StreetCPU(canvas);
    await cpu.init(packData, progress);
    renderer = cpu;
    if (old?.gl && !old.gl.isContextLost()) old.gl.getExtension("WEBGL_lose_context")?.loseContext();
    if (!level) level = new Boulevard(renderer.info);
    if (!hero) hero = new Walker(level, renderer, sky, sound);
    else hero.gpu = renderer;
    $("#compat").checked = true;
    // Context replacement can be triggered while walking. The position is retained.
    if (wasReady) activate();
  } catch (e) {
    if (!wasReady) throw e;
    showFailure("Не удалось открыть режим совместимости. " + e.message);
  } finally {
    switching = false;
  }
}
function activate() {
  if (!rizzi) rizzi = new Companion(level, packData.rig);
  renderer.companion = rizzi;
  if (!baloo) baloo = new Baloo(level, rizzi);
  baloo.face(hero);
  renderer.baloo = baloo;
  hero.sway = $("#sway").checked ? 0.76 : 0;
  fit();
  sky.update(0.01);
  renderer.render(hero, sky);
  if (renderer.gl) {
    const code = renderer.gl.getError();
    if (code || renderer.gl.isContextLost()) throw Error("Ошибка графики " + code);
  }
  progress(1);
  ready = true;
  vr.check();
  begin = performance.now();
  last = 0;
  paused = document.hidden;
  street.classList.add("ready");
  play();
  canvas.focus({ preventScroll: true });
  if (location.hash.includes("test"))
    window.streetTest = {
      get renderer() {
        return renderer;
      },
      hero,
      rizzi,
      baloo,
      vr,
      level,
      sky,
      sound,
      teleport,
      setWeather,
      fit,
      get fps() {
        return 1000 / frameEstimate;
      },
      get frames() {
        return seen;
      },
      get locked() {
        return locked;
      },
      get quality() {
        return quality;
      },
    };
}
async function init() {
  wire();
  try {
    const tag = $("#assets");
    packData = JSON.parse(tag.textContent);
    tag.remove();
    if (packData.web) {
      const binary = ["mesh", "companion", "software"];
      let bytes = 0;
      const download = async (name) => {
        const url = packData[name];
        const response = await fetch(url);
        if (!response.ok) throw Error("Ошибка загрузки " + url + " (" + response.status + ")");
        const reader = response.body.getReader(),
          chunks = [];
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          bytes += value.length;
          progress(0.04 + (0.61 * bytes) / packData.transfer);
        }
        packData[name] = new Uint8Array(await new Blob(chunks).arrayBuffer());
      };
      await Promise.all(binary.map(download));
      $("#state").textContent = "Готовлю прогулку";
    }
    packData.rig = await RizziRig.read(packData);
    try {
      if (location.hash.includes("cpu") || new URLSearchParams(location.search).get("mode") === "cpu")
        throw Error("Режим совместимости");
      renderer = new StreetGPU(canvas);
      await renderer.init(packData, progress);
      level = new Boulevard(renderer.info);
      hero = new Walker(level, renderer, sky, sound);
      activate();
    } catch (cause) {
      console.info("Режим Canvas 2D. " + cause.message);
      await cpuSwitch();
      activate();
    }
  } catch (e) {
    console.error(e);
    showFailure("Не удалось запустить прогулку. " + e.message);
  }
}
init();
