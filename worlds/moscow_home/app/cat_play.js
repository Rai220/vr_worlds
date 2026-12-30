/* What to do together with the cat: snowballs, hide and seek, a dance with fireworks, a walk, petting.
 * No DOM here. The page asks status() and options(), the particles live in CatFx, the lines in CatTalk. */
const PLAY_STORE = "varshavskaya.sberkot.v1";
const PLAY_GOAL = 5;
// He gathers the snow in plain sight before the swing, so there is time to step aside.
const PLAY_GATHER = 0.6;
const PLAY_STAGE = [0.9, -4.7]; // in front of the spruce, open sky behind it
const PLAY_TOUR = ["fir", "bakery", "surf", "cafes", "ozon", "pharmacy"];
const PLAY_SHELLS = ["peony", "willow", "ring", "crackle", "peony", "heart", "willow", "peony", "ring", "cat"];
const PLAY_LINES = {
  "hide.peek": ["Эй, не подглядывать! Я всё вижу!", "Так нечестно! Отвернись, пожалуйста.", "Хи-хи. Я ещё не спрятался!"],
  dizzy: ["Ой-ой, двор поплыл! Кто раскрутил ёлку?", "Стоп-стоп! Хвост запутался, голова кружится."],
  snowman: ["Готово! Это снегокот. Ну, почти.", "Пока ждал, слепил друга. Шапка моя, запасная."],
  "snowman.broken": ["Мой снеговик! Ладно, он всё равно таял.", "Бедняга! Слепим нового, ещё лучше."],
  "idle.snowball": ["Проверка связи! Приём!", "Не замёрз? Лови, это чтобы не скучать."],
  "dance.spin": ["Вот это пируэт! Ёлка завидует!", "Ух, как закрутило! Ещё разок!"],
};
// One more gesture for the cat: he packs a snowball in both paws and looks at it.
if (typeof CAT_ACTS !== "undefined")
  CAT_ACTS.pack ||= {
    length: 4,
    still: true,
    pose(C, t) {
      const { L, R, nx, tx, brow } = catCh,
        k = catHold(t, 0, 0.17, 3.4, 4),
        q = Math.sin(t * 17);
      catArm(C, R, k, 0.066, 0.235 + 0.014 * q, 0.56 + 0.016 * q, 0.9, -0.6, -0.6, 0.35, 0.5);
      catArm(C, L, k, 0.066, 0.235 - 0.014 * q, 0.575 - 0.016 * q, 0.9, -0.6, -0.6, 0.35, 0.5);
      C[nx] -= 0.17 * k;
      C[tx] += 0.05 * k;
      C[brow] += 0.5 * k;
    },
    tail: "crouch",
  };
const playClock = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const playMetres = (n) => {
  const a = n % 10,
    b = n % 100;
  return n + (a === 1 && b !== 11 ? " метр" : a > 1 && a < 5 && (b < 12 || b > 14) ? " метра" : " метров");
};

/* Places to hide: beside tall obstacles, out of sight, within a walk. */
class PlayHideouts {
  constructor(level, solids, paths) {
    this.level = level;
    this.paths = paths;
    this.solids = solids;
    this.spots = [];
    this.surveyed = 0;
  }
  // Walks around one obstacle and notes where there is room to stand.
  survey(k) {
    const { level } = this,
      s = level.shapes[k];
    if (this.solids.tops[k] < 1.35) return;
    const add = (x, y) => {
      if (Math.abs(x) > 43 || y < -45 || y > 67) return;
      const d = level.signed(x, y);
      if (d > 0.43 && d < 1.3 && level.height(x, y) < 0.36) this.spots.push([x, y]);
    };
    if (!s.pts) {
      if (s.r > 0.5) for (let i = 0; i < 12; i++) add(s.x + Math.sin(i * 0.5236) * (s.r + 0.62), s.y + Math.cos(i * 0.5236) * (s.r + 0.62));
      return;
    }
    const p = s.pts;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const dx = p[i] - p[j],
        dy = p[i + 1] - p[j + 1],
        l = Math.hypot(dx, dy),
        n = Math.max(1, Math.round(l / 0.45));
      // A little past both ends, so the corners themselves are covered too.
      for (let q = -1; q <= n + 1; q++)
        for (const side of [-0.6, 0.6]) add(p[j] + (dx * q) / n + (dy / l) * side, p[j + 1] + (dy * q) / n - (dx / l) * side);
    }
  }
  /* The whole body from paws to ears is covered from this point of view. */
  covered(hero, x, y, z = this.level.height(x, y)) {
    const eye = hero.z ?? 1.6,
      d = Math.hypot(x - hero.x, y - hero.y) || 1,
      // Half of his width across the line of sight.
      dx = ((y - hero.y) / d) * 0.17,
      dy = ((hero.x - x) / d) * 0.17;
    for (const [up, k] of [
      [0.75, 0],
      [1.2, 1],
      [1.2, -1],
      [0.35, 1],
      [0.35, -1],
    ])
      if (!this.solids.screened(hero.x, hero.y, eye, x + dx * k, y + dy * k, z + up)) return false;
    return true;
  }
  /* Looks through the places a few per frame, returns the best of the first good ones. */
  *search(hero, from, random) {
    while (this.surveyed < this.level.shapes.length) {
      this.survey(this.surveyed++);
      yield null;
    }
    // The last pass is for the open lawns at the very edge of the map.
    for (const [near, far, limit, walk] of [
      [12, 35, 14, 40],
      [8, 45, 40, 48],
      [8, 60, 20, 62],
    ]) {
      const n = this.spots.length,
        shift = Math.floor(random() * n);
      let best = null,
        found = 0;
      // A prime stride visits the list in a scattered order.
      for (let k = 0; k < n && found < limit; k++) {
        const [x, y] = this.spots[(shift + k * 397) % n],
          d = Math.hypot(x - hero.x, y - hero.y);
        if (d < near || d > far || Math.hypot(x - from.x, y - from.y) > walk) continue;
        yield null;
        // Closed courtyards are known to his own planner.
        if (!this.covered(hero, x, y) || (this.paths && this.paths.access(x, y, 0.5) < 0)) continue;
        found++;
        // A step to the side must not uncover him at once.
        const c = ((y - hero.y) / d) * 0.7,
          s = ((x - hero.x) / d) * 0.7;
        let deep = 0;
        for (const q of [-1, 1]) if (this.covered({ x: hero.x + c * q, y: hero.y - s * q, z: hero.z }, x, y)) deep++;
        const tail = this.tail(hero, x, y),
          score = deep * 0.8 + (tail.seen ? 1.6 : 0) - Math.abs(d - 21) * 0.05 + random() * 1.7;
        if (!best || score > best.score) best = { x, y, tail, score };
      }
      if (best) return best;
    }
    return null;
  }
  find(hero, from, random) {
    const s = this.search(hero, from, random);
    for (;;) {
      const { done, value } = s.next();
      if (done) return value;
    }
  }
  /* He thinks he is invisible, but the tip of the tail looks out from behind the corner. */
  tail(hero, x, y) {
    const z = this.level.height(x, y),
      eye = hero.z ?? 1.6,
      back = Math.atan2(hero.x - x, hero.y - y);
    let best = null;
    for (let i = 0; i < 16; i++) {
      const a = back + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU) / 16,
        tx = x + Math.sin(a) * 0.62,
        ty = y + Math.cos(a) * 0.62;
      if (this.level.signed(tx, ty) < 0.04) continue;
      if (this.solids.clear(hero.x, hero.y, eye, tx, ty, z + 0.62, 0.22)) return { angle: a, seen: true };
      best ||= { angle: a, seen: false };
    }
    return best || { angle: back, seen: false };
  }
}

