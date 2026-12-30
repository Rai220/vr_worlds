/* All sound is synthesized locally after pressing the sound button. */
const STREET_BPM = 116,
  STREET_BARS = 24;
/* How a source fades with distance: [reference metres, power, air damping in metres, stereo width]. */
const STREET_REACH = {
  meow: [2.6, 1, 60, 0.8],
  syllable: [2.6, 1, 60, 0.75],
  voice: [2.6, 1, 60, 0.75],
  chirp: [2.2, 1, 60, 0.8],
  purr: [1.7, 1.5, 30, 0.6],
  step: [1.4, 1.2, 40, 0.8],
  throw: [1.9, 1.1, 50, 0.7],
  splat: [2.4, 1.1, 50, 0.8],
  launch: [48, 1, 75, 0.7],
  boom: [75, 0.9, 52, 0.65],
  crackle: [60, 1, 120, 0.7],
  music: [6, 0.9, 80, 0.45],
};
/* Loudness of each kind next to the player, before the common mix. */
const STREET_LEVEL = {
  meow: 0.85,
  syllable: 1,
  voice: 1,
  chirp: 0.56,
  purr: 0.72,
  step: 0.6,
  throw: 0.7,
  splat: 0.8,
  launch: 0.5,
  boom: 0.72,
  crackle: 0.55,
  music: 0.5,
};
/* Vowels as cat formants. The tract is short, so every resonance sits above the human one. */
const CAT_VOWELS = {
  а: [1040, 1720, 3300],
  о: [700, 1120, 3000],
  у: [470, 900, 2800],
  э: [720, 2150, 3400],
  и: [450, 2650, 3700],
  ы: [500, 1900, 3200],
  м: [300, 1150, 2700],
};
const streetGlide = (param, at, points, geometric) => {
  param.setValueAtTime(points[0][1], at + points[0][0]);
  for (let i = 1; i < points.length; i++)
    if (geometric) param.exponentialRampToValueAtTime(points[i][1], at + points[i][0]);
    else param.linearRampToValueAtTime(points[i][1], at + points[i][0]);
};
/* A smooth line through the points of a pitch contour, sampled often enough to have no audible corners. */
const streetCurve = (points, steps = 18) => {
  const out = [],
    end = points[points.length - 1][0],
    y = (i) => points[clamp(i, 0, points.length - 1)][1];
  for (let k = 0, i = 0; k <= steps; k++) {
    const t = (end * k) / steps;
    while (i < points.length - 2 && t > points[i + 1][0]) i++;
    const u = (t - points[i][0]) / (points[i + 1][0] - points[i][0]),
      [a, b, c, d] = [y(i - 1), y(i), y(i + 1), y(i + 2)];
    out.push([t, b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))]);
  }
  return out;
};
const streetNoise = (ctx, seconds, seed = 6401) => {
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate),
    waves = buffer.getChannelData(0),
    r = rng32(seed);
  for (let i = 0; i < waves.length; i++) waves[i] = r() * 2 - 1;
  return buffer;
};
/* Nodes of one sound. They are created together and all released when its last source ends. */
class SoundTake {
  constructor(ctx, out, done) {
    this.ctx = ctx;
    this.done = done;
    this.nodes = [];
    this.live = 0;
    this.out = this.gain(1);
    if (out) this.out.connect(out);
  }
  keep(node) {
    this.nodes.push(node);
    return node;
  }
  gain(value, to) {
    const g = this.keep(this.ctx.createGain());
    g.gain.value = value;
    if (to) g.connect(to);
    return g;
  }
  filter(type, hz, q, to) {
    const f = this.keep(this.ctx.createBiquadFilter());
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    if (to) f.connect(to);
    return f;
  }
  source(node, to, from, until, offset) {
    this.keep(node);
    node.connect(to);
    if (offset === undefined) node.start(from);
    else node.start(from, offset);
    node.stop(until);
    this.live++;
    node.onended = () => {
      if (--this.live === 0) this.release();
    };
    return node;
  }
  tone(type, hz, to, from, until) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = hz;
    return this.source(o, to, from, until);
  }
  wave(buffer, to, from, until, offset = 0, rate = 1) {
    const s = this.ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = until - from > buffer.duration - offset;
    s.playbackRate.value = rate;
    return this.source(s, to, from, until, offset);
  }
  release() {
    for (const n of this.nodes) n.disconnect();
    this.nodes.length = 0;
    this.done?.(this);
  }
}
/* The synthesis itself knows nothing about the page. It works on a live and on an offline context alike. */
class StreetSynth {
  constructor(ctx, noise) {
    this.ctx = ctx;
    this.noise = noise || streetNoise(ctx, 4);
    this.rand = Math.random;
  }
  between(a, b) {
    return a + this.rand() * (b - a);
  }
  offset() {
    return this.rand() * (this.noise.duration - 0.1);
  }
  /* A voiced source through three gliding resonances, breath on top. path = [[time, vowel, loudness]..] */
  throat(take, at, length, pitch, path, { breath = 0.12, trill = 0, trillEnd = 0, bright = 5200, shiver = 1 } = {}) {
    const end = at + length + 0.03,
      body = take.gain(1, take.out),
      mouth = take.filter("lowpass", bright, 0.4, body),
      loud = take.gain(0, mouth),
      glottis = take.gain(0.5),
      air = take.gain(breath),
      voice = take.tone("sawtooth", 400, glottis, at, end);
    streetGlide(voice.frequency, at, streetCurve(pitch), true);
    // Living pitch: a slow vibrato that opens towards the end and a rough random jitter.
    const vibrato = take.gain(0, voice.detune),
      shake = take.gain(850 * shiver, voice.detune),
      slow = take.filter("lowpass", 26, 0.3, shake);
    streetGlide(vibrato.gain, at, [
      [0, 0],
      [length * 0.45, 6 * shiver],
      [length, 34 * shiver],
    ]);
    take.tone("sine", this.between(5.6, 7), vibrato, at, end);
    take.wave(this.noise, slow, at, end, this.offset());
    take.wave(this.noise, air, at, end, this.offset());
    let from = glottis;
    if (trill) {
      // The rolled "mrr": the voice is chopped by the tongue about 27 times a second.
      const chop = take.gain(1),
        depth = take.gain(0, chop.gain);
      streetGlide(depth.gain, at, [
        [0, 0.48],
        [trillEnd * 0.75, 0.44],
        [trillEnd, 0],
      ]);
      take.tone("sine", trill, depth, at, end);
      glottis.connect(chop);
      from = chop;
    }
    const strength = [1.5, 1.25, 0.55],
      sharp = [3.4, 5.5, 6.5];
    for (let k = 0; k < 3; k++) {
      const f = take.filter("bandpass", 1000, sharp[k], take.gain(strength[k], loud));
      streetGlide(
        f.frequency,
        at,
        path.map(([t, v]) => [t * length, CAT_VOWELS[v][k]]),
        true,
      );
      from.connect(f);
      if (k) air.connect(f);
    }
    // The hum of the chest keeps the tone round while the mouth is closed.
    const chest = take.filter("lowpass", 480, 0.4, take.gain(0.13, loud));
    from.connect(chest);
    streetGlide(loud.gain, at, [
      [0, 0],
      ...path.map(([t, , v], i) => [Math.max(0.016 + i * 0.001, t * length), v]),
      [length + 0.025, 0],
    ]);
    return at + length;
  }
  meow(take, at, { variant, pitch = 1 } = {}) {
    const p = pitch * this.between(0.95, 1.06),
      kinds = {
        ask: [
          0.52,
          [[0, 430], [0.16, 610], [0.34, 640], [0.52, 790]],
          [[0, "м", 0.12], [0.16, "и", 0.7], [0.5, "а", 1], [0.82, "у", 0.6], [1, "у", 0.02]],
        ],
        full: [
          0.86,
          [[0, 410], [0.2, 640], [0.44, 610], [0.86, 385]],
          [[0, "м", 0.1], [0.12, "и", 0.55], [0.38, "а", 1], [0.66, "о", 0.72], [1, "у", 0.02]],
        ],
        short: [
          0.3,
          [[0, 520], [0.1, 700], [0.3, 560]],
          [[0, "м", 0.2], [0.28, "э", 0.95], [0.6, "а", 0.9], [1, "о", 0.02]],
        ],
        plea: [
          1.12,
          [[0, 480], [0.3, 735], [0.62, 700], [0.86, 590], [1.12, 400]],
          [[0, "м", 0.1], [0.14, "и", 0.62], [0.42, "и", 0.8], [0.62, "а", 1], [0.84, "о", 0.6], [1, "у", 0.02]],
        ],
        roll: [
          0.92,
          [[0, 330], [0.24, 400], [0.42, 650], [0.62, 620], [0.92, 420]],
          [[0, "м", 0.34], [0.24, "м", 0.5], [0.42, "и", 0.8], [0.62, "а", 1], [0.84, "о", 0.55], [1, "у", 0.02]],
        ],
        laugh: [
          0.66,
          [[0, 640], [0.09, 740], [0.18, 590], [0.27, 700], [0.38, 540], [0.47, 640], [0.66, 470]],
          [
            [0, "м", 0.05], [0.12, "э", 1], [0.24, "м", 0.08], [0.38, "э", 0.92], [0.52, "м", 0.08],
            [0.68, "э", 0.8], [1, "м", 0.02],
          ],
        ],
      },
      names = Object.keys(kinds),
      name = kinds[variant] ? variant : names[Math.floor(this.rand() * 4)],
      [length, tune, mouth] = kinds[name],
      stretch = this.between(0.93, 1.09);
    return this.throat(
      take,
      at,
      length * stretch,
      tune.map(([t, f]) => [t * stretch, f * p]),
      mouth,
      name === "roll" ? { trill: 27, trillEnd: 0.36 } : {},
    );
  }
  chirp(take, at, { variant, pitch = 1 } = {}) {
    const p = pitch * this.between(0.94, 1.08),
      down = variant === "down",
      length = this.between(0.27, 0.36);
    return this.throat(
      take,
      at,
      length,
      (down ? [430, 520, 400] : [330, 430, 720]).map((f, i) => [[0, 0.62, 1][i] * length, f * p]),
      [[0, "м", 0.42], [0.45, "ы", 0.75], [0.8, down ? "о" : "и", 1], [1, "у", 0.02]],
      { trill: this.between(25, 29), trillEnd: length * 0.82, breath: 0.16, shiver: 0.6 },
    );
  }
  /* One babbled syllable: {vowel, onset: м н р с т or nothing, pitch, bend, length} */
  syllable(take, at, { vowel = "а", onset = "", pitch = 1, bend = 1, length = 0.12 } = {}) {
    const f = 505 * pitch,
      nasal = onset === "м" || onset === "н",
      v = CAT_VOWELS[vowel] ? vowel : "а";
    let start = at;
    if (onset === "с" || onset === "т") {
      const hiss = onset === "с" ? 0.055 : 0.018,
        env = take.gain(0, take.out),
        band = take.filter("bandpass", onset === "с" ? 5200 : 2900, 1.1, env);
      streetGlide(env.gain, at, [
        [0, 0],
        [hiss * 0.35, 0.16],
        [hiss + 0.012, 0],
      ]);
      take.wave(this.noise, band, at, at + hiss + 0.02, this.offset());
      start = at + hiss * 0.8;
    }
    return this.throat(
      take,
      start,
      length,
      [[0, f * 0.93], [length * 0.35, f], [length, f * bend]],
      [
        [0, nasal ? "м" : v, nasal ? 0.4 : 0.15],
        [nasal ? 0.3 : 0.14, v, 0.95],
        [0.7, v, 0.8],
        [1, v, 0.02],
      ],
      onset === "р" ? { trill: 30, trillEnd: length * 0.6, breath: 0.1, shiver: 0.4 } : { breath: 0.08, shiver: 0.4 },
    );
  }
  /* Two breaths of purring, drawn sample by sample. Both ends fall into a pause, so the loop has no seam. */
  purr() {
    const rate = this.ctx.sampleRate,
      breaths = [
        [1.06, 27.2, 0.84, 1.25],
        [1.34, 23.6, 1, 0.72],
        [1.0, 26.6, 0.78, 1.2],
        [1.42, 23.1, 0.95, 0.78],
      ],
      gap = 0.075,
      buffer = this.ctx.createBuffer(
        1,
        Math.round(rate * breaths.reduce((s, b) => s + b[0] + gap, 0)),
        rate,
      ),
      out = buffer.getChannelData(0),
      r = rng32(2718);
    let start = gap / 2;
    for (const [length, hz, level, hiss] of breaths) {
      let t = 0;
      while (t < length) {
        const s = t / length,
          swell = Math.sin(Math.PI * clamp(s, 0, 1)) ** 0.55 * (0.86 + 0.28 * r()) * level,
          first = Math.round((start + t) * rate),
          count = Math.round(rate * 0.052),
          ring = [118 + 10 * r(), 262 + 30 * r(), 545 + 70 * r()];
        let low = 0,
          body = 0;
        for (let i = 0; i < count && first + i < out.length; i++) {
          const q = i / rate,
            fade = 1 - i / count,
            attack = Math.min(1, q / 0.0022);
          low += (r() * 2 - 1 - low) * 0.17;
          body += (low - body) * 0.021;
          out[first + i] +=
            swell *
            attack *
            fade *
            (0.5 * Math.exp(-q * 62) * Math.sin(TAU * ring[0] * q) +
              0.3 * Math.exp(-q * 95) * Math.sin(TAU * ring[1] * q) +
              0.12 * Math.exp(-q * 150) * Math.sin(TAU * ring[2] * q) +
              hiss * (low - body) * 0.72 * Math.exp(-q * 74));
        }
        t += (1 / hz) * (0.965 + 0.07 * r());
      }
      start += length + gap;
    }
    return buffer;
  }
  puff(take, at, type, hz, q, level, attack, decay, rate = 1) {
    const env = take.gain(0, take.out),
      shape = take.filter(type, hz, q, env);
    const end = at + attack + decay * 1.35;
    streetGlide(env.gain, at, [
      [0, 0],
      [attack, level],
    ]);
    env.gain.exponentialRampToValueAtTime(level * 0.001, end);
    env.gain.linearRampToValueAtTime(0, end + 0.004);
    take.wave(this.noise, shape, at, end + 0.005, this.offset(), rate);
    return shape;
  }
  /* A soft pad: a quiet press, then a few grains of snow under the toes. */
  step(take, at, { fast = false } = {}) {
    const v = fast ? 1.35 : 1;
    this.puff(take, at, "lowpass", this.between(210, 290), 0.5, 1.5 * v, 0.014, 0.11);
    this.puff(take, at + 0.016, "bandpass", this.between(2300, 3400), 0.8, 0.26 * v, 0.02, 0.09);
    this.puff(take, at + this.between(0.05, 0.075), "bandpass", this.between(3600, 5200), 1.1, 0.17 * v, 0.008, 0.055);
    return at + 0.24;
  }
  throw(take, at) {
    const shape = this.puff(take, at, "bandpass", 620, 1.5, 0.62, 0.11, 0.24);
    streetGlide(shape.frequency, at, [[0, 520], [0.12, this.between(1500, 1900)], [0.36, 480]], true);
    this.puff(take, at + 0.03, "highpass", 3800, 0.4, 0.05, 0.09, 0.14);
    return at + 0.42;
  }
  splat(take, at) {
    const env = take.gain(0, take.out);
    streetGlide(env.gain, at, [[0, 0], [0.004, 0.75], [0.12, 0]]);
    const thump = take.tone("sine", 150, env, at, at + 0.13);
    streetGlide(thump.frequency, at, [[0, this.between(170, 210)], [0.11, 62]], true);
    this.puff(take, at, "lowpass", this.between(1500, 2100), 0.4, 0.85, 0.003, 0.1);
    this.puff(take, at + 0.004, "bandpass", 3200, 0.6, 0.34, 0.004, 0.15);
    // The crumbs that fall back on the snow.
    for (let i = 0; i < 6; i++)
      this.puff(
        take,
        at + 0.07 + i * 0.034 + this.between(0, 0.03),
        "bandpass",
        this.between(1700, 4700),
        2,
        0.13 * (1 - i / 7),
        0.003,
        0.028,
      );
    return at + 0.42;
  }
  launch(take, at) {
    this.puff(take, at, "lowpass", 260, 0.6, 1, 0.005, 0.2);
    const length = this.between(0.95, 1.25),
      env = take.gain(0, take.out),
      rush = take.filter("bandpass", 900, 1.4, env);
    streetGlide(env.gain, at, [[0, 0], [0.06, 0.34], [length * 0.6, 0.17], [length, 0]]);
    streetGlide(rush.frequency, at, [[0, 700], [length, this.between(1900, 2500)]], true);
    take.wave(this.noise, rush, at, at + length + 0.02, this.offset());
    if (this.rand() < 0.55) {
      const thin = take.gain(0, take.out),
        whistle = take.tone("sine", 900, thin, at + 0.05, at + length),
        wobble = take.gain(26, whistle.frequency);
      streetGlide(thin.gain, at + 0.05, [[0, 0], [0.12, 0.05], [length - 0.2, 0.028], [length - 0.06, 0]]);
      streetGlide(whistle.frequency, at + 0.05, [[0, 1150], [length - 0.06, this.between(2100, 2700)]], true);
      take.tone("sine", 13, wobble, at + 0.05, at + length);
    }
    return at + length;
  }
  boom(take, at, { size = 1 } = {}) {
    const env = take.gain(0, take.out),
      k = this.between(0.88, 1.12) / Math.sqrt(size);
    streetGlide(env.gain, at, [[0, 0], [0.007, 0.6], [0.13, 0.27], [0.72, 0]]);
    const fall = take.tone("sine", 90, env, at, at + 0.74);
    streetGlide(fall.frequency, at, [[0, 118 * k], [0.16, 58 * k], [0.72, 33 * k]], true);
    const crack = this.puff(take, at, "lowpass", 2400, 0.3, 0.85, 0.005, 0.42);
    streetGlide(crack.frequency, at, [[0, 3600], [0.07, 900], [0.5, 170]], true);
    this.puff(take, at + 0.03, "lowpass", 210, 0.4, 0.6, 0.05, 0.85);
    return at + 1.25;
  }
  crackle(take, at) {
    if (!this.sparks) {
      const rate = this.ctx.sampleRate,
        buffer = (this.sparks = this.ctx.createBuffer(1, Math.round(rate * 1.9), rate)),
        out = buffer.getChannelData(0),
        r = rng32(40961);
      for (let j = 0; j < 210; j++) {
        // Sparks thin out: most of them pop in the first half.
        const t = 1.78 * r() ** 1.45,
          first = Math.floor(t * rate),
          count = Math.floor(rate * (0.0016 + 0.007 * r() * r())),
          level = (0.25 + 0.75 * r() ** 2) * (1 - t / 2.1);
        let last = 0;
        for (let i = 0; i < count && first + i < out.length; i++) {
          const v = (r() * 2 - 1) * Math.exp((-4 * i) / count);
          out[first + i] += level * (v + 0.35 * last);
          last = v;
        }
      }
    }
    const env = take.gain(0, take.out),
      high = take.filter("highpass", 900, 0.4, env);
    streetGlide(env.gain, at, [[0, 0], [0.02, 0.62], [1.3, 0.45], [1.8, 0]]);
    take.wave(this.sparks, high, at, at + 1.82, 0, this.between(0.86, 1.12));
    return at + 1.82;
  }
  /* The sound of a wide yard between towers: early slaps from the facades, then a dark tail. */
  yard(seconds = 2.6) {
    // The gain of the room for noise is about -5 dB, whatever the sample rate.
    const rate = this.ctx.sampleRate,
      buffer = this.ctx.createBuffer(2, Math.round(rate * seconds), rate),
      slaps = [[0.11, 0.5], [0.19, 0.42], [0.31, 0.34], [0.47, 0.25], [0.7, 0.17], [1.02, 0.1]];
    for (let c = 0; c < 2; c++) {
      const out = buffer.getChannelData(c),
        r = rng32(911 + c * 77);
      let low = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / rate,
          dark = 0.34 * Math.exp(-t * 1.5) + 0.035;
        low += (r() * 2 - 1 - low) * dark;
        out[i] = low * 0.17 * Math.min(1, t / 0.03) * Math.exp(-t * 2.5) * (1 - t / seconds);
      }
      for (const [t, v] of slaps) {
        const first = Math.round((t * (1 + 0.06 * c) + 0.004 * r()) * rate);
        for (let i = 0; i < rate * 0.024; i++)
          out[first + i] += v * 0.16 * (r() * 2 - 1) * Math.exp((-i / rate) * 190);
      }
      let energy = 0;
      for (let i = 0; i < out.length; i++) energy += out[i] * out[i];
      const k = Math.sqrt(0.32 / energy);
      for (let i = 0; i < out.length; i++) out[i] *= k;
    }
    return buffer;
  }
}
/* An original winter dance, 24 bars in D. Degrees of the major scale: 0 is D4, 7 is D5, a letter goes on after 9.
 * Eight characters are the eighth notes of a bar, a dot holds the previous note. */
