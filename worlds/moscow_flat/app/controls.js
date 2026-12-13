let active = "",
  locked = false,
  noticeTimer = 0,
  hintTimer = 0,
  opening = null;
const held = new Map();
function dismiss() {
  $("#hint").hidden = true;
  clearTimeout(hintTimer);
}
function notify(text, delay = 2050) {
  dismiss();
  let out = $("#notice");
  out.hidden = false;
  out.textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (out.hidden = true), delay);
}
function releaseAll() {
  held.clear();
  hero?.resetInput();
  $("#joystick i").style.transform = "";
}
function menu(hide) {
  panel("");
  $("#hud").classList.toggle("hide", hide);
  $("#hud").inert = hide;
  $("#show").hidden = !hide;
  if (zoomTitle) $("#peek").hidden = hide;
}
function panel(id, trigger = null) {
  dismiss();
  const prev = opening;
  for (const p of document.querySelectorAll(".popup")) p.hidden = p.id !== id;
  for (const el of document.querySelectorAll("[data-panel]"))
    el.setAttribute("aria-expanded", String(el.dataset.panel === id));
  $("#shade").hidden = !id;
  active = id;
  if (id) {
    $("#notice").hidden = true;
    releaseAll();
    lookMode.release();
    opening = trigger || $('[data-panel="' + id + '"]');
    if (id === "vr") vr.check();
    if (id === "pet") updatePet();
    if (id === "map") drawMap();
    const popup = $("#" + id);
    popup.scrollTop = 0;
    popup.querySelector("button:not([hidden])")?.focus({ preventScroll: true });
  } else if (prev) {
    prev.focus({ preventScroll: true });
    opening = null;
  }
}
function teleport(number, silent = false) {
  const j = (number + 9) % 10;
  resetFov();
  hero.home(j);
  if (j === 0 && innerHeight > innerWidth * 1.16) hero.yaw = -36 * DEG;
  if (vr.session) vr.previous = null;
  if (active) panel("");
  if (!silent && !vr.session)
    notify(j === 9 ? "Подойдите к стеклу и поверните налево к Сити" : stops[j][0], j === 9 ? 3200 : 1400);
}
function setDay(day, show = true) {
  sky.target = day ? 1 : 0;
  if (reduced || renderer.cpu) sky.noon = sky.target;
  for (let el of document.querySelectorAll("[data-time]"))
    el.setAttribute("aria-pressed", String(Number(el.dataset.time) === sky.target));
  if (show && !active) notify(day ? "Летний день" : "Закат");
}
function setHint() {
  if (matchMedia("(pointer:coarse)").matches) return;
  $("#hint").hidden = false;
  hintTimer = setTimeout(dismiss, 5900);
}
function changeDog(mode, msg = true) {
  dog.set(mode);
  $("#petBtn").classList.toggle("called", mode === "follow");
  $("#petBtn").setAttribute("title", mode === "follow" ? "Отпустить собаку · C" : "Собака · C");
  if (msg) {
    if (active) panel("");
    notify(
      {
        follow: "Собака идёт к вам",
        stroll: "Собака гуляет",
        stay: "Собака ждёт на месте",
        hidden: "Собака скрыта",
      }[mode],
    );
  }
}
function updatePet() {
  const msg = dog.show ? places[level.zone(dog.x, dog.y)] : "Аватар выключен";
  if ($("#petWhere").textContent !== msg) $("#petWhere").textContent = msg;
  for (const e of document.querySelectorAll("[data-dog]"))
    e.setAttribute("aria-pressed", String(e.dataset.dog === dog.mode));
  $("#findDog").disabled = !dog.show;
}
function byDog() {
  let win = null,
    score = 1e4;
  for (let r of [1.646, 1.215, 1.046, 0.905, 1.89])
    for (let i = 0; i < 28; i++) {
      const a = (TAU * i) / 28 + dog.yaw;
      const x = dog.x + r * Math.sin(a),
        y = dog.y + r * Math.cos(a);
      if (level.signed(x, y) < 0.214 || !level.visible(dog.x, dog.y, x, y, 0.072)) continue;
      const cost = Math.abs(nearAngle(a - dog.yaw)) + 0.65 * Math.abs(1.58 - r);
      if (cost < score) {
        score = cost;
        win = [x, y, nearAngle(a + Math.PI), -Math.atan2(hero.eyeHeight - 0.492, r - 0.12)];
      }
    }
  if (win) {
    hero.stop();
    resetFov();
    hero.lean = 0;
    [hero.x, hero.y, hero.yaw, hero.pitch] = win;
    hero.activeStop = -1;
    panel("");
  } else notify("Нет свободной точки рядом");
}
// One view covers three distant landmarks, 14.8 degrees apart. In portrait
// the original vertical 18° crop can show only the middle one. Leave a small
// margin on both sides. The headset always uses its own eye projections.
let frameSkyline = false;
function skylineFov() {
  const aspect = innerWidth / Math.max(1, innerHeight);
  const vertical = 2 * Math.atan(Math.tan(9.6 * DEG) / Math.max(0.01, aspect));
  return clamp(vertical, 18 * DEG, normalFov());
}
function lookup(i) {
  if (i === 0) {
    panel("");
    hero.atCity();
  } else {
    teleport(10,true);
    hero.x=-4.126;
    hero.y=4.332;
  }
  const {ostankino,kremlin,shukhov}=renderer.data.world.landmarks;
  let [title, yaw, pitch, fov] = [
    ["Москва-Сити", CITY_VIEW.yaw, CITY_VIEW.pitch, CITY_VIEW.fov],
    ["Останкинская башня", ostankino,1.04,8.8],
    ["Кремль вдали",kremlin,.225,8],
    ["Шуховская башня",shukhov,.38,8],
    ["Москва из левого окна",-89,0.1,18],
  ][i];
  frameSkyline = i === 4;
  zoomTitle = title;
  $("#peek span").textContent = title;
  $("#peek").hidden = false;
  hero.yaw = yaw * DEG;
  hero.pitch = pitch * DEG;
  hero.fov = frameSkyline ? skylineFov() : fov * DEG;
  hero.activeStop = -1;
}
function resetFov() {
  frameSkyline = false;
  zoomTitle = "";
  $("#peek").hidden = true;
  hero.fov = normalFov();
}
function freeze() {
  sky.hold = !sky.hold;
  if (!vr.session) notify(sky.hold ? "Пауза · Пробел для продолжения" : "Прогулка продолжается");
  sound.pause(sky.hold || document.hidden);
}
function autoTour() {
  if (active) panel("");
  if (hero.tour) {
    hero.stop();
    notify("Маршрут остановлен");
  } else {
    resetFov();
    if (sky.hold) freeze();
    hero.auto();
    notify("Автопрогулка · движение остановит маршрут");
  }
}
function planPos(x, y) {
  return [270 + 54 * x, 350 - 54 * y];
}
function drawMap() {
  const c = $("#plan"),
    g = c.getContext("2d");
  g.clearRect(0, 0, c.width, c.height);
  for (const [l, b, r, t] of level.rooms) {
    let [x, y] = planPos(l, t);
    g.fillStyle = "#c5b9a2";
    g.fillRect(x, y, (r - l) * 54 + 0.9, (t - b) * 54 + 0.9);
  }
  for (const [a, b, w, h, o, lo, hi, kind] of level.obstacles) {
    g.save();
    g.translate(...planPos(a, b));
    g.rotate(-o);
    g.scale(54, 54);
    g.fillStyle = kind === "wall" ? "#494444" : kind === "door" ? "#8b6844" : "#746d64";
    g.fillRect(-w / 2, -h / 2, w, h);
    g.restore();
  }
  for (const [x, y, z, tx, ty, _, w] of level.windows) {
    g.strokeStyle = "#f5deb4";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(...planPos(x - (tx * w) / 2, y - (ty * w) / 2));
    g.lineTo(...planPos(x + (tx * w) / 2, y + (ty * w) / 2));
    g.stroke();
  }
  if (hero.route.length) {
    g.strokeStyle = "#13634d";
    g.lineWidth = 4;
    g.setLineDash([7, 5]);
    g.beginPath();
    g.moveTo(...planPos(hero.x, hero.y));
    for (const pt of hero.route) g.lineTo(...planPos(...pt));
    g.stroke();
    g.setLineDash([]);
  }
  g.font = "bold 21px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let [i, [name, x, y]] of stops.entries()) {
    const [a, b] = planPos(x, y);
    g.fillStyle = "#302d2b";
    g.beginPath();
    g.arc(a, b, 16, 0, TAU);
    g.fill();
    g.fillStyle = "white";
    g.fillText(String((i + 1) % 10), a, b);
    $("#destinations").children[i].classList.toggle("here", Math.hypot(x - hero.x, y - hero.y) < 0.38);
  }
  g.save();
  g.translate(...planPos(hero.x, hero.y));
  g.rotate(hero.yaw);
  g.fillStyle = "#8dedda";
  g.lineWidth = 3;
  g.strokeStyle = "#1c312d";
  g.beginPath();
  g.moveTo(0, -21);
  g.lineTo(13, 10);
  g.lineTo(0, 6);
  g.lineTo(-13, 10);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  if (dog.show) {
    g.fillStyle = "#ffe0a3";
    g.strokeStyle = "#5e4225";
    g.lineWidth = 4;
    g.beginPath();
    g.arc(...planPos(dog.x, dog.y), 10, 0, TAU);
    g.fill();
    g.stroke();
  }
}
function aimFloor(a, b) {
  const vx = innerWidth,
    vy = innerHeight;
  const basis = basisOf(hero.yaw, hero.pitch),
    f = vy / (2 * Math.tan(hero.fov / 2)),
    u = (a - vx * 0.5) / f,
    v = (vy * 0.5 - b) / f;
  let dir = [0, 1, 2].map((i) => basis[i] * u + basis[i + 3] * v + basis[i + 6]);
  if (dir[2] >= -0.049) return;
  let k = -hero.z / dir[2];
  if (k > 10.2) return;
  let x = hero.eyeX + k * dir[0],
    y = hero.y + k * dir[1];
  if (!level.visible(hero.x, hero.y, x, y, 0.012) || !hero.walkTo(x, y)) return;
  resetFov();
  const marker = $("#marker");
  marker.style.left = a + "px";
  marker.style.top = b + "px";
  marker.hidden = false;
  marker.getAnimations().forEach((a) => {
    a.currentTime = 0;
    a.play();
  });
  clearTimeout(aimFloor.timer);
  aimFloor.timer = setTimeout(() => (marker.hidden = true), 650);
}
function zoom(fov) {
  if (vr.split || vr.session) return;
  frameSkyline = false;
  hero.fov = clamp(fov, 8 * DEG, Math.max(83 * DEG, normalFov()));
  if (zoomTitle && hero.fov > Math.max(34 * DEG, 1.18 * skylineFov())) {
    zoomTitle = "";
    $("#peek").hidden = true;
  }
}
function mountPointer(c) {
  c.oncontextmenu = (e) => e.preventDefault();
  c.ondblclick = (e) => e.preventDefault();
  c.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(hero.fov * Math.exp(clamp(e.deltaY, -120, 120) * 0.0018));
    },
    { passive: false },
  );
  c.onpointerdown = (e) => {
    if (!ready || active || vr.session || lookMode.handleDown(e) || e.button > 0) return;
    c.setPointerCapture(e.pointerId);
    dismiss();
    hero.stop();
    if (held.size) for (let p of held.values()) p.drag = true;
    held.set(e.pointerId, { x: e.clientX, y: e.clientY, m: 0, drag: held.size > 0 });
  };
  c.onpointermove = (e) => {
    if (!ready || active || vr.session) return;
    let dx = 0,
      dy = 0;
    if (locked || lookMode.current()) return;
    {
      const pt = held.get(e.pointerId);
      if (!pt) return;
      dx = e.clientX - pt.x;
      dy = e.clientY - pt.y;
      pt.m += Math.hypot(dx, dy);
      if (pt.m > 5) pt.drag = true;
      if (held.size === 2) {
        const other = Array.from(held.values()).find((h) => h !== pt);
        let old = Math.hypot(pt.x - other.x, pt.y - other.y),
          cur = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (old > 12 && cur > 12) zoom((hero.fov * old) / cur);
        pt.x = e.clientX;
        pt.y = e.clientY;
        return;
      }
      pt.x = e.clientX;
      pt.y = e.clientY;
      if (!pt.drag) return;
      dx = -dx;
      dy = -dy;
    }
    const k = Math.max(0.00027, (hero.fov / Math.min(innerHeight, innerWidth)) * 1.45);
    if (e.pointerType === "touch") {
      dx *= 1.16;
      dy *= 1.16;
    }
    hero.turn(dx * k, -dy * k);
    hero.activeStop = -1;
    if (zoomTitle && Math.abs(dx) + Math.abs(dy) > 1) {
      $("#peek span").textContent = "Приближение";
      zoomTitle = "Приближение";
    }
  };
  c.onpointerup = (e) => {
    const p = held.get(e.pointerId);
    held.delete(e.pointerId);
    if (!p || p.drag || held.size || active) return;
    if (vr.split) {
      hero.step(0.424 * Math.sin(hero.yaw), 0.424 * Math.cos(hero.yaw));
    } else if (zoomTitle) resetFov();
    else aimFloor(e.clientX, e.clientY);
  };
  c.onpointercancel = c.onlostpointercapture = (e) => held.delete(e.pointerId);
}
function bindUI() {
  sceneView = $("#sceneView");
  vr.wire();
  for (const [i, [title]] of stops.entries()) {
    const b = document.createElement("button");
    b.innerHTML = "<kbd>" + ((i + 1) % 10) + "</kbd><span></span>";
    b.querySelector("span").textContent = title;
    b.dataset.place = i;
    $("#destinations").append(b);
  }
  for (const p of document.querySelectorAll(".popup")) {
    const b = document.createElement("button");
    b.className = "icon close";
    b.setAttribute("aria-label", "Закрыть");
    b.innerHTML = '<svg><use href="#i-close"/></svg>';
    b.onclick = () => panel("");
    p.append(b);
  }
  for (const el of document.querySelectorAll("[data-panel]")) {
    el.setAttribute("aria-controls", el.dataset.panel);
    el.setAttribute("aria-expanded", "false");
    el.onclick = () => panel(active === el.dataset.panel ? "" : el.dataset.panel, el);
  }
  $("#shade").onclick = () => panel("");
  for (const el of document.querySelectorAll("[data-place]"))
    el.onclick = () => teleport(Number(el.dataset.place) + 1);
  for (const el of document.querySelectorAll("[data-time]"))
    el.onclick = () => setDay(el.dataset.time === "1");
  for (const el of document.querySelectorAll("[data-dog]")) el.onclick = () => changeDog(el.dataset.dog);
  function viewFrom(x,y,heading,tilt){
    teleport(1,true);
    hero.x=x;hero.y=y;
    hero.yaw=heading*DEG;
    hero.pitch=tilt*DEG;
    hero.activeStop=-1;
  }
  $("#byTV").onclick=()=>viewFrom(-3.412,4.187,-46.5,-2);
  $("#byConsole").onclick=()=>viewFrom(-3.114,4.866,8,-46);
  $("#byAvenue").onclick=()=>viewFrom(-.793,5.418,24,-23);
  for (const el of document.querySelectorAll("[data-peek]"))
    el.onclick = () => lookup(Number(el.dataset.peek));
  $("#unzoom").onclick = () => resetFov();
  $("#findDog").onclick = () => byDog();
  $("#plan").onclick = (e) => {
    const c = $("#plan"),
      r = c.getBoundingClientRect();
    let x = (((e.clientX - r.x) * c.width) / r.width - 270) / 54,
      y = (350 - ((e.clientY - r.y) * c.height) / r.height) / 54;
    const j = stops.findIndex(([, a, b]) => Math.hypot(x - a, y - b) < 0.332);
    if (j >= 0) {
      teleport(j + 1);
      return;
    }
    if (hero.walkTo(x, y)) {
      panel("");
      resetFov();
    } else notify("Выберите свободное место на плане");
  };
  $("#height").oninput = (e) => {
    hero.eyeHeight = Number(e.target.value) / 100;
    $("#heightValue").textContent = e.target.value + " см";
  };
  $("#heightValue").textContent = $("#height").value + " см";
  $("#sound").onclick = () => sound.toggle();
  $("#tour").onclick = autoTour;
  $("#expand").onclick = () => full();
  $("#hide").onclick = () => menu(true);
  $("#show").onclick = () => menu(false);
  $("#engineSwitch").onclick = () => switchMode(!renderer.cpu);
  if (!document.fullscreenEnabled) $("#expand").hidden = true;
  const joy = $("#joystick");
  const update = (e) => {
    const r = joy.getBoundingClientRect();
    let x = e.clientX - r.x - r.width / 2,
      y = e.clientY - r.y - r.height / 2;
    let mag = Math.max(Math.hypot(x, y), r.width * 0.337);
    x /= mag;
    y /= mag;
    $("#joystick i").style.transform =
      "translate(" + x * r.width * 0.276 + "px," + y * r.height * 0.276 + "px)";
    hero.stick = [x, y];
  };
  joy.onpointerdown = (e) => {
    joy.setPointerCapture(e.pointerId);
    dismiss();
    hero.stop();
    update(e);
  };
  joy.onpointermove = (e) => {
    if (joy.hasPointerCapture(e.pointerId)) update(e);
  };
  joy.onpointerup =
    joy.onpointercancel =
    joy.onlostpointercapture =
      () => {
        hero.stick = [0, 0];
        $("#joystick i").style.transform = "";
      };
  addEventListener("keydown", keyDown);
  addEventListener("keyup", (e) => hero?.keys.delete(e.code));
  lookMode.wire();
  addEventListener("resize", () => {
    if (ready && !vr.session) {
      if (!zoomTitle) hero.fov = normalFov();
      else if (frameSkyline) hero.fov = skylineFov();
      fit();
    }
  });
  document.addEventListener("visibilitychange", () => {
    paused = document.hidden;
    last = 0;
    releaseAll();
    sound.pause(paused || sky.hold);
    if (paused && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!paused) play();
  });
}
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notify("Полноэкранный режим недоступен");
  }
}
function keyDown(e) {
  if (!ready || e.metaKey || e.ctrlKey || e.altKey || vr.session) return;
  const k = e.code;
  if (k === "Escape") {
    if (lookMode.current()) {
      lookMode.release();
      return;
    }
    if (active) panel("");
    else if (vr.split) vr.stopSplit();
    else if (zoomTitle) resetFov();
    else if (hero.tour) hero.stop();
    else if ($("#show").hidden === false) menu(false);
    return;
  }
  if (e.target.matches("select, input")) return;
  if (k === "Space" && e.target.closest("button") && e.target.matches(":focus-visible")) return;
  if (active && k === "Tab") {
    const nodes = [
      ...$("#" + active).querySelectorAll("button:not([hidden]):not([disabled]),input,select"),
    ].filter((x) => x.offsetHeight);
    if (nodes.length && document.activeElement === nodes[e.shiftKey ? 0 : nodes.length - 1]) {
      e.preventDefault();
      nodes[e.shiftKey ? nodes.length - 1 : 0].focus();
    }
    return;
  }
  if (active && !["KeyP", "KeyM", "Slash", "KeyC", "KeyG", "KeyH"].includes(k) && !/^Digit/.test(k)) return;
  if (
    [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "ShiftLeft",
      "ShiftRight",
      "KeyA",
      "KeyS",
      "KeyD",
      "KeyW",
      "KeyQ",
      "KeyE",
    ].includes(k)
  ) {
    e.preventDefault();
    dismiss();
    hero.keys.add(k);
    if (!e.repeat) {
      hero.stop();
      if (zoomTitle) resetFov();
    }
    return;
  }
  if (e.repeat) return;
  if (/^Digit/.test(k)) {
    teleport(Number(k.slice(5)) || 10);
    return;
  }
  if (k === "Space") {
    e.preventDefault();
    freeze();
  }
  if (k === "KeyM") panel(active === "map" ? "" : "map");
  if (k === "Slash") panel(active === "help" ? "" : "help");
  if (k === "KeyG") autoTour();
  if (k === "KeyH") menu(!$("#hud").classList.contains("hide"));
  if (k === "KeyC") changeDog(dog.mode === "follow" ? "stroll" : "follow");
  if (k === "KeyF") full();
  if (k === "KeyV") sound.toggle();
  if (k === "KeyP") setDay(sky.target < 0.5);
  if (k === "KeyL") lookMode.request();
  if (k === "KeyR") {
    dog.reset();
    teleport(1);
    dog.pose(0, hero);
  }
}