class CatPlay {
  constructor({ cat, hero, level, sky, sound, fx, talk, notify, random }) {
    Object.assign(this, { cat, hero, level, sky, sound, fx, talk, notify });
    this.random = random || rng32((Date.now() & 0xffffff) | 1);
    this.onChange = null;
    this.onSplash = null; // (side -1..1) a snowball reached the player
    this.active = null;
    this.game = null;
    this.splash = 0;
    this.splashSide = 0;
    this.t = 0;
    this.thrown = -9;
    this.wind = null;
    this.revenge = 0;
    this.paused = null;
    this.petting = 0;
    this.petWish = 0;
    this.dodges = 0;
    this.hits = 0;
    this.chance = 0.5;
    this.show = null;
    this.aside = null;
    this.stillness = 0;
    this.spin = 0;
    this.quietUntil = 40;
    this.danced = -1e9;
    this.last = { x: hero.x, y: hero.y, yaw: hero.yaw, cx: cat.x, cy: cat.y };
    this.vx = this.vy = this.hx = this.hy = 0;
    this.memory = { best: 0, wins: 0, played: 0 };
    try {
      const v = JSON.parse(localStorage.getItem(PLAY_STORE));
      for (const k in this.memory) if (Number.isFinite(v?.[k])) this.memory[k] = v[k];
    } catch {}
    try {
      fx.calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
    } catch {}
    fx.ear = hero;
    fx.sound = (kind, x, y, z, volume, delay) => sound?.cat?.(kind, { x, y, z, volume, delay });
    fx.solids ||= new StreetSolids(level);
    fx.targets = [
      { owner: "cat", test: (...ray) => this.touchCat(...ray), hit: (b, x, y, z) => this.onCat(b, x, y, z) },
      { owner: "hero", test: (...ray) => this.touchHero(...ray), hit: (b, x, y, z) => this.onHero(b, x, y, z) },
    ];
    fx.onSplat = (b, x, y, z, struck) => {
      if (!struck) this.onMiss(b, x, y);
      if (struck?.parts && b.owner === "hero") this.pity(x, y);
    };
    fx.onBurst = (shell) => this.admire(shell);
  }
  /* ---------- helpers ---------- */
  save() {
    try {
      localStorage.setItem(PLAY_STORE, JSON.stringify(this.memory));
    } catch {}
  }
  rand(a = 1, b) {
    return b === undefined ? this.random() * a : a + this.random() * (b - a);
  }
  gauss(k) {
    return (this.random() + this.random() + this.random() - 1.5) * 1.6 * k;
  }
  /* A line from the bank, or a bubble without a voice for moments the bank does not know. */
  say(key, options) {
    const talk = this.talk,
      own = PLAY_LINES[key];
    if (!talk?.say) return false;
    if (typeof CAT_LINES === "undefined" || CAT_LINES[key] || !own) return !!talk.say(key, options);
    return !!talk.say({ text: own[Math.floor(this.rand(own.length))] }, options);
  }
  meow(kind = "meow", options = {}) {
    const [x, y, z] = this.cat.head;
    this.sound?.cat?.(kind, { x, y, z, ...options });
  }
  loop(kind, on) {
    if (on) this.sound?.cat?.(kind, { source: this.catVoice(), volume: 1 });
    else this.sound?.cat?.(kind, { on: false });
  }
  // A live point for looped sounds: it follows the head without a call per frame.
  catVoice() {
    const cat = this.cat;
    return (this.voicePoint ||= {
      get x() {
        return cat.head[0];
      },
      get y() {
        return cat.head[1];
      },
      get z() {
        return cat.head[2];
      },
    });
  }
  get headset() {
    return typeof vr !== "undefined" && !!vr.session;
  }
  changed() {
    this.onChange?.(this.status());
  }
  get distance() {
    return Math.hypot(this.cat.x - this.hero.x, this.cat.y - this.hero.y);
  }
  eye() {
    return [this.hero.x, this.hero.y, this.hero.z];
  }
  gaze() {
    const { yaw, pitch = 0 } = this.hero,
      c = Math.cos(pitch);
    return [Math.sin(yaw) * c, Math.cos(yaw) * c, Math.sin(pitch)];
  }
  /* Cosine between the gaze and the direction to a point. */
  facing(x, y, z) {
    const g = this.gaze(),
      dx = x - this.hero.x,
      dy = y - this.hero.y,
      dz = z - this.hero.z;
    return (g[0] * dx + g[1] * dy + g[2] * dz) / (Math.hypot(dx, dy, dz) || 1);
  }
  inView(cos = 0.86) {
    const [x, y, z] = this.cat.head;
    return this.facing(x, y, z) > cos && this.fx.solids.clear(...this.eye(), x, y, z, 0.2);
  }
  watch() {
    const h = this.hero;
    this.cat.lookAt?.(h.x, h.y, h.z - 0.1);
  }
  free(x, y, gap = 0.62) {
    return Math.abs(x) < 44 && this.level.signed(x, y) > gap && this.level.height(x, y) < 0.42;
  }
  /* A small distraction stops him. What he was doing is remembered once, however many of them follow. */
  distract() {
    this.paused ??= this.cat.mode;
    this.cat.stay();
  }
  recover(together = false) {
    const mode = this.paused;
    this.paused = null;
    if (mode) this.resume(together && mode !== "follow" ? "near" : mode);
  }
  resume(mode) {
    this.cat.lookAt?.(null);
    if (mode === "follow") this.cat.follow(this.hero);
    else if (mode === "near" || mode === "call") this.cat.call(this.hero);
    else if (mode === "stay") this.cat.stay();
    else this.cat.stroll();
  }

  /* ---------- menu ---------- */
  options() {
    if (!this.cat.enabled) return [];
    const near = this.distance < 2.6,
      o = (id, label, hint) => ({ id, label, hint });
    if (this.active === "snowballs")
      return this.game.phase === "over"
        ? [o("again", "Ещё раз", "До пяти попаданий"), o("chat", "Поболтать", ""), o("stop", "Хватит", "Он пойдёт гулять")]
        : [o("chat", "Поболтать", "Прямо во время боя"), o("stop", "Закончить", "Счёт не сохранится")];
    if (this.active === "hide")
      return this.game.phase === "found"
        ? [o("again", "Ещё раз", "Он найдёт новое место"), o("chat", "Поболтать", ""), o("stop", "Хватит", "Он пойдёт гулять")]
        : [o("hint", "Подсказка", "Направление и расстояние"), o("giveup", "Сдаюсь", "Он выйдет сам")];
    if (this.active === "dance") {
      const list = [o("salute", "Ещё залп", "Сразу три ракеты")];
      if (near) list.push(o("pet", "Погладить", ""));
      return [...list, o("stop", "Закончить", "Музыка стихнет")];
    }
    if (this.active === "walk") {
      const list = [o("chat", "Поболтать", ""), o("next", "Дальше", "К следующему месту")];
      if (near) list.push(o("pet", "Погладить", ""));
      return [...list, o("stop", "Закончить", "Дальше гуляем сами")];
    }
    const festive = this.show || this.t - this.danced < 240 || !near;
    return [
      o("chat", "Поболтать", "Спросить, как дела"),
      near ? o("pet", "Погладить", "Он замурчит") : o("dance", "Танец и салют", "Музыка у ёлки"),
      o("snowballs", "Сыграть в снежки", "До пяти попаданий"),
      o("hide", "Поиграть в прятки", this.memory.best ? "Рекорд " + playClock(this.memory.best) : "Кот прячется, вы ищете"),
      festive ? o("salute", "Запустить салют", "Над крышами") : o("dance", "Танец и салют", "Музыка у ёлки"),
      o("walk", "Покажи район", "Шесть мест рядом"),
    ];
  }
  choose(id) {
    if (!this.cat.enabled) return false;
    if (id === "chat") return !!this.talk?.chat?.();
    if (id === "pet") return this.pet();
    if (id === "stop") {
      this.stop();
      return true;
    }
    if (id === "again") return this.start(this.active || "snowballs");
    if (id === "salute") return this.salute(this.active === "dance" ? 3 : 14);
    if (id === "hint" || id === "giveup" || id === "next") return !!this.game?.[id]?.();
    return this.start(id);
  }
  status() {
    return this.game ? this.game.status() : null;
  }
  start(name) {
    const make = { snowballs: PlaySnowballs, hide: PlayHide, dance: PlayDance, walk: PlayWalk }[name];
    if (name === "salute") return this.salute();
    if (!make || !this.cat.enabled) return false;
    this.before = this.active ? this.before : this.paused || this.cat.mode;
    this.quit();
    this.active = name;
    // His idle chatter waits until the game is over.
    if (this.talk) this.talk.hold = true;
    this.game = new make(this);
    if (!this.game.begin()) {
      this.stop();
      return false;
    }
    this.changed();
    return true;
  }
  /* Ends whatever is going on. Shells already in the air burn out by themselves. */
  stop() {
    return this.leave(false);
  }
  /* A finished game leaves the two of them together, an interrupted one sends him for a stroll. */
  leave(done) {
    const had = this.active,
      fight = had === "snowballs" && this.game.phase !== "over",
      busy = had || this.wind || this.aside || this.petting || this.petWish || this.show || this.revenge || this.paused;
    this.quit();
    this.show = null;
    this.petWish = 0;
    this.quietUntil = this.t + 30;
    if (busy && this.cat.enabled) this.resume(this.before === "follow" ? "follow" : done && this.distance < 12 ? "near" : "stroll");
    this.before = null;
    if (fight && this.cat.enabled) this.say("snowballs.stop");
    if (busy) this.changed();
    return !!had;
  }
  quit() {
    this.game?.end?.();
    this.game = null;
    this.active = null;
    if (this.talk) this.talk.hold = false;
    this.unwind();
    this.endPet();
    this.dodging = this.aside = this.paused = null;
    this.revenge = 0;
    this.cat.gesture?.(null);
    this.cat.lookAt?.(null);
    this.fx.beat = 0;
  }

