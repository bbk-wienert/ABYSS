import type { MusicPieceId, SoundId, TextKey } from './ids';

/*
 * Audio data schemas (AUDIO_DESIGN.md 6.2, 7.1, 8.4, 8.5; TA 17.3). Top-level
 * fields are typed and validated here; the synthesis recipe (layers, fx,
 * params, variation, patterns) is owned by the audio designer and stays a
 * JSON-like recipe until a stricter type is agreed with the architect.
 */

/** AUDIO 7.1 – user-facing buses with a volume control. */
export const AUDIO_USER_BUS_IDS = ['master', 'music', 'sfx', 'ambience', 'ui'] as const;
export type AudioUserBusId = (typeof AUDIO_USER_BUS_IDS)[number];

/** AUDIO 7.1 – buses a patch can play on (`master` never directly). */
export const AUDIO_PATCH_BUS_IDS = [
  'music',
  'alerts',
  'player',
  'world',
  'region',
  'corruption',
  'ui',
] as const;
export type AudioPatchBusId = (typeof AUDIO_PATCH_BUS_IDS)[number];

/** AUDIO 6.2 – P0 … P4. */
export const SOUND_PRIORITIES = ['critical', 'alert', 'player', 'feedback', 'ambient'] as const;
export type SoundPriority = (typeof SOUND_PRIORITIES)[number];

export const SOUND_RENDER_MODES = ['live', 'baked'] as const;
export type SoundRenderMode = (typeof SOUND_RENDER_MODES)[number];

export const VOICE_STEAL_RULES = ['oldest', 'quietest', 'none'] as const;
export type VoiceStealRule = (typeof VOICE_STEAL_RULES)[number];

/** JSON-like recipe data (serialisable, no functions). */
export type RecipeValue =
  | number
  | string
  | boolean
  | null
  | readonly RecipeValue[]
  | { readonly [key: string]: RecipeValue };
export type RecipeObject = { readonly [key: string]: RecipeValue };

/** AUDIO 8.4 – one patch per sound id. Other data reference it as `sound:<id>`. */
export interface SoundPatchDef {
  readonly id: SoundId;
  readonly bus: AudioPatchBusId;
  readonly priority: SoundPriority;
  /** Loops are always `live`. */
  readonly render: SoundRenderMode;
  readonly variants?: number;
  readonly pitchRange?: number;
  readonly volumeDb: number;
  readonly volumeRangeDb?: number;
  readonly noRepeat?: boolean;
  readonly minInterval?: number;
  readonly voiceLimit: number;
  readonly steal?: VoiceStealRule;
  /** Seconds incl. release; exactly one of `duration` and `loop`. */
  readonly duration?: number;
  readonly loop?: boolean;
  readonly layers: readonly RecipeObject[];
  readonly fx?: readonly RecipeObject[];
  readonly params?: RecipeObject;
  readonly variation?: Readonly<Record<string, number>>;
  readonly cluster?: SoundId;
  readonly spatial?: boolean;
  readonly aggregate?: boolean;
  /** Accessibility (AUDIO 9); `null` = no caption / cue. */
  readonly captionKey: TextKey | null;
  readonly visualCue: string | null;
  readonly qualityLow?: RecipeObject;
}

export type MusicTempo =
  | { readonly bpm: number }
  | { readonly source: 'region_beat' | 'boss_beat' };

export const MUSIC_PICK_RULES = ['sequence', 'weighted_no_repeat', 'random'] as const;
export type MusicPickRule = (typeof MUSIC_PICK_RULES)[number];

export interface MusicLayerDef {
  /** Instrument patch id (`inst_*`). */
  readonly instrument: SoundId;
  readonly patterns: readonly string[];
  readonly pick: MusicPickRule;
  readonly gainDb?: number;
  readonly pulse?: boolean;
}

export interface MusicPatternDef {
  readonly id: string;
  readonly bars: number;
  /** `[step, degree, octave, length, velocity]` */
  readonly notes: readonly (readonly [number, number, number, number, number])[];
}

/** AUDIO 8.5 – a piece (`music_*`, `stinger_*`) with its patterns. */
export interface MusicPieceDef {
  readonly id: MusicPieceId;
  readonly key: string;
  readonly mode: string;
  readonly meter: readonly [number, number];
  readonly stepsPerBeat: number;
  readonly phraseBars: number;
  readonly tempo: MusicTempo;
  readonly layers: Readonly<Record<string, MusicLayerDef>>;
  readonly patterns: readonly MusicPatternDef[];
  readonly transitions?: RecipeObject;
}
