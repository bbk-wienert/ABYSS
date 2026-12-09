import type { AudioPatchBusId, AudioUserBusId } from '@/shared/content';
import type { CompiledPatch, LiveControls, LiveTarget } from '../synth/synthTypes';

/*
 * AudioBackend (TA 17.3, AUDIO 8.1): the only place that touches Web Audio.
 * The director and all planning logic talk to this interface, so tests run in
 * Node with a fake backend. The factory is called inside `unlock()` only; no
 * AudioContext exists before the first user gesture (AUDIO 8.7, PERF P-I6).
 */

export interface VoiceStart {
  readonly patch: CompiledPatch;
  readonly variant: number;
  /** Audio time of the start. */
  readonly when: number;
  /**
   * Instruments and loops: seconds until note-off (release follows);
   * `Infinity` keeps a loop running until `stop`. One-shots: ignored.
   */
  readonly noteLength: number;
  /** Note frequency for instruments (layers with `ratio`), else 0. */
  readonly frequency: number;
  /** Pitch factor (variation, ladder, transposition). */
  readonly pitch: number;
  /** Linear output gain incl. patch volume, variation and aggregation. */
  readonly gain: number;
  /** −1 … 1 */
  readonly pan: number;
  /** Route into a music group (cross-fades) instead of the patch bus. */
  readonly group: MusicGroup | null;
  /**
   * One-shots with a duration input: factor on all envelope, glide and sweep
   * times and on the length (requested length / patch duration). Default 1.
   */
  readonly timeScale?: number;
  /**
   * Loops: initial values of the live targets. Set → the voice gets a panner
   * and control nodes for the targets its patch uses, so `setPan`/`setControl`
   * work. Missing → a static voice (both calls are no-ops).
   */
  readonly controls?: Readonly<LiveControls> | null;
}

export interface VoiceHandle {
  /** Smoothly changes the output gain (aggregation). */
  setGain(gain: number, when: number): void;
  /** Fades out from `when` over `fade` s (default ~15 ms, AUDIO 8.3) and frees the nodes. */
  stop(when: number, fade?: number): void;
  /** Smoothly moves the panner (controlled voices only). */
  setPan(pan: number, when: number): void;
  /** Smoothly sets a live target (controlled voices only; AUDIO 8.10 `setTargetAtTime`). */
  setControl(target: LiveTarget, value: number, when: number): void;
}

/** Gain stage for one music piece (fade-in/out on start/stop, AUDIO 3.6). */
export interface MusicGroup {
  fadeTo(gain: number, when: number, duration: number): void;
  /** Disconnects the group after `when`. */
  dispose(when: number): void;
}

export type BackendState = 'running' | 'suspended' | 'closed';

export interface AudioBackend {
  readonly currentTime: number;
  /** Output latency in s (0 if unknown). */
  readonly outputLatency: number;
  readonly state: BackendState;
  resume(): Promise<void>;
  suspend(): Promise<void>;
  close(): Promise<void>;
  /** Gain of a user bus node; ramps over `rampTime` s. */
  setBusGain(bus: AudioUserBusId, gain: number, rampTime: number): void;
  /** Pre-renders `render: 'baked'` patches (AUDIO 8.8); never blocks playback. */
  prepare(patches: readonly CompiledPatch[]): void;
  /** True if the patch variant plays from a baked buffer (cheap voice). */
  isBaked(patch: CompiledPatch, variant: number): boolean;
  startVoice(start: VoiceStart): VoiceHandle;
  createMusicGroup(bus: AudioPatchBusId): MusicGroup;
}

/** Returns null if Web Audio is unavailable; may throw (the director catches). */
export type AudioBackendFactory = () => AudioBackend | null;
