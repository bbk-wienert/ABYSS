import type { AudioUserBusId } from '../content/audioDefinitions';
import type { ContentRegistry } from '../content/registry';
import type { MusicPieceId, SoundRef } from '../content/ids';
import type { PauseReason } from '../events/gameEvents';
import type { BeatInfo, BossBeatInfo, SoundLoopId } from '../events/runEvents';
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
  /**
   * Length in s of real time for live patches with `params.duration { min, max }`
   * (`SoundCue.duration`; format: `src/data/audio/soundPatches.ts`, AUDIO 8.4).
   */
  readonly duration?: number;
}

export interface LoopOptions {
  /** −1 … 1 */
  readonly pan?: number;
  /**
   * Named live inputs of the patch: `params.inputs.<name>` of the sound patch,
   * game value in `in` range, mapped linearly onto `out` (gain factor, cents or
   * filter offset; format: `src/data/audio/soundPatches.ts`, AUDIO 8.4). Unknown
   * names are ignored.
   */
  readonly params?: Readonly<Record<string, number>>;
}

/**
 * Voice counters for the perf panel (TA 13.2), read at ≤ 2 Hz. Active voices
 * per pool; `dropped` counts since creation the starts refused for budget
 * reasons (frame budget, voice limit, full pool) plus stolen voices – not
 * `minInterval` or aggregation, which are intended.
 */
export interface AudioVoiceStats {
  readonly sfx: number;
  readonly music: number;
  readonly ambience: number;
  readonly ui: number;
  readonly dropped: number;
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
  /** Perf panel (≤ 2 Hz); valid before `unlock` (all 0). */
  voiceStats(): AudioVoiceStats;
  /*
   * Loops (`SoundLoopCue`, TA 17.3). Rules: `startLoop` on a running id is
   * ignored; loops started before `unlock` are remembered and start on unlock
   * unless stopped meanwhile; mute keeps them running silently;
   * `update`/`stop` on unknown ids are ignored.
   */
  startLoop(loopId: SoundLoopId, sound: SoundRef, options?: LoopOptions): void;
  updateLoop(loopId: SoundLoopId, options: LoopOptions): void;
  /** `fadeOut` in s; missing = patch release. */
  stopLoop(loopId: SoundLoopId, fadeOut?: number): void;
  /** Run end, abandon, game destroyed. */
  stopAllLoops(fadeOut?: number): void;
  /** AUDIO 3.7: world loops pause (not stop) during pause and dialogs. */
  setLoopsPaused(paused: boolean): void;
  /**
   * AUDIO 3.6/3.7: pause mix while the run is paused – music keeps running
   * with a low-pass and less level, ambience is lowered; values per reason are
   * audio data (e.g. `menu`/`focus_lost`: 800 Hz, −6 dB; `level_up`/`chest`:
   * 1.2 kHz, −4 dB; `specialization` additionally `amb_specialization_choice`).
   * `null` = normal mix (resume, run end). Ramps ~0.3 s. Valid before `unlock`
   * (applied when the context exists); repeated calls with the same value are
   * no-ops. Optional until the audio layer implements it (A4 → audio-designer);
   * the bridge calls it with `?.`.
   */
  setPauseMix?(reason: PauseReason | null): void;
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
