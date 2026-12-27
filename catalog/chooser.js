"use strict";
(() => {
  const list = document.querySelector("#worlds");
  const template = document.querySelector("#world");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const hover = matchMedia("(hover: hover)");
  const base = "worlds/";
  const entries = [];
  const snow = [];
  let selected = 0;
  let recent = "";
  try {
    recent = sessionStorage.getItem("vr-worlds.last") || "";
  } catch {}
  function select(i, focus = false) {
    selected = (i + entries.length) % entries.length;
    entries.forEach((link, n) =>
      link.classList.toggle("focused", selected === n && (hover.matches || focus)),
    );
    if (focus) entries[selected].focus();
  }
  function remember(id) {
    try {
      sessionStorage.setItem("vr-worlds.last", id);
    } catch {}
  }
  function canLaunch() {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      if (!gl) return false;
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return true;
    } catch {
      return false;
    }
  }
  // Set the return target before showModal(). A queued close listener can
  // otherwise move focus away after the next arrow key has selected a card.
  function showDialog(modal, trigger) {
    if (modal.open) return;
    if (trigger && document.activeElement !== trigger) trigger.focus({ preventScroll: true });
    modal.showModal();
  }
  for (const w of worlds) {
    const i = entries.length;
    const copy = template.content.cloneNode(true);
    const link = copy.querySelector("a");
    link.href = w.url || base + w.id + "/";
    link.dataset.id = w.id;
    link.setAttribute("aria-label", "Войти в мир «" + w.title + "»");
    const pic = copy.querySelector("img");
    pic.src = w.cover;
    pic.alt = w.alt || "";
    if (i > 1) pic.loading = "lazy";
    copy.querySelector("h2").textContent = w.title;
    copy.querySelector("p").textContent = w.description;
    const tag = copy.querySelector(".tag");
    tag.hidden = !w.tag;
    tag.querySelector("span").textContent = w.tag || "";
    tag.querySelector("use").setAttribute("href", "#" + (w.icon || "pin"));
    if (w.atmosphere === "snow") {
      const c = document.createElement("canvas");
      c.className = "flakes";
      c.setAttribute("aria-hidden", "true");
      pic.after(c);
      snow.push(c);
    }
    link.addEventListener("click", (e) => {
      if (w.webgl2 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !canLaunch()) {
        e.preventDefault();
        const attempt = document.querySelector("#try");
        attempt.href = link.href;
        attempt.onclick = () => remember(w.id);
        showDialog(document.querySelector("#graphics"), link);
        return;
      }
      remember(w.id);
    });
    link.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && hover.matches) select(i);
    });
    link.addEventListener("focus", () => select(i));
    link.addEventListener("blur", () => {
      if (!hover.matches) link.classList.remove("focused");
    });
    if (w.cpu) {
      const alt = document.createElement("a");
      alt.href = link.getAttribute("href") + "?mode=cpu";
      alt.className = "doc";
      alt.textContent = w.title + " без WebGL →";
      alt.addEventListener("click", () => remember(w.id));
      document.getElementById("compat").append(alt);
      const safe = alt.cloneNode(true);
      safe.addEventListener("click", () => remember(w.id));
      document.getElementById("compatible").append(safe);
    }
    if (w.id === recent) selected = i;
    entries.push(link);
    list.append(copy);
  }
  list.dataset.count = String(entries.length);
  if (!entries.length) return;
  select(selected);
  const dialogs = [...document.querySelectorAll("dialog")];
  for (const modal of dialogs) {
    const button = document.querySelector('[aria-controls="' + modal.id + '"]');
    button?.addEventListener("click", () => showDialog(modal, button));
    modal.querySelector("[data-close]").addEventListener("click", () => modal.close());
    modal.addEventListener("click", (e) => {
      if (e.target !== modal) return;
      const box = modal.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
        modal.close();
    });
  }
  // Adjacent rows may contain different numbers of cards. Measure the tiles
  // so the focused link's raised position doesn't affect arrow navigation.
  function vertical(index, step) {
    const tiles = entries.map(link => link.parentElement);
    const rows = [...new Set(tiles.map(tile => tile.offsetTop))];
    if (rows.length === 1) return index + step;
    const row = rows.indexOf(tiles[index].offsetTop);
    const target = rows[(row + step + rows.length) % rows.length];
    const center = tile => tile.offsetLeft + tile.offsetWidth / 2;
    const x = center(tiles[index]);
    let nearest = index, distance = Infinity;
    tiles.forEach((tile, i) => {
      if (tile.offsetTop !== target) return;
      const dx = Math.abs(center(tile) - x);
      if (dx < distance) { nearest = i; distance = dx; }
    });
    return nearest;
  }
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || dialogs.some((el) => el.open)) return;
    if (e.key === "?") {
      e.preventDefault();
      const trigger = document.activeElement === document.body
        ? document.querySelector('[aria-controls="help"]') : document.activeElement;
      showDialog(document.getElementById("help"), trigger);
      return;
    }
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (delta) {
      e.preventDefault();
      const active = entries.indexOf(document.activeElement);
      const index = active < 0 ? selected : active;
      select(e.key === "ArrowUp" || e.key === "ArrowDown" ? vertical(index, delta) : index + delta, true);
    } else if (e.key === "Enter" && document.activeElement === document.body && !e.repeat) {
      e.preventDefault();
      entries[selected].click();
    }
  });

  // The menu is independent of the 3D engines. One static sky pass on resize;
  // only the small in-card flakes use an animation loop.
  function surface(canvas) {
    const box = canvas.getBoundingClientRect(),
      d = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(box.width * d);
    canvas.height = Math.round(box.height * d);
    const p = canvas.getContext("2d");
    p.setTransform(d, 0, 0, d, 0, 0);
    return { p, w: box.width, h: box.height };
  }
  function stars() {
    const { p, w, h } = surface(document.querySelector("#stars"));
    let seed = 417738;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const count = Math.min(650, Math.floor((w * h) / 3150));
    for (let i = 0; i < count; i++) {
      const x = rand() * w,
        y = rand() * h;
      const r = 0.42 + Math.pow(rand(), 4) * 1.18;
      p.beginPath();
      p.fillStyle = "rgba(194,223,255," + (0.12 + rand() * 0.53) + ")";
      p.arc(x, y, r, 0, Math.PI * 2);
      p.fill();
      if (i % 24 === 0) {
        p.beginPath();
        p.fillStyle = "rgba(180,221,255,.72)";
        const s = rand() * 4.2 + 2.2;
        p.moveTo(x - s, y);
        p.quadraticCurveTo(x - 0.45, y - 0.4, x, y - s * 1.18);
        p.quadraticCurveTo(x + 0.45, y - 0.4, x + s, y);
        p.quadraticCurveTo(x + 0.45, y + 0.4, x, y + s * 1.18);
        p.quadraticCurveTo(x - 0.45, y + 0.4, x - s, y);
        p.fill();
      }
    }
    const n = Math.max(w, h * 0.88);
    p.save();
    p.translate(w * 0.5, h * 0.55);
    p.rotate(-0.15);
    for (let i = 0; i < 3; i++) {
      const rx = n * (0.625 + 0.048 * i),
        ry = h * (0.315 + 0.015 * i);
      const fade = p.createLinearGradient(-rx, 0, rx, 0);
      fade.addColorStop(0, "rgba(117,188,230," + (0.2 - i * 0.04) + ")");
      fade.addColorStop(0.33, "rgba(117,188,230,0)");
      fade.addColorStop(0.66, "rgba(151,182,247,0)");
      fade.addColorStop(1, "rgba(145,180,239," + (0.21 - i * 0.043) + ")");
      p.lineWidth = 0.9;
      p.strokeStyle = fade;
      p.beginPath();
      p.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      p.stroke();
    }
    p.restore();
  }
  const clouds = snow.map((c) => ({
    canvas: c,
    flakes: Array.from({ length: 76 }, () => ({
      x: Math.random(),
      y: Math.random(),
      v: Math.random(),
      phase: Math.random() * Math.PI * 2,
    })),
  }));
  let req = 0,
    prev = 0;
  function flurry(t) {
    if (t - prev >= 32 || !prev) {
      const sec = t * 0.001;
      for (const { p, w, h, flakes } of clouds) {
        p.clearRect(0, 0, w, h);
        for (const f of flakes) {
          const y = ((f.y + sec * (0.046 + 0.089 * f.v)) % 1) * h;
          const x = ((f.x + sec * 0.019 + 0.01 * Math.sin(sec * 1.02 + f.phase) + 1) % 1) * w;
          p.fillStyle = "rgba(255,255,255," + (0.18 + 0.55 * f.v) + ")";
          p.beginPath();
          p.arc(x, y, 0.55 + f.v * f.v * 1.56, 0, Math.PI * 2);
          p.fill();
        }
      }
      prev = t;
    }
    req = requestAnimationFrame(flurry);
  }
  function paint() {
    if (req) cancelAnimationFrame(req);
    req = 0;
    prev = 0;
    if (document.hidden) return;
    stars();
    for (const s of clouds) Object.assign(s, surface(s.canvas));
    if (clouds.length && !reduce.matches) req = requestAnimationFrame(flurry);
  }
  window.addEventListener("resize", paint);
  document.addEventListener("visibilitychange", paint);
  window.addEventListener("pageshow", paint);
  reduce.addEventListener("change", paint);
  paint();
})();
