"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
let canvas = $("#world");
const street = $("#street"),
  sky = new Weather(),
  sound = new Ambience(),
  vr = new WinterVR(),
  governor = typeof QualityGovernor === "function" ? new QualityGovernor() : null;
let renderer,
  level,
  hero,
  raf = 0,
  last = 0,
  ready = false,
  begin = 0,
  overlay = null,
  joystick = null;
let packData = null,
  switching = false,
  quiet = false,
  menu = "",
  tips = true,
  resizing = 0,
  frameEstimate = 16,
  lastMap = 0;
// The cat is optional. The walk starts without him and keeps going if he cannot be loaded.
let cat = null,
  catFx = null,
  catTalk = null,
  catGame = null,
  catSource = null;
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
  if (next) looking.release();
  menu = next;
  $$(".panel").forEach((el) => (el.hidden = next !== el.id));
  $$("button[data-panel]").forEach((el) =>
    el.setAttribute("aria-expanded", String(next === el.dataset.panel)),
  );
  if (menu === "map") drawMap();
  street.classList.toggle("withPanel", !!menu);
  if (menu === "catPanel") catUI.panel();
  catUI.resize();
  tidyPanel();
}
// Controls lying partly under an open panel are hidden instead of peeking out from below it.
function tidyPanel() {
  const q = menu ? $("#" + menu).getBoundingClientRect() : null;
  for (const id of ["#auto", "#hint-touch", "#stick", "#keys"]) {
    const el = $(id),
      r = el.getBoundingClientRect();
    el.classList.toggle("covered", !!q && r.right > q.left && r.left < q.right && r.bottom > q.top && r.top < q.bottom);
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
/* SberKot on the page: his panel, the speech bubble, the talk list and the game line.
 * Behaviour lives in cat.js, cat_play.js and cat_talk.js. This object shows it and passes requests on. */
const scoreText = (v) => (Array.isArray(v) ? v.join(" : ") : v == null ? "" : String(v));
const catUI = (() => {
  const pref = "varshavskaya.sberkot.ui.v1";
  const NEAR = 3.4, // the prompt appears
    REACH = 5, // the talk list closes
    HEARD = 30; // a line is shown at the edge of the screen
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  const inTouch = new Set(["near", "follow", "lead", "call"]);
  let shown = true,
    voice = true,
    present = false;
  let open = false,
    items = [],
    signature = "",
    offered = "",
    chosen = 0,
    opened = 0;
  let line = "",
    size = [0, 0],
    seat = null,
    room = null,
    tick = 0,
    score = "",
    hitTimer = 0,
    glance = 0,
    seeking = false,
    clock = 0;

  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(pref));
      shown = v?.shown !== false;
      voice = v?.voice !== false;
    } catch {}
  }
  function save() {
    try {
      localStorage.setItem(pref, JSON.stringify({ shown, voice }));
    } catch {}
  }
  const distance = () => Math.hypot(cat.x - hero.x, cat.y - hero.y);
  const text = (el, value) => {
    if (el.textContent !== value) el.textContent = value;
  };
  // While he hides, nothing on the page may give his place away.
  const secret = () => !!catGame?.game?.secret;
  // Stopped time holds the cat as well. Turning to him starts it again.
  const wake = () => sky.hold && freeze();
  const refocus = () => canvas.focus({ preventScroll: true });

  /* ---------- requests ---------- */
  function setShown(value) {
    shown = value;
    $("#catShown").checked = value;
    save();
    if (!cat) return;
    if (!value) {
      close();
      if (catGame.active) catGame.stop();
      cat.stroll();
    }
    cat.enabled = value;
    panelText();
  }
  function setVoice(value) {
    voice = value;
    $("#catVoice").checked = value;
    save();
    if (catTalk) catTalk.voice = value ? "on" : "off";
    panelText();
  }
  function call() {
    if (!cat) return;
    wake();
    if (!shown) setShown(true);
    if (catGame.active) return talk();
    const far = distance() > NEAR;
    if (cat.call(hero) === false) notify("Здесь тесно. Позовите кота с дорожки.");
    else if (far) notify("СберКот идёт к вам", 1700);
    else talk();
  }
  // Q goes from the innermost thing outwards: the talk, the game, the company.
  function letGo() {
    if (!cat?.enabled) return;
    if (open) close();
    else if (catGame.active) catGame.stop();
    else if (inTouch.has(cat.mode) || cat.mode === "stay") {
      cat.stroll();
      if (!catTalk.say("bye")) notify("СберКот пошёл гулять", 1500);
    }
  }
  function together() {
    if (!cat) return;
    if (cat.mode === "follow") {
      letGo();
      return;
    }
    wake();
    if (!shown) setShown(true);
    close();
    cat.follow(hero);
    notify("СберКот гуляет с вами. Q — отпустить", 2200);
  }
  function find() {
    if (!cat) return;
    wake();
    if (!shown) setShown(true);
    panel("");
    const d = distance();
    if (d < 2 || catGame.active) return talk();
    cat.stay();
    const k = 1.6 / d;
    seeking = noticePath([cat.x + (hero.x - cat.x) * k, cat.y + (hero.y - cat.y) * k]);
    if (!seeking) cat.call(hero);
  }
  function talk() {
    if (!cat) return;
    if (!cat.enabled) {
      notify("СберКот скрыт. C — позвать");
      return;
    }
    wake();
    if (open) {
      choose(chosen);
      return;
    }
    if (!catGame.active) {
      if (distance() > REACH - 0.5) return call();
      if (!inTouch.has(cat.mode)) cat.call(hero);
      if (!catTalk.text) catTalk.greet();
    }
    open = cat.hold = true;
    opened = performance.now();
    chosen = 0;
    signature = "";
    if (menu) panel("");
    fill();
    text($("#choiceHint"), looking.locked ? "Колесо — выбрать, щелчок — ответить" : "");
    $("#choices").hidden = false;
    street.classList.add("talking");
    room = null;
    if (!secret()) face();
  }
  function close() {
    if (!open) return;
    open = false;
    items = [];
    if (cat) cat.hold = false;
    if ($("#choices").contains(document.activeElement)) refocus();
    $("#choices").hidden = true;
    street.classList.remove("talking");
    room = null;
  }
  // What he offers right now. A plain conversation is always possible.
  function offers() {
    const list = catGame.options().slice(0, 6);
    if (!list.length && cat.enabled) list.push({ id: "chat", label: "Поболтать", hint: "Спросить, как дела" });
    return list;
  }
  function choose(i) {
    const item = items[i] || offers()[i];
    if (!item) return;
    wake();
    // The talk goes on until something is chosen.
    if (item.id === "chat") catTalk.chat();
    else {
      close();
      catGame.choose(item.id);
    }
    refocus();
  }
  // The list may open right under the finger. The click that ends the same tap is not an answer.
  const settled = (e) => e.pointerType === "mouse" || performance.now() - opened > 350;
  function fill() {
    const next = offers(),
      key = JSON.stringify(next);
    if (key === signature) return;
    signature = key;
    items = next;
    chosen = Math.min(chosen, items.length - 1);
    $("#choiceList").replaceChildren(
      ...items.map((o, i) => {
        const b = document.createElement("button"),
          k = document.createElement("kbd"),
          t = document.createElement("span");
        k.textContent = i + 1;
        t.textContent = o.label;
        if (o.hint) {
          const h = document.createElement("small");
          h.textContent = o.hint;
          t.append(h);
        }
        b.append(k, t);
        b.onclick = (e) => settled(e) && choose(i);
        b.onpointerenter = () => mark(i);
        return b;
      }),
    );
    mark(chosen);
    room = null;
  }
  function mark(i) {
    chosen = i;
    [...$("#choiceList").children].forEach((b, j) => {
      b.classList.toggle("chosen", i === j);
      if (i === j) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
  }

  /* ---------- input ---------- */
  function key(code) {
    if (!present) return false;
    const digit = /^Digit([1-6])$/.exec(code);
    if (open && digit) {
      if (digit[1] <= items.length) choose(digit[1] - 1);
      return true;
    }
    if (code === "KeyE") talk();
    else if (code === "KeyC") call();
    else if (code === "KeyQ") letGo();
    else return false;
    return true;
  }
  // With a captured mouse the wheel moves through the list and a click accepts.
  function scroll(dy) {
    if (!open || !looking.locked) return false;
    const now = performance.now();
    if (now - tick > 90 && Math.abs(dy) > 2) {
      tick = now;
      mark((chosen + (dy > 0 ? 1 : items.length - 1)) % items.length);
    }
    return true;
  }
  function accept() {
    if (!open) return false;
    choose(chosen);
    return true;
  }
  function under(x, y) {
    if (!cat?.enabled) return false;
    const ray = rayAt(x, y),
      d = ray ? cat.hitTest(...ray) : Infinity;
    return d < 26 && level.visible(hero.x, hero.y, cat.x, cat.y, 0.02, false);
  }
  // From the right hand towards whatever is under the pointer.
  function throwAt(x, y, hold) {
    if (!present) return;
    const ray = rayAt(x, y);
    if (!ray) return;
    const [ox, oy, oz, dx, dy, dz] = ray,
      b = renderer.basis;
    const from = [0, 1, 2].map((i) => ray[i] + b[i] * 0.2 - b[i + 3] * 0.17 + b[i + 6] * 0.34);
    const aim = clamp(cat.enabled ? cat.hitTest(ox, oy, oz, dx, dy, dz) : Infinity, 1, 11);
    const to = [ox + dx * aim - from[0], oy + dy * aim - from[1], oz + dz * aim - from[2]],
      n = Math.hypot(...to);
    if (!launch(from, to.map((v) => v / n), 0.55 + 0.45 * clamp(hold, 0, 1))) return;
    hideTips();
    const dot = $("#dot");
    dot.classList.remove("thrown");
    void dot.offsetWidth;
    dot.classList.add("thrown");
  }

  function launch(from, dir, power) {
    wake();
    return catGame.throwBall(from, dir, power);
  }
  // Without a captured mouse the view turns to him by itself, into the free part of the page.
  function face() {
    if (!looking.locked && !vr.session && !vr.split) glance = 1.1;
  }
  function turnToHim(dt) {
    if (!glance) return;
    const busy = looking.locked || fingers.size || hero.path.length || hero.keys.size || hero.stick[0] || hero.stick[1];
    glance = busy ? 0 : Math.max(0, glance - dt);
    if (!glance) return;
    const dx = cat.head[0] - hero.x,
      dy = cat.head[1] - hero.y,
      far = Math.hypot(dx, dy),
      // The words need their place above the ears.
      ears = (0.3 * renderer.ly * innerHeight * 0.5) / far,
      y = Math.max(room.t * 0.58 + room.b * 0.42, line ? Math.min(room.t + size[1] + 38 + ears, room.b - ears * 0.6) : 0),
      u = (room.l + room.r) / innerWidth - 1,
      v = 1 - (2 * y) / innerHeight;
    const yaw = Math.atan2(dx, dy) - Math.atan(u / renderer.lx),
      pitch = Math.atan2(cat.head[2] - hero.z, far) - Math.atan(v / renderer.ly),
      k = 1 - Math.exp(-dt * 6.5);
    hero.turn(nearAngle(yaw - hero.yaw) * k, (clamp(pitch, -0.62, 0.35) - hero.pitch) * k);
  }

  /* ---------- the world, once per frame ---------- */
  function simulate(dt) {
    if (!present || sky.hold || !dt) return;
    try {
      if (cat.enabled) {
        cat.update(dt, hero, sky);
        catGame.update(dt);
        catTalk.update(dt);
      }
      catFx.update(dt, level);
      catTalk.hold = !!catGame.active; // during a game only its own lines are heard
      if ((clock += dt) > 0.5) {
        clock = 0;
        if (open && (!cat.enabled || hero.auto || (!catGame.active && distance() > REACH))) close();
        else if (open) fill();
      }
    } catch (e) {
      console.warn("СберКот ушёл. " + e.stack);
      dismissCat();
    }
  }
  function step(x, y, z, side, yaw, speed) {
    renderer.leavePrint(x, y, yaw, side, sky.t, true);
    sound.cat?.("step", { x, y, z, volume: clamp(0.3 + speed * 0.2, 0.3, 1) });
  }
  // A free spot at a given distance in the first possible direction, facing the player.
  function place(r, turns) {
    for (const turn of turns) {
      const a = hero.yaw + turn,
        x = hero.x + r * Math.sin(a),
        y = hero.y + r * Math.cos(a);
      if (level.height(x, y) > 0.3 || !level.visible(hero.x, hero.y, x, y, 0.42, true)) continue;
      cat.teleport(x, y, a + Math.PI);
      return true;
    }
    return false;
  }
  // After a jump of the player the company is kept, a stroll goes on where it was.
  function moved() {
    close();
    room = null;
    if (!cat?.enabled) return;
    // Searching and watching the sky work from any place, a fight and a tour do not.
    if (catGame.active === "snowballs" || catGame.active === "walk") catGame.stop();
    if (catGame.active || !inTouch.has(cat.mode)) return;
    const following = cat.mode === "follow";
    // From far away he catches up from behind instead of crossing the district.
    const behind = [3.1, 2.6, -2.6, 2.1, -2.1, 1.6, -1.6, 0.8, -0.8];
    if (distance() > 9) place(4, behind) || place(2.2, behind);
    if (following) cat.follow(hero);
    else cat.call(hero);
  }
  // A snowball in the face, from the left (-1) to the right (1).
  function splash(side = 0) {
    const el = $("#snowHit");
    el.style.setProperty("--spin", Math.floor(Math.random() * 4) * 90 + "deg");
    el.style.setProperty("--side", Math.round(side * -16) + "vmax");
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
    clearTimeout(hitTimer);
    hitTimer = setTimeout(() => el.classList.remove("show"), 1900);
  }

  /* ---------- drawing ---------- */
  function panelText() {
    if (!cat) return;
    const d = distance(),
      following = cat.mode === "follow";
    text(
      $("#catMode"),
      !cat.enabled
        ? "Скрыт"
        : catGame.active
          ? secret()
            ? "Спрятался"
            : { snowballs: "Играет в снежки", hide: "Играет в прятки", dance: "Танцует", walk: "Показывает район" }[catGame.active]
          : { stroll: "Гуляет", stay: "Ждёт", near: "Рядом с вами", call: "Идёт к вам", follow: "Гуляет с вами", lead: "Показывает дорогу" }[
              cat.mode
            ] || "Занят делом",
    );
    text(
      $("#catWhere"),
      secret()
        ? "Ищите его на бульваре"
        : cat.enabled
          ? where(cat) + " · " + (d < 10 ? d.toFixed(1).replace(".", ",") : Math.round(d)) + " м"
          : "Позовите, и он вернётся",
    );
    text($("#catFollow span"), following ? "Отпустить" : "Гулять вместе");
    $("#catFollow").classList.toggle("chosen", following);
    text(
      $("#catVoiceHint"),
      !voice
        ? "Без голоса он мурлычет по слогам."
        : sound.enabled
          ? "СберКот говорит вслух."
          : "Чтобы его слышать, включите звук · V",
    );
  }
  function offerButtons() {
    const list = cat?.enabled ? offers().filter((o) => o.id !== "chat") : [],
      key = JSON.stringify(list);
    if (key === offered) return;
    offered = key;
    $("#catOffers").replaceChildren(
      ...list.map((o) => {
        const b = document.createElement("button");
        b.textContent = o.label;
        if (o.hint) b.title = o.hint;
        b.onclick = () => {
          panel("");
          wake();
          catGame.choose(o.id);
          refocus();
        };
        return b;
      }),
    );
  }
  function drawPanel() {
    if (!cat) return;
    // The buttons follow what is going on, a pressed one stays under the finger.
    if (!$("#catOffers :active")) offerButtons();
    panelText();
  }
  // Two ears and a face, readable at the size of a pin.
  function mapMark(p, x, y) {
    if (secret()) return;
    p.save();
    p.translate(x, y);
    p.lineJoin = "round";
    p.beginPath();
    p.moveTo(-15, 2);
    p.lineTo(-15, -19);
    p.lineTo(-5, -11.5);
    p.quadraticCurveTo(0, -12.6, 5, -11.5);
    p.lineTo(15, -19);
    p.lineTo(15, 2);
    p.bezierCurveTo(15, 18, -15, 18, -15, 2);
    p.closePath();
    p.fillStyle = "#1f9d49";
    p.strokeStyle = "#fff";
    p.lineWidth = 7;
    p.stroke();
    p.fill();
    p.fillStyle = "#fff";
    for (const s of [-1, 1]) {
      p.beginPath();
      p.ellipse(s * 5.7, 0.6, 2.4, 3.3, 0, 0, TAU);
      p.fill();
    }
    if (distance() < 5) {
      p.restore();
      return;
    }
    p.font = "650 18px -apple-system,Arial,sans-serif";
    p.textAlign = "center";
    p.textBaseline = "top";
    p.lineWidth = 6;
    p.strokeStyle = "#f7f3eae6";
    p.strokeText("СберКот", 0, 18);
    p.fillStyle = "#17733a";
    p.fillText("СберКот", 0, 18);
    p.restore();
  }
  function say(value) {
    line = value;
    const el = $("#bubble");
    if (!value) {
      el.classList.remove("show");
      return;
    }
    const words = $("#line"),
      range = document.createRange();
    words.style.width = "";
    words.textContent = value;
    // Balanced lines are shorter than the box, the box is fitted to them.
    range.selectNodeContents(words);
    words.style.width = Math.ceil(range.getBoundingClientRect().width) + 1 + "px";
    $("#catSays").textContent = "СберКот: " + value;
    size = [el.offsetWidth, el.offsetHeight];
    if (!el.classList.contains("show")) seat = null;
  }
  // The part of the page that is free for the bubble.
  function measure() {
    const pad = innerWidth < 600 ? 10 : 16;
    room = { l: pad, r: innerWidth - pad, t: pad, b: innerHeight - pad, free: true };
    const bar = $("header");
    if (!quiet && !looking.locked) room.t = bar.getBoundingClientRect().bottom + 10;
    if (!$("#game").hidden) room.t = $("#game").getBoundingClientRect().bottom + 10;
    if (!$("#prompt").hidden) room.b = $("#prompt").getBoundingClientRect().top - 8;
    if (open) {
      const q = $("#choices").getBoundingClientRect();
      if (q.width > innerWidth * 0.7) room.b = q.top - 10;
      else room.r = q.left - 12;
    }
    if (line) size = [$("#bubble").offsetWidth, $("#bubble").offsetHeight];
    if (menu) {
      const q = $("#" + menu).getBoundingClientRect();
      room.r = q.left - 12;
      room.free = room.r - room.l > 300;
    }
    room.stick = $("#stick").getBoundingClientRect();
  }
  function project(x, y, z) {
    const b = renderer.basis,
      e = renderer.eye,
      q = [x - e[0], y - e[1], z - e[2]],
      dot = (i) => q[0] * b[i] + q[1] * b[i + 1] + q[2] * b[i + 2],
      f = dot(6),
      k = Math.max(0.05, f);
    return [
      (0.5 + (0.5 * dot(0) * renderer.lx) / k) * innerWidth,
      (0.5 - (0.5 * dot(3) * renderer.ly) / k) * innerHeight,
      f,
      dot(0),
    ];
  }
  function bubble(dt) {
    const el = $("#bubble"),
      now = cat.enabled && !secret() ? catTalk.text || "" : "";
    if (now !== line) say(now);
    if (!line) return;
    const d = distance();
    const [cx, cy, f, side] = project(...cat.head),
      [, top] = project(cat.head[0], cat.head[1], cat.head[2] + 0.27),
      [w, h] = size,
      { l, r, t, stick } = room;
    const away = f < 0.15 || cx < -30 || cx > innerWidth + 30 || cy < -30 || cy > innerHeight + 30;
    let x, y;
    if (away) {
      x = side < 0 ? l : r - w;
      y = f > 0.15 ? cy - h / 2 : innerHeight * 0.38;
    } else {
      // Above the ears. If there is no room up there, beside the face, on a narrow page over the sweater.
      const radius = (0.3 * renderer.ly * innerHeight * 0.5) / f,
        above = top - h - 20 > t - (seat?.beside ? -14 : 14);
      const right = seat?.beside ? seat.right : cx < (l + r) / 2,
        low = !above && (right ? r - cx : cx - l) < w + radius + 20;
      x = above || low ? cx - w / 2 : right ? cx + radius + 20 : cx - radius - 20 - w;
      y = above ? top - h - 20 : low ? cy + radius + 18 : cy - h * 0.62;
      if (!seat) seat = { x: x - cx, y: y - top };
      seat.beside = !above;
      seat.right = right;
      // The seat eases, the head is followed exactly. A turning view leaves no lag.
      const k = calm.matches ? 1 : 1 - Math.exp(-dt * 11);
      seat.x += (x - cx - seat.x) * k;
      seat.y += (y - top - seat.y) * k;
      x = cx + seat.x;
      y = top + seat.y;
    }
    x = Math.round(clamp(x, l, Math.max(l, r - w)));
    const b = stick.width && x < stick.right + 8 ? Math.min(room.b, stick.top - 8) : room.b;
    y = Math.round(clamp(y, t, Math.max(t, b - h)));
    el.style.transform = "translate(" + x + "px," + y + "px)";
    el.classList.toggle("away", away);
    el.classList.toggle("left", away && side < 0);
    el.classList.toggle("show", room.free && (d < HEARD || catGame.active === "walk"));
    if (away) return;
    // The tail leaves the nearest edge and bends towards the head.
    const tx = cx - x,
      ty = top + 4 - y,
      under = ty > h,
      over = !under && cy < y,
      bx = under || over ? clamp(tx, 27, w - 27) : tx < w / 2 ? 3 : w - 3,
      by = under ? h - 3 : over ? 3 : clamp(cy - y, 24, h - 24);
    const turn = under
      ? clamp(Math.atan2(bx - tx, ty - by), -0.95, 0.95)
      : over
        ? Math.PI
        : (tx < w / 2 ? 1 : -1) * (Math.PI / 2) + clamp((by - (cy - y)) * 0.01, -0.5, 0.5) * (tx < w / 2 ? -1 : 1);
    const gap = under ? Math.hypot(tx - bx, ty - by) : over ? 14 : Math.abs((cx < x ? x : x + w) - cx),
      covered = tx > 0 && tx < w && cy > y && cy < y + h;
    $("#bubble .tail").style.transform =
      "translate(" + bx + "px," + by + "px) rotate(" + turn.toFixed(3) + "rad) scale(1," +
      (covered ? 0 : clamp(gap / 21, 0.45, 1.25)).toFixed(3) + ")";
  }
  function gameLine() {
    const s = catGame.status?.(),
      on = !!s && !!catGame.active;
    if ($("#game").hidden === on) {
      $("#game").hidden = !on;
      room = null;
    }
    if (!on) return;
    text($("#gameTitle"), s.title || "");
    text($("#gameText"), s.text || "");
    const value = scoreText(s.score);
    if (value !== score) {
      score = value;
      $("#gameScore").textContent = value;
      $("#gameScore").hidden = !value;
    }
  }
  function drawAll(dt, t) {
    if (!present) return;
    if (!room || seen % 15 === 0) measure();
    bubble(dt);
    turnToHim(dt);
    if (seen % 6) return;
    gameLine();
    if (seeking && !hero.path.length) {
      seeking = false;
      if (distance() < NEAR) face();
    }
    const d = distance(),
      ahead = ((cat.x - hero.x) * Math.sin(hero.yaw) + (cat.y - hero.y) * Math.cos(hero.yaw)) / (d || 1);
    if (open && menu) close();
    const invite =
      cat.enabled && !open && !menu && !quiet && d < NEAR && ahead > 0.72 && !catGame.active && !sky.hold;
    if ($("#prompt").hidden === invite) {
      $("#prompt").hidden = !invite;
      street.classList.toggle("inviting", invite);
      room = null;
    }
    if (menu === "catPanel" && seen % 18 === 0) drawPanel();
  }

  /* ---------- lifecycle ---------- */
  function wire() {
    read();
    $("#catCall").onclick = () => {
      panel("");
      call();
      refocus();
    };
    $("#catFollow").onclick = () => {
      panel("");
      together();
      refocus();
    };
    $("#catFind").onclick = () => {
      find();
      refocus();
    };
    $("#catMap").onclick = () => panel("map");
    $("#catVoice").checked = voice;
    $("#catShown").checked = shown;
    $("#catVoice").onchange = (e) => setVoice(e.target.checked);
    $("#catShown").onchange = (e) => {
      setShown(e.target.checked);
      drawPanel();
    };
    $("#prompt").onclick = () => {
      talk();
      refocus();
    };
    $("#choiceClose").onclick = (e) => {
      if (!settled(e)) return;
      close();
      refocus();
    };
    $("#gameStop").onclick = () => {
      catGame?.stop();
      refocus();
    };
  }
  function meet() {
    present = true;
    cat.enabled = shown;
    cat.onStep = step;
    catTalk.voice = voice ? "on" : "off";
    catGame.onChange = gameLine;
    catGame.onSplash = splash;
    street.classList.add("hasCat");
    $("#catBtn").hidden = false;
    if (new URLSearchParams(location.search).get("cat") === "near") {
      setShown(true);
      place(2.1, [0.35, -0.35, 0.75, -0.75, 1.3, -1.3, 2.2, -2.2]); // ahead, a little to the side
      cat.call(hero);
      face();
    }
  }
  function gone() {
    present = false;
    close();
    say("");
    street.classList.remove("hasCat", "inviting");
    for (const id of ["#catBtn", "#game", "#prompt"]) $(id).hidden = true;
    if (menu === "catPanel") panel("");
  }
  return {
    wire,
    meet,
    gone,
    key,
    scroll,
    accept,
    under,
    throwAt,
    launch,
    talk,
    call,
    letGo,
    offers,
    choose,
    close,
    simulate,
    moved,
    splash,
    draw: drawAll,
    panel: drawPanel,
    mark: mapMark,
    // The free part of the page has changed.
    resize() {
      room = null;
    },
    point(i) {
      if (i !== chosen && i < items.length) mark(i);
    },
    get open() {
      return open;
    },
    get items() {
      return items;
    },
    get chosen() {
      return chosen;
    },
    // Whether he keeps the player company now, or a game is on.
    get together() {
      return !!cat && (inTouch.has(cat.mode) || !!catGame.active);
    },
    get present() {
      return present;
    },
  };
})();
async function audio() {
  try {
    let playing = await sound.toggle();
    label($("#audio"), playing ? "Выключить звук" : "Включить звук", playing ? "sound" : "mute");
    $("#audio").setAttribute("aria-pressed", String(playing));
    if (playing) lendVoice();
    notify(playing ? "Звук ветра и шагов включён" : "Звук выключен", 1400);
  } catch (e) {
    notify("Звук недоступен в этом браузере");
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
function scale(mult, now = false) {
  if (!hero) return;
  hero.magnify((now ? hero.zoom : hero.zoomGoal) * mult, now);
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
  renderer.redrawPrints(sky.t);
  catUI.moved();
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
  charge = 0;
}
function keydown(e) {

  if (overlay || !ready || e.metaKey || e.ctrlKey || e.altKey) return;
  const code = e.code;
  if (vr.session) {
    if (code === "Escape") vr.finish();
    else if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(code)) hero.keys.add(code);
    else if (!e.repeat && code === "KeyR") vr.homeRequested = true;
    return;
  }
  if (vr.split && code === "Escape") {
    vr.stopSplit();
    return;
  }
  if (vr.split && !motionKeys.has(code)) return;
  if (code === "Escape") {
    looking.release();
    if (menu) panel("");
    else if (catUI.open) catUI.close();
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
  if (e.repeat || catUI.key(code)) return;
  if (/^Digit[1-5]$/.test(code)) teleport(+code.slice(-1) - 1);
  else if (code === "KeyR" || code === "Home") teleport(1);
  else if (code === "KeyL") looking.toggle();
  else if (code === "KeyH") compact(!quiet);
  else if (code === "KeyV") audio();
  else if (code === "KeyF") full();
  else if (code === "KeyP") panel("weather");
  else if (code === "KeyM") panel("map");
  else if (code === "KeyG") auto();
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
// A ray through a point of the page in world space, from the last rendered view.
function rayAt(clientX, clientY) {
  const b = renderer.basis;
  if (!b) return null;
  const u = ((clientX / innerWidth) * 2 - 1) / renderer.lx,
    v = (1 - (clientY / innerHeight) * 2) / renderer.ly;
  const d = [0, 1, 2].map((i) => u * b[i] + v * b[i + 3] + b[i + 6]),
    n = Math.hypot(...d);
  return [...renderer.eye, ...d.map((x) => x / n)];
}
let charge = 0;
function press(e) {
  if (!ready || overlay || vr.session) return;
  if (menu) {
    panel("");
    return;
  }
  if (looking.locked) {
    if (e.button === 2) looking.release();
    else if (e.button === 1) {
      e.preventDefault();
      walkTo(innerWidth / 2, innerHeight / 2);
    } else if (e.button === 0 && !catUI.accept()) {
      // Snowballs are thrown on release. A longer press throws further.
      if (catUI.present) charge = performance.now();
      else walkTo(innerWidth / 2, innerHeight / 2);
    }
    return;
  }
  canvas.focus({ preventScroll: true });
  const finger = { x: e.clientX, y: e.clientY, d: 0, t: performance.now(), button: e.button, capture: false };
  fingers.set(e.pointerId, finger);
  if (e.button === 0 && !vr.split && catUI.under(e.clientX, e.clientY)) finger.cat = true;
  else finger.capture = looking.down(e);
  if (!finger.capture) canvas.setPointerCapture(e.pointerId);
  if (fingers.size >= 2) fingers.forEach((p) => (p.d = 50));
  canvas.classList.add("dragging");
}
function drag(e) {
  if (looking.locked || !hero) return;
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const prior = fingers.size === 2 ? pinch() : 0;
  const dx = e.clientX - f.x,
    dy = e.clientY - f.y;
  f.x = e.clientX;
  f.y = e.clientY;
  if (f.capture) return;
  f.d += norm2(dx, dy);
  if (prior > 0) {
    scale(prior / Math.max(1, pinch()), true);
    return;
  }
  if (f.d > 3) look(dx, dy);
  if (f.d > 26) hideTips();
}
function walkTo(x, y) {
  const p = level.floorPick(x, y, renderer);
  if (p) noticePath(p);
  else if (hero.path.length) hero.stop();
  else return false;
  return true;
}
function lift(e) {
  if (looking.locked) {
    if (charge && e.type === "pointerup" && e.button === 0) {
      catUI.throwAt(innerWidth / 2, innerHeight / 2, (performance.now() - charge) / 700);
      charge = 0;
    }
    return;
  }
  const f = fingers.get(e.pointerId);
  fingers.delete(e.pointerId);
  if (!fingers.size) canvas.classList.remove("dragging");
  if (!f || f.capture || e.type !== "pointerup") return;
  if (f.d < 6 && f.button === 0 && performance.now() - f.t < 410) {
    if (vr.split) {
      const [x, y] = level.slide(hero.x, hero.y, 0.85 * Math.sin(hero.yaw), 0.85 * Math.cos(hero.yaw));
      if (Math.hypot(x - hero.x, y - hero.y) > 0.24) hero.go(x, y);
      return;
    }
    // In a snowball fight a click aims. Otherwise the cat answers and the snow leads there.
    if (catGame?.active === "snowballs") catUI.throwAt(f.x, f.y, 0.5);
    else if (f.cat) catUI.talk();
    else if (!walkTo(f.x, f.y)) notify("Нажмите на дорожку или потяните для обзора", 1750);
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
      if (catUI.scroll(e.deltaY)) return;
      scale(Math.exp(clamp(e.deltaY, -125, 125) * 0.00125));
    }
  };
}
function wire() {
  vr.wire();
  looking.wire();
  catUI.wire();
  $("#gyroSetting").hidden = !("DeviceOrientationEvent" in window) || !matchMedia("(pointer:coarse)").matches;
  $("#gyro").checked = !$("#gyroSetting").hidden;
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
  $("#resetView").onclick = () => teleport(1);
  $("#reveal").onclick = () => compact(false);
  $("#quality").onchange = () => {
    governor?.setMode($("#quality").value);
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
    // In the headset the page keeps running while the desktop window is in the background.
    if (!vr?.session) sound.pause(true);
  });
  window.addEventListener("focus", () => {
    if (!overlay && !paused) sound.pause(false);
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
  if (cat?.enabled) catUI.mark(p, ...F(cat.x, cat.y));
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
  const phone = innerWidth < 800,
    dpr = devicePixelRatio || 1,
    k = Math.min(dpr, 1.5, Math.sqrt(2140000 / (innerWidth * innerHeight)));
  const size = governor
    ? governor.size(innerWidth, innerHeight, dpr, { split: vr.split, phone })
    : { w: innerWidth * k * (vr.split ? 0.5 : 1), h: innerHeight * k, aa: !vr.split, fx: 1 };
  renderer.fxScale = size.fx;
  renderer.antialias = size.aa;
  renderer.resize(Math.max(144, Math.round(size.w)), Math.max(158, Math.round(size.h)), vr.split ? "split" : "mono");
  governor?.apply?.(renderer);
  hero.newFov();
  catUI.resize();
  $("#renderSize").textContent =
    "Кадр " + renderer.w + " × " + renderer.h + " на экране " + innerWidth + " × " + innerHeight +
    (renderer.cpu ? ". Рисует процессор." : ".");
}
function where({ x, y, activeStop = -1 }) {
  if (activeStop >= 0) return startViews[activeStop].title;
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
    const title = where(hero);
    if ($("#placename").textContent !== title) $("#placename").textContent = title;
  }
  if (menu && seen % 24 === 0) tidyPanel();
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
  }
  catUI.simulate(dt);
  sound.update(t * 0.001, sky, hero);
}
function draw() {
  try {
    renderer.render(hero, sky);
  } catch (e) {
    // If drawing the cat fails, the walk goes on without him.
    if (!cat) throw e;
    console.warn("СберКот не нарисован. " + e.message);
    dismissCat();
    renderer.render(hero, sky);
  }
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
    draw();
    hud(t);
    catUI.draw(dt, t);
  }
  seen++;
  if (t - begin > 12500 || hero.distance > 1.31) hideTips();
  frameEstimate = frameEstimate * 0.948 + 0.052 * Math.min(110, elapsed);
  if (governor?.frame(elapsed, t)) fit();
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
  looking.release();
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
    dressCat();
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
  hero.sway = $("#sway").checked ? 0.76 : 0;
  fit();
  sky.update(0.01);
  draw();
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
        return looking.locked;
      },
      looking,
      governor,
      catUI,
      get cat() {
        return cat;
      },
      get fx() {
        return catFx;
      },
      get talk() {
        return catTalk;
      },
      get play() {
        return catGame;
      },
    };
}
async function download(url, step = () => {}) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Ошибка загрузки " + url + " (" + response.status + ")");
  const reader = response.body.getReader(),
    chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    step(value.length);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