  /* ---------- every frame ---------- */
  update(dt) {
    if (!dt) return;
    const { hero, cat, last } = this;
    this.t += dt;
    this.splash = Math.max(0, this.splash - dt / 1.6);
    // Smoothed speeds are used to aim ahead of a moving target.
    const k = 1 - Math.exp(-dt * 9);
    this.vx += ((cat.x - last.cx) / dt - this.vx) * k;
    this.vy += ((cat.y - last.cy) / dt - this.vy) * k;
    this.hx += ((hero.x - last.x) / dt - this.hx) * k;
    this.hy += ((hero.y - last.y) / dt - this.hy) * k;
    const jumped = Math.hypot(hero.x - last.x, hero.y - last.y) > 1.5;
    if (jumped) this.hx = this.hy = 0;
    if (Math.hypot(cat.x - last.cx, cat.y - last.cy) > 1.5) this.vx = this.vy = 0;
    if (!jumped) this.notice(dt);
    Object.assign(last, { x: hero.x, y: hero.y, yaw: hero.yaw, cx: cat.x, cy: cat.y });
    if (this.game && this.game.update(dt) === false) this.leave(true);
    this.windUp(dt);
    this.pets(dt);
    this.fireworks(dt);
    if (this.aside) this.aside.update(dt);
    else if (!this.active && !this.wind && !this.petting) this.idle();
    // Somebody walked into the little snowman.
    for (const p of this.fx.props)
      if (Math.hypot(p.x - hero.x, p.y - hero.y) < 0.33) {
        this.fx.dropProp(p);
        break;
      }
  }

