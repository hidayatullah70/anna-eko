/**
 * Dual-source Wedding Audio Engine for "beautiful in white.mp3"
 * 1. Automatically plays `/beautiful in white.mp3` (if hosted in public/) or a user-loaded local MP3 file.
 * 2. Gracefully falls back to a warm polyphonic Web Audio API Piano & Strings instrumental
 *    inspired by the classic "Beautiful in White" / Canon in C progression (C - G - Am - Em - F - C - F - G),
 *    so guests always hear romantic wedding music immediately on clicking "Buka Undangan".
 */

type AudioMode = 'mp3' | 'synth';

interface NoteEvent {
  beat: number;
  freq: number;
  duration: number;
  velocity: number;
  voice: 'piano' | 'pad';
}

// Frequency table (Hz) for C major romantic piano arrangement
const F: Record<string, number> = {
  C2: 65.41, G2: 98.0, A2: 110.0, E2: 82.41, F2: 87.31,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};

// 8-bar romantic piano & string pad progression in 4/4 (32 beats total, loops seamlessly)
const BEAUTIFUL_IN_WHITE_SCORE: NoteEvent[] = [
  // Bar 1: C major (beats 0..4)
  { beat: 0, freq: F.C3, duration: 3.8, velocity: 0.32, voice: 'pad' },
  { beat: 0, freq: F.G3, duration: 3.8, velocity: 0.22, voice: 'pad' },
  { beat: 0, freq: F.C3, duration: 1.5, velocity: 0.35, voice: 'piano' },
  { beat: 0.5, freq: F.G3, duration: 1.2, velocity: 0.28, voice: 'piano' },
  { beat: 1, freq: F.E4, duration: 1.8, velocity: 0.42, voice: 'piano' },
  { beat: 2, freq: F.C4, duration: 1.2, velocity: 0.3, voice: 'piano' },
  { beat: 2.5, freq: F.D4, duration: 1.0, velocity: 0.36, voice: 'piano' },
  { beat: 3, freq: F.E4, duration: 1.2, velocity: 0.42, voice: 'piano' },
  { beat: 3.5, freq: F.G4, duration: 1.0, velocity: 0.44, voice: 'piano' },

  // Bar 2: G major (beats 4..8)
  { beat: 4, freq: F.G2, duration: 3.8, velocity: 0.3, voice: 'pad' },
  { beat: 4, freq: F.D3, duration: 3.8, velocity: 0.22, voice: 'pad' },
  { beat: 4, freq: F.G2, duration: 1.5, velocity: 0.35, voice: 'piano' },
  { beat: 4.5, freq: F.D3, duration: 1.2, velocity: 0.28, voice: 'piano' },
  { beat: 5, freq: F.D4, duration: 1.8, velocity: 0.4, voice: 'piano' },
  { beat: 6, freq: F.B3, duration: 1.2, velocity: 0.28, voice: 'piano' },
  { beat: 6.5, freq: F.C4, duration: 1.0, velocity: 0.34, voice: 'piano' },
  { beat: 7, freq: F.D4, duration: 1.5, velocity: 0.4, voice: 'piano' },

  // Bar 3: A minor (beats 8..12)
  { beat: 8, freq: F.A2, duration: 3.8, velocity: 0.32, voice: 'pad' },
  { beat: 8, freq: F.E3, duration: 3.8, velocity: 0.22, voice: 'pad' },
  { beat: 8, freq: F.A2, duration: 1.5, velocity: 0.35, voice: 'piano' },
  { beat: 8.5, freq: F.E3, duration: 1.2, velocity: 0.28, voice: 'piano' },
  { beat: 9, freq: F.C4, duration: 1.8, velocity: 0.42, voice: 'piano' },
  { beat: 10, freq: F.E4, duration: 1.2, velocity: 0.34, voice: 'piano' },
  { beat: 10.5, freq: F.D4, duration: 1.0, velocity: 0.36, voice: 'piano' },
  { beat: 11, freq: F.C4, duration: 1.4, velocity: 0.4, voice: 'piano' },

  // Bar 4: E minor (beats 12..16)
  { beat: 12, freq: F.E2, duration: 3.8, velocity: 0.3, voice: 'pad' },
  { beat: 12, freq: F.B3, duration: 3.8, velocity: 0.2, voice: 'pad' },
  { beat: 12, freq: F.E3, duration: 1.5, velocity: 0.34, voice: 'piano' },
  { beat: 12.5, freq: F.B3, duration: 1.2, velocity: 0.26, voice: 'piano' },
  { beat: 13, freq: F.G4, duration: 2.0, velocity: 0.42, voice: 'piano' },
  { beat: 14.5, freq: F.E4, duration: 1.2, velocity: 0.34, voice: 'piano' },
  { beat: 15, freq: F.B3, duration: 1.4, velocity: 0.32, voice: 'piano' },

  // Bar 5: F major (beats 16..20)
  { beat: 16, freq: F.F2, duration: 3.8, velocity: 0.32, voice: 'pad' },
  { beat: 16, freq: F.C3, duration: 3.8, velocity: 0.22, voice: 'pad' },
  { beat: 16, freq: F.F3, duration: 1.5, velocity: 0.36, voice: 'piano' },
  { beat: 16.5, freq: F.C4, duration: 1.2, velocity: 0.3, voice: 'piano' },
  { beat: 17, freq: F.A4, duration: 1.8, velocity: 0.45, voice: 'piano' },
  { beat: 18, freq: F.G4, duration: 1.2, velocity: 0.38, voice: 'piano' },
  { beat: 18.5, freq: F.F4, duration: 1.2, velocity: 0.36, voice: 'piano' },
  { beat: 19, freq: F.E4, duration: 1.4, velocity: 0.38, voice: 'piano' },

  // Bar 6: C major (beats 20..24)
  { beat: 20, freq: F.C3, duration: 3.8, velocity: 0.32, voice: 'pad' },
  { beat: 20, freq: F.G3, duration: 3.8, velocity: 0.22, voice: 'pad' },
  { beat: 20, freq: F.C3, duration: 1.5, velocity: 0.35, voice: 'piano' },
  { beat: 20.5, freq: F.G3, duration: 1.2, velocity: 0.28, voice: 'piano' },
  { beat: 21, freq: F.E4, duration: 1.8, velocity: 0.42, voice: 'piano' },
  { beat: 22, freq: F.G4, duration: 1.2, velocity: 0.4, voice: 'piano' },
  { beat: 23, freq: F.C5, duration: 1.5, velocity: 0.44, voice: 'piano' },

  // Bar 7: F major (beats 24..28)
  { beat: 24, freq: F.F2, duration: 3.8, velocity: 0.32, voice: 'pad' },
  { beat: 24, freq: F.C3, duration: 3.8, velocity: 0.22, voice: 'pad' },
  { beat: 24, freq: F.F3, duration: 1.5, velocity: 0.36, voice: 'piano' },
  { beat: 24.5, freq: F.C4, duration: 1.2, velocity: 0.3, voice: 'piano' },
  { beat: 25, freq: F.A4, duration: 1.8, velocity: 0.45, voice: 'piano' },
  { beat: 26, freq: F.C5, duration: 1.2, velocity: 0.42, voice: 'piano' },
  { beat: 27, freq: F.A4, duration: 1.4, velocity: 0.4, voice: 'piano' },

  // Bar 8: G major -> gentle cadence back to C (beats 28..32)
  { beat: 28, freq: F.G2, duration: 3.8, velocity: 0.32, voice: 'pad' },
  { beat: 28, freq: F.D3, duration: 3.8, velocity: 0.22, voice: 'pad' },
  { beat: 28, freq: F.G3, duration: 1.5, velocity: 0.36, voice: 'piano' },
  { beat: 28.5, freq: F.D4, duration: 1.2, velocity: 0.3, voice: 'piano' },
  { beat: 29, freq: F.G4, duration: 1.6, velocity: 0.44, voice: 'piano' },
  { beat: 30, freq: F.F4, duration: 1.0, velocity: 0.38, voice: 'piano' },
  { beat: 30.5, freq: F.E4, duration: 1.0, velocity: 0.38, voice: 'piano' },
  { beat: 31, freq: F.D4, duration: 1.4, velocity: 0.36, voice: 'piano' },
];

