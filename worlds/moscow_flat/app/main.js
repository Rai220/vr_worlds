let hero, renderer, level, dog, sceneView, data;
let ready = false,
  switching = false,
  paused = document.hidden,
  zoomTitle = "",
  last = 0,
  raf = 0,
  frames = 0;
let reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const vr = new FlatVR(),
  sound = new ApartmentSound(),
  sky = { t: 0, noon: 0, target: 0, hold: false };
const places = [
  "Кухня-гостиная",
  "Синяя комната",
  "Детская",
  "Спальня",
  "Мастерская",
  "Ванная",
  "Душевая",
  "Прихожая",
];
let desktopView = 68.5;
function normalFov() {
  return clamp(desktopView + Math.max(0, 1.4 - innerWidth / Math.max(innerHeight, 1)) * 17, 52, 90) * DEG;
}
function fit() {
  if (!renderer || vr.session) return;
  const count = vr.split ? 2 : 1;
  const max = renderer.cpu
    ? 750000
    : Math.min(innerWidth < 680 ? 2050000 : 3650000, window.devicePixelRatio > 1 ? 3650000 : 2960000);
  const scale = Math.min(
    renderer.cpu ? 1 : Math.max(1, window.devicePixelRatio || 1),
    Math.sqrt(max / Math.max(1, innerWidth * innerHeight)),
  );
  const w = Math.max(4, Math.round((innerWidth * scale) / count)),
    h = Math.max(4, Math.round(innerHeight * scale));
  if (renderer.canvas.width !== w * count) renderer.canvas.width = w * count;
  if (renderer.canvas.height !== h) renderer.canvas.height = h;
  renderer.resize(w, h);
}
function simulate(dt, t) {
  if (zoomTitle && hero.stick.some((v) => Math.abs(v) > 0.01)) resetFov();
  hero.advance(dt, !!vr.session);
  if (!sky.hold && dt > 0) {
    sky.t += dt;
    if (sky.target !== sky.noon)
      sky.noon = clamp(sky.noon + Math.sign(sky.target - sky.noon) * dt * 0.89, 0, 1);
    dog.tick(dt, hero);
    sound.tick(hero, dog);
  }
  renderer.actor?.pose(dog);
  if (!vr.session && !vr.split) updateHUD(t);
}
let lastUI = 0,
  oldRoom = -1,
  wasTour = null;
