import type { RecipeObject, RecipeValue, SoundPatchDef } from '@/shared/content';
import { createRng } from '@/shared/utils';
import { POOL_OF_BUS, dbToGain, priorityRank } from '../mix';
import {
  FILTER_TYPES,
  LFO_TARGETS,
  LIVE_TARGETS,
  NOISE_COLORS,
  OSC_WAVES,
  type CompiledPatch,
  type DurationInput,
  type LiveInput,
  type PitchLadder,
  type SynthEnvelope,
  type SynthFilter,
  type SynthFx,
  type SynthLayer,
  type SynthLfo,
  type SynthPitch,
  type SynthSource,
} from './synthTypes';

/*
 * Recipe → typed patch (AUDIO_DESIGN.md 8.4). Runs once at start-up, never on a
 * hot path. Unknown or malformed recipe fields fall back to safe defaults and
 * are reported as issues (tests require zero issues for the shipped data).
 */

type Mutable = Record<string, unknown>;

export interface CompileResult {
  readonly patch: CompiledPatch;
  readonly issues: readonly string[];
}

const MAX_VARIANTS = 8;
const KNOWN_PARAMS = new Set(['ladder', 'keyTracked', 'duration', 'inputs']);

export function compilePatch(def: SoundPatchDef): CompileResult {
  const issues: string[] = [];
  const reader = createReader(issues, `sound[${def.id}]`);
  const instrument = def.id.startsWith('inst_');
  const variantCount = Math.max(1, Math.min(MAX_VARIANTS, Math.floor(def.variants ?? 1)));
  const variants: SynthLayer[][] = [];
  for (let variant = 0; variant < variantCount; variant += 1) {
    const layers = variant === 0 ? def.layers : varyLayers(def, variant, reader);
    variants.push(layers.map((layer, index) => reader.layer(layer, `layers[${String(index)}]`, instrument)));
  }
  const fx = (def.fx ?? []).map((entry, index) => reader.fx(entry, `fx[${String(index)}]`));
  const params = def.params ?? {};
  const release = Math.max(0, ...(variants[0] ?? []).map((layer) => layer.amp.r));
  const loop = def.loop === true;
  const durationInput = reader.durationInput(params['duration']);
  const inputs = reader.inputs(params['inputs']);
  const patch: CompiledPatch = {
    id: def.id,
    ref: `sound:${def.id}`,
    def,
    bus: def.bus,
    pool: POOL_OF_BUS[def.bus],
    rank: priorityRank(def.priority),
    live: def.render === 'live' || loop || durationInput !== null,
    loop,
    duration: loop ? release : (def.duration ?? release),
    release,
    gain: dbToGain(def.volumeDb),
    volumeRangeDb: Math.max(0, def.volumeRangeDb ?? 0),
    pitchRange: Math.max(0, def.pitchRange ?? 0),
    noRepeat: def.noRepeat ?? true,
    minInterval: def.minInterval ?? 0,
    voiceLimit: Math.max(1, def.voiceLimit),
    steal: def.steal ?? 'oldest',
    aggregate: def.aggregate === true,
    cluster: def.cluster ?? null,
    variants,
    fx,
    ladder: reader.ladder(params['ladder']),
    keyTracked: params['keyTracked'] === true,
    instrument,
    inputs: loop ? inputs : [],
    durationInput: loop ? null : durationInput,
  };
  if (instrument && !loop) {
    issues.push(`sound[${def.id}]: instruments must be loops (sustain until note-off)`);
  }
  if (loop && durationInput !== null) {
    issues.push(`sound[${def.id}].params.duration: loops have no duration input (stopLoop ends them)`);
  }
  if (!loop && inputs.length > 0) {
    issues.push(`sound[${def.id}].params.inputs: live inputs are for loops only`);
  }
  if (durationInput !== null && def.render !== 'live') {
    issues.push(`sound[${def.id}].params.duration: needs render 'live' (a baked buffer cannot stretch)`);
  }
  for (const key of Object.keys(params)) {
    if (!KNOWN_PARAMS.has(key)) {
      issues.push(`sound[${def.id}].params.${key}: unknown parameter`);
    }
  }
  return { patch, issues };
}

