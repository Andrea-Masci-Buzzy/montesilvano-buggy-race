const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

const TRACKS = {
  menu: "https://customer-assets-lqy194kg.emergentagent.net/job_stroller-prix--4i2kw22b/artifacts/f1c8df968351369f_asphalt_teeth.mp3",
  race: "https://customer-assets-lqy194kg.emergentagent.net/job_stroller-prix--4i2kw22b/artifacts/8f62f7c1411bbb30_Redline_Torque.mp3",
};

class ChipAudio {
  constructor() {
    this.ctx = null;
    this.muted = typeof localStorage !== "undefined" && localStorage.getItem("mbp_muted") === "1";
    this.timer = null;
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const c = (this.ctx = new AC());
      this.master = c.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(c.destination);
      this.music = c.createGain();
      this.music.gain.value = 0.32;
      this.music.connect(this.master);
      this.fx = c.createGain();
      this.fx.gain.value = 0.7;
      this.fx.connect(this.master);
      this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return true;
  }
  setMuted(m) {
    this.muted = m;
    localStorage.setItem("mbp_muted", m ? "1" : "0");
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
    if (this.tracks) Object.values(this.tracks).forEach((t) => (t.muted = m));
  }
  tone(f, t, dur, type = "square", vol = 0.2, dest = this.fx, slide = null) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  noise(t, dur, vol, freq = 1000, dest = this.fx, type = "lowpass") {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf;
    f.type = type;
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(dest);
    s.start(t);
    s.stop(t + dur + 0.02);
  }
  play(name) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const S = {
      hop: () => this.tone(220, t, 0.14, "triangle", 0.4, this.fx, 600),
      land: () => this.noise(t, 0.08, 0.25, 400),
      bump: () => { this.tone(140, t, 0.12, "square", 0.2, this.fx, 70); this.noise(t, 0.08, 0.2, 700); },
      crash: () => { this.noise(t, 0.4, 0.6, 900); this.tone(220, t, 0.35, "sawtooth", 0.25, this.fx, 40); },
      smash: () => { this.noise(t, 0.2, 0.4, 2500, this.fx, "bandpass"); this.tone(880, t, 0.15, "square", 0.12, this.fx, 220); },
      power: () => [72, 76, 79, 84].forEach((m, i) => this.tone(midi(m), t + i * 0.06, 0.12, "square", 0.15)),
      time: () => [79, 84, 88].forEach((m, i) => this.tone(midi(m), t + i * 0.05, 0.1, "triangle", 0.3)),
      boost: () => { this.noise(t, 0.5, 0.3, 3000, this.fx, "bandpass"); this.tone(180, t, 0.45, "sawtooth", 0.12, this.fx, 900); },
      beep: () => this.tone(880, t, 0.15, "square", 0.2),
      go: () => this.tone(1760, t, 0.4, "square", 0.22),
      tick: () => this.tone(1300, t, 0.04, "square", 0.08),
      ramp: () => this.tone(300, t, 0.35, "square", 0.2, this.fx, 1200),
      bark: () => { this.tone(500, t, 0.08, "sawtooth", 0.15, this.fx, 300); this.tone(520, t + 0.13, 0.08, "sawtooth", 0.15, this.fx, 300); },
      intro: () => {
        [0.5, 0.7, 0.9].forEach((d, i) => {
          this.noise(t + d, 0.1, 0.35, 500);
          this.tone(150 + i * 40, t + d, 0.18, "square", 0.22, this.fx, 60);
          this.tone(300 + i * 80, t + d + 0.08, 0.16, "triangle", 0.25, this.fx, 700 + i * 150);
        });
        [72, 76, 79, 84, 88].forEach((m, i) => this.tone(midi(m), t + 1.15 + i * 0.07, 0.22, "square", 0.14));
      },
      select: () => this.tone(660, t, 0.08, "square", 0.15, this.fx, 990),
      win: () => [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => this.tone(midi(m), t + i * 0.11, 0.2, "square", 0.18)),
      lose: () => [67, 63, 60, 55].forEach((m, i) => this.tone(midi(m), t + i * 0.18, 0.3, "triangle", 0.3)),
    };
    S[name] && S[name]();
  }
  track(name) {
    const key = name === "title" ? "menu" : "race";
    if (!this.tracks) this.tracks = {};
    if (!this.tracks[key]) {
      const el = new Audio(TRACKS[key]);
      el.loop = true;
      el.preload = "auto";
      el._base = el.volume = key === "menu" ? 0.55 : 0.5;
      el.muted = this.muted;
      el.addEventListener("error", () => {});
      el.addEventListener("playing", () => (el._blocked = false));
      this.tracks[key] = el;
    }
    return this.tracks[key];
  }
  startMusic(name) {
    const el = this.track(name);
    for (const t of Object.values(this.tracks)) if (t !== el) this.halt(t);
    if (el._fade) { clearInterval(el._fade); el._fade = null; el.volume = el._base; }
    this.current = el;
    if (!el.paused && !el._blocked) return;
    if (name !== "title") el.currentTime = 0;
    this.tryPlay(el);
  }
  tryPlay(el) {
    const pr = el.play();
    if (pr && pr.catch) pr.catch(() => { if (this.current === el) el._blocked = true; });
  }
  unlock() {
    const el = this.current;
    if (el && (el.paused || el._blocked) && !el._fade) this.tryPlay(el);
  }
  halt(el, fade = el === this.tracks?.menu) {
    if (el.paused) { if (!el._fade) el.currentTime = 0; return; }
    if (el._fade) return;
    const done = () => { clearInterval(el._fade); el._fade = null; el.pause(); el.currentTime = 0; el.volume = el._base; };
    if (!fade) { done(); return; }
    const t0 = performance.now();
    el._fade = setInterval(() => {
      const k = (performance.now() - t0) / 250;
      if (k >= 1) done();
      else el.volume = el._base * (1 - k);
    }, 30);
  }
  stopMusic(fade) {
    if (this.tracks) Object.values(this.tracks).forEach((t) => { t._blocked = false; fade ? this.halt(t, true) : this.halt(t); });
    this.current = null;
  }
  pauseMusic() {
    if (this.current) this.current.pause();
  }
  resumeMusic() {
    if (this.current && this.current.paused) { const pr = this.current.play(); if (pr && pr.catch) pr.catch(() => {}); }
  }
  isPlaying(name) {
    const el = this.tracks && this.tracks[name === "title" ? "menu" : "race"];
    return !!el && !el.paused && !el._fade && !el._blocked;
  }
}

export const audio = new ChipAudio();
if (typeof window !== "undefined") {
  window.__mbpAudio = audio;
  const unlock = () => { audio.ensure(); audio.unlock(); };
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
}
