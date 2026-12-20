type Bus = GainNode;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: Bus;
  private musicBus!: Bus;
  private noiseBuf: AudioBuffer | null = null;
  private lastClick = 0;
  sfxVol = 0.5;
  private musicTimer: number | null = null;
  private nextTime = 0;
  private stepIdx = 0;
  private readonly bpm = 104;

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        const comp = this.ctx.createDynamicsCompressor();
        this.master.connect(comp).connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = this.sfxVol;
        this.sfxBus.connect(this.master);
        this.musicBus = this.ctx.createGain();
        this.musicBus.gain.value = 0.32;
        this.musicBus.connect(this.master);
        const len = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch {
        this.ctx = null;
        return null;
      }
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setSfxVolume(v: number) {
    this.sfxVol = v;
    if (this.ctx) this.sfxBus.gain.value = v;
  }

  /** Вызывать из пользовательского жеста, чтобы разблокировать звук. */
  unlock() {
    this.ensure();
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, delay = 0, endFreq?: number, bus?: Bus, at?: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = at ?? ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus ?? this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  private noise(dur: number, vol: number, freq: number, q = 1, type: BiquadFilterType = "bandpass", delay = 0, bus?: Bus, at?: number) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuf) return;
    const t = at ?? ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(bus ?? this.sfxBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private ok(): boolean {
    if (this.sfxVol <= 0.001) return false;
    return !!this.ensure();
  }

  click(crit = false, heat = 0) {
    const now = performance.now();
    if (now - this.lastClick < 35) return;
    this.lastClick = now;
    if (!this.ok()) return;
    const base = 180 + Math.random() * 50 + heat * 1.2;
    this.tone(base, 0.07, "square", 0.1, 0, base * 0.45);
    this.noise(0.05, 0.22, 2600 + Math.random() * 1500, 1.4);
    if (crit) {
      this.tone(880, 0.18, "triangle", 0.16, 0, 1760);
      this.noise(0.18, 0.2, 5000, 0.8, "highpass");
    }
  }
  buy() {
    if (!this.ok()) return;
    this.tone(392, 0.09, "triangle", 0.16);
    this.tone(587, 0.14, "triangle", 0.16, 0.07);
    this.noise(0.05, 0.12, 1800, 2);
  }
  upgrade() {
    if (!this.ok()) return;
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, "sine", 0.15, i * 0.07));
    this.tone(1046, 0.3, "triangle", 0.1, 0.22);
  }
  achievement() {
    if (!this.ok()) return;
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.28, "triangle", 0.15, i * 0.09));
  }
  golden() {
    if (!this.ok()) return;
    [1318, 1568, 1976, 2637].forEach((f, i) => this.tone(f, 0.25, "sine", 0.12, i * 0.05));
  }
  goldenSpawn() {
    if (!this.ok()) return;
    this.tone(1760, 0.2, "sine", 0.08);
    this.tone(2349, 0.3, "sine", 0.07, 0.1);
  }
  crateShake() {
    if (!this.ok()) return;
    this.noise(0.5, 0.25, 220, 0.7, "lowpass");
    this.tone(70, 0.4, "sawtooth", 0.14, 0, 40);
  }
  crateOpen(rarity: string) {
    if (!this.ok()) return;
    this.noise(0.3, 0.3, 1200, 0.6, "highpass");
    const notes = rarity === "legend" ? [523, 659, 784, 1046, 1318, 1568] : rarity === "epic" ? [523, 659, 784, 1046] : [523, 659, 784];
    notes.forEach((f, i) => this.tone(f, 0.4, "triangle", 0.16, 0.05 + i * 0.08));
  }
  levelUp() {
    if (!this.ok()) return;
    [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.22, "square", 0.08, i * 0.1));
    this.tone(1046, 0.5, "triangle", 0.12, 0.42);
  }
  error() {
    if (!this.ok()) return;
    this.tone(160, 0.14, "sawtooth", 0.1, 0, 110);
  }
  prestige() {
    if (!this.ok()) return;
    this.tone(110, 1.2, "sawtooth", 0.14, 0, 880);
    this.noise(1.0, 0.25, 800, 0.5, "highpass");
    [523, 784, 1046, 1568].forEach((f, i) => this.tone(f, 0.6, "triangle", 0.14, 0.9 + i * 0.1));
  }
  overdrive() {
    if (!this.ok()) return;
    this.tone(200, 0.6, "sawtooth", 0.13, 0, 1200);
    this.noise(0.5, 0.2, 3000, 0.8, "highpass");
  }
  claim() {
    if (!this.ok()) return;
    this.tone(659, 0.1, "triangle", 0.14);
    this.tone(880, 0.18, "triangle", 0.14, 0.08);
  }

  /* ───── музыка: процедурный индустриальный луп ───── */
  private stepDur() {
    return 60 / this.bpm / 4;
  }

  private playStep(i: number, t: number) {
    const bus = this.musicBus;
    const bar = Math.floor(i / 8) % 4;
    // Am – F – C – G
    const roots = [55, 43.65, 65.41, 49];
    const chords = [
      [220, 261.63, 329.63],
      [174.61, 220, 261.63],
      [261.63, 329.63, 392],
      [196, 246.94, 293.66],
    ];
    const root = roots[bar];
    // кик
    if (i % 4 === 0) {
      this.tone(130, 0.22, "sine", 0.5, 0, 42, bus, t);
    }
    // металлический лязг на слабую долю
    if (i % 8 === 4) {
      this.noise(0.16, 0.22, 1800, 1.2, "bandpass", 0, bus, t);
      this.tone(320, 0.1, "square", 0.05, 0, 140, bus, t);
    }
    // шипение
    if (i % 2 === 1) this.noise(0.04, 0.07, 7000, 0.7, "highpass", 0, bus, t);
    // бас
    if (i % 4 === 0 || i % 8 === 6) {
      this.tone(root, this.stepDur() * 3, "sawtooth", 0.16, 0, undefined, bus, t);
    }
    // арпеджио
    if (i % 2 === 0) {
      const c = chords[bar];
      const n = c[(i / 2) % 3] * (i % 16 >= 8 ? 2 : 1);
      this.tone(n, this.stepDur() * 1.6, "triangle", 0.045, 0, undefined, bus, t);
    }
    // конвейерный «клик»
    if (i % 16 === 14) this.noise(0.06, 0.12, 4200, 3, "bandpass", 0, bus, t);
  }

  private pump = () => {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.nextTime < ctx.currentTime + 0.3) {
      this.playStep(this.stepIdx, this.nextTime);
      this.nextTime += this.stepDur();
      this.stepIdx = (this.stepIdx + 1) % 32;
    }
  };

  startMusic() {
    const ctx = this.ensure();
    if (!ctx || this.musicTimer !== null) return;
    this.nextTime = ctx.currentTime + 0.08;
    this.stepIdx = 0;
    this.musicTimer = window.setInterval(this.pump, 70);
    this.pump();
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  get musicPlaying() {
    return this.musicTimer !== null;
  }
}

export const audio = new AudioEngine();
