// Studio-grade Web Audio API foley, spatial panner & ambient cinema drone engine.
// Zero external MP3 dependencies — 100% procedural, instant 0ms playback, clips-safe master bus.

export type AudioMood = "intro" | "editor" | "creator" | "dev" | "contact" | "matrix";

export interface AudioStateSnapshot {
  muted: boolean;
  volume: number;
  ambientEnabled: boolean;
  unlocked: boolean;
  mood: AudioMood;
}

const STORAGE_MUTED = "bhavan_sfx_muted";
const STORAGE_VOLUME = "bhavan_sfx_volume";
const STORAGE_AMBIENT = "bhavan_sfx_ambient";

const MOOD_CHORDS: Record<AudioMood, [number, number, number, number, number]> = {
  intro: [110.0, 164.81, 220.0, 261.63, 420], // Am ambient warmth + cutoff
  editor: [87.31, 130.81, 174.61, 220.0, 520], // Fmaj7 cinema crimson
  creator: [98.0, 146.83, 196.0, 246.94, 620], // Gmaj7 golden warmth
  dev: [130.81, 196.0, 246.94, 293.66, 760], // Cmaj9 airy prism cyan
  contact: [123.47, 185.0, 246.94, 293.66, 600], // Bm7 calm emerald dusk
  matrix: [82.41, 123.47, 164.81, 196.0, 680], // Em7 neon pulse
};

class PortfolioSFX {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;

  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientNoise: AudioBufferSourceNode | null = null;

  private muted = false;
  private volume = 0.8;
  private ambientEnabled = false;
  private unlocked = false;
  private mood: AudioMood = "intro";
  private hydrated = false;
  private lastHoverAt = 0;

  private listeners = new Set<(state: AudioStateSnapshot) => void>();

  private hydrate() {
    if (this.hydrated || typeof window === "undefined") return;
    this.hydrated = true;
    try {
      const m = window.localStorage.getItem(STORAGE_MUTED);
      const v = window.localStorage.getItem(STORAGE_VOLUME);
      const a = window.localStorage.getItem(STORAGE_AMBIENT);
      if (m === "true") this.muted = true;
      if (v !== null) {
        const parsed = Number.parseFloat(v);
        if (Number.isFinite(parsed)) this.volume = Math.max(0, Math.min(1, parsed));
      }
      if (a === "true") this.ambientEnabled = true;
    } catch {
      // Ignore storage access errors in private browsing
    }
  }