const STREET_TUNE = {
  bells: [
    "4.789.b9", "8.795..7", "8.a98.58", "6.8ba.8.", "4.789.b9", "b.d.b9b.", "c.bab.a8", "7..97...",
    "c.c.edc.", "b.d.b...", "9.b.dcb.", "c.9.7...", "a.c.edca", "8.a.cba8", "6.8.b.d.", "f.dcb.86",
    "4.789.b9", "8.795..7", "8.a98.58", "6.8bd.b.", "e.db9.b.", "c.e.e.a.", "9.b98.6.", "7.4.7...",
  ],
  chords: [
    "D D", "Bm Bm", "Em Em", "A A", "D D", "F#m F#m", "G A", "D D",
    "G G", "A A", "F#m F#m", "Bm Bm", "G G", "Em Em", "A A", "A7 A7",
    "D D", "Bm Bm", "Em Em", "A A", "D D7", "G Gm", "D A", "D D",
  ],
};
/* Bass note and the three notes of the accompaniment, MIDI numbers. */
const STREET_CHORDS = {
  D: [38, 57, 62, 66],
  D7: [38, 57, 60, 66],
  Bm: [35, 59, 62, 66],
  Em: [40, 59, 64, 67],
  A: [33, 57, 61, 64],
  A7: [33, 55, 61, 64],
  "F#m": [42, 57, 61, 66],
  G: [43, 59, 62, 67],
  Gm: [43, 58, 62, 67],
};
/* Renders the loop off the main thread, bar by bar, since a silent waiting node costs as much as a sounding one.
 * Every bar rings on into the next one and the last into the first, so the loop has no seam. */