  /* ---------- snowballs, any time ---------- */
  /* origin and dir are world vectors, both optional. power 1 is a full throw. A dir which is not a unit
   * vector and no power is taken as a velocity. free:true keeps the exact direction of a real hand. */
  throwBall(origin, dir, power, { free } = {}) {
    // The clock of the particles goes on even while the cat is hidden, and may be rewound when idle.
    const now = this.fx.time;
    if (now >= this.thrown && now < this.thrown + 0.3) return false;
    const headset = this.headset;
    free ??= headset;
    const g = this.gaze(),
      { yaw } = this.hero,
      from = origin
        ? [...origin]
        : [
            this.hero.x + 0.22 * Math.cos(yaw) + 0.34 * Math.sin(yaw),
            this.hero.y - 0.22 * Math.sin(yaw) + 0.34 * Math.cos(yaw),
            this.hero.z - 0.17,
          ];
    let ray = dir ? [...dir] : g,
      speed;
    const l = Math.hypot(...ray) || 1;
    if (power === undefined && dir && (headset || Math.abs(l - 1) > 0.02)) {
      speed = Math.min(19, l);
      free = true;
    } else speed = free ? clamp(1.2 + 13.3 * (power ?? 1), 1.4, 17) : 8 + 7 * clamp(power ?? 1, 0, 1.3);
    ray = ray.map((v) => v / l);
    let v;
    const target = this.cat.enabled ? this.guess(from, ray, speed, free) : null;
    if (free) {
      v = ray.map((q) => q * speed);
      if (target) {
        // A real throw is helped a little, never replaced.
        const ideal = CatFx.aim(from, target.at, speed),
          help = target.gap < 0.9 ? 0.45 : 0;
        v = v.map((q, i) => q + (ideal[i] - q) * help);
      }
    } else if (target) v = CatFx.aim(from, target.at, speed);
    else {
      // Land where the crosshair points; towards the sky just throw high.
      const s = this.fx.solids;
      let d = 0.6;
      while (d < 26 && !s.inside(from[0] + ray[0] * d, from[1] + ray[1] * d, from[2] + ray[2] * d, 0)) d += 0.16;
      v = d < 26 ? CatFx.aim(from, ray.map((q, i) => from[i] + q * d), speed) : [ray[0] * speed, ray[1] * speed, ray[2] * speed + 1.7];
    }
    const spread = free ? 0 : 0.011 * speed;
    v = v.map((q) => q + this.gauss(spread));
    const ball = this.fx.throwBall(from, v, "hero");
    if (!ball) return false;
    this.thrown = now;
    ball.good = !!target;
    this.sound?.cat?.("throw", { x: from[0], y: from[1], z: from[2], volume: 0.8 });
    if (target) this.react(ball, v, target.d);
    this.stillness = 0;
    return true;
  }
  /* Is this throw going to pass by the cat? Aims at the chest, ahead of him if he will not dodge. */
  guess(from, ray, speed, free) {
    const { cat, level } = this,
      z = level.height(cat.x, cat.y),
      at = [cat.x, cat.y, z + 0.72],
      d = Math.hypot(at[0] - from[0], at[1] - from[1]);
    if (d > 21 || d < 0.3) return null;
    let gap;
    if (free) {
      const vx = ray[0] * speed,
        vy = ray[1] * speed,
        vz = ray[2] * speed;
      gap = Infinity;
      for (let t = 0.04; t < 2.2; t += 0.03) {
        const h = from[2] + vz * t - (FX_GRAVITY * t * t) / 2,
          dz = Math.max(0, z + 0.15 - h, h - z - 1.2);
        gap = Math.min(gap, Math.hypot(from[0] + vx * t - at[0] - this.vx * t, from[1] + vy * t - at[1] - this.vy * t, dz));
      }
      if (gap > 0.9) return null;
    } else {
      const t = clamp((at[0] - from[0]) * ray[0] + (at[1] - from[1]) * ray[1], 0, 24) / Math.max(0.05, Math.hypot(ray[0], ray[1]) ** 2),
        h = from[2] + ray[2] * t,
        dz = Math.max(0, z + 0.05 - h, h - z - 1.42);
      gap = Math.hypot(from[0] + ray[0] * t - at[0], from[1] + ray[1] * t - at[1], dz);
      if (gap > 0.36 + d * 0.02) return null;
    }
    if (!this.fx.solids.clear(...from, at[0], at[1], at[2] + 0.2, 0.2)) return null;
    const time = d / (speed * 0.97);
    this.fate = this.willDodge(d);
    if (!this.fate) {
      at[0] += this.vx * time;
      at[1] += this.vy * time;
    }
    return { at, d, gap, time };
  }
  willDodge(d) {
    const { cat } = this;
    if (this.active && this.active !== "snowballs") return false;
    if (d < 3.4 || this.wind || this.petting || cat.mode === "call" || cat.air?.on) return false;
    const p = this.active ? this.chance : 0.25;
    return this.dodges < 2 && this.random() < p;
  }
  react(ball, v, d) {
    ball.fate = this.fate;
    this.chance = this.fate ? 0.38 : 0.62;
    this.dodges = this.fate ? this.dodges + 1 : 0;
    if (!this.fate) {
      this.doomed = this.t + 0.9;
      return;
    }
    const { cat } = this,
      n = Math.hypot(v[0], v[1]) || 1;
    // Across the line of flight, to the side with more room, with his own motion if he has any.
    let x = v[1] / n,
      y = -v[0] / n;
    const room = (k) => this.level.signed(cat.x + x * k, cat.y + y * k);
    const drift = this.vx * x + this.vy * y;
    if (Math.min(1, room(-0.9)) + (drift < 0 ? 0.4 : 0) > Math.min(1, room(0.9)) + (drift > 0 ? 0.4 : this.random() * 0.2)) {
      x = -x;
      y = -y;
    }
    this.dodging = { x, y, d };
  }
  touchCat(x, y, z, dx, dy, dz) {
    return this.cat.enabled ? this.cat.hitTest(x, y, z, dx, dy, dz) : Infinity;
  }
  /* The player is an upright cylinder. */
  touchHero(x, y, z, dx, dy, dz, r = FX_BALL) {
    const h = this.hero,
      R = 0.27 + r,
      ox = x - h.x,
      oy = y - h.y,
      a = dx * dx + dy * dy,
      b = ox * dx + oy * dy,
      c = ox * ox + oy * oy - R * R,
      q = b * b - a * c;
    if (q < 0 || a < 1e-9) return Infinity;
    const t = Math.max(0, (-b - Math.sqrt(q)) / a),
      top = z + dz * t;
    if ((-b + Math.sqrt(q)) / a < 0 || top > h.z + 0.14 || top < h.z - 1.62) return Infinity;
    return t + r;
  }
  onCat(ball, x, y, z) {
    if (ball.owner !== "hero") return;
    this.hits++;
    this.dodging = null;
    this.unwind();
    this.endPet();
    this.aside = null;
    if (this.active === "hide") {
      this.game.found?.("Прямо в кота!");
      return;
    }
    const length = this.cat.gesture?.("hit") || 0.8;
    this.meow("meow", { variant: "laugh" });
    this.fx.hearts(...this.cat.head, 1);
    if (this.active === "snowballs") this.game.scored(0);
    else {
      this.say("hit.cat");
      // Fair is fair: he shakes the snow off and answers.
      if (!this.active) {
        this.distract();
        this.revenge ||= length + 0.5;
      }
    }
  }
  onHero(ball) {
    const h = this.hero,
      a = nearAngle(Math.atan2(-ball.vx, -ball.vy) - h.yaw);
    this.splashSide = clamp(Math.sin(a) * 1.3, -1, 1);
    this.splash = 1;
    this.fx.splash(this.eye(), h.yaw, this.splashSide);
    this.onSplash?.(this.splashSide, 1);
    if (this.active === "snowballs") this.game.scored(1);
    else if (!ball.gentle) this.say("hit.player");
  }
  onMiss(ball, x, y) {
    if (ball.owner === "cat") {
      if (this.active === "snowballs" && this.random() < 0.4) this.say("miss.cat");
      return;
    }
    if (!ball.good && Math.hypot(x - this.cat.x, y - this.cat.y) > 2.4) return;
    if (this.active === "snowballs" || (!this.active && this.random() < 0.5)) {
      if (this.t > (this.missed || 0)) {
        this.missed = this.t + 7;
        this.say("miss");
      }
    }
  }
  pity(x, y) {
    if (Math.hypot(x - this.cat.x, y - this.cat.y) > 14 || this.active) return;
    this.cat.gesture?.("shrug");
    this.say("snowman.broken");
  }
  /* The ball grows in the paw first, then comes the swing. */
  throwAtHero(gentle = false) {
    const { cat } = this;
    if (this.wind) return false;
    if (this.active) cat.stay();
    else this.distract();
    this.watch();
    this.wind = { t: 0, gentle, swing: false, at: PLAY_GATHER + 0.55, end: PLAY_GATHER + 1.2 };
    cat.gesture?.("pack");
    this.meow("chirp", { volume: 0.8 });
    const [x, y, z] = this.palm();
    this.fx.held = { x, y, z, grow: 0.01 };
    return true;
  }
  // The ball lies on the paw, not inside it.
  palm() {
    const { hand, yaw } = this.cat;
    return [hand[0] + Math.sin(yaw) * 0.055, hand[1] + Math.cos(yaw) * 0.055, hand[2] + 0.012];
  }
  unwind() {
    this.wind = null;
    this.fx.held = null;
  }
  windUp(dt) {
    if (this.dodging) this.leap();
    if (this.revenge > 0 && !this.active) {
      this.revenge -= dt;
      if (this.revenge <= 0) {
        this.revenge = 0;
        if (this.distance < 15 && this.fx.solids.clear(...this.cat.head, ...this.eye(), 0.2)) this.throwAtHero();
        else this.recover();
      }
    }
    const w = this.wind;
    if (!w) return;
    w.t += dt;
    const { cat } = this,
      held = this.fx.held;
    if (!w.swing) {
      this.face();
      if (w.t > (w.snow || 0) && w.t < PLAY_GATHER - 0.2) {
        w.snow = w.t + 0.045;
        this.fx.scoop(...this.palm(), this.level.height(cat.hand[0], cat.hand[1]));
      }
      if (w.t >= PLAY_GATHER) {
        w.swing = true;
        const length = cat.gesture?.("throw", this.eye()) || 1.2;
        w.at = w.t + (cat.act?.def?.release ?? clamp(length * 0.44, 0.35, 0.8));
        w.end = w.t + length;
      }
    }
    if (held) {
      [held.x, held.y, held.z] = this.palm();
      held.grow = Math.min(1, w.t / PLAY_GATHER);
      if (w.swing && w.t >= w.at) {
        this.fx.held = null;
        this.release(w.gentle);
      }
    }
    if (w.t >= w.end) {
      this.wind = null;
      if (!this.active) this.recover();
    }
  }
  /* A leap across the line of flight. His own side step would follow the way he happens to face. */
  leap() {
    const { cat } = this,
      { x, y } = this.dodging;
    this.dodging = null;
    cat.gesture?.("dodge");
    if (cat.act && cat.hop) {
      cat.act.side = Math.sign(x * Math.cos(cat.yaw) - y * Math.sin(cat.yaw)) || 1;
      cat.hop(0.09, 0.42, x * 1.9, y * 1.9);
    }
    this.meow("chirp", { volume: 0.7 });
  }
  /* A standing cat turns to the player at any distance. */
  face() {
    const { cat, hero } = this;
    if (cat.mode === "stay") cat.face = Math.atan2(hero.x - cat.x, hero.y - cat.y);
  }
  release(gentle) {
    const { cat, hero } = this,
      from = this.palm(),
      d = Math.hypot(hero.x - from[0], hero.y - from[1]),
      // The flight is never too short to step aside.
      time = clamp(d / (gentle ? 8 : 9.8), 0.5, 1.15),
      error = gentle ? 0.1 : 0.15 + d * 0.028,
      lead = gentle ? 0 : 0.62;
    const to = [hero.x + this.hx * time * lead + this.gauss(error), hero.y + this.hy * time * lead + this.gauss(error), hero.z - 0.55 + this.gauss(error * 0.6)];
    if (gentle) {
      // It plops down in the snow in front of the boots.
      to[0] += ((from[0] - hero.x) / d) * 1.1;
      to[1] += ((from[1] - hero.y) / d) * 1.1;
      to[2] = this.level.height(to[0], to[1]);
    }
    this.fx.throwBall(from, [(to[0] - from[0]) / time, (to[1] - from[1]) / time, (to[2] - from[2]) / time + (FX_GRAVITY * time) / 2], "cat");
    this.sound?.cat?.("throw", { x: from[0], y: from[1], z: from[2] });
  }

