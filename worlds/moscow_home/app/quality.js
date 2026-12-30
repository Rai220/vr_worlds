/* Picks the drawing size and the effects for the monitor. "auto" follows the real pace of frames:
   it aims at the refresh rate of the screen, spends spare graphics time on a better picture and
   remembers steps that turned out too heavy. WebXR sizes come from the headset, not from here. */
const REFRESH_RATES = [60, 72, 75, 90, 100, 120, 144, 165, 240].map((hz) => 1000 / hz),
  // Measured cost of a frame per tier: a fixed part and a part per megapixel, in relative units.
  TIER_COST = [
    [0.8, 0.27],
    [1.2, 0.7],
    [1.5, 1.05],
  ],
  DENSER = 1.3, // on ordinary screens a strong card draws more pixels than it shows, details calm down
  WINDOW_MS = 1300, // frames are judged in groups of this length
  FIRST_BUDGET = [1.7e6, 3.8e6, 8.4e6]; // pixels to start with on weak, common and strong graphics

class QualityGovernor {
  constructor() {
    this.mode = "auto";
    this.steps = [{ tier: 1, k: 1, cost: 1 }];
    this.step = 0;
    this.area = "";
    this.gpu = null;
    this.power = 1;
    this.software = false;
    this.coarse = false; // reduced size of the software renderer
    this.times = new Float32Array(400);
    this.period = 1000 / 60;
    this.trials = new Map(); // failed steps: when to try again and how long to wait after that
    this.before = null; // pace before the last step down
    this.restart(0);
    this.probe();
  }
  get tier() {
    if (this.mode !== "auto") return this.mode === "high" ? 2 : 0;
    return this.steps[this.step].tier;
  }
  setMode(mode) {
    this.mode = mode === "high" || mode === "low" ? mode : "auto";
    this.trials.clear();
    this.restart(performance.now());
  }
  // The page is still empty while the scene loads, a good moment to learn the refresh rate.
  probe() {
    if (typeof requestAnimationFrame !== "function") return;
    const marks = [];
    let last = 0;
    const tick = (t) => {
      if (last && t > last && t - last < 40) marks.push(t - last);
      last = t;
      if (marks.length < 50) return requestAnimationFrame(tick);
      this.learn(marks.sort((a, b) => a - b)[8]);
    };
    requestAnimationFrame(tick);
  }
  // The closest usual refresh period, 0 when the pace does not look like one.
  static snap(ms, tolerance) {
    let best = 0;
    for (const p of REFRESH_RATES) {
      const e = Math.abs(p - ms) / p;
      if (e < tolerance) {
        tolerance = e;
        best = p;
      }
    }
    return best;
  }
  learn(ms) {
    this.period = Math.min(this.period, QualityGovernor.snap(ms, 0.07) || this.period);
  }
  restart(now) {
    this.count = 0;
    this.since = now;
    this.calm = 0;
  }
  /* Steps from the cheapest frame to the best one for this window. Density is counted in drawn
     pixels per CSS pixel: below 0.8 only simple effects make sense, above it they come first. */
  ladder(full, area, phone) {
    const steps = [],
      add = (tier, density) => {
        const k = density / full,
          [fixed, slope] = TIER_COST[tier];
        steps.push({ tier, k, cost: fixed + slope * area * (full * k) ** 2 * 1e-6 });
      };
    for (const d of [0.56, 0.67, 0.8]) if (d < full * 1.02) add(0, d);
    let d = 0.8;
    for (; d < full * 0.92; d *= 1.19) add(1, d);
    add(1, full);
    if (phone) return steps; // the last steps would only warm up the hand
    add(2, full);
    const k = this.denser(full, area);
    if (k > 1) add(2, full * k);
    return steps;
  }
  denser(full, area) {
    const k = Math.min(DENSER, Math.sqrt(8.4e6 / area) / full);
    return full < 1.15 && k > 1.1 ? k : 1;
  }
  size(cssW, cssH, dpr, { split = false, phone = false } = {}) {
    this.asked = [cssW, cssH, dpr, { split, phone }];
    const area = Math.max(1, cssW * cssH),
      { mode } = this,
      most = mode === "low" ? 0.86e6 : phone ? 1.9e6 : 8.4e6;
    const full = Math.min(dpr || 1, 2, Math.sqrt(most / area)),
      even = (v, least) => Math.max(least, 2 * Math.round(v * 0.5));
    const key = [cssW, cssH, full, split].join();
    if (mode === "auto" && key !== this.area) {
      const cost = this.steps[this.step].cost,
        fresh = !this.area;
      this.steps = this.ladder(full, area, phone);
      this.trials.clear();
      if (fresh) this.start(full * full * area, phone);
      else this.step = Math.max(0, this.steps.findLastIndex((s) => s.cost <= cost * 1.03));
      this.area = key;
      this.restart(performance.now());
    }
    const step = this.steps[this.step],
      k = mode === "auto" ? step.k : mode === "low" ? Math.min(1, 0.85 / full) : this.denser(full, area),
      tier = split ? Math.min(1, this.tier) : this.tier;
    const w = even(cssW * full * k * (split ? 0.5 : 1), 144),
      h = even(cssH * full * k, 158);
    // Strong effects upscale into a canvas of full size, the light tier leaves that to the browser.
    this.present = tier > 0 && !split ? [even(cssW * full, 144), even(cssH * full, 158)] : null;
    let fx = tier === 0 ? (mode === "low" ? 0.63 : 0.7) : 1;
    if (this.software && mode === "auto") fx = this.coarse ? 0.63 : 1;
    this.shown = tier;
    return { w, h, aa: tier > 0, fx, tier };
  }
  // The first step is a guess from the name of the graphics card, frames correct it within seconds.
  start(pixels, phone) {
    const budget = phone ? 1.2e6 : FIRST_BUDGET[this.power],
      top = this.power === 2 ? 2 : phone || this.power === 0 ? 0 : 1;
    this.step = Math.max(
      0,
      this.steps.findLastIndex((s) => s.tier <= top && pixels * s.k * s.k <= budget),
    );
  }
  apply(renderer) {
    if (renderer !== this.gpu) {
      this.gpu = renderer;
      this.software = !!renderer.cpu;
      const name = renderer.driver || "",
        strong = /RTX|GTX 1[06]\d\d|Radeon (RX|Pro)|Arc|Apple M\d+ (Pro|Max|Ultra)/i,
        weak = /Intel|Mali|Adreno|PowerVR|Radeon(\(TM\))? (Vega|R\d|\d{3}M|Graphics)|GeForce (MX|GT) ?\d/i;
      this.power = strong.test(name) ? 2 : weak.test(name) ? 0 : 1;
      // Two eyes at 90 or 120 frames leave little room, only the largest cards get everything.
      const huge = /RTX (30[89]0|40[789]0|50[789]0)|RX (69|79|90)\d\d|Apple M\d+ (Max|Ultra)/i;
      renderer.headsetTier = huge.test(name) ? 2 : this.power ? 1 : 0;
      if (this.asked) {
        // The size was asked for before the card was known.
        this.area = "";
        const { w, h, aa, fx } = this.size(...this.asked);
        renderer.fxScale = fx;
        renderer.antialias = aa;
        renderer.resize(w, h, this.asked[3].split ? "split" : "mono");
      }
    }
    if (this.software) return;
    renderer.tier = this.shown ?? this.tier;
    renderer.present = this.present;
    renderer.timing = this.mode === "auto";
    renderer.gpuMs = 0;
  }
  // Called once per monitor frame. True asks the page to call size() again.
  frame(elapsed, now) {
    if (this.mode !== "auto") return false;
    // A hidden tab, a menu over the scene or a debugger, not the cost of the picture.
    if (!(elapsed > 0) || elapsed > 1000) {
      this.restart(now);
      return false;
    }
    if (now - this.since < 0) return false;
    if (this.count < this.times.length) this.times[this.count++] = elapsed;
    if (now - this.since < WINDOW_MS || this.count < 8) return false;
    const list = this.times.subarray(0, this.count).sort();
    const mean = (now - this.since) / this.count,
      quick = list[Math.floor(this.count * 0.15)];
    if (this.count > 40) this.learn(quick);
    const changed = this.software ? this.judgeSoftware(mean) : this.judge(list, mean, now);
    const { calm } = this;
    this.restart(changed ? now + 350 : now);
    if (!changed) this.calm = calm;
    return changed;
  }
  judgeSoftware(mean) {
    if (!this.coarse && mean > 55) return (this.coarse = true);
    if (this.coarse && mean < 17.5 && ++this.calm > 6) {
      this.coarse = false;
      return true;
    }
    return false;
  }
  judge(list, mean, now) {
    const here = this.steps[this.step];
    // Fast screens deserve their rate, but not at the price of a poor picture: from the first
    // step of tier 1 downwards 60 frames are enough.
    const relaxed = here.tier === 0 || this.steps[this.step - 1]?.tier === 0,
      budget = relaxed ? Math.max(this.period, 1000 / 60) : Math.max(this.period, 1000 / 144);
    let late = 0;
    for (let i = list.length - 1; i >= 0 && list[i] > budget * 1.4; i--) late++;
    late /= list.length;
    const cost = this.gpu?.gpuMs || 0,
      load = cost / budget;
    const { before } = this;
    this.before = null;
    if (before && !cost && Math.abs(mean / before.mean - 1) < 0.04) {
      // A cheaper frame changed nothing: the system holds this pace, for example to save power.
      const pace = QualityGovernor.snap(mean, 0.03);
      if (pace > this.period) {
        this.period = pace;
        this.step = before.step;
        this.trials.delete(before.step);
        return true;
      }
    }
    // Frames may also be late because of scripts or another program. Fewer pixels would not help then.
    if (late > 0.12 && (!cost || load > 0.62)) {
      this.calm = 0;
      if (!this.step) return false;
      const old = this.trials.get(this.step),
        wait = old ? Math.min(old.wait * 4, 900000) : 30000;
      this.trials.set(this.step, { until: now + wait, wait });
      const over = Math.max(1.2, cost ? load / 0.8 : mean / budget);
      let next = this.step - 1;
      while (next > 0 && this.steps[next].cost > here.cost / over) next--;
      this.before = { mean, step: this.step };
      this.step = next;
      return true;
    }
    if (late > 0.03) {
      this.calm = 0;
      return false;
    }
    this.calm++;
    const next = this.steps[this.step + 1],
      trial = this.trials.get(this.step + 1);
    if (!next || (trial && now < trial.until)) return false;
    // Graphics chips slow down when idle, so the forecast is pessimistic. Patience makes up for it.
    const forecast = (load * next.cost) / here.cost;
    if (cost ? forecast < 0.7 || (forecast < 1.1 && this.calm > 7) : this.calm > 3) {
      if (this.calm < 2) return false;
      this.step++;
      return true;
    }
    return false;
  }
}
