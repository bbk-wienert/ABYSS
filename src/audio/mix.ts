import type { AudioPatchBusId, AudioUserBusId, SoundPriority } from '@/shared/content';
import type { AudioSettings } from '@/shared/state';

/*
 * Mix constants and pure level helpers (AUDIO_DESIGN.md 7.1–7.4, 8.9; TA 13.2).
 * No Web Audio here; the backend reads these values when it builds the graph.
 */

/** Internal base level per user bus in dB (AUDIO 7.1). */
export const USER_BUS_BASE_DB: Readonly<Record<AudioUserBusId, number>> = {
  master: 0,
  music: -4,
  sfx: 0,
  ambience: -8,
  ui: -6,
};

/** Patch bus → parent user bus and level relative to it in dB (AUDIO 7.1). */
export const PATCH_BUS_ROUTING: Readonly<Record<AudioPatchBusId, { readonly parent: AudioUserBusId; readonly db: number }>> =
  {
    music: { parent: 'music', db: 0 },
    alerts: { parent: 'sfx', db: 2 },
    player: { parent: 'sfx', db: 0 },
    world: { parent: 'sfx', db: -3 },
    region: { parent: 'ambience', db: 0 },
    corruption: { parent: 'ambience', db: -2 },
    ui: { parent: 'ui', db: 0 },
  };

/** Voice pools with their budgets (AUDIO 7.3, 8.9; TA 13.2). */
export type VoicePoolId = 'sfx' | 'ambience' | 'ui' | 'music';

export interface VoicePoolBudget {
  readonly maxVoices: number;
  /** Max voices that are synthesised live (not played from a baked buffer). */
  readonly maxLive: number;
  /** Slots only the given priority rank (or higher) may use, per rank (index = rank). */
  readonly reserved: readonly number[];
}

export const VOICE_POOL_BUDGETS: Readonly<Record<VoicePoolId, VoicePoolBudget>> = {
  // 40 SFX voices, ≤ 12 live, 4 reserved for P0 and 6 for P1 (AUDIO 7.3).
  sfx: { maxVoices: 40, maxLive: 12, reserved: [4, 6, 0, 0, 0] },
  ambience: { maxVoices: 10, maxLive: 10, reserved: [0, 0, 0, 0, 0] },
  ui: { maxVoices: 4, maxLive: 4, reserved: [0, 0, 0, 0, 0] },
  music: { maxVoices: 24, maxLive: 24, reserved: [0, 0, 0, 0, 0] },
};

/** New SFX voices per frame (AUDIO 7.3 item 2); P0/P1 are never dropped for this reason. */
export const MAX_SFX_STARTS_PER_FRAME = 12;

export const POOL_OF_BUS: Readonly<Record<AudioPatchBusId, VoicePoolId>> = {
  music: 'music',
  alerts: 'sfx',
  player: 'sfx',
  world: 'sfx',
  region: 'ambience',
  corruption: 'ambience',
  ui: 'ui',
};

/** P0 = 0 … P4 = 4 (AUDIO 6.2); a lower rank is more important. */
export function priorityRank(priority: SoundPriority): number {
  switch (priority) {
    case 'critical':
      return 0;
    case 'alert':
      return 1;
    case 'player':
      return 2;
    case 'feedback':
      return 3;
    case 'ambient':
      return 4;
  }
}

export function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

/** Slider 0–1 → linear gain; 0 is silent, otherwise −40 dB … 0 dB (AUDIO 7.1). */
export function sliderToGain(value: number): number {
  if (!(value > 0)) {
    return 0;
  }
  return dbToGain(-40 + 40 * Math.min(1, value));
}

/** Bundled triggers (AUDIO 7.3 item 3): gain factor for n events in one voice. */
export function aggregateGain(count: number): number {
  const n = Math.max(1, count);
  return Math.min(1, 0.55 + 0.15 * Math.log2(n));
}

/** Bundles of at least this many events switch to the `_cluster` patch (AUDIO 7.3). */
export const CLUSTER_THRESHOLD = 8;
/** Aggregation window in s (AUDIO 7.3). */
export const AGGREGATE_WINDOW = 0.05;
/** Fade when a voice is stolen or stopped (AUDIO 7.3, 8.3: 10–20 ms). */
export const STEAL_FADE = 0.015;
/** Time constant of `setTargetAtTime` for loop updates (AUDIO 8.10). */
export const CONTROL_SMOOTHING = 0.03;
/** Loop `params`/pan updates per loop: at most every 0.1 s (10 Hz, AUDIO 8.10). */
export const LOOP_UPDATE_INTERVAL = 0.1;
/** A loop whose voice was refused or stolen tries again after this many s. */
export const LOOP_RETRY_INTERVAL = 0.25;
/** Mute ramp (AUDIO 7.1). */
export const MUTE_RAMP = 0.05;
/** Muted for longer than this → sequencer and context suspend (AUDIO 7.1, TA 17.3). */
export const MUTE_SUSPEND_DELAY_MS = 2000;

export type UserBusVolumes = Readonly<Record<AudioUserBusId, number>>;

export function volumesFromSettings(settings: AudioSettings): UserBusVolumes {
  return {
    master: settings.masterVolume,
    music: settings.musicVolume,
    sfx: settings.sfxVolume,
    ambience: settings.ambienceVolume,
    ui: settings.uiVolume,
  };
}

/** Effective gain of a user bus node (slider × base level; master also × mute). */
export function userBusGain(bus: AudioUserBusId, volume: number, muted: boolean): number {
  if (bus === 'master' && muted) {
    return 0;
  }
  return sliderToGain(volume) * dbToGain(USER_BUS_BASE_DB[bus]);
}
