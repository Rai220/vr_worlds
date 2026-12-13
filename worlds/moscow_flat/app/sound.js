// Quiet, synthesized sounds only. No microphone or audio from the source footage.
class ApartmentSound {
  constructor() {
    this.active = false;
    this.muted = false;
  }
  init() {
    if (this.ctx) return;
    const c = (this.ctx = new AudioContext());
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.out.connect(c.destination);
    const buf = (this.noise = c.createBuffer(1, Math.floor(c.sampleRate * 4.2), c.sampleRate));
    const p = buf.getChannelData(0);
    for (let i = 0; i < p.length; i++) p[i] = 2 * Math.random() - 1;
    const s = c.createBufferSource();
    s.loop = true;
    s.buffer = buf;
    const low = c.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 390;
    const g = (this.hum = c.createGain());
    g.gain.value = 0.02;
    s.connect(low).connect(g).connect(this.out);
    s.start();
    this.nextBird = 0;
    this.human = 0;
    this.paw = 0;
  }
  toggle() {
    this.init();
    this.active = !this.active;
    if (this.active) this.ctx.resume();
    this.pause(document.hidden);
    const el = $("#sound");
    el.setAttribute("aria-pressed", String(this.active));
    el.setAttribute("aria-label", this.active ? "Выключить звук" : "Включить звук");
    el.querySelector("use").setAttribute("href", this.active ? "#i-vol" : "#i-muted");
  }
  pause(hold) {
    this.muted = hold;
    if (this.ctx)
      this.out.gain.setTargetAtTime(!hold && this.active ? 0.76 : 0, this.ctx.currentTime, 0.09);
  }
  step(freq, volume, duration, pan) {
    const c = this.ctx,
      t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = 1.4;
    const env = c.createGain();
    env.gain.setValueAtTime(0.00005, t);
    env.gain.exponentialRampToValueAtTime(volume, t + 0.007);
    env.gain.exponentialRampToValueAtTime(0.00005, t + duration);
    const pos = c.createStereoPanner();
    pos.pan.value = pan;
    src.connect(bp).connect(env).connect(pos).connect(this.out);
    src.start(t, Math.random());
    src.stop(t + duration + 0.015);
  }
  bird(loudness) {
    const c = this.ctx;
    let base = 2030 + Math.random() * 1004;
    for (let i = 0; i < 3; i++) {
      let t = c.currentTime + i * 0.178,
        src = c.createOscillator(),
        env = c.createGain();
      src.frequency.setValueAtTime(base + i * 135, t);
      src.frequency.exponentialRampToValueAtTime(base + 825 - i * 158, t + 0.063);
      src.frequency.exponentialRampToValueAtTime(base + 60, t + 0.134);
      env.gain.setValueAtTime(0.00001, t);
      env.gain.exponentialRampToValueAtTime(loudness * 0.013, t + 0.033);
      env.gain.exponentialRampToValueAtTime(0.00001, t + 0.145);
      src.connect(env).connect(this.out);
      src.start(t);
      src.stop(t + 0.15);
    }
  }
  tick(h, d) {
    if (!this.ctx || !this.active || this.muted) return;
    const c = this.ctx;
    const outdoors = clamp(Math.max(h.y - 2, -h.x - 0.79) / 3.6, 0, 1);
    this.hum.gain.setTargetAtTime(0.045 + outdoors * 0.153, c.currentTime, 0.21);
    if (c.currentTime >= this.nextBird && outdoors > 0.48) {
      this.bird(outdoors);
      this.nextBird = c.currentTime + 5 + Math.random() * 9;
    }
    if (this.human !== Math.floor(h.distance / 0.569)) {
      this.human = Math.floor(h.distance / 0.569);
      if (h.speed > 0.13)
        this.step(183 + Math.random() * 51, 0.258, 0.157, this.human % 2 ? 0.22 : -0.22);
    }
    let k = Math.floor(d.phase * 4);
    if (d.show && d.speed > 0.19 && k !== this.paw) {
      const dist = d.dist(h.x, h.y);
      const side = ((d.x - h.x) * Math.cos(h.yaw) - (d.y - h.y) * Math.sin(h.yaw)) / (dist + 0.04);
      if (dist < 4.15)
        this.step(
          1700 + 530 * Math.random(),
          (0.077 * (d.lineOfSight ? 1 : 0.29)) / (1 + dist * dist),
          0.046,
          side,
        );
    }
    this.paw = k;
  }
}