function updateHUD(t) {
  if (t - lastUI < 87) return;
  lastUI = t;
  const id = level.zone(hero.x, hero.y);
  if (id !== oldRoom) {
    $("#place").textContent = places[id];
    oldRoom = id;
  }
  if (wasTour !== hero.tour) {
    wasTour = hero.tour;
    $("#tour").setAttribute("aria-pressed", String(wasTour));
    $("#tour use").setAttribute("href", wasTour ? "#i-stop" : "#i-play");
    $("#tour span").textContent = wasTour ? "Стоп" : "Прогулка";
  }
  if (active === "map") drawMap();
  if (active === "pet") updatePet();
}
function loop(t) {
  raf = 0;
  if (!ready || switching || vr.session || paused) return;
  const dt = last ? Math.min(0.096, (t - last) / 1000) : 0.017;
  last = t;
  try {
    simulate(dt, t);
    if (vr.split) vr.drawSplit();
    else renderer.render(hero, sky);
    frames++;
  } catch (e) {
    fail(e);
    return;
  }
  play();
}
function play() {
  if (ready && !switching && !raf && !vr.session && !paused) raf = requestAnimationFrame(loop);
}
function fail(e) {
  ready = false;
  switching = false;
  console.error(e);
  const el = $("#loading");
  el.hidden = false;
  el.classList.remove("done");
  $("progress").hidden = true;
  $("#status").textContent = e?.message || "Не удалось открыть квартиру.";
  $("#retry").hidden = false;
  $("#retry").onclick = () => location.reload();
}
async function setup(cpu) {
  const c = document.createElement("canvas"),
    old = $("#scene");
  c.id = "scene";
  c.tabIndex = 0;
  c.setAttribute("aria-label", old.getAttribute("aria-label"));
  let gpu = null;
  if (!cpu) {
    try {
      const gl = c.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        powerPreference: "high-performance",
        stencil: false,
        preserveDrawingBuffer: false,
      });
      if (gl) {
        gpu = new HouseGPU(c, data, gl);
        gpu.actor = new DogGPU(gpu, data.animal);
        c.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          if (renderer === gpu && !switching && ready) switchMode(true);
        });
      }
    } catch (e) {
      console.warn("WebGL", e.message);
      gpu = null;
      return setup(true);
    }
  }
  const next = gpu || (await HouseCPU.create(c, data));
  next.dog = dog;
  next.actor?.pose(dog);
  const previous = renderer;
  renderer = next;
  old.replaceWith(c);
  mountPointer(c);
  if (previous?.gl && !previous.gl.isContextLost())
    previous.gl.getExtension("WEBGL_lose_context")?.loseContext();
  fit();
  $("#engine").textContent = next.cpu ? "Canvas 2D · без WebGL" : "WebGL 2 · объёмная сцена";
  $("#engineSwitch").textContent = next.cpu ? "Проверить WebGL 2" : "Включить режим без WebGL";
}
async function switchMode(cpu) {
  if (switching) return;
  switching = true;
  lookMode.release();
  panel("");
  releaseAll();
  try {
    if (vr.session) await vr.finish();
    if (vr.split) vr.stopSplit();
    await setup(cpu);
    last = 0;
    switching = false;
    ready = true;
    play();
    vr.check();
    notify(
      renderer.cpu
        ? cpu
          ? "Включён режим без WebGL"
          : "WebGL 2 недоступен · прогулка работает на процессоре"
        : "Включён WebGL 2",
    );
  } catch (e) {
    fail(e);
  }
}
async function start() {
  const query = new URLSearchParams(location.search);
  if (query.get("from") === "worlds" && $(".identity .logo")) {
    const back = document.createElement("a");
    back.className = "icon";
    back.href = "../index.html";
    back.title = "Все миры";
    back.setAttribute("aria-label", "Миры");
    back.innerHTML = '<svg><use href="#i-back"/></svg>';
    $(".identity .logo").replaceWith(back);
  }
  bindUI();
  const progress = (v) => ($("progress").value = v);
  try {
    const [model, animal] = await Promise.all([loadWorld(progress), loadDog()]);
    data = model;
    data.animal = animal;
    level = new Floor(model.world);
    hero = new Visitor(level);
    dog = new WalkingDog(animal, level);
    teleport(1, true);
    // The comparison sheet can lead straight to the photographed spot.
    // Four local numbers, metres and degrees. Keep the user's height and FOV.
    const anchor = query.get("at")?.split(",").map(Number);
    if (anchor?.length === 4 && anchor.every(Number.isFinite)) {
      const [x, y, a, b] = anchor;
      if (Math.abs(a) <= 180 && Math.abs(b) <= 80 && level.within(x, y) && level.exact(x, y) >= radHero) {
        hero.x = x;
        hero.y = y;
        hero.yaw = a * DEG;
        hero.pitch = b * DEG;
        hero.activeStop = -1;
      }
    }
    dog.pose(0, hero);
    reportTransfer = null;
    progress(92);
    $("#status").textContent = "Включаем свет";
    await setup(query.get("mode") === "cpu" || location.hash === "#cpu");
    setDay(query.get("light") === "day", false);
    sky.noon = sky.target;
    progress(97);
    renderer.render(hero, sky);
    ready = true;
    play();
    vr.check();
    progress(100);
    requestAnimationFrame(() => {
      $("#loading").classList.add("done");
      setTimeout(() => {
        $("#loading").hidden = true;
      }, 500);
      setHint();
    });
    if (location.hash === "#test") {
      window.flatTest = {
        level,
        hero,
        sky,
        dog,
        vr,
        get renderer() {
          return renderer;
        },
        get frames() {
          return frames;
        },
        teleport,
        setDay,
        changeDog,
        panel,
        simulate,
        lookup,
        fit,
        stop() {
          cancelAnimationFrame(raf);
          raf = 0;
        },
        play,
      };
    }
  } catch (e) {
    if (!renderer?.cpu && data && hero && dog) {
      try {
        await setup(true);
        ready = true;
        play();
        $("#loading").hidden = true;
        vr.check();
        return;
      } catch {}
    }
    fail(e);
  }
}
start();