/** Compiles all patches; issues of all patches are concatenated. */
export function compilePatches(defs: readonly SoundPatchDef[]): {
  readonly patches: ReadonlyMap<string, CompiledPatch>;
  readonly issues: readonly string[];
} {
  const patches = new Map<string, CompiledPatch>();
  const issues: string[] = [];
  for (const def of defs) {
    const result = compilePatch(def);
    patches.set(def.id, result.patch);
    issues.push(...result.issues);
  }
  return { patches, issues };
}

/** Deterministic per (patch, variant): variants sound the same in every session. */
function varyLayers(def: SoundPatchDef, variant: number, reader: Reader): readonly RecipeObject[] {
  const layers = structuredClone(def.layers) as unknown as Mutable[];
  const rng = createRng(hashString(def.id) + variant * 7919);
  for (const [path, amount] of Object.entries(def.variation ?? {})) {
    const parts = path.split('.');
    if (parts[0] !== 'layers' || parts.length < 3) {
      reader.issue(`variation.${path}`, 'only layers.<index|*>.<…> paths are supported');
      continue;
    }
    const factor = 1 + amount * (rng.next() * 2 - 1);
    const targets = parts[1] === '*' ? layers : [layers[Number(parts[1])]];
    let applied = false;
    for (const layer of targets) {
      applied = scaleAt(layer, parts.slice(2), factor) || applied;
    }
    if (!applied) {
      reader.issue(`variation.${path}`, 'path does not reach a number');
    }
  }
  return layers as unknown as readonly RecipeObject[];
}

function scaleAt(root: Mutable | undefined, keys: readonly string[], factor: number): boolean {
  let node: unknown = root;
  for (let index = 0; index < keys.length - 1; index += 1) {
    node = isObject(node) ? node[keys[index] ?? ''] : undefined;
  }
  const last = keys[keys.length - 1] ?? '';
  if (isObject(node) && typeof node[last] === 'number') {
    node[last] = (node[last] as number) * factor;
    return true;
  }
  return false;
}