  private persist() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_MUTED, String(this.muted));
      window.localStorage.setItem(STORAGE_VOLUME, this.volume.toFixed(2));
      window.localStorage.setItem(STORAGE_AMBIENT, String(this.ambientEnabled));
    } catch {
      // Ignore storage write errors
    }
  }

  private emit() {
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  public subscribe(listener: (state: AudioStateSnapshot) => void): () => void {
    this.hydrate();
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): AudioStateSnapshot {
    this.hydrate();
    return {
      muted: this.muted,
      volume: this.volume,
      ambientEnabled: this.ambientEnabled,
      unlocked: this.unlocked,
      mood: this.mood,
    };
  }

  public isMuted(): boolean {
    this.hydrate();
    return this.muted;
  }

  public isAmbientEnabled(): boolean {
    this.hydrate();
    return this.ambientEnabled;
  }

  public getVolume(): number {
    this.hydrate();
    return this.volume;
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === "undefined") return null;
    this.hydrate();
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.006, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, ctx.currentTime);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;

      compressor.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      this.ctx = ctx;
      this.compressor = compressor;
      this.masterGain = masterGain;
      this.analyser = analyser;
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().then(() => {
        if (!this.unlocked && this.ctx?.state === "running") {
          this.unlocked = true;
          this.emit();
          if (this.ambientEnabled && !this.muted) {
            this.startAmbientInternal();
          }
        }
      }).catch(() => {});
    } else if (!this.unlocked && this.ctx.state === "running") {
      this.unlocked = true;
      this.emit();
      if (this.ambientEnabled && !this.muted) {
        this.startAmbientInternal();
      }
    }

    return this.ctx;
  }

  /** Returns AudioContext only when sound is enabled and ready. */
  private getCtx(): AudioContext | null {
    this.hydrate();
    if (this.muted || this.volume <= 0.001) return null;
    return this.ensureGraph();
  }

  /** Returns the destination node (with optional stereo panner). */
  private route(pan = 0): AudioNode | null {
    const ctx = this.ctx;
    const dest = this.compressor;
    if (!ctx || !dest) return null;
    if (typeof ctx.createStereoPanner === "function" && Math.abs(pan) > 0.01) {
      const p = ctx.createStereoPanner();
      p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), ctx.currentTime);
      p.connect(dest);
      return p;
    }
    return dest;
  }

  /** Populates live FFT frequency bins for the floating CinemaHUD EQ visualizer. */
  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || this.muted || !this.unlocked) {
      target.fill(0);
      return false;
    }
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  public unlock(): void {
    const ctx = this.ensureGraph();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume().then(() => {
        this.unlocked = true;
        if (this.ambientEnabled && !this.muted) {
          this.startAmbientInternal();
        }
        this.emit();
      }).catch(() => {});
    } else {
      this.unlocked = true;
      if (this.ambientEnabled && !this.muted) {
        this.startAmbientInternal();
      }
      this.emit();
    }
  }

  public setMuted(next: boolean): boolean {
    this.hydrate();
    this.muted = next;
    this.persist();
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(next ? 0 : this.volume, now, 0.03);
    }
    if (next) {
      this.stopAmbientInternal();
    } else {
      this.ensureGraph();
      if (this.ambientEnabled) this.startAmbientInternal();
      this.playToggleSwitch(true);
    }
    this.emit();
    return this.muted;
  }

  public toggleMute(): boolean {
    return this.setMuted(!this.muted);
  }

  public setVolume(next: number): number {
    this.hydrate();
    this.volume = Math.max(0, Math.min(1, next));
    if (this.volume > 0.01 && this.muted) {
      this.muted = false;
    }
    this.persist();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.025
      );
    }
    this.emit();
    return this.volume;
  }

  public setAmbient(next: boolean): boolean {
    this.hydrate();
    this.ambientEnabled = next;
    this.persist();
    if (next) {
      if (this.muted) {
        this.muted = false;
        if (this.masterGain && this.ctx) {
          this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
        }
      }
      this.ensureGraph();
      this.startAmbientInternal();
      this.playToggleSwitch(true);
    } else {
      this.stopAmbientInternal();
      if (!this.muted) this.playToggleSwitch(false);
    }
    this.emit();
    return this.ambientEnabled;
  }

  public toggleAmbient(): boolean {
    return this.setAmbient(!this.ambientEnabled);
  }

  public setMood(mood: AudioMood): void {
    this.hydrate();
    if (this.mood === mood) return;
    this.mood = mood;
    if (this.ctx && this.ambientOscs.length === 4 && this.ambientFilter) {
      const chord = MOOD_CHORDS[mood];
      const now = this.ctx.currentTime;
      this.ambientOscs.forEach((osc, i) => {
        osc.frequency.setTargetAtTime(chord[i], now, 0.45);
      });
      this.ambientFilter.frequency.setTargetAtTime(chord[4], now, 0.45);
    }
    this.emit();
  }

  private startAmbientInternal() {
    const ctx = this.ctx;
    const dest = this.compressor;
    if (!ctx || !dest || this.ambientGain) return;

    const chord = MOOD_CHORDS[this.mood];
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(chord[4], now);
    filter.Q.setValueAtTime(0.85, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.055, now + 1.4);

    filter.connect(g);
    g.connect(dest);

    const oscs: OscillatorNode[] = [];
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = i === 0 ? "sine" : i === 3 ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(chord[i], now);
      osc.detune.setValueAtTime((i - 1.5) * 6.5, now);
      oscGain.gain.setValueAtTime(i === 0 ? 0.52 : i === 3 ? 0.14 : 0.08, now);
      osc.connect(oscGain).connect(filter);
      osc.start(now);
      oscs.push(osc);
    }

    // Subtle filtered pink-ish room air
    const len = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.25;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    noise.connect(ng).connect(filter);
    noise.start(now);

    this.ambientGain = g;
    this.ambientFilter = filter;
    this.ambientOscs = oscs;
    this.ambientNoise = noise;
  }

  private stopAmbientInternal() {
    if (!this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const g = this.ambientGain;
    const oscs = this.ambientOscs;
    const noise = this.ambientNoise;

    this.ambientGain = null;
    this.ambientFilter = null;
    this.ambientOscs = [];
    this.ambientNoise = null;

    try {
      g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0.0001, now, 0.2);
      window.setTimeout(() => {
        oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {}
        });
        try {
          noise?.stop();
          noise?.disconnect();
          g.disconnect();
        } catch {}
      }, 900);
    } catch {}
  }

  /** Tiny airy noise helper for swooshes, rips, and shutter snaps. */
  private noiseBurst(
    start: number,
    dur: number,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
    type: BiquadFilterType = "bandpass",
    pan = 0
  ) {
    const ctx = this.ctx;
    const out = this.route(pan);
    if (!ctx || !out) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.setValueAtTime(Math.max(60, freqStart), start);
    filt.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), start + dur);
    filt.Q.setValueAtTime(q, start);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0008, start);
    g.gain.exponentialRampToValueAtTime(peakGain, start + Math.min(0.025, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);

    src.connect(filt).connect(g).connect(out);
    src.start(start);
    src.stop(start + dur + 0.025);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    start: number,
    dur: number,
    peakGain: number,
    type: OscillatorType = "sine",
    pan = 0
  ) {
    const ctx = this.ctx;
    const out = this.route(pan);
    if (!ctx || !out) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freqStart), start);
    if (Math.abs(freqEnd - freqStart) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), start + dur);
    }
    g.gain.setValueAtTime(0.0008, start);
    g.gain.exponentialRampToValueAtTime(peakGain, start + Math.min(0.018, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(g).connect(out);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  /** Warm cinematic boot chime fired when audio unlocks on first button tap. */
  public playBootChime() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.36, 360, 1900, 1.0, 0.032, "bandpass");
    [220, 329.63, 440, 523.25, 659.25].forEach((f, i) => {
      this.playTone(f, f * 1.005, now + i * 0.05, 0.72, 0.026, "sine", (i - 2) * 0.2);
    });
  }

  /** Subtle mechanical toggle switch click. */
  public playToggleSwitch(on: boolean) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(on ? 520 : 620, on ? 920 : 360, now, 0.07, 0.045, "triangle");
    this.noiseBurst(now, 0.018, on ? 2200 : 1400, 900, 2.0, 0.025, "highpass");
  }

  /** Soft pixel spark pop whenever the custom pixelated cursor clicks (stereo-panned!). */
  public playCursorClickSpark(pan = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(960 + Math.random() * 180, 410, now, 0.05, 0.026, "triangle", pan);
    this.noiseBurst(now, 0.014, 3400, 1800, 2.2, 0.012, "highpass", pan);
  }

  /** Soft glassy micro-tick on hover over focal cards & interactive controls. */
  public playHover(freq = 860, pan = 0) {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 38) return;
    this.lastHoverAt = nowMs;
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const jitter = freq * (0.97 + Math.random() * 0.06);
    this.playTone(jitter, jitter * 1.18, now, 0.055, 0.024, "sine", pan);
  }

  /** Gentle double heartbeat pulse on envelope heart seal interaction. */
  public playEnvelopePulse() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(110, 48, now, 0.16, 0.11, "sine");
    this.playTone(92, 42, now + 0.14, 0.22, 0.085, "sine");
    this.playTone(587.33, 880, now + 0.02, 0.28, 0.018, "sine");
  }

  /** Rising ember-vortex whoosh when scrolling through the ASCII particle swirl. */
  public playVortexWhoosh() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.78, 220, 2500, 1.15, 0.072, "bandpass");
    this.playTone(125, 390, now, 0.72, 0.036, "sine");
    this.playTone(250, 520, now + 0.08, 0.62, 0.016, "triangle");
  }

  /** Lush ethereal Fmaj9 bloom chord as the 3D ASCII Rose locks into place. */
  public playRoseBloom() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playTone(freq, freq, now + i * 0.05, 1.05, 0.022, "sine", (i - 2.5) * 0.2);
    });
  }

  /** Ethereal curtain dissolve whoosh + warm rose chime entering the Battle Card. */
  public playCurtainReveal() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.64, 340, 2100, 0.9, 0.056, "bandpass");
    [293.66, 440.0, 587.33, 880.0].forEach((f, i) => {
      this.playTone(f, f, now + i * 0.045, 0.85, 0.028, "sine", (i - 1.5) * 0.25);
    });
  }

  /** Rich crystalline whoosh + sub-bass bloom when clicking the Battle Card open. */
  public playCardOpen() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(125, 260, now, 0.14, 0.15, "sine");
    this.playTone(125, 64, now + 0.12, 0.62, 0.13, "sine");
    this.noiseBurst(now, 0.42, 560, 3200, 1.2, 0.068, "bandpass");
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      this.playTone(freq, freq, now + i * 0.036, 0.68, 0.026, "triangle", (i - 2) * 0.24);
    });
  }

  /** Smooth reverse inward swoosh when folding the opened portrait back into the Battle Card. */
  public playCardFold() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.3, 2400, 440, 1.1, 0.05, "bandpass");
    this.playTone(620, 210, now, 0.26, 0.046, "triangle");
  }

  /** Distinct sonic signature for each Hero discipline card (01 Editor, 02 Creator, 03 Dev). */
  public playModeSwitch(idx: number) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (idx === 0) {
      this.noiseBurst(now, 0.038, 1800, 880, 2.0, 0.055, "highpass", -0.35);
      this.playTone(230, 164.81, now, 0.16, 0.058, "triangle", -0.2);
    } else if (idx === 1) {
      this.noiseBurst(now, 0.03, 2800, 1200, 1.8, 0.065, "highpass", 0);
      this.playTone(659.25, 880, now + 0.02, 0.2, 0.044, "sine", 0);
    } else {
      [587.33, 880, 1174.66].forEach((freq, i) => {
        this.playTone(freq, freq, now + i * 0.04, 0.16, 0.032, "sine", 0.35);
      });
    }
  }

  /** Harmonic ping when switching WebGL shader presets. */
  public playPresetPing(idx: number) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const base = scale[idx % scale.length];
    const now = ctx.currentTime;
    this.playTone(base, base * 1.004, now, 0.28, 0.042, "sine");
    this.playTone(base * 1.5, base * 1.5, now + 0.03, 0.34, 0.02, "triangle");
  }

  /** Multi-layer paper-fiber rip + warm sub impact when the perforated QR stamp tears apart. */
  public playPaperTear() {
    const ctx = this.getCtx();
    const out = this.route(0);
    if (!ctx || !out) return;
    const now = ctx.currentTime;
    const duration = 0.52;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i++) {
      const t = i / sampleCount;
      const flutter = Math.sin(t * Math.PI * 32) > -0.15 ? 1 : 0.28;
      data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * flutter;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(3900, now + duration * 0.72);
    filter.Q.setValueAtTime(1.3, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    noise.connect(filter).connect(gain).connect(out);
    noise.start(now);
    noise.stop(now + duration + 0.02);

    this.playTone(150, 44, now + 0.04, 0.42, 0.12, "sine");
  }

  /** Crisp scrub-synced paper fiber crunch fired dynamically while scrolling the tear seam. */
  public playTearBurst(progress = 0.5) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 0.55;
    this.noiseBurst(
      now,
      0.08 + Math.random() * 0.04,
      1250 + progress * 2500,
      900 + progress * 2200,
      1.6,
      0.13,
      "bandpass",
      pan
    );
  }

  /** Clean crisp snap + deep settle as the two torn stamp halves lock onto the outer edges. */
  public playStampSnap() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.09, 2500, 620, 1.4, 0.08, "bandpass");
    this.playTone(185, 56, now, 0.2, 0.09, "sine");
  }

  /** Soft glowing harmonic chord when the 3D Reel Deck emerges cleanly. */
  public playDeckReveal() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 587.33, 783.99, 987.77].forEach((freq, i) => {
      this.playTone(freq, freq, now + i * 0.055, 0.65, 0.026, "sine", (i - 1.5) * 0.25);
    });
  }

  /** Silky film-sprocket shutter flick + directional stereo swoosh on carousel transitions. */
  public playCarouselSlide(dir: "next" | "prev" = "next") {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pan = dir === "next" ? 0.38 : -0.38;
    this.noiseBurst(now, 0.034, 2200, 900, 1.5, 0.05, "highpass", pan);
    this.playTone(dir === "next" ? 310 : 440, dir === "next" ? 620 : 280, now, 0.11, 0.05, "triangle", pan);
  }

  /** Authentic tactile DSLR camera shutter snap on opening a Reel Breakdown. */
  public playShutterSnap() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.022, 3200, 1400, 1.8, 0.075, "highpass");
    this.noiseBurst(now + 0.052, 0.032, 2600, 900, 1.4, 0.055, "bandpass");
    this.playTone(180, 90, now, 0.045, 0.06, "triangle");
  }

  /** Soft glass chime for opening / closing modals & lightboxes. */
  public playModal(open: boolean) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = open ? [392, 587.33, 783.99] : [523.25, 311.13];
    freqs.forEach((f, i) => {
      this.playTone(f, f, now + i * 0.028, 0.25, 0.04, "sine", (i - 1) * 0.2);
    });
  }

  /** Sleek sci-fi open chime for Command Palette (Ctrl+K). */
  public playPaletteOpen() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.14, 900, 3200, 1.2, 0.032, "bandpass");
    this.playTone(440, 659.25, now, 0.12, 0.035, "sine");
    this.playTone(880, 1174.66, now + 0.035, 0.18, 0.02, "triangle");
  }

  /** Smooth chapter jump warp swoosh. */
  public playWarpTransition() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(now, 0.34, 420, 2100, 1.1, 0.048, "bandpass");
    this.playTone(210, 480, now, 0.26, 0.03, "sine");
  }

  /** Soft authentic mechanical keyboard tick synced to typing animation & inputs. */
  public playKeyTick() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitch = 1450 + Math.random() * 520;
    this.noiseBurst(now, 0.016, pitch, pitch * 0.55, 2.2, 0.022, "bandpass");
    this.playTone(320 + Math.random() * 90, 140, now, 0.024, 0.018, "triangle");
  }

  /** Crisp confirm blip when running an interactive terminal command. */
  public playTerminalEnter() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(523.25, 783.99, now, 0.09, 0.04, "triangle");
    this.playTone(1046.5, 1046.5, now + 0.045, 0.12, 0.022, "sine");
  }

  /** Dramatic cinematic bass drop + shimmering cyan chord for the manifesto quote reveal. */
  public playManifestoImpact() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(130, 42, now, 0.74, 0.14, "sine");
    [261.63, 392.0, 493.88, 659.25].forEach((freq, i) => {
      this.playTone(freq, freq, now + i * 0.045, 1.08, 0.028, "sine", (i - 1.5) * 0.28);
    });
  }

  /** Cute bright double chirp when hovering/poking the tiny anime coding mascot. */
  public playMascotChirp() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(784, 1046.5, now, 0.085, 0.036, "sine");
    this.playTone(987.77, 1318.5, now + 0.085, 0.1, 0.034, "sine");
  }

  /** Crisp tiny tactile pop when copying email or phone number. */
  public playCopyTick() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(740, 1180, now, 0.08, 0.038, "sine");
    this.playTone(1480, 1480, now + 0.03, 0.08, 0.015, "triangle");
  }

  /** Subtle muted double-thud when a form field validation fails. */
  public playErrorBuzz() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playTone(185, 150, now, 0.1, 0.06, "sawtooth");
    this.playTone(145, 120, now + 0.11, 0.12, 0.05, "sawtooth");
  }

  /** Warm celebratory chord when the "Know Me More" form submits cleanly. */
  public playSuccessChime() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
      this.playTone(freq, freq, now + i * 0.058, 0.68, 0.034, "triangle", (i - 2) * 0.2);
    });
  }

  /** Sparkly rising arpeggio for terminal party / confetti burst. */
  public playCelebrationBurst() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this.playTone(f, f * 1.01, now + i * 0.042, 0.42, 0.03, "sine", (i - 3) * 0.25);
    });
  }
}

export const portfolioSfx = new PortfolioSFX();