  /* ---------- petting ---------- */
  pet() {
    if (!this.cat.enabled) return false;
    if (this.active === "hide" || this.wind || (this.active === "snowballs" && this.game.phase !== "over")) return false;
    if (this.distance > 1.85) {
      this.petWish = 12;
      if (this.active !== "walk") this.cat.call(this.hero);
      return true;
    }
    this.petWish = 0;
    if (this.petting) {
      this.petting = Math.min(7, this.petting + 2.4);
      return true;
    }
    this.aside = null;
    this.petting = 4.6;
    this.petBeat = 0.25;
    if (!this.active) this.distract();
    this.cat.gesture?.("pet");
    this.watch();
    this.loop("purr", true);
    this.say("pet");
    return true;
  }
  pets(dt) {
    if (this.petWish > 0) {
      this.petWish -= dt;
      if (this.distance <= 1.85) this.pet();
    }
    if (!this.petting) return;
    this.petting -= dt;
    this.petBeat -= dt;
    if (this.petBeat <= 0) {
      this.petBeat = this.rand(0.42, 0.75);
      const [x, y, z] = this.cat.head;
      this.fx.hearts(x, y, z + 0.16, 1);
    }
    if (this.petting <= 0 || this.distance > 2.5) {
      this.endPet();
      if (!this.active) this.recover(true);
      else if (this.active === "dance") this.cat.gesture?.("dance");
    }
  }
  endPet() {
    if (!this.petting) return;
    this.petting = 0;
    this.loop("purr", false);
    this.cat.gesture?.(null);
  }

  /* ---------- fireworks ---------- */
  salute(shots = 14) {
    if (!this.cat.enabled) return false;
    if (this.show) {
      this.show.left = Math.min(30, this.show.left + shots);
      return true;
    }
    this.show = { left: shots, total: shots, next: 0.25, n: Math.floor(this.rand(6)), own: !this.active };
    if (!this.active) {
      this.say("fireworks.start", { force: true });
      this.changed();
    }
    return true;
  }
  shoot(type, volley = false) {
    const f = this.fx,
      spot = f.skySpot(this.eye(), this.hero.yaw, volley ? 0.5 : 0.34, type === "cat" || type === "heart");
    f.launch(type, spot, { eye: this.eye(), scale: type === "cat" || type === "heart" ? 1 : this.rand(0.86, 1.12) });
  }
  fireworks(dt) {
    const s = this.show;
    if (!s) return;
    s.next -= dt;
    if (s.next > 0) return;
    s.left--;
    // The last ones go up together.
    const finale = s.left < 3,
      type = s.left === 3 || (s.total < 5 && s.left === 1) ? "cat" : PLAY_SHELLS[s.n++ % PLAY_SHELLS.length];
    this.shoot(finale && type === "cat" ? "willow" : type, finale);
    s.next = finale ? 0.38 : this.rand(1.05, 1.9);
    if (s.left <= 0) this.show = null;
  }
  admire(shell) {
    const { cat } = this;
    if (this.active && this.active !== "dance") return;
    if (this.wind || this.petting || this.aside) return;
    if (!this.active && (this.distance > 16 || cat.mode === "stroll")) return;
    cat.lookAt?.(shell.x, shell.y, shell.z);
    this.lookBack = this.t + 1.3;
    if (this.active || this.t < (this.cheered || 0)) return;
    this.cheered = this.t + 6;
    cat.gesture?.(this.random() < 0.5 ? "cheer" : "admire");
    this.say("fireworks");
  }

  /* ---------- small reactions ---------- */
  notice(dt) {
    const { hero, cat, last } = this,
      d = this.distance;
    const moved = Math.hypot(hero.x - last.x, hero.y - last.y);
    this.stillness = moved < 0.004 ? this.stillness + dt : 0;
    if (this.lookBack && this.t > this.lookBack) {
      this.lookBack = 0;
      if (!this.wind && !this.petting) this.cat.lookAt?.(null);
    }
    // Circles around him are counted as an angle, walking back unwinds it.
    if (d < 4 && d > 0.6) {
      const a = Math.atan2(hero.x - cat.x, hero.y - cat.y),
        b = Math.atan2(last.x - last.cx, last.y - last.cy);
      this.spin += nearAngle(a - b);
    }
    this.spin *= Math.exp(-dt / 16);
    if (Math.abs(this.spin) > TAU * 1.75) {
      this.spin = 0;
      if (this.active || this.wind || this.petting || this.aside) return;
      this.aside = new PlayDizzy(this);
    }
  }
  idle() {
    if (this.show || this.revenge || this.petWish || this.t < this.quietUntil || this.stillness < 24) return;
    if (this.talk?.text) return;
    const d = this.distance;
    if (d > 13 || !this.inView(-1)) return;
    this.quietUntil = this.t + this.rand(70, 120);
    if (d < 9 && this.fx.props.length < 2 && this.random() < 0.66) {
      const man = new PlaySnowman(this);
      if (man.site) {
        this.aside = man;
        return;
      }
    }
    if (d > 3.2) {
      this.throwAtHero(true);
      this.say("idle.snowball");
    }
  }
}

/* Head spinning, stars around the ears. */
class PlayDizzy {
  constructor(play) {
    this.play = play;
    this.t = 0;
    play.distract();
    play.cat.gesture?.("shake");
    const [x, y, z] = play.cat.head;
    play.fx.dizzy(x, y, z + 0.2, 2.8);
    play.meow("meow", { variant: "roll" });
    play.say("dizzy");
  }
  update(dt) {
    this.t += dt;
    if (this.t > 1.5 && !this.sighed) {
      this.sighed = true;
      this.play.cat.gesture?.("shrug");
    }
    if (this.t < 3.3) return;
    this.play.aside = null;
    this.play.recover();
  }
}

