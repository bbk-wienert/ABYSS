import type { AudioPatchBusId, SoundPatchDef, SoundRef } from '@/shared/content';
import type { VoicePoolId } from '../mix';

/*
 * Typed form of the JSON-like synthesis recipe (AUDIO_DESIGN.md 8.3, 8.4).
 * `patchCompiler` turns `SoundPatchDef.layers/fx/params` into these types once
 * at start-up; the backend only ever sees compiled patches.
 */

export const OSC_WAVES = ['sine', 'triangle', 'sawtooth', 'square'] as const;
export type OscWave = (typeof OSC_WAVES)[number];

export const NOISE_COLORS = ['white', 'pink', 'brown'] as const;
export type NoiseColor = (typeof NOISE_COLORS)[number];

export const FILTER_TYPES = ['lowpass', 'highpass', 'bandpass', 'peaking', 'notch'] as const;
export type SynthFilterType = (typeof FILTER_TYPES)[number];

export const LFO_TARGETS = ['pitch', 'filter', 'gain'] as const;
export type LfoTarget = (typeof LFO_TARGETS)[number];

/**
 * Pitch of a tonal source: `freq` in Hz, or `ratio` × note frequency (instruments).
 * `glideTo` uses the same unit; it is stored as a factor of the start pitch.
 */
export interface SynthPitch {
  readonly value: number;
  readonly relative: boolean;
  readonly glideFactor: number;
  readonly glideTime: number;
  /** Detune in cents. */
  readonly detune: number;
}

export type SynthSource =
  | { readonly kind: 'osc'; readonly wave: OscWave; readonly pitch: SynthPitch }
  | { readonly kind: 'noise'; readonly color: NoiseColor; readonly rate: number }
  /** Two-operator FM: sine carrier, modulator at `modRatio` × carrier, depth `index` × modulator freq. */
  | {
      readonly kind: 'fm';
      readonly pitch: SynthPitch;
      readonly modRatio: number;
      readonly index: number;
      /** Index falls to `indexEnd` × index over `indexDecay` s (bells, plucks). */
      readonly indexEnd: number;
      readonly indexDecay: number;
    }
  /** Additive harmonics in one `PeriodicWave` node (organ, choir sources). */
  | { readonly kind: 'periodic'; readonly pitch: SynthPitch; readonly harmonics: readonly number[] };

export interface SynthFilter {
  readonly type: SynthFilterType;
  readonly freq: number;
  readonly q: number;
  /** Target frequency of an exponential sweep, or 0 for none. */
  readonly sweepTo: number;
  readonly sweepTime: number;
  /** Cut-off follows the note pitch (factor × note frequency instead of Hz). */
  readonly keyTrack: boolean;
}

/** ADSR in seconds; `s` is a level 0–1 relative to `peak`. */
export interface SynthEnvelope {
  readonly a: number;
  readonly d: number;
  readonly s: number;
  readonly r: number;
  readonly peak: number;
}

export interface SynthLfo {
  readonly target: LfoTarget;
  readonly rate: number;
  /** Cents for `pitch`, Hz for `filter`, 0–1 for `gain` (tremolo). */
  readonly depth: number;
}

export interface SynthLayer {
  readonly source: SynthSource;
  readonly filter: SynthFilter | null;
  readonly amp: SynthEnvelope;
  readonly lfos: readonly SynthLfo[];
  /** Linear gain of the layer. */
  readonly gain: number;
  /** Start offset in s. */
  readonly delay: number;
}

export type SynthFx =
  | { readonly kind: 'saturate'; readonly curve: 'soft' | 'hard'; readonly amount: number }
  | { readonly kind: 'echo'; readonly time: number; readonly feedback: number; readonly mix: number }
  | { readonly kind: 'reverbSend'; readonly amount: number };

/** Funkenleiter (AUDIO 6.13): each start within `window` s climbs one step. */
export interface PitchLadder {
  readonly window: number;
  readonly semitones: readonly number[];
}

/**
 * Runtime targets of named live inputs (AUDIO 8.4 `params`, 8.10): `gain` is a
 * linear factor on the voice, `pitch` and `filter` are offsets in cents on all
 * sources and all layer filters of the voice.
 */
export const LIVE_TARGETS = ['gain', 'pitch', 'filter'] as const;
export type LiveTarget = (typeof LIVE_TARGETS)[number];

/** Current values of the live targets of one voice. */
export interface LiveControls {
  /** Linear factor. */
  gain: number;
  /** Cents. */
  pitch: number;
  /** Cents. */
  filter: number;
}

/**
 * Named input of a loop patch (`params.inputs.<name>`). The game sends values
 * in its own unit; they are clamped to `inMin…inMax` and mapped linearly onto
 * `outMin…outMax` of the target. Several inputs on one target multiply
 * (`gain`) or add up (`pitch`, `filter`).
 */
export interface LiveInput {
  readonly name: string;
  readonly target: LiveTarget;
  readonly inMin: number;
  readonly inMax: number;
  readonly outMin: number;
  readonly outMax: number;
  /** Value (game unit) until the first update. */
  readonly initial: number;
}

/** `params.duration`: one-shot stretched to the requested real-time length (telegraphs). */
export interface DurationInput {
  readonly min: number;
  readonly max: number;
}

export interface CompiledPatch {
  readonly id: string;
  readonly ref: SoundRef;
  readonly def: SoundPatchDef;
  readonly bus: AudioPatchBusId;
  readonly pool: VoicePoolId;
  /** 0 (critical) … 4 (ambient). */
  readonly rank: number;
  /** Synthesised on every start (`render: 'live'` or loop). */
  readonly live: boolean;
  readonly loop: boolean;
  /** Length of a one-shot incl. release; for loops/instruments the release time. */
  readonly duration: number;
  /** Longest layer release in s (used for notes and stops). */
  readonly release: number;
  /** Linear gain from `volumeDb`. */
  readonly gain: number;
  readonly volumeRangeDb: number;
  readonly pitchRange: number;
  readonly noRepeat: boolean;
  readonly minInterval: number;
  readonly voiceLimit: number;
  readonly steal: 'oldest' | 'quietest' | 'none';
  readonly aggregate: boolean;
  readonly cluster: string | null;
  /** One layer set per variant; index 0 is the unvaried recipe. */
  readonly variants: readonly (readonly SynthLayer[])[];
  readonly fx: readonly SynthFx[];
  readonly ladder: PitchLadder | null;
  /** Authored in D; transposed to the key of the running music (AUDIO 2.3). */
  readonly keyTracked: boolean;
  /** Instrument patch (`inst_*`): pitch comes from the note. */
  readonly instrument: boolean;
  /** Live inputs of loops (`params.inputs`); empty for one-shots. */
  readonly inputs: readonly LiveInput[];
  /** `params.duration` of one-shots, else null. */
  readonly durationInput: DurationInput | null;
}
