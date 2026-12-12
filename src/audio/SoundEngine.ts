import { UniverseId } from '../types/experience';

type AudioMode = 'opening' | 'rithi' | 'krithi' | 'slideshow';

class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private mode: AudioMode = 'opening';
  private muted = false;
  private volume = 0.55;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.ambientTimer === null) {
      this.startAmbientLoop();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.12);
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
    }
  }

  public setMode(mode: AudioMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    attack = 0.08,
    detune = 0,
  ): void {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime(detune, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(modeFilterCutoff(this.mode), now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private startAmbientLoop(): void {
    if (this.ambientTimer !== null) return;
    this.ambientTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;

      if (this.mode === 'opening') {
        // Deep celestial shimmer (C#m9 / E major atmospheric)
        const scale = [220, 277.18, 329.63, 415.3, 493.88, 659.25];
        const note = scale[this.step % scale.length];
        this.playTone(note, 3.2, 'sine', 0.045, 0.45);
        if (this.step % 4 === 0) {
          this.playTone(110, 4.5, 'triangle', 0.035, 1.0);
        }
      } else if (this.mode === 'rithi') {
        // Warm, golden magical harp/celesta identity (Fmaj9 / Dmaj warmth)
        const rithiNotes = [261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 587.33, 440.0];
        const note = rithiNotes[this.step % rithiNotes.length];
        this.playTone(note, 2.4, 'sine', 0.055, 0.04, 4);
        this.playTone(note * 0.5, 2.8, 'triangle', 0.025, 0.35);
        if (this.step % 4 === 0) {
          this.playTone(174.61, 4.2, 'sine', 0.04, 0.9);
        }
      } else if (this.mode === 'krithi') {
        // Peaceful enchanted moonlit water-bell & flute pad (Em9 / Cmaj7)
        const krithiNotes = [246.94, 293.66, 369.99, 493.88, 587.33, 440.0, 392.0, 329.63];
        const note = krithiNotes[this.step % krithiNotes.length];
        this.playTone(note, 3.0, 'sine', 0.048, 0.22, -3);
        if (this.step % 3 === 0) {
          this.playTone(164.81, 4.6, 'sine', 0.038, 1.1);
        }
      } else if (this.mode === 'slideshow') {
        // Warm nostalgic piano/pad progression
        const chords = [
          [261.63, 329.63, 392.0, 493.88],
          [220.0, 261.63, 329.63, 392.0],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0],
        ];
        const chord = chords[Math.floor(this.step / 2) % chords.length];
        const note = chord[this.step % chord.length];
        this.playTone(note, 3.2, 'triangle', 0.042, 0.18);
        if (this.step % 2 === 0) {
          this.playTone(chord[0] * 0.5, 4.0, 'sine', 0.04, 0.7);
        }
      }
      this.step++;
    }, 1150);
  }

  public playPortalEnter(universe: UniverseId): void {
    this.unlock();
    const notes =
      universe === 'rithi'
        ? [392.0, 493.88, 587.33, 783.99]
        : [329.63, 440.0, 523.25, 659.25];
    notes.forEach((f, idx) => {
      window.setTimeout(() => this.playTone(f, 1.1, 'sine', 0.075, 0.02), idx * 95);
    });
  }

  public playInteract(universe: UniverseId): void {
    this.unlock();
    const base = universe === 'rithi' ? 523.25 : 493.88;
    this.playTone(base, 0.65, 'sine', 0.07, 0.015);
    window.setTimeout(() => this.playTone(base * 1.5, 0.8, 'triangle', 0.055, 0.02), 80);
  }

  public playTreasureOrBook(): void {
    this.unlock();
    [349.23, 440.0, 523.25, 698.46, 880.0].forEach((f, i) => {
      window.setTimeout(() => this.playTone(f, 1.2, 'sine', 0.07, 0.03), i * 110);
    });
  }

  public playCelebration(): void {
    this.unlock();
    [261.63, 329.63, 392.0, 523.25, 659.25, 783.99].forEach((f, i) => {
      window.setTimeout(() => this.playTone(f, 1.5, 'triangle', 0.075, 0.02), i * 100);
    });
  }
}

function modeFilterCutoff(mode: AudioMode): number {
  switch (mode) {
    case 'rithi':
      return 2400;
    case 'krithi':
      return 1900;
    case 'slideshow':
      return 1700;
    default:
      return 2100;
  }
}

export const soundEngine = new ProceduralSoundEngine();