/* While nothing happens he rolls a snowman knee-high. */
class PlaySnowman {
  constructor(play) {
    this.play = play;
    this.t = 0;
    this.phase = "go";
    const { hero, cat } = play;
    for (let i = 0; i < 26 && !this.site; i++) {
      const a = hero.yaw + play.rand(-0.62, 0.62),
        r = play.rand(2.3, 4.2),
        x = hero.x + Math.sin(a) * r,
        y = hero.y + Math.cos(a) * r,
        b = Math.atan2(cat.x - x, cat.y - y) + play.rand(-0.6, 0.6),
        px = x + Math.sin(b) * 0.62,
        py = y + Math.cos(b) * 0.62;
      if (play.level.height(x, y) > 0.2 || !play.free(x, y, 0.75) || !play.free(px, py, 0.6)) continue;
      if (Math.hypot(px - hero.x, py - hero.y) < 1.2 || !play.level.visible(hero.x, hero.y, x, y, 0.3)) continue;
      if (play.fx.props.some((p) => Math.hypot(p.x - x, p.y - y) < 1)) continue;
      this.site = [x, y];
      play.distract();
      cat.goTo(px, py, { run: false, then: () => this.phase === "go" && this.build() });
    }
  }
  build() {
    const { play } = this,
      [x, y] = this.site,
      { hero, cat } = play;
    this.phase = "build";
    this.t = 0;
    cat.stay();
    cat.lookAt?.(x, y, play.level.height(x, y) + 0.25);
    cat.gesture?.("peer", [x, y, play.level.height(x, y) + 0.3]);
    this.man = play.fx.snowman(x, y, play.level.height(x, y), Math.atan2(hero.x - x, hero.y - y));
  }
  update(dt) {
    const { play } = this;
    this.t += dt;
    if (this.phase === "go") {
      if (Math.hypot(play.cat.x - this.site[0], play.cat.y - this.site[1]) < 0.8 && play.cat.speed < 0.1) this.build();
      else if (this.t > 14) this.leave();
    } else if (this.phase === "build") {
      if (!play.fx.props.includes(this.man)) this.leave();
      else if (this.t > 5.6) {
        this.phase = "done";
        this.t = 0;
        play.cat.gesture?.("cheer");
        play.watch();
        play.say("snowman");
        play.fx.hearts(this.site[0], this.site[1], this.man.z + 0.6, 3);
      }
    } else if (this.t > 2.4) this.leave();
  }
  leave() {
    this.play.aside = null;
    this.play.cat.gesture?.(null);
    this.play.recover();
  }
}

/* First to five. He keeps his distance, moves sideways, dodges about half of the good throws. */
class PlaySnowballs {
  constructor(play) {
    this.play = play;
    this.score = [0, 0];
    this.phase = "ready";
    this.t = 0;
    this.move = 0;
    this.next = 2.8;
    const touch = typeof matchMedia !== "undefined" && matchMedia("(pointer:coarse)").matches;
    this.note = play.headset ? "Держите R1 и взмахните рукой" : touch ? "Коснитесь кота, чтобы бросить" : "Щёлкните, чтобы бросить";
  }
  begin() {
    const p = this.play;
    p.chance = 0.5;
    p.dodges = 0;
    p.say("snowballs.start", { force: true });
    p.cat.gesture?.("wave");
    return true;
  }
  status() {
    const over = this.phase === "over",
      won = this.score[0] > this.score[1];
    return {
      title: "Снежки",
      text: over ? (won ? "Вы победили!" : "Победил СберКот") : this.note,
      score: [...this.score],
      splash: this.play.splash > 0.4 ? 1 : 0,
      over,
    };
  }
  scored(who) {
    const p = this.play;
    if (this.phase === "over") return;
    this.score[who]++;
    this.note = who ? "Снежок прилетел вам" : "Попадание!";
    this.noteUntil = this.t + 1.8;
    if (this.score[who] >= PLAY_GOAL) this.finish(who);
    else {
      // The deciding throw is announced once, instead of the usual remark.
      const last = !this.warned && Math.max(...this.score) === PLAY_GOAL - 1;
      if (last) this.warned = true;
      p.say(last ? "snowballs.last" : who ? "hit.player" : "hit.cat", { force: true });
      if (who) p.cat.gesture?.("thumb");
      this.next = Math.max(this.next, who ? 2.6 : 1.7);
    }
    p.changed();
  }
  finish(who) {
    const p = this.play;
    this.phase = "over";
    this.t = 0;
    p.unwind();
    p.dodging = null;
    p.memory.played++;
    if (!who) p.memory.wins++;
    p.save();
    p.cat.stay();
    p.watch();
    // Both endings are a celebration, only the tune differs.
    p.cat.gesture?.(who ? "cheer" : "thumb");
    p.say(who ? "win.cat" : "win.player", { force: true });
    p.fx.confetti(...p.cat.head, 80);
    p.meow("meow", { variant: who ? "laugh" : "full" });
    for (const type of who ? ["heart"] : ["peony", "ring", "cat"]) p.shoot(type, true);
  }
  update(dt) {
    const p = this.play,
      { cat } = p;
    this.t += dt;
    if (this.phase === "over") return this.t < 9;
    if (this.noteUntil && this.t > this.noteUntil) {
      this.noteUntil = 0;
      this.note = "До пяти попаданий";
      p.changed();
    }
    const d = p.distance;
    if (d > 48) return false;
    if (p.wind) return;
    this.next -= dt;
    this.move -= dt;
    // Somebody whose snowball is about to land does not change his mind.
    if (p.doomed > p.t) return;
    if (cat.mode === "stay") p.face();
    if (this.next <= 0 && d < 13 && d > 2.2) {
      if (p.fx.solids.clear(...cat.head, ...p.eye(), 0.2)) {
        p.throwAtHero();
        this.next = p.rand(2.6, 4.2);
        this.move = 0.2;
        return;
      }
      this.move = 0;
      this.next = 0.7;
    }
    const far = d > 9.2 || d < 3.8;
    if (this.move <= 0 || (far && this.move < 1.1)) {
      this.move = p.rand(1.5, 2.9);
      const spot = this.sidestep();
      if (spot) cat.goTo(spot[0], spot[1], { run: far || d < 4.5, then: () => p.game === this && p.watch() });
      else p.watch();
    }
  }
  /* A place on an arc around the player, in his view and with a clear line to him. */
  sidestep() {
    const { play } = this,
      { cat, hero } = play,
      here = Math.atan2(cat.x - hero.x, cat.y - hero.y);
    let best = null,
      top = -1e9;
    for (let i = 0; i < 18; i++) {
      const a = here + play.rand(-0.85, 0.85) * (i > 9 ? 2 : 1),
        r = play.rand(4.6, 7.8),
        x = hero.x + Math.sin(a) * r,
        y = hero.y + Math.cos(a) * r;
      if (!play.free(x, y) || !play.level.visible(hero.x, hero.y, x, y, 0.2)) continue;
      const walk = Math.hypot(x - cat.x, y - cat.y),
        view = Math.cos(a - hero.yaw);
      const score = -Math.abs(walk - 2.1) * 0.6 + Math.min(view, 0.75) * 2 + play.rand(0.8);
      if (score > top) {
        top = score;
        best = [x, y];
      }
    }
    return best;
  }
}

