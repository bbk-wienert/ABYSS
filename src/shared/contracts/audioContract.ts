import type { AudioUserBusId } from '../content/audioDefinitions';
import type { ContentRegistry } from '../content/registry';
import type { MusicPieceId, SoundRef } from '../content/ids';
import type { BeatInfo, BossBeatInfo } from '../events/runEvents';
import type { AudioSettings } from '../state/settings';

/*
 * Contract between src/bridge (audio host) and src/audio (TA 17.3). The bridge
 * creates the audio layer once at app start (`bridge/audioHost.ts`), forwards
 * settings, the first real user gesture and bus events. src/audio implements
 * it without React or Phaser; only the bridge imports `@/audio`.
 */

export interface PlaySfxOptions {
  /** Bundled triggers (TA 17.3); the audio layer decides how to render them. */
  readonly count?: number;
  /** −1 … 1 */
  readonly pan?: number;
}

export interface MusicStartOptions {
  /** Cross-fade in s; default from the music data. */
  readonly fadeIn?: number;
}

export interface AudioPort {
  /**
   * Call from the first real gesture (`pointerdown`/`keydown`, once). Creates
   * and resumes the AudioContext. Before that, SFX are dropped and music is
   * started later; never throws. Resolves when audio runs (or is blocked).
   */
  unlock(): Promise<void>;
  readonly isUnlocked: boolean;
  /** Applies `Settings.audio` (volumes and `muted`); valid before `unlock`. */
  applySettings(settings: AudioSettings): void;
  setMuted(muted: boolean): void;
  /** 0–1 per user bus. */
  setBusVolume(bus: AudioUserBusId, volume: number): void;
  playSfx(sound: SoundRef, options?: PlaySfxOptions): void;
  startMusic(piece: MusicPieceId, options?: MusicStartOptions): void;
  stopMusic(fadeOut?: number): void;
  /** Phase correction of the music clock (TA 17.5). */
  onBeat(beat: BeatInfo | BossBeatInfo): void;
  /** Stops all sound, closes the AudioContext. Idempotent. */
  dispose(): void;
}

export interface CreateAudioOptions {
  readonly content: ContentRegistry;
  readonly settings: AudioSettings;
  /** Seed of the audio layer's own Rng (separate from the game Rng). */
  readonly seed: number;
}

export type CreateAudio = (options: CreateAudioOptions) => AudioPort;

/** Shape of the `@/audio` module as seen by the bridge. */
export interface AudioModule {
  readonly createAudio: CreateAudio;
}