async function streetTune(rate = 44100) {
  const beat = 60 / STREET_BPM,
    size = Math.round(STREET_BARS * 4 * beat * rate),
    loop = new AudioBuffer({ numberOfChannels: 2, length: size, sampleRate: rate }),
    channels = [0, 1].map((c) => loop.getChannelData(c)),
    r = rng32(1231),
    parts = {};
  let peak = 0.001;
  for (let bar = 0; bar < STREET_BARS; bar++) {
    const from = Math.round(bar * 4 * beat * rate),
      sheet = await streetBar(bar, rate, r, parts);
    channels.forEach((to, c) => {
      const data = sheet.getChannelData(c);
      for (let i = 0, k = from; i < data.length; i++, k++) to[k < size ? k : k - size] += data[i];
    });
  }
  for (const to of channels) for (let i = 0; i < size; i++) peak = Math.max(peak, Math.abs(to[i]));
  for (const to of channels) for (let i = 0; i < size; i++) to[i] *= 0.8 / peak;
  return loop;
}
function streetBar(bar, rate, r, parts) {
  const beat = 60 / STREET_BPM,
    Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    ctx = new Offline(2, Math.round((4 * beat + 2.2) * rate), rate),
    hz = (m) => 440 * 2 ** ((m - 69) / 12),
    // A light swing: the second eighth of a beat comes a little late.
    when = (eighth) => (Math.floor(eighth / 2) + (eighth % 2 ? 0.545 : 0)) * beat;
  if (!parts.hall) {
    parts.noise = streetNoise(ctx, 3, 517);
    parts.hall = ctx.createBuffer(2, Math.round(rate * 1.5), rate);
    for (let c = 0; c < 2; c++) {
      const data = parts.hall.getChannelData(c),
        q = rng32(70 + c * 31);
      let low = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / rate;
        low += (q() * 2 - 1 - low) * (0.5 * Math.exp(-t * 2) + 0.08);
        data[i] = low * Math.exp(-t * 4.6) * Math.min(1, t / 0.012) * 0.032 * (1 - t / 1.5);
      }
    }
  }
  const synth = new StreetSynth(ctx, parts.noise),
    mix = ctx.createGain(),
    room = ctx.createConvolver();
  synth.rand = r;
  room.normalize = false;
  room.buffer = parts.hall;
  mix.connect(ctx.destination);
  room.connect(ctx.destination);
  const buses = [-0.42, -0.2, 0, 0.2, 0.42].map((p) => {
    const pan = ctx.createStereoPanner();
    pan.pan.value = p;
    pan.connect(mix);
    pan.connect(room);
    return pan;
  });
  const dry = new SoundTake(ctx, mix);
  const ping = (f, at, level, bus, partials) => {
    for (const [ratio, share, decay] of partials) {
      if (f * ratio > rate * 0.42) continue;
      const g = ctx.createGain(),
        o = ctx.createOscillator();
      o.frequency.value = f * ratio;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level * share, at + 0.0025);
      g.gain.setTargetAtTime(0, at + 0.0025, decay);
      o.connect(g);
      g.connect(bus);
      o.start(at);
      o.stop(at + decay * 7);
    }
  };
  const glock = [
      [1, 1, 0.27],
      [2, 0.2, 0.2],
      [2.76, 0.24, 0.1],
      [5.4, 0.12, 0.045],
    ],
    celesta = [
      [1, 1, 0.17],
      [4, 0.13, 0.05],
    ],
    scale = [0, 2, 4, 5, 7, 9, 11],
    degree = (d) => hz(62 + 12 * Math.floor(d / 7) + scale[d % 7]);
  const pluck = (m, at, length, level, type, cut, bus) => {
    const g = ctx.createGain(),
      f = ctx.createBiquadFilter(),
      o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = hz(m);
    o.detune.value = (r() - 0.5) * 9;
    f.type = "lowpass";
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(cut * 2.1, at);
    f.frequency.setTargetAtTime(cut, at, 0.05);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 0.006);
    g.gain.setTargetAtTime(level * 0.55, at + 0.006, 0.09);
    g.gain.setTargetAtTime(0, at + length, 0.028);
    o.connect(f);
    f.connect(g);
    g.connect(bus);
    o.start(at);
    o.stop(at + length + 0.25);
  };
  const kick = (at, v) => {
    const g = dry.gain(0, dry.out),
      o = dry.tone("sine", 60, g, at, at + 0.25);
    streetGlide(g.gain, at, [
      [0, 0],
      [0.004, 0.25 * v],
      [0.07, 0.13 * v],
      [0.24, 0],
    ]);
    streetGlide(o.frequency, at, [
      [0, 150],
      [0.05, 68],
      [0.24, 48],
    ], true);
  };
  const brush = (at, v) => {
    synth.puff(dry, at, "bandpass", 1900, 0.6, 0.27 * v, 0.004, 0.13);
    synth.puff(dry, at, "highpass", 5200, 0.4, 0.07 * v, 0.004, 0.1);
  };
  // Sleigh bells: a small bunch of inharmonic partials over a very short hiss.
  const sleigh = (at, v) => {
    synth.puff(dry, at, "highpass", 7600, 0.5, 0.075 * v, 0.006, 0.075);
    for (const f of [4210, 5380, 6890]) ping(f * (0.985 + r() * 0.03), at, 0.02 * v, buses[3], [[1, 1, 0.03]]);
  };
  const part = Math.floor(bar / 8),
    last = bar % 8 === 7,
    pair = STREET_TUNE.chords[bar].split(" ").map((name) => STREET_CHORDS[name]);
  [...STREET_TUNE.bells[bar]].forEach((c, i) => {
    if (c === ".") return;
    const d = parseInt(c, 36),
      accent = i === 0 ? 1 : i % 2 ? 0.8 : 0.9,
      at = when(i) + r() * 0.004;
    ping(degree(d) * 2, at, 0.17 * accent, buses[1 + (d % 3)], glock);
    if (part === 1) ping(degree(d), at, 0.1 * accent, buses[2], celesta);
    // The last part is doubled an octave higher, quietly, like frost on the melody.
    if (part === 2) ping(degree(d) * 4, at, 0.035 * accent, buses[4], glock);
  });
  for (let half = 0; half < 2; half++) {
    const [root, ...triad] = pair[half],
      at = when(half * 4);
    pluck(root, at, 0.3, 0.17, "triangle", 700, buses[2]);
    pluck(half ? root + 12 : root + 7, when(half * 4 + 2), 0.17, 0.15, "triangle", 700, buses[2]);
    if (half && !last) pluck(root + (root > 38 ? -5 : 7), when(7), 0.12, 0.12, "triangle", 700, buses[2]);
    for (const e of [1, 3])
      triad.forEach((m, k) => pluck(m, when(half * 4 + e), 0.085, 0.062, "sawtooth", 1800, buses[k + 1]));
    // A warm sustained pad under the second and the third part.
    if (part) triad.forEach((m, k) => pluck(m, at + 0.01, beat * 1.86, 0.03, "sawtooth", 700, buses[(k * 2) % 5]));
    if (part === 2)
      for (let k = 0; k < 4; k++)
        ping(hz(triad[[0, 1, 2, 1][k]] + 24), when(half * 4 + k), 0.045, buses[k % 2 ? 4 : 0], celesta);
  }
  for (let i = 0; i < 8; i++) {
    if (i % 4 === 0) kick(when(i), 1);
    if (i === 5 && part && bar % 2) kick(when(i), 0.55);
    if (i % 4 === 2) brush(when(i), 1);
    sleigh(when(i), i % 2 ? 0.75 : 1);
  }
  if (last) for (let k = 0; k < 4; k++) brush(when(6) + k * beat * 0.25, 0.3 + 0.17 * k);
  // A short run of small bells leads into the next part.
  if (bar === 15 || bar === 23)
    [11, 13, 14, 16, 18, 21].forEach((d, k) => ping(degree(d) * 2, when(5) + k * 0.075, 0.045, buses[k % 5], glock));
  return ctx.startRendering();
}
class Ambience {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this.gain = 0.61;
    this.tick = 0;
    this.muted = false;
    this.ducked = false;
    // Whoever speaks outside of this mix (speech synthesis) is told here to be quiet.
    this.onQuiet = null;
    // The default source of every cat sound and the ears of the player.
    this.speaker = null;
    this.ear = null;
    this.takes = new Set();
    this.throat = this.howlFrom = 0;
    this.loops = { purr: this.loop("purr"), music: this.loop("music") };
  }
  loop(kind) {
    return { kind, on: false, volume: 1, at: null, take: null, zero: 0, clock: 0, wanted: 0 };
  }
  get audible() {
    return this.enabled && !this.muted;
  }
  async toggle() {
    if (!this.ctx) this.setup();
    clearTimeout(this.sleep);
    await this.ctx.resume();
    this.enabled = !this.enabled;
    this.muted = false;
    this.master.gain.setTargetAtTime(this.enabled ? this.gain : 0, this.ctx.currentTime, 0.063);
    for (const l of Object.values(this.loops))
      if (this.enabled && l.on) this.play(l);
      else if (l.take) this.fade(l, 0.3);
    if (!this.enabled) {
      this.onQuiet?.();
      this.rest();
    } else if (!this.tune) this.sleep = setTimeout(() => this.enabled && this.compose(), 900);
    return this.enabled;
  }
  // An unheard graph is stopped a moment after the fade. Its clock stands still until resume().
  rest() {
    clearTimeout(this.sleep);
    this.sleep = setTimeout(() => {
      if (!this.enabled || (this.muted && document.hidden)) this.ctx.suspend?.();
    }, 480);
  }
  setup() {
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    const main = (this.master = ctx.createGain());
    main.gain.value = 0;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -14;
    limit.knee.value = 10;
    limit.ratio.value = 5;
    main.connect(limit);
    limit.connect(ctx.destination);
    const count = ctx.sampleRate * 8;
    this.noise = ctx.createBuffer(1, count, ctx.sampleRate);
    const waves = this.noise.getChannelData(0),
      r = rng32(6401);
    for (let i = 0; i < count; i++) waves[i] = r() * 2 - 1;
    this.layers = [];
    const band = (z, hz, q, vol, p) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = z;
      filter.frequency.value = hz;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = vol;
      const pan = ctx.createStereoPanner();
      pan.pan.value = p;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(pan);
      pan.connect(main);
      src.start(0, r() * 6.7);
      this.layers.push({ src, filter, gain, pan });
    };
    band("lowpass", 121, -3, 0.25, 0);
    band("bandpass", 348, 0.95, 0.13, -0.65);
    band("bandpass", 631, 1.55, 0.14, 0.43);
    band("bandpass", 1206, 4.22, 0.012, -0.13);
    band("bandpass", 90, 0.95, 0.12, 0.14);
    // Two grains: the weight of a foot on packed snow and a short brittle top crunch.
    this.crunch = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.42), ctx.sampleRate);
    const sample = this.crunch.getChannelData(0);
    for (let j = 0; j < 91; j++) {
      const at = Math.floor(r() ** 1.71 * sample.length * 0.95);
      const dur = Math.floor((0.0024 + r() * 0.031) * ctx.sampleRate);
      const strength = Math.pow(r(), 1.6);
      for (let i = 0; i < dur && at + i < sample.length; i++) {
        const s = i / dur;
        sample[at + i] += (r() * 2 - 1) * Math.sin(s * Math.PI) * (1 - s) * strength * 0.81;
      }
    }
    this.synth = new StreetSynth(ctx, this.noise);
  }
  update(now, w, p) {
    this.ear = p;
    if (!this.enabled || !this.ctx || now < this.tick) return;
    this.tick = now + 0.067;
    this.follow();
    const t = this.ctx.currentTime;
    const set = (param, v, tau = 0.19) => param.setTargetAtTime(v, t, tau);
    const k = clamp(w.speed / 2.6, 0, 1.62),
      pan = Math.sin(Math.atan2(w.vel[0], w.vel[1]) - p.yaw);
    const [deep, wa, wb, hiss, road] = this.layers;
    const shelter = p.y > 0 && p.y < 51 ? 0.69 : 1;
    set(deep.gain.gain, (0.043 + 0.51 * k) * shelter);
    set(deep.filter.frequency, 108 + 84 * k);
    set(wa.filter.frequency, 201 + 165 * k + 14 * Math.sin(w.t * 1.7));
    set(wa.gain.gain, 0.172 * k * shelter);
    set(wb.gain.gain, (0.013 + 0.095 * k) * shelter);
    set(wb.filter.frequency, 387 + 163 * k + 59 * Math.sin(0.5 * w.t));
    set(hiss.filter.frequency, 896 + 128 * k + 73 * Math.sin(0.65 * w.t));
    set(hiss.gain.gain, 0.032 * k * k);
    set(wa.pan.pan, clamp(pan * 0.58 - 0.38, -1, 1));
    set(wb.pan.pan, clamp(pan * 0.46 + 0.44, -1, 1));
    const far = Math.max(0, 1 - Math.min(Math.abs(p.y - 77), Math.abs(p.x * 0.8 + p.y + 69)) / 46);
    set(road.pan.pan, Math.sin(w.t * 0.31 - p.yaw) * 0.53);
    set(road.gain.gain, 0.039 + 0.068 * far * (1 + Math.cos(w.t * 0.62)));
    set(road.filter.frequency, 69 + far * 57);
  }
  step(fast, side, height) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx,
      t = ctx.currentTime;
    const burst = (wave, freq, level, duration, delay) => {
      const src = ctx.createBufferSource(),
        shape = ctx.createBiquadFilter(),
        env = ctx.createGain(),
        pan = ctx.createStereoPanner();
      src.buffer = wave;
      src.playbackRate.value = (fast ? 1.17 : 1) * (0.83 + Math.random() * 0.32);
      shape.type = "lowpass";
      shape.frequency.value = freq;
      shape.Q.value = 0.49;
      env.gain.setValueAtTime(0.0001, t + delay);
      env.gain.exponentialRampToValueAtTime(level, t + delay + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration + delay);
      pan.pan.value = side * 0.22;
      src.connect(shape);
      shape.connect(env);
      env.connect(pan);
      pan.connect(this.master);
      src.start(t + delay, wave === this.noise ? Math.random() * 6 : 0);
      src.stop(t + delay + duration + 0.01);
      src.onended = () => {
        src.disconnect();
        pan.disconnect();
        env.disconnect();
        shape.disconnect();
      };
    };
    burst(this.noise, 133 + Math.random() * 61, 0.92, 0.264, 0);
    burst(this.crunch, 2500 + Math.random() * 1850, 0.32 + Math.min(0.13, height * 0.52), 0.332, 0.012);
    burst(this.noise, 960, 0.079, 0.303, 0.068);
  }
  /* Direction and distance of a point for the player: loudness, stereo position, muffling by the air. */
  hear(kind, at, volume) {
    const [near, power, air, width] = STREET_REACH[kind],
      ear = this.ear;
    // A hidden cat is not heard either.
    if (at?.enabled === false) volume = 0;
    if (!ear || !at || !Number.isFinite(at.x + at.y)) return { gain: volume, pan: 0, cut: 17000, d: 1 };
    const dx = at.x - ear.x,
      dy = at.y - ear.y,
      flat = Math.hypot(dx, dy),
      d = Math.hypot(flat, (at.z ?? ear.z ?? 0) - (ear.z ?? at.z ?? 0)),
      angle = Math.atan2(dx, dy) - ear.yaw,
      behind = flat > 0.5 ? 0.5 - 0.5 * Math.cos(angle) : 0;
    return {
      gain: volume * Math.min(1, near / Math.max(d, 0.01)) ** power * (1 - 0.13 * behind),
      pan: clamp(Math.sin(angle) * width * Math.min(1, flat / 1.3), -1, 1),
      cut: clamp(17500 * Math.exp(-d / air) * (1 - 0.35 * behind), 260, 17500),
      d,
    };
  }
  /* gain, air and stereo position of one source, inserted between its take and the mix */
  place(kind, at, volume) {
    const ctx = this.ctx,
      level = ctx.createGain(),
      air = ctx.createBiquadFilter(),
      pan = ctx.createStereoPanner(),
      h = this.hear(kind, at, volume);
    air.type = "lowpass";
    air.Q.value = 0.2;
    air.frequency.value = h.cut;
    level.gain.value = h.gain;
    pan.pan.value = h.pan;
    level.connect(air);
    air.connect(pan);
    pan.connect(this.master);
    return { kind, at, volume, level, air, pan, heard: h };
  }
  follow() {
    const t = this.ctx.currentTime;
    for (const take of this.takes) {
      const s = take.spot,
        quiet = s.kind === "music" && this.ducked ? 0.42 : 1,
        h = this.hear(s.kind, s.at, s.volume * quiet);
      s.level.gain.setTargetAtTime(h.gain, t, 0.09);
      s.pan.pan.setTargetAtTime(h.pan, t, 0.07);
      s.air.frequency.setTargetAtTime(h.cut, t, 0.12);
    }
  }
  open(kind, at, volume) {
    const spot = this.place(kind, at, volume),
      take = new SoundTake(this.ctx, spot.level, () => {
        spot.level.disconnect();
        spot.air.disconnect();
        spot.pan.disconnect();
        this.takes.delete(take);
      });
    take.spot = spot;
    this.takes.add(take);
    return take;
  }
  /* One entry for everything the cat and his games sound like.
   * One shots: meow chirp step throw splat launch boom crackle syllable. Loops: purr music, ended by {on:false}.
   * opts: x, y, z or source (an object that moves), volume, delay in seconds, variant, pitch. */
  cat(kind, opts = {}) {
    if (opts === false || opts === null) opts = { on: false };
    if (kind.endsWith(".stop")) {
      kind = kind.slice(0, -5);
      opts = { ...opts, on: false };
    }
    if (!this.loops[kind] && !StreetSynth.prototype[kind]) return null;
    const at = opts.source || (Number.isFinite(opts.x) ? { x: opts.x, y: opts.y, z: opts.z } : this.speaker),
      loop = this.loops[kind];
    if (loop) {
      const on = opts.on !== false && !opts.stop && opts.volume !== 0;
      if (on) {
        loop.volume = opts.volume ?? 1;
        loop.at = at;
        if (loop.take) Object.assign(loop.take.spot, { at, volume: loop.volume * STREET_LEVEL[kind] });
      }
      if (on !== loop.on) {
        loop.on = on;
        loop.last = 0;
        if (on) {
          loop.zero = performance.now();
          if (this.enabled && this.ctx) this.play(loop);
        } else if (loop.take) this.fade(loop, kind === "music" ? 0.9 : 0.35);
      }
      return { stop: () => this.cat(kind, { on: false }) };
    }
    if (!this.audible || !this.ctx) return null;
    const volume = (opts.volume ?? 1) * STREET_LEVEL[kind],
      heard = this.hear(kind, at, volume);
    // Too far to be heard, or a crowd of sounds already: nothing is created.
    if (heard.gain < 0.004 || this.takes.size > (kind === "step" ? 14 : 26)) return null;
    // Fireworks are seen first and heard later, as over a real yard.
    const sky = kind === "boom" || kind === "crackle" || kind === "launch",
      throat = kind === "meow" || kind === "chirp",
      late = opts.delay ?? (sky ? Math.min(0.55, heard.d / 343) : 0);
    // One throat for everything: he does not meow over his own words.
    if (throat && this.busy > 0.25) return null;
    const take = this.open(kind, at, volume),
      start = this.ctx.currentTime + 0.012 + late;
    if (sky) {
      if (!this.yard) {
        this.yard = this.ctx.createConvolver();
        this.yard.normalize = false;
        this.yard.buffer = this.synth.yard();
        this.yard.connect(this.master);
      }
      take.spot.pan.connect(this.yard);
    }
    const end = this.synth[kind](take, start, opts),
      length = end - this.ctx.currentTime;
    if (throat) [this.howlFrom, this.throat] = [start, end];
    else if (kind === "syllable") this.throat = this.howlFrom = end + 0.3;
    return { length, stop: () => take.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02) };
  }
  /* A recorded clip from the same place as the other cat sounds. at() is the position heard right now, in seconds. */
  clip(buffer, { source, x, y, z, volume = 1, kind = "voice" } = {}) {
    if (!this.audible || !this.ctx) return null;
    const at = source || (Number.isFinite(x) ? { x, y, z } : this.speaker),
      ctx = this.ctx,
      take = this.open(kind, at, volume * STREET_LEVEL[kind]),
      wait = 0.02 + Math.min(0.9, this.busy),
      start = ctx.currentTime + wait;
    this.throat = this.howlFrom = start + buffer.duration;
    take.wave(buffer, take.out, start, start + buffer.duration + 0.02);
    return {
      length: buffer.duration,
      wait,
      at: () => ctx.currentTime - start - (ctx.outputLatency || ctx.baseLatency || 0),
      stop: () => {
        take.out.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
        if (take.live) take.nodes[1].stop(ctx.currentTime + 0.15);
        this.throat = this.howlFrom = 0;
      },
    };
  }
  // Seconds until his throat is free, and how wide the mouth is open for a meow.
  get busy() {
    return this.ctx ? Math.max(0, this.throat - this.ctx.currentTime) : 0;
  }
  get howl() {
    if (!this.audible || !this.ctx) return 0;
    const q = (this.ctx.currentTime - this.howlFrom) / (this.throat - this.howlFrom);
    return q > 0 && q < 1 ? 0.85 * Math.sin(Math.PI * q) ** 0.6 : 0;
  }
  async play(loop) {
    if (loop.take) return;
    const turn = ++loop.wanted;
    let buffer;
    if (loop.kind === "music") {
      loop.pending = true;
      buffer = await this.compose();
      loop.pending = false;
      if (!buffer) return;
      if (turn !== loop.wanted || !loop.on || !this.enabled || loop.take) return;
    } else buffer = this.purring ||= this.synth.purr();
    const ctx = this.ctx,
      take = (loop.take = this.open(loop.kind, loop.at, loop.volume * STREET_LEVEL[loop.kind])),
      src = ctx.createBufferSource(),
      start = ctx.currentTime + 0.05,
      gone = Math.max(0, (performance.now() - loop.zero) / 1000 + 0.05);
    // The dance may have begun in silence. Music joins on the beat where the clock already is.
    const fresh = loop.kind !== "music" || gone < 1.6,
      into = fresh ? 0 : gone % buffer.duration;
    loop.clock = start - (fresh ? 0 : gone);
    loop.heard = true;
    src.buffer = buffer;
    src.loop = true;
    take.keep(src);
    src.connect(take.out);
    src.onended = () => take.release();
    src.start(start, into);
    loop.src = src;
    take.out.gain.setValueAtTime(0, start);
    take.out.gain.linearRampToValueAtTime(1, start + (loop.kind === "purr" ? 0.45 : fresh ? 0.01 : 0.6));
  }
  // Rendered once, in the background, soon after the sound is switched on.
  compose() {
    this.tune ||= streetTune(this.ctx.sampleRate <= 48000 ? this.ctx.sampleRate : 44100).catch((e) => {
      this.tune = null;
      console.info("Музыка недоступна. " + e.message);
    });
    this.purring ||= this.synth.purr();
    return this.tune;
  }
  fade(loop, seconds) {
    const { take, src } = loop,
      t = this.ctx.currentTime,
      g = take.out.gain;
    loop.wanted++;
    if (loop.kind === "music") loop.zero = performance.now() - this.elapsed(loop) * 1000;
    loop.take = loop.src = null;
    const v = g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(v, t);
    g.setTargetAtTime(0, t, seconds / 4);
    src.stop(t + seconds * 1.6);
  }
  elapsed(loop) {
    if (!loop.take) {
      const gone = Math.max(0, (performance.now() - loop.zero) / 1000);
      return loop.pending && gone < 1.6 ? 0 : gone;
    }
    // The audio clock moves in steps. Between them it is continued by the page clock.
    const ctx = this.ctx,
      now = performance.now();
    if (ctx.currentTime !== loop.seen) {
      loop.seen = ctx.currentTime;
      loop.mark = now;
    }
    return Math.max(
      0,
      ctx.currentTime + Math.min(0.03, (now - loop.mark) / 1000) - loop.clock - (ctx.outputLatency || ctx.baseLatency || 0),
    );
  }
  /* Beats of the dance since its start, null without music. It also runs while the sound is off. */
  beat() {
    const loop = this.loops.music;
    if (!loop.on) return null;
    const beat = (this.elapsed(loop) * STREET_BPM) / 60;
    if (beat > loop.last || beat < loop.last - 0.2) loop.last = beat;
    return loop.last;
  }
  pause(mute) {
    this.muted = !!mute;
    if (mute) this.onQuiet?.();
    if (!this.ctx || !this.enabled) return;
    clearTimeout(this.sleep);
    if (!mute && this.ctx.state !== "running") this.ctx.resume?.();
    this.master.gain.setTargetAtTime(mute ? 0 : this.gain, this.ctx.currentTime, 0.046);
    if (mute && document.hidden) this.rest();
  }
}
