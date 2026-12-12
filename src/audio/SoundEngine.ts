import { UniverseId } from '../types/experience';

type AudioMode = 'opening' | 'rithi' | 'krithi' | 'slideshow';

class ProceduralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private mode: AudioMode = 'opening';
  private muted = false;
  private volume = 0.65;
  private step = 0;

  // Custom HTML5 Audio track for Level 7 (separate per person via Admin Portal)
  private customAudio: HTMLAudioElement | null = null;
  private activeSongUrl = '';
  private songStartSec = 0;
  private songEndSec = 0;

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
    if (this.customAudio && this.customAudio.paused && !this.muted && this.mode === 'slideshow') {
      void this.customAudio.play().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.12);
    }
    if (this.customAudio) {
      this.customAudio.muted = muted;
      this.customAudio.volume = muted ? 0 : this.volume;
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.1);
    }
    if (this.customAudio && !this.muted) {
      this.customAudio.volume = this.volume;
    }
  }

  public setMode(mode: AudioMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
    if (mode !== 'slideshow') {
      this.stopCustomSong();
    }
  }

  /**
   * Plays the custom song uploaded in the Admin Portal for Level 07.
   * Respects trim range (startSec -> endSec) and fades smoothly.
   */
  public playCustomSong(url: string, startSec = 0, endSec = 0): boolean {
    if (!url || !url.trim()) {
      this.stopCustomSong();
      return false;
    }

    const cleanUrl = url.trim();
    if (this.customAudio && this.activeSongUrl === cleanUrl) {
      this.customAudio.muted = this.muted;
      this.customAudio.volume = this.muted ? 0 : this.volume;
      if (this.customAudio.paused) {
        void this.customAudio.play().catch(() => {});
      }
      return true;
    }

    this.stopCustomSong();
    this.activeSongUrl = cleanUrl;
    this.songStartSec = Math.max(0, startSec || 0);
    this.songEndSec = Math.max(0, endSec || 0);

    const audio = new Audio(cleanUrl);
    audio.crossOrigin = 'anonymous';
    audio.loop = true;
    audio.muted = this.muted;
    audio.volume = this.muted ? 0 : this.volume;

    audio.addEventListener('loadedmetadata', () => {
      if (this.songStartSec > 0 && this.songStartSec < audio.duration) {
        audio.currentTime = this.songStartSec;
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (this.songEndSec > this.songStartSec + 1 && audio.currentTime >= this.songEndSec) {
        audio.currentTime = this.songStartSec;
      }
    });

    this.customAudio = audio;
    void audio.play().catch(() => {
      // Browser autoplay may wait for the next tap; unlock() will resume cleanly
    });
    return true;
  }

  public stopCustomSong(): void {
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio.src = '';
      this.customAudio = null;
    }
    this.activeSongUrl = '';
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
      // Pause procedural synth pad whenever a real custom Level 7 song is playing
      if (this.mode === 'slideshow' && this.customAudio && !this.customAudio.paused) return;

      if (this.mode === 'opening') {
        const scale = [220, 277.18, 329.63, 415.3, 493.88, 659.25];
        const note = scale[this.step % scale.length];
        this.playTone(note, 3.2, 'sine', 0.045, 0.45);
        if (this.step % 4 === 0) {
          this.playTone(110, 4.5, 'triangle', 0.035, 1.0);
        }
      } else if (this.mode === 'rithi') {
        const rithiNotes = [261.63, 329.63, 392.0, 440.0, 523.25, 659.25, 587.33, 440.0];
        const note = rithiNotes[this.step % rithiNotes.length];
        this.playTone(note, 2.4, 'sine', 0.055, 0.04, 4);
        this.playTone(note * 0.5, 2.8, 'triangle', 0.025, 0.35);
        if (this.step % 4 === 0) {
          this.playTone(174.61, 4.2, 'sine', 0.04, 0.9);
        }
      } else if (this.mode === 'krithi') {
        const krithiNotes = [246.94, 293.66, 369.99, 493.88, 587.33, 440.0, 392.0, 329.63];
        const note = krithiNotes[this.step % krithiNotes.length];
        this.playTone(note, 3.0, 'sine', 0.048, 0.22, -3);
        if (this.step % 3 === 0) {
          this.playTone(164.81, 4.6, 'sine', 0.038, 1.1);
        }
      } else if (this.mode === 'slideshow') {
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
