/**
 * Soothing procedural Web Audio dark-ambient soundtrack + tactile chimes:
 * - Warm D-minor9 / Bb-maj7 / G-minor9 / A-sus4 slow breathing pad progression
 * - Soft filtered midnight rain / breeze bed
 * - Gentle sparse felt-piano / music-box notes with echo feedback
 * - Auto-unlocks smoothly on first user gesture unless user explicitly muted
 */
class NocturnalAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private enabled = false;
  private userMuted = false;
  private melodyTimer: number | null = null;
  private chordStep = 0;

  // Lush soothing progressions in Hz (D minor nocturnal palette)
  private readonly chords: number[][] = [
    [146.83, 220.0, 261.63, 329.63], // Dm9
    [116.54, 174.61, 220.0, 293.66], // Bbmaj7
    [196.0, 233.08, 293.66, 349.23], // Gm7
    [110.0, 164.81, 220.0, 293.66], // Asus4
  ];

  private readonly bellScale = [293.66, 349.23, 440.0, 523.25, 587.33, 659.25];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      // Gentle ambient delay bus for notes
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.42;
      const fb = ctx.createGain();
      fb.gain.value = 0.34;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1100;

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
    // Soft pink-ish filtered rain noise
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2) * 0.18;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;

    const gain = ctx.createGain();
    gain.gain.value = 0.22;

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

      // Play warm breathing pad chord
      const chord = this.chords[this.chordStep % this.chords.length];
      this.chordStep += 1;

      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = (idx % 2 === 0 ? 1 : -1) * 4;

        filter.type = 'lowpass';
        filter.frequency.value = 580;

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.075 : 0.028, now + 2.2);
        g.gain.linearRampToValueAtTime(0.0001, now + 6.4);

        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain!);

        osc.start(now);
        osc.stop(now + 6.5);
      });

      // Sparse delicate felt-piano notes over the chord
      const noteOffsets = [0.6, 2.3, 4.1];
      noteOffsets.forEach((offset) => {
        if (Math.random() < 0.78) {
          this.playSoftNote(
            this.bellScale[Math.floor(Math.random() * this.bellScale.length)],
            now + offset,
          );
        }
      });
    };

    triggerBar();
    this.melodyTimer = window.setInterval(triggerBar, 5800);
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
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(0.045, startTime + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.6);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    g.connect(this.delayNode);

    osc.start(startTime);
    osc.stop(startTime + 2.7);
  }

  /**
   * Called on first user click/keydown so background music softly starts
   * without violating browser autoplay restrictions.
   */
  unlockOnFirstGesture(): boolean {
    if (this.userMuted || this.enabled) return this.enabled;
    return this.start();
  }

  start(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.enabled = true;
    this.userMuted = false;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.62, now, 0.8);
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
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.35);
    }
    return false;
  }

  toggle(): boolean {
    return this.enabled ? this.stop() : this.start();
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  playChime(kind: 'like' | 'flip') {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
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
    g.gain.linearRampToValueAtTime(0.06, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }
}

export const nocturnalAudio = new NocturnalAudioEngine();