export class WeddingAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private isPlayingState = false;
  private isMutedState = false;
  private volumeState = 0.55;
  private mode: AudioMode = 'synth';
  private trackLabel = 'beautiful in white.mp3';
  private customObjectUrl: string | null = null;
  private checkedDefaultMp3 = false;
  private defaultMp3Available = false;
  private listeners = new Set<() => void>();

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  public getState() {
    return {
      isPlaying: this.isPlayingState,
      isMuted: this.isMutedState,
      volume: this.volumeState,
      mode: this.mode,
      trackLabel: this.trackLabel,
    };
  }

  private async probeDefaultMp3(): Promise<boolean> {
    if (this.checkedDefaultMp3) return this.defaultMp3Available;
    this.checkedDefaultMp3 = true;
    try {
      const res = await fetch('/beautiful%20in%20white.mp3', { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      this.defaultMp3Available = res.ok && contentType.includes('audio');
    } catch {
      this.defaultMp3Available = false;
    }
    return this.defaultMp3Available;
  }

  private ensureAudioContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMutedState ? 0 : this.volumeState;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playSynthNote(note: NoteEvent, startTime: number, secPerBeat: number) {
    if (!this.ctx || !this.masterGain) return;
    const dur = note.duration * secPerBeat;
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';

    if (note.voice === 'piano') {
      // Warm grand piano tone: fundamental triangle + soft 2nd harmonic sine
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(note.freq, startTime);
      osc2.frequency.setValueAtTime(note.freq * 2, startTime);

      const osc2Gain = this.ctx.createGain();
      osc2Gain.gain.value = 0.2;

      filter.frequency.setValueAtTime(2400, startTime);
      filter.frequency.exponentialRampToValueAtTime(700, startTime + dur);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(note.velocity * 0.42, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(note.velocity * 0.14, startTime + dur * 0.45);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.65);

      osc1.connect(filter);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.7);
      osc2.stop(startTime + dur + 0.7);
    } else {
      // Ethereal soft string pad swell
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, startTime);
      filter.frequency.setValueAtTime(900, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(note.velocity * 0.24, startTime + 0.85);
      gain.gain.linearRampToValueAtTime(note.velocity * 0.18, startTime + dur - 0.5);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.5);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      osc.stop(startTime + dur + 0.6);
    }
  }

  private scheduleSynthLoop() {
    if (!this.isPlayingState || this.mode !== 'synth') return;
    this.ensureAudioContext();
    if (!this.ctx) return;

    const bpm = 70;
    const secPerBeat = 60 / bpm;
    const barLoopSec = 32 * secPerBeat;
    const baseTime = this.ctx.currentTime + 0.08;

    for (const note of BEAUTIFUL_IN_WHITE_SCORE) {
      this.playSynthNote(note, baseTime + note.beat * secPerBeat, secPerBeat);
    }

    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
    }
    this.loopTimer = window.setTimeout(() => {
      this.scheduleSynthLoop();
    }, barLoopSec * 1000 - 120);
  }

  private stopSynth() {
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

  private stopMp3() {
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  public async play(): Promise<void> {
    if (this.isPlayingState) return;

    // If user uploaded a custom MP3, play it
    if (this.customObjectUrl && this.audioEl) {
      this.mode = 'mp3';
      this.audioEl.volume = this.isMutedState ? 0 : this.volumeState;
      try {
        await this.audioEl.play();
        this.isPlayingState = true;
        this.notify();
        return;
      } catch {
        // Fallback to synth below
      }
    }

    // Check if /beautiful in white.mp3 is present in public/
    const hasDefaultMp3 = await this.probeDefaultMp3();
    if (hasDefaultMp3) {
      if (!this.audioEl) {
        this.audioEl = new Audio('/beautiful%20in%20white.mp3');
        this.audioEl.loop = true;
      }
      this.mode = 'mp3';
      this.audioEl.volume = this.isMutedState ? 0 : this.volumeState;
      try {
        await this.audioEl.play();
        this.isPlayingState = true;
        this.notify();
        return;
      } catch {
        // Fall through to synthesized instrumental
      }
    }

    // Smooth Web Audio API Piano & Strings arrangement
    this.mode = 'synth';
    this.isPlayingState = true;
    this.scheduleSynthLoop();
    this.notify();
  }

  public pause(): void {
    if (!this.isPlayingState) return;
    this.isPlayingState = false;
    this.stopMp3();
    this.stopSynth();
    this.notify();
  }

  public async togglePlay(): Promise<void> {
    if (this.isPlayingState) {
      this.pause();
    } else {
      await this.play();
    }
  }

  public toggleMute(): void {
    this.isMutedState = !this.isMutedState;
    const effective = this.isMutedState ? 0 : this.volumeState;
    if (this.audioEl) this.audioEl.volume = effective;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  public setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.volumeState = clamped;
    if (clamped > 0 && this.isMutedState) {
      this.isMutedState = false;
    }
    const effective = this.isMutedState ? 0 : this.volumeState;
    if (this.audioEl) this.audioEl.volume = effective;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  public async loadLocalAudioFile(file: File): Promise<void> {
    this.pause();
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    this.customObjectUrl = URL.createObjectURL(file);
    this.audioEl = new Audio(this.customObjectUrl);
    this.audioEl.loop = true;
    this.trackLabel = file.name;
    this.mode = 'mp3';
    this.notify();
    await this.play();
  }
}

export const weddingAudio = new WeddingAudioEngine();