/* He hides, the player seeks. Warmer and colder, a meow from the right side and the tip of a tail. */
class PlayHide {
  constructor(play) {
    this.play = play;
    this.phase = "count";
    this.left = 10;
    this.wait = 0;
    this.t = 0;
    this.peeks = 0;
    this.tries = 0;
    this.note = "";
    this.hintAt = 6;
    this.seen = 0;
  }
  begin() {
    const p = this.play;
    p.hideouts ||= new PlayHideouts(p.level, p.fx.solids, p.cat.paths);
    p.say("hide.start", { force: true });
    this.seekPlace();
    return true;
  }
  seekPlace() {
    const { play } = this;
    this.spot = null;
    this.choice = play.hideouts.search({ ...play.hero }, { x: play.cat.x, y: play.cat.y }, play.random);
  }
  /* Six corners per frame, so the picture never stalls. False when there is nowhere to hide. */
  choosePlace() {
    for (let i = 0; i < 6; i++) {
      const { done, value } = this.choice.next();
      if (!done) continue;
      this.choice = null;
      if (value) {
        this.spot = value;
        this.run();
        return true;
      }
      this.play.notify?.("Здесь негде спрятаться. Отойдите к домам.", 2600);
      return false;
    }
    return true;
  }
  run() {
    const { cat } = this.play,
      s = this.spot;
    this.arrived = false;
    cat.goTo(s.x, s.y, {
      run: true,
      then: (ok) => {
        if (this.play.game !== this || this.spot !== s) return;
        if (ok !== false || !this.other()) this.settle();
      },
    });
  }
  /* The way is blocked or too long. Another corner is chosen on the run. */
  other() {
    if (this.phase !== "count" || this.tries++ > 3) return false;
    this.seekPlace();
    return true;
  }
  detour() {
    const { cat } = this.play,
      p = cat.path;
    if (!p || p === this.known) return;
    this.known = p;
    let l = 0,
      { x, y } = cat;
    for (let i = 0; i < p.length; i += 2) {
      l += Math.hypot(p[i] - x, p[i + 1] - y);
      x = p[i];
      y = p[i + 1];
    }
    if (l > 72) this.other();
  }
  /* Back to the corner, paws over the eyes: if he sees nobody, nobody sees him. */
  settle() {
    const { cat, hero } = this.play,
      a = (this.spot ? this.spot.tail.angle : Math.atan2(hero.x - cat.x, hero.y - cat.y)) + Math.PI;
    this.arrived = true;
    cat.stay();
    cat.gesture?.("cover", [cat.x + Math.sin(a) * 4, cat.y + Math.cos(a) * 4, cat.z + 0.9]);
  }
  // The page keeps the speech bubble and the map mark away from his hiding place.
  get secret() {
    return this.phase === "seek" || (this.phase === "count" && !this.play.inView(0.5));
  }
  status() {
    const best = this.play.memory.best;
    if (this.phase === "count")
      return {
        title: "Прятки",
        text: this.peeking ? "Не подглядывайте! Отвернитесь" : "Отвернитесь. Кот прячется: " + Math.max(1, Math.ceil(this.left)),
      };
    if (this.phase === "found")
      return { title: "Прятки", text: this.note + " Время " + playClock(this.t) + (this.record ? ", это рекорд!" : best ? ", рекорд " + playClock(best) : "") };
    return { title: "Прятки", text: (this.note || "Ищите! Слушайте мяуканье") + " · " + playClock(this.t) };
  }
  /* Words for a direction, useful with the sound switched off. */
  where() {
    const { hero, cat } = this.play,
      a = nearAngle(Math.atan2(cat.x - hero.x, cat.y - hero.y) - hero.yaw),
      b = Math.abs(a);
    return b < 0.5 ? "впереди" : b > 2.5 ? "позади" : (b < 1.1 ? "впереди " : b > 1.95 ? "позади " : "") + (a < 0 ? "слева" : "справа");
  }
  speak(direction) {
    const p = this.play,
      d = p.distance,
      gain = this.heard === undefined ? 0 : this.heard - d;
    this.heard = d;
    const hot = d < 6,
      warm = gain > 0.5,
      cold = gain < -0.5;
    this.note = hot ? "Горячо!" : warm ? "Теплее" : cold ? "Холоднее" : d < 12 ? "Тепло" : "Прохладно";
    if (direction) this.note += ". Мяукнули " + this.where();
    if (direction === 2) this.note += ", " + playMetres(Math.max(1, Math.round(d)));
    p.meow("meow", { variant: hot ? "laugh" : warm ? "short" : "ask", volume: 1.25 });
    p.say(direction === 2 ? "hide.hint" : hot ? "hide.hot" : warm ? "hide.warm" : cold ? "hide.cold" : "hide.hint");
    p.changed();
  }
  hint() {
    if (this.phase !== "seek") return false;
    this.speak(2);
    this.hintAt = this.t + 9;
    return true;
  }
  giveup() {
    if (this.phase === "found") return false;
    const p = this.play;
    this.phase = "found";
    this.note = "Он вышел сам.";
    this.over = 0;
    p.cat.gesture?.(null);
    p.cat.lookAt?.(null);
    p.cat.call(p.hero);
    p.say("hide.stop", { force: true });
    p.changed();
    return true;
  }
  found(note = "Нашли!") {
    if (this.phase === "found") return;
    const p = this.play;
    if (this.phase === "count") this.t = 0;
    const honest = this.phase === "seek";
    this.phase = "found";
    this.note = note;
    this.over = 0;
    if (honest) {
      const best = p.memory.best;
      this.record = !best || this.t < best;
      if (this.record) p.memory.best = Math.max(1, Math.round(this.t * 10) / 10);
      p.memory.played++;
      p.save();
    }
    p.cat.stay();
    p.cat.gesture?.("cheer");
    p.watch();
    p.meow("meow", { variant: "laugh" });
    p.say("hide.found", { force: true });
    p.fx.hearts(...p.cat.head, 3);
    if (this.record) p.fx.confetti(...p.cat.head, 60);
    p.changed();
  }
  update(dt) {
    const p = this.play,
      { cat, hero } = p;
    if (this.phase === "found") {
      this.over += dt;
      return this.over < 8;
    }
    if (this.phase === "count") {
      if (this.choice && !this.choosePlace()) return false;
      const before = Math.ceil(this.left),
        peek = p.distance < 40 && p.inView(0.87);
      this.wait += dt;
      // The count almost stands still while he is being watched, but it never gets stuck.
      this.left -= dt * (peek && this.wait < 26 ? 0.3 : 1);
      if (peek && !this.peeking && this.wait > 2.5 && this.wait > (this.laugh || 0)) {
        this.laugh = this.wait + 3.4;
        this.peeks++;
        p.meow("chirp");
        if (this.peeks < 4) p.say("hide.peek");
      }
      if (peek !== this.peeking && this.wait > 1.6) {
        this.peeking = peek;
        p.changed();
      }
      if (Math.ceil(this.left) !== before) p.changed();
      if (!this.arrived) this.detour();
      if (this.left > 0) return;
      if (!this.arrived && this.spot && Math.hypot(cat.x - this.spot.x, cat.y - this.spot.y) < 0.9) this.settle();
      if (!this.arrived && this.wait < 38) {
        this.left = 0.9;
        return;
      }
      if (!this.arrived) this.settle();
      this.phase = "seek";
      this.t = 0;
      this.peeking = false;
      this.heard = p.distance;
      this.note = "Ищите! Слушайте мяуканье";
      p.meow("meow", { variant: "plea", volume: 1.3 });
      p.notify?.("Кот спрятался. Ищите!", 2200);
      p.changed();
      return;
    }
    this.t += dt;
    const d = p.distance,
      [x, y, z] = cat.head,
      look = d < 7 ? p.facing(x, y, z - 0.25) : 0;
    // Looking straight at him within seven metres, or simply bumping into him.
    if (d < 7 && look > Math.cos(0.1 + 0.32 / Math.max(1, d)) && p.fx.solids.clear(...p.eye(), x, y, z - 0.1, 0.15)) this.seen += dt;
    else this.seen = 0;
    if (this.seen > 0.22 || (d < 2.6 && (d < 1.4 || p.fx.solids.clear(...p.eye(), x, y, z - 0.1, 0.15)))) {
      this.found();
      return;
    }
    if (this.t > 260) {
      this.giveup();
      return;
    }
    if (this.t >= this.hintAt) {
      this.speak(this.t > 45 ? 2 : this.t > 18 ? 1 : 0);
      this.hintAt = this.t + p.rand(6.2, 8);
    } else if (Math.floor(this.t) !== Math.floor(this.t - dt)) p.changed();
  }
}