// Give the current renderer everything it needs to draw the cat and the snowballs.
function dressCat() {
  renderer.cat = cat;
  renderer.fx = catFx;
  if (cat && renderer.gl) renderer.catGL = new StreetCatGL(renderer, catSource);
}
// The street is already on screen and playable while this runs.
async function inviteCat() {
  const needed = [
    typeof loadStreetCat,
    typeof StreetCat,
    typeof StreetCatGL,
    typeof CatFx,
    typeof CatTalk,
    typeof CatPlay,
  ];
  if (!packData.cat || needed.includes("undefined")) return;
  try {
    catSource = await loadStreetCat(packData.web ? await download(packData.cat) : packData.cat);
    cat = new StreetCat(level, catSource);
    catFx = new CatFx({ calm: matchMedia("(prefers-reduced-motion:reduce)").matches });
    catTalk = new CatTalk({ cat, hero, sky, sound });
    catGame = new CatPlay({ cat, hero, level, sky, sound, fx: catFx, talk: catTalk, notify });
    dressCat();
    catUI.meet();
    if (sound.enabled) lendVoice();
  } catch (e) {
    console.warn("СберКот не пришёл. " + e.message);
    dismissCat();
  }
}
// Recorded lines are fetched when the sound is first switched on. Without them he babbles.
async function lendVoice() {
  if (!packData.voice || !catTalk?.setVoice) return;
  const pack = packData.voice;
  packData.voice = null;
  try {
    catTalk.setVoice(packData.web ? await download(pack) : pack);
  } catch (e) {
    console.info("Записанный голос недоступен. " + e.message);
  }
}
function dismissCat() {
  cat = catFx = catTalk = catGame = null;
  if (renderer) renderer.cat = renderer.fx = renderer.catGL = null;
  catUI.gone();
}
async function init() {
  wire();
  try {
    const tag = $("#assets");
    packData = JSON.parse(tag.textContent);
    tag.remove();
    if (packData.web) {
      let bytes = 0;
      const load = async (name) => {
        packData[name] = await download(packData[name], (n) => {
          bytes += n;
          progress(0.04 + (0.61 * bytes) / packData.transfer);
        });
      };
      await Promise.all(["mesh", "software"].map(load));
      $("#state").textContent = "Готовлю прогулку";
    }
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
    inviteCat();
  } catch (e) {
    console.error(e);
    showFailure("Не удалось запустить прогулку. " + e.message);
  }
}
init();
