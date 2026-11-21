const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

const SONGS = {
  title: { tempo: 118, root: 36, prog: [[0, 0], [7, 0], [9, 1], [5, 0]], lead: [0, 1, 2, 3, 2, 1, null, 2, 0, 1, 2, 4, 2, 1, 0, null] },
  vestina: { tempo: 128, root: 38, prog: [[0, 0], [5, 0], [7, 0], [5, 0]], lead: [0, null, 2, 1, 3, null, 2, 1, 0, 2, 4, null, 3, 2, 1, null] },
  corso: { tempo: 142, root: 33, prog: [[0, 1], [8, 0], [3, 0], [10, 0]], lead: [0, 2, 4, 2, 1, 3, 5, 3, 0, 2, 4, 2, 5, 4, 3, 1] },
  lungomare: { tempo: 152, root: 40, prog: [[0, 0], [9, 1], [5, 0], [7, 0]], lead: [4, 2, 0, 2, 5, 3, 1, 3, 4, 2, 0, 1, 2, 3, 4, 5] },
};
const BASS = [0, null, 12, 0, null, 0, 12, null, 0, null, 12, 0, null, 7, 12, null];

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
      select: () => this.tone(660, t, 0.08, "square", 0.15, this.fx, 990),
      win: () => [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => this.tone(midi(m), t + i * 0.11, 0.2, "square", 0.18)),
      lose: () => [67, 63, 60, 55].forEach((m, i) => this.tone(midi(m), t + i * 0.18, 0.3, "triangle", 0.3)),
    };
    S[name] && S[name]();
  }
  startMusic(name) {
    this.stopMusic();
    if (!this.ensure()) return;
    this.song = SONGS[name];
    this.step = 0;
    this.next = this.ctx.currentTime + 0.08;
    this.timer = setInterval(() => this.schedule(), 25);
  }
  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
  schedule() {
    const spb = 60 / this.song.tempo / 4;
    while (this.next < this.ctx.currentTime + 0.12) {
      this.playStep(this.step, this.next, spb);
      this.next += spb;
      this.step++;
    }
  }
  playStep(s, t, spb) {
    const song = this.song, i = s % 16;
    const [off, minor] = song.prog[Math.floor(s / 16) % song.prog.length];
    const root = song.root + off;
    const m = this.music;
    if (i % 4 === 0) this.tone(160, t, 0.12, "sine", 0.6, m, 40);
    if (i % 4 === 2) this.noise(t, 0.03, 0.12, 9000, m, "highpass");
    if (i === 4 || i === 12) this.noise(t, 0.1, 0.25, 1800, m, "bandpass");
    const b = BASS[i];
    if (b !== null) this.tone(midi(root + 12 + b), t, spb * 0.9, "triangle", 0.4, m);
    const p = song.lead[i];
    if (p !== null && p !== undefined) {
      const arp = minor ? [0, 3, 7, 12] : [0, 4, 7, 12];
      this.tone(midi(root + 36 + arp[p % 4] + (p >= 4 ? 12 : 0)), t, spb * 0.8, "square", 0.07, m);
    }
  }
}

export const audio = new ChipAudio();
