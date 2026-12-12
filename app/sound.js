/* All sound is synthesized locally after pressing the sound button. */
class Ambience {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this.gain = 0.61;
    this.tick = 0;
  }
  async toggle() {
    if (!this.ctx) this.setup();
    await this.ctx.resume();
    this.enabled = !this.enabled;
    this.master.gain.setTargetAtTime(this.enabled ? this.gain : 0, this.ctx.currentTime, 0.063);
    return this.enabled;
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
  }
  update(now, w, p) {
    if (!this.enabled || !this.ctx || now < this.tick) return;
    this.tick = now + 0.067;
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
  step(fast, side, height, volume = 1, balance = side * 0.22) {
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
      env.gain.exponentialRampToValueAtTime(Math.max(0.0001, level * volume), t + delay + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration + delay);
      pan.pan.value = clamp(balance, -1, 1);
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
  pause(mute) {
    if (!this.ctx || !this.enabled) return;
    this.master.gain.setTargetAtTime(mute ? 0 : this.gain, this.ctx.currentTime, 0.046);
  }
}