function isObject(value: unknown): value is Mutable {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function hashString(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

type Reader = ReturnType<typeof createReader>;

function createReader(issues: string[], base: string) {
  const issue = (path: string, message: string): void => {
    issues.push(`${base}.${path}: ${message}`);
  };

  const obj = (value: RecipeValue | undefined, path: string): RecipeObject | null => {
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value === 'object' && !Array.isArray(value)) {
      return value as RecipeObject;
    }
    issue(path, 'expected an object');
    return null;
  };

  const num = (
    source: RecipeObject,
    key: string,
    path: string,
    fallback: number,
    range: { readonly min?: number; readonly max?: number } = {},
  ): number => {
    const value = source[key];
    if (value === undefined) {
      return fallback;
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      issue(`${path}.${key}`, 'expected a finite number');
      return fallback;
    }
    if ((range.min !== undefined && value < range.min) || (range.max !== undefined && value > range.max)) {
      issue(`${path}.${key}`, `${String(value)} is out of range`);
      return Math.min(range.max ?? value, Math.max(range.min ?? value, value));
    }
    return value;
  };

  const oneOf = <T extends string>(
    source: RecipeObject,
    key: string,
    path: string,
    allowed: readonly T[],
    fallback: T,
  ): T => {
    const value = source[key];
    if (value === undefined) {
      return fallback;
    }
    if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
      return value as T;
    }
    issue(`${path}.${key}`, `"${String(value)}" is not one of ${allowed.join(', ')}`);
    return fallback;
  };

  const pitch = (source: RecipeObject, path: string, instrument: boolean): SynthPitch => {
    const hasFreq = source['freq'] !== undefined;
    const hasRatio = source['ratio'] !== undefined;
    if (hasFreq === hasRatio) {
      issue(path, 'needs exactly one of freq (Hz) and ratio (× note)');
    }
    if (instrument && hasFreq) {
      issue(path, 'instrument layers use ratio (pitch comes from the note)');
    }
    const relative = hasRatio;
    const value = relative ? num(source, 'ratio', path, 1, { min: 0.01, max: 32 }) : num(source, 'freq', path, 440, { min: 1, max: 20000 });
    const glide = obj(source['glide'], `${path}.glide`);
    const glideTo = glide === null ? value : num(glide, 'to', `${path}.glide`, value, { min: 0.01, max: 20000 });
    return {
      value,
      relative,
      glideFactor: glideTo / value,
      glideTime: glide === null ? 0 : num(glide, 'time', `${path}.glide`, 0.1, { min: 0.001, max: 30 }),
      detune: num(source, 'detune', path, 0, { min: -2400, max: 2400 }),
    };
  };

  const source = (value: RecipeValue | undefined, path: string, instrument: boolean): SynthSource => {
    const raw = obj(value, path) ?? {};
    const kind = oneOf(raw, 'kind', path, ['osc', 'noise', 'fm', 'periodic'] as const, 'osc');
    switch (kind) {
      case 'osc':
        return { kind, wave: oneOf(raw, 'wave', path, OSC_WAVES, 'sine'), pitch: pitch(raw, path, instrument) };
      case 'noise':
        return {
          kind,
          color: oneOf(raw, 'color', path, NOISE_COLORS, 'white'),
          rate: num(raw, 'rate', path, 1, { min: 0.05, max: 8 }),
        };
      case 'fm': {
        const decay = num(raw, 'indexDecay', path, 0, { min: 0, max: 30 });
        return {
          kind,
          pitch: pitch(raw, path, instrument),
          modRatio: num(raw, 'modRatio', path, 2, { min: 0.01, max: 32 }),
          index: num(raw, 'index', path, 1, { min: 0, max: 50 }),
          indexEnd: num(raw, 'indexEnd', path, decay > 0 ? 0.1 : 1, { min: 0, max: 1 }),
          indexDecay: decay,
        };
      }
      case 'periodic': {
        const harmonics = raw['harmonics'];
        const list = Array.isArray(harmonics) ? harmonics.filter((entry): entry is number => typeof entry === 'number') : [];
        if (list.length === 0) {
          issue(`${path}.harmonics`, 'needs a list of harmonic amplitudes');
        }
        return { kind, pitch: pitch(raw, path, instrument), harmonics: list.length > 0 ? list : [1] };
      }
    }
  };

  const filter = (value: RecipeValue | undefined, path: string): SynthFilter | null => {
    const raw = obj(value, path);
    if (raw === null) {
      return null;
    }
    const sweep = obj(raw['sweep'], `${path}.sweep`);
    return {
      type: oneOf(raw, 'type', path, FILTER_TYPES, 'lowpass'),
      freq: num(raw, 'freq', path, 2000, { min: 0.01, max: 20000 }),
      q: num(raw, 'q', path, 0.707, { min: 0.0001, max: 60 }),
      sweepTo: sweep === null ? 0 : num(sweep, 'to', `${path}.sweep`, 0, { min: 0.01, max: 20000 }),
      sweepTime: sweep === null ? 0 : num(sweep, 'time', `${path}.sweep`, 0.1, { min: 0.001, max: 30 }),
      keyTrack: raw['keyTrack'] === true,
    };
  };

  const envelope = (value: RecipeValue | undefined, path: string): SynthEnvelope => {
    const raw = obj(value, path);
    if (raw === null) {
      issue(path, 'a layer needs an amp envelope');
      return { a: 0.005, d: 0.1, s: 0, r: 0.05, peak: 1 };
    }
    return {
      a: num(raw, 'a', path, 0.005, { min: 0.001, max: 30 }),
      d: num(raw, 'd', path, 0.1, { min: 0, max: 30 }),
      s: num(raw, 's', path, 0, { min: 0, max: 1 }),
      r: num(raw, 'r', path, 0.05, { min: 0.005, max: 30 }),
      peak: num(raw, 'peak', path, 1, { min: 0, max: 1 }),
    };
  };

  const lfos = (value: RecipeValue | undefined, path: string): SynthLfo[] => {
    if (value === undefined) {
      return [];
    }
    if (!Array.isArray(value)) {
      issue(path, 'expected a list');
      return [];
    }
    return (value as readonly RecipeValue[]).map((entry, index) => {
      const lfoPath = `${path}[${String(index)}]`;
      const raw = obj(entry, lfoPath) ?? {};
      return {
        target: oneOf(raw, 'target', lfoPath, LFO_TARGETS, 'pitch'),
        rate: num(raw, 'rate', lfoPath, 5, { min: 0.01, max: 40 }),
        depth: num(raw, 'depth', lfoPath, 10, { min: 0, max: 10000 }),
      };
    });
  };

  const known = new Set(['source', 'filter', 'amp', 'lfo', 'gainDb', 'delay']);

  return {
    issue,
    layer(raw: RecipeObject, path: string, instrument: boolean): SynthLayer {
      for (const key of Object.keys(raw)) {
        if (!known.has(key)) {
          issue(`${path}.${key}`, 'unknown layer field');
        }
      }
      return {
        source: source(raw['source'], `${path}.source`, instrument),
        filter: filter(raw['filter'], `${path}.filter`),
        amp: envelope(raw['amp'], `${path}.amp`),
        lfos: lfos(raw['lfo'], `${path}.lfo`),
        gain: dbToGain(num(raw, 'gainDb', path, 0, { min: -60, max: 12 })),
        delay: num(raw, 'delay', path, 0, { min: 0, max: 10 }),
      };
    },
    fx(raw: RecipeObject, path: string): SynthFx {
      const kind = oneOf(raw, 'kind', path, ['saturate', 'echo', 'reverbSend'] as const, 'saturate');
      switch (kind) {
        case 'saturate':
          return {
            kind,
            curve: oneOf(raw, 'curve', path, ['soft', 'hard'] as const, 'soft'),
            amount: num(raw, 'amount', path, 0.2, { min: 0, max: 1 }),
          };
        case 'echo':
          return {
            kind,
            time: num(raw, 'time', path, 0.25, { min: 0.01, max: 2 }),
            feedback: num(raw, 'feedback', path, 0.3, { min: 0, max: 0.9 }),
            mix: num(raw, 'mix', path, 0.3, { min: 0, max: 1 }),
          };
        case 'reverbSend':
          return { kind, amount: num(raw, 'amount', path, 0.2, { min: 0, max: 1 }) };
      }
    },
    /** `params.duration: { min, max }` (s, real time). */
    durationInput(value: RecipeValue | undefined): DurationInput | null {
      const raw = obj(value, 'params.duration');
      if (raw === null) {
        return null;
      }
      const min = num(raw, 'min', 'params.duration', 0.1, { min: 0.01, max: 60 });
      const max = num(raw, 'max', 'params.duration', 10, { min: 0.01, max: 60 });
      if (max < min) {
        issue('params.duration', 'max must be ≥ min');
      }
      return { min, max: Math.max(min, max) };
    },
    /** `params.inputs: { <name>: { target, in: [min, max], out: [min, max], initial? } }`. */
    inputs(value: RecipeValue | undefined): LiveInput[] {
      const raw = obj(value, 'params.inputs');
      if (raw === null) {
        return [];
      }
      const result: LiveInput[] = [];
      for (const [name, entry] of Object.entries(raw)) {
        const path = `params.inputs.${name}`;
        const input = obj(entry, path) ?? {};
        const range = (key: 'in' | 'out', fallback: readonly [number, number]): readonly [number, number] => {
          const list = input[key];
          if (
            Array.isArray(list) &&
            list.length === 2 &&
            list.every((item): item is number => typeof item === 'number' && Number.isFinite(item))
          ) {
            return [list[0] as number, list[1] as number];
          }
          if (list !== undefined) {
            issue(`${path}.${key}`, 'expected [min, max]');
          }
          return fallback;
        };
        const target = oneOf(input, 'target', path, LIVE_TARGETS, 'gain');
        const [inMin, inMax] = range('in', [0, 1]);
        const [outMin, outMax] = range('out', target === 'gain' ? [1, 1] : [0, 0]);
        if (inMax <= inMin) {
          issue(`${path}.in`, 'max must be > min');
        }
        if (target === 'gain' && (outMin < 0 || outMax < 0 || outMin > 4 || outMax > 4)) {
          issue(`${path}.out`, 'gain factors must be within 0…4');
        }
        if (target !== 'gain' && (Math.abs(outMin) > 4800 || Math.abs(outMax) > 4800)) {
          issue(`${path}.out`, 'cent offsets must be within ±4800');
        }
        result.push({
          name,
          target,
          inMin,
          inMax: inMax > inMin ? inMax : inMin + 1,
          outMin,
          outMax,
          initial: num(input, 'initial', path, inMin),
        });
      }
      return result;
    },
    ladder(value: RecipeValue | undefined): PitchLadder | null {
      const raw = obj(value, 'params.ladder');
      if (raw === null) {
        return null;
      }
      const steps = raw['semitones'];
      const semitones = Array.isArray(steps) ? steps.filter((entry): entry is number => typeof entry === 'number') : [];
      if (semitones.length === 0) {
        issue('params.ladder.semitones', 'needs a list of semitone offsets');
      }
      return {
        window: num(raw, 'window', 'params.ladder', 0.3, { min: 0.01, max: 5 }),
        semitones: semitones.length > 0 ? semitones : [0],
      };
    },
  };
}
