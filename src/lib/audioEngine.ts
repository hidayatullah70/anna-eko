/**
 * Wedding Audio Engine — Westlife — Beautiful In White (MP3)
 * Plays the bundled `/assets/aistudio/Westlife_-_Beautiful_In_White_6c671902.mp3`
 * (or a host-selected local MP3 file) synchronously inside the user click gesture.
 * No synthesized fallback is included, ensuring the exact uploaded MP3 always plays.
 */

export const DEFAULT_AUDIO_URL =
  '/assets/aistudio/Westlife_-_Beautiful_In_White_6c671902.mp3';
export const DEFAULT_TRACK_LABEL = 'Westlife — Beautiful In White';

export interface AudioEngineState {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  trackLabel: string;
  errorMessage: string | null;
}

export class WeddingAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private isPlayingState = false;
  private isMutedState = false;
  private volumeState = 0.7;
  private trackLabel = DEFAULT_TRACK_LABEL;
  private errorMessage: string | null = null;
  private customObjectUrl: string | null = null;
  private listeners = new Set<() => void>();

  constructor() {
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      this.createAudioElement(DEFAULT_AUDIO_URL);
    }
  }

  private detachAudioListeners(audio: HTMLAudioElement) {
    audio.onplay = null;
    audio.onplaying = null;
    audio.onpause = null;
    audio.onerror = null;
  }

  private createAudioElement(src: string): HTMLAudioElement {
    if (this.audioEl) {
      this.audioEl.pause();
      this.detachAudioListeners(this.audioEl);
    }

    const audio = new Audio(src);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.isMutedState ? 0 : this.volumeState;
    audio.muted = this.isMutedState;

    audio.onplay = () => {
      this.isPlayingState = true;
      this.errorMessage = null;
      this.notify();
    };

    audio.onplaying = () => {
      this.isPlayingState = true;
      this.errorMessage = null;
      this.notify();
    };

    audio.onpause = () => {
      this.isPlayingState = false;
      this.notify();
    };

    audio.onerror = () => {
      this.isPlayingState = false;
      this.errorMessage = 'File audio gagal dimuat. Pastikan file MP3 tersedia lalu klik Putar.';
      this.notify();
    };

    this.audioEl = audio;
    return audio;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  public getState(): AudioEngineState {
    return {
      isPlaying: this.isPlayingState,
      isMuted: this.isMutedState,
      volume: this.volumeState,
      trackLabel: this.trackLabel,
      errorMessage: this.errorMessage,
    };
  }

  public async play(): Promise<void> {
    const src = this.customObjectUrl ?? DEFAULT_AUDIO_URL;
    const audio = this.audioEl ?? this.createAudioElement(src);

    audio.volume = this.isMutedState ? 0 : this.volumeState;
    audio.muted = this.isMutedState;
    this.errorMessage = null;

    if (!audio.paused) {
      this.isPlayingState = true;
      this.notify();
      return;
    }

    try {
      // Must be invoked synchronously inside the click gesture for iOS Safari / Mobile Chrome
      await audio.play();
      this.isPlayingState = true;
      this.errorMessage = null;
      this.notify();
    } catch {
      // If the element had a transient load issue, reload once and retry
      try {
        audio.load();
        await audio.play();
        this.isPlayingState = true;
        this.errorMessage = null;
        this.notify();
      } catch {
        this.isPlayingState = false;
        this.errorMessage = 'Ketuk tombol Putar untuk memulai lagu.';
        this.notify();
      }
    }
  }

  public pause(): void {
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.isPlayingState = false;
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
    if (this.audioEl) {
      this.audioEl.muted = this.isMutedState;
      this.audioEl.volume = effective;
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
    if (this.audioEl) {
      this.audioEl.muted = this.isMutedState;
      this.audioEl.volume = effective;
    }
    this.notify();
  }

  public async loadLocalAudioFile(file: File): Promise<void> {
    this.pause();
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    this.customObjectUrl = URL.createObjectURL(file);
    this.createAudioElement(this.customObjectUrl);
    this.trackLabel = file.name;
    this.errorMessage = null;
    this.notify();
    await this.play();
  }
}

export const weddingAudio = new WeddingAudioEngine();