/* Music at the spruce, a dance on the beat and shells over the roofs. */
class PlayDance {
  constructor(play) {
    this.play = play;
    this.phase = "go";
    this.t = 0;
    this.total = 41;
    this.shots = [];
    this.turned = 0;
  }
  begin() {
    const p = this.play;
    this.yaw = p.hero.yaw;
    p.say("dance.start", { force: true });
    this.lead();
    // Timed in beats, so the bursts fall on strong ones. The rise takes about 1.7 seconds.
    const beat = 60 / 116;
    const plan = [
      [6, "peony"],
      [10, "willow"],
      [14, "ring"],
      [17, "peony"],
      [20, "heart"],
      [25, "crackle"],
      [28, "peony"],
      [31, "ring"],
      [34, "willow"],
      [38, "cat"],
      [44, "peony"],
      [46, "crackle"],
      [49, "ring"],
      [52, "willow"],
      [55, "heart"],
      [59, "peony"],
      [62, "crackle"],
      [65, "peony"],
      [67, "willow"],
      [68.5, "peony"],
      [70, "cat"],
      [71, "ring"],
      [72, "peony"],
      [73, "willow"],
      [74, "crackle"],
    ];
    this.shots = plan.map(([b, type]) => ({ at: b * beat, type }));
    return true;
  }
  status() {
    if (this.phase === "go") return { title: "Танец и салют", text: "Идём к ёлке" };
    if (this.phase === "end") return { title: "Танец и салют", text: "С наступающим!" };
    return { title: "Танец и салют", text: this.t < 7 ? "Танцуйте вместе с ним" : "Смотрите на небо · " + playClock(Math.max(0, this.total - this.t)) };
  }
  lead() {
    const { cat } = this.play;
    cat.lead(...PLAY_STAGE, { then: () => this.play.game === this && cat.stay() });
  }
  go() {
    const p = this.play;
    this.phase = "dance";
    this.t = 0;
    p.cat.stay();
    p.watch();
    p.loop("music", true);
    p.cat.beat = 0;
    p.cat.gesture?.("dance");
    p.say("dance");
    p.changed();
  }
  update(dt) {
    const p = this.play,
      { cat, hero, fx } = p;
    this.t += dt;
    if (this.phase === "go") {
      const home = Math.hypot(cat.x - PLAY_STAGE[0], cat.y - PLAY_STAGE[1]) < 1.1,
        close = Math.hypot(hero.x - PLAY_STAGE[0], hero.y - PLAY_STAGE[1]) < 13;
      if (home && (close || this.t > 45)) this.go();
      else if (!home && cat.mode !== "lead" && this.t > 1 && Math.floor(this.t / 3) !== Math.floor((this.t - dt) / 3)) this.lead();
      else if (this.t > 100) return false;
      return;
    }
    if (this.phase === "end") return this.t < 6;
    // The sound knows where the music is. Without sound the page clock keeps the same tempo.
    const beat = p.sound?.beat?.() ?? (this.t * 116) / 60,
      part = beat - Math.floor(beat);
    fx.beat = Math.exp(-part * 4.2);
    // His steps catch up with the music without a jump.
    if (Number.isFinite(cat.beat)) cat.beat += clamp(beat - cat.beat, -0.5, 0.5) * Math.min(1, dt * 3);
    if (Math.floor(beat) !== this.beat) {
      this.beat = Math.floor(beat);
      if (this.beat % 2 === 0) fx.notes(cat.head[0], cat.head[1], cat.head[2] + 0.15, 1);
      if (this.beat % 32 === 24 && this.t < this.total - 5) p.say("dance");
      if (!p.petting) p.face();
    }
    while (this.shots.length && this.shots[0].at <= this.t) {
      const s = this.shots.shift();
      p.shoot(s.type, this.shots.length < 7);
    }
    // A full turn of the player on the spot is a dance as well.
    this.turned = this.turned * Math.exp(-dt / 2.4) + nearAngle(hero.yaw - this.yaw);
    this.yaw = hero.yaw;
    if (Math.abs(this.turned) > TAU * 0.8) {
      this.turned = 0;
      fx.hearts(...cat.head, 5);
      p.meow("chirp");
      p.say("dance.spin");
    }
    if (Math.floor(this.t) !== Math.floor(this.t - dt)) p.changed();
    if (this.t > this.total) {
      this.phase = "end";
      this.t = 0;
      this.quiet();
      p.danced = p.t;
      cat.gesture?.("cheer");
      p.watch();
      p.say("dance.stop", { force: true });
      fx.confetti(...cat.head, 90);
      p.changed();
    }
  }
  quiet() {
    this.play.loop("music", false);
    this.play.fx.beat = 0;
  }
  end() {
    this.quiet();
  }
}

/* A walk through the district with a story at every stop. */
class PlayWalk {
  constructor(play) {
    this.play = play;
    this.t = 0;
    this.k = 0;
    this.phase = "go";
  }
  begin() {
    const p = this.play,
      known = typeof CAT_PLACES === "undefined" ? [] : CAT_PLACES;
    let list = PLAY_TOUR.map((key) => known.find((v) => v.key === key)).filter(Boolean);
    if (list.length < 3) list = known.slice(0, 6);
    if (!list.length) return false;
    // The loop starts at the closest place and keeps its order, so nobody crosses the street twice.
    let near = 0;
    list.forEach((v, i) => {
      if (Math.hypot(v.x - p.cat.x, v.y - p.cat.y) < Math.hypot(list[near].x - p.cat.x, list[near].y - p.cat.y)) near = i;
    });
    this.list = [...list.slice(near), ...list.slice(0, near)];
    p.say("walk.start", { force: true });
    this.lead();
    return true;
  }
  get place() {
    return this.list[this.k];
  }
  lead() {
    const { cat } = this.play;
    this.phase = "go";
    this.t = 0;
    this.away = 0;
    cat.gesture?.(null);
    cat.lookAt?.(null);
    this.guide();
    this.play.changed();
  }
  guide() {
    const { cat } = this.play;
    cat.lead(this.place.x, this.place.y, { then: () => this.play.game === this && cat.stay() });
  }
  next() {
    if (++this.k < this.list.length) this.lead();
    else this.finish();
    return true;
  }
  finish() {
    const p = this.play;
    this.k = this.list.length - 1;
    this.phase = "end";
    this.t = 0;
    p.cat.stay();
    p.watch();
    p.cat.gesture?.("cheer");
    p.say("walk.end", { force: true });
    p.fx.hearts(...p.cat.head, 4);
    p.changed();
  }
  status() {
    const n = this.k + 1 + " из " + this.list.length;
    return {
      title: "Прогулка с котом",
      text: this.phase === "end" ? "Вот и весь район" : this.phase === "go" ? "Идём: " + this.place.title.toLowerCase().replace("ozon", "Ozon").replace("surf coffee", "Surf Coffee") + " · " + n : this.place.title + " · " + n,
    };
  }
  update(dt) {
    const p = this.play,
      { cat } = p,
      v = this.place,
      d = p.distance;
    this.t += dt;
    if (this.phase === "end") return this.t < 6;
    // A lost visitor is not dragged along for ever.
    this.away = d > 26 ? this.away + dt : 0;
    if (this.away > 45) {
      p.notify?.("Кот пошёл гулять сам. Позовите его, если нужен.", 2600);
      return false;
    }
    if (this.phase === "go") {
      const here = Math.hypot(cat.x - v.x, cat.y - v.y) < 1;
      if (here && d < 6.5) {
        this.phase = "tell";
        this.t = 0;
        cat.stay();
        cat.lookAt?.(v.look[0], v.look[1], 1.7);
        cat.gesture?.("point");
        this.told = p.say("tour." + v.key, { force: true });
        this.turned = false;
        p.changed();
      } else if (cat.mode !== "lead" && !here && !p.petting && this.t > 1 && Math.floor(this.t / 3) !== Math.floor((this.t - dt) / 3)) this.guide();
      else if (this.t > 150) return this.next() && undefined;
      return;
    }
    if (this.t > 2.6 && !this.turned) {
      this.turned = true;
      p.watch();
    }
    if (p.petting) return;
    // Wait for the end of the story, then a breath more to look around.
    if (this.t > (this.told ? 6.5 : 4) && !(p.talk?.text && this.t < 16)) this.next();
  }
}
