/**
 * Soothing procedural Web Audio dark-ambient soundtrack + tactile chimes:
 * - Warm breathing D-minor ambient pad chords in audible mid-warm register
 * - Soft filtered midnight rain bed
 * - Gentle felt-piano / music-box arpeggio notes with echo delay
 * - Protected by a DynamicsCompressor so levels stay lush and never clip
 * - Awaits ctx.resume() cleanly on user gesture
 */
class NocturnalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private enabled = false;
  private userMuted = false;
  private melodyTimer: number | null = null;
  private chordStep = 0;
  private noteStep = 0;

  // Warm mid-range voicings audible on both headphones and laptop/phone speakers
  private readonly chords: number[][] = [
    [146.83, 220.0, 261.63, 329.63, 440.0], // Dm9
    [174.61, 220.0, 293.66, 349.23, 440.0], // F6 / Dm7
    [196.0, 233.08, 293.66, 349.23, 466.16], // Gm7
    [164.81, 220.0, 261.63, 329.63, 392.0], // Am7
  ];

  // Expressive D-minor melodic motif notes
  private readonly melodyNotes = [
    440.0, // A4
    523.25, // C5
    587.33, // D5
    659.25, // E5
    587.33, // D5
    523.25, // C5
    440.0, // A4
    349.23, // F4
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 4;
      compressor.connect(ctx.destination);

      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(compressor);

      // Warm echo delay bus for melodic notes
      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.42;
      const fb = ctx.createGain();
      fb.gain.value = 0.42;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1600;

      delay.connect(delayFilter);
      delayFilter.connect(fb);
      fb.connect(delay);
      delayFilter.connect(master);

      this.ctx = ctx;
      this.masterGain = master;
      this.delayNode = delay;

      this.setupRainBed(ctx, master);
    }
    return this.ctx;
  }

  private setupRainBed(ctx: AudioContext, dest: AudioNode) {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.032;
      b1 = 0.985 * b1 + white * 0.038;
      b2 = 0.95 * b2 + white * 0.052;
      data[i] = (b0 + b1 + b2) * 0.28;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 880;

    const gain = ctx.createGain();
    gain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start();
  }

  private scheduleMusicLoop() {
    if (this.melodyTimer !== null || typeof window === 'undefined') return;

    const triggerBar = () => {
      if (!this.enabled || !this.ctx || !this.masterGain) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;

      const chord = this.chords[this.chordStep % this.chords.length];
      this.chordStep += 1;

      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = (idx % 2 === 0 ? 1 : -1) * 5;

        filter.type = 'lowpass';
        filter.frequency.value = 920;

        const peak = idx === 0 ? 0.16 : idx < 3 ? 0.11 : 0.075;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.85);
        g.gain.linearRampToValueAtTime(peak * 0.65, now + 3.8);
        g.gain.linearRampToValueAtTime(0.0001, now + 5.8);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain!);

        osc.start(now);
        osc.stop(now + 5.9);
      });

      // Gentle sparse felt-piano notes over the chord
      const offsets = [0.15, 1.85, 3.6];
      offsets.forEach((offset) => {
        const noteFreq =
          this.melodyNotes[this.noteStep % this.melodyNotes.length];
        this.noteStep += 1;
        this.playSoftNote(noteFreq, now + offset);
      });
    };

    triggerBar();
    this.melodyTimer = window.setInterval(triggerBar, 5200);
  }

  private stopMusicLoop() {
    if (this.melodyTimer !== null) {
      window.clearInterval(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  private playSoftNote(freq: number, startTime: number) {
    if (!this.ctx || !this.masterGain || !this.delayNode) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.14;

    filter.type = 'lowpass';
    filter.frequency.value = 1800;

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(0.14, startTime + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.8);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    g.connect(this.delayNode);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + 2.9);
    overtone.stop(startTime + 2.9);
  }

  async unlockOnFirstGesture(): Promise<boolean> {
    if (this.userMuted || this.enabled) return this.enabled;
    return this.start();
  }

  async start(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    if (ctx.state !== 'running') {
      return false;
    }

    this.enabled = true;
    this.userMuted = false;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.85, now, 0.25);
    this.scheduleMusicLoop();
    return true;
  }

  stop(): boolean {
    this.enabled = false;
    this.userMuted = true;
    this.stopMusicLoop();
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
    return false;
  }

  async toggle(): Promise<boolean> {
    if (this.enabled) {
      return this.stop();
    }
    return this.start();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  playChime(kind: 'like' | 'flip') {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(kind === 'like' ? 587.33 : 440, now);
    if (kind === 'like') {
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
    } else {
      osc.frequency.exponentialRampToValueAtTime(329.63, now + 0.18);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }
}

export const nocturnalAudio = new NocturnalAudioEngine();
