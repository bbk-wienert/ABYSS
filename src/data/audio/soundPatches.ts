import { soundId, type RecipeObject, type SoundPatchDef } from '@/shared/content';

/*
 * Sound patches incl. instruments (AUDIO_DESIGN.md 8.4; owner: audio-designer).
 * Everything is synthesised at runtime (DECISIONS Q16). Recipe fields:
 * layers[].source { kind: osc|noise|fm|periodic, freq (Hz) | ratio (× note),
 * glide { to, time }, detune }, filter { type, freq, q, sweep, keyTrack },
 * amp { a, d, s, r, peak }, lfo[] { target: pitch|filter|gain, rate, depth },
 * gainDb, delay; fx[] saturate|echo|reverbSend; params { ladder, keyTracked,
 * duration { min, max } (live one-shots stretched to `PlaySfxOptions.duration`),
 * inputs { <name>: { target: gain|pitch|filter, in: [min, max], out: [min, max],
 * initial } } (loops; game values in `in` map linearly onto `out`: gain factor
 * or cents) }. Values are start values for the mix pass (AUDIO 7.4).
 *
 * M2 F1 scope: core actions (hits, dash, level-up, essence, UI, warnings) and
 * the instruments of `music_lost_forest`.
 */

/** Spark ladder: D dorian, the scale of the spark motif (AUDIO 1.3, 6.13). */
const SPARK_LADDER: RecipeObject = { window: 0.3, semitones: [0, 2, 3, 5, 7, 9, 10, 12] };

/** Shared "spark bell" layer (AUDIO 2.4: FM, non-integer ratio, exponential decay). */
function sparkBell(freq: number, delay: number, gainDb: number, decay = 0.9): RecipeObject {
  return {
    source: { kind: 'fm', freq, modRatio: 3.5, index: 1.4, indexDecay: decay * 0.6 },
    amp: { a: 0.003, d: decay, s: 0, r: 0.25 },
    gainDb,
    delay,
  };
}

const hits: readonly SoundPatchDef[] = [
  {
    // Player hits an enemy: dull flesh/armour impact, fallback of all physical hits (AUDIO 6.7).
    id: soundId('sfx_impact_physical'),
    bus: 'world',
    priority: 'feedback',
    render: 'baked',
    variants: 3,
    pitchRange: 0.08,
    volumeDb: -8,
    volumeRangeDb: 1.5,
    noRepeat: true,
    minInterval: 0.04,
    voiceLimit: 4,
    steal: 'oldest',
    duration: 0.22,
    layers: [
      { source: { kind: 'osc', wave: 'sine', freq: 140, glide: { to: 58, time: 0.08 } }, amp: { a: 0.002, d: 0.12, s: 0, r: 0.04 } },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 900, q: 1.1, sweep: { to: 380, time: 0.1 } },
        amp: { a: 0.001, d: 0.08, s: 0, r: 0.03 },
        gainDb: -3,
      },
      // 150–400 Hz overtone so the thump survives laptop speakers (AUDIO 2.2).
      { source: { kind: 'osc', wave: 'triangle', freq: 290, glide: { to: 160, time: 0.06 } }, amp: { a: 0.001, d: 0.05, s: 0, r: 0.02 }, gainDb: -9 },
    ],
    variation: { 'layers.1.filter.freq': 0.2, 'layers.0.source.freq': 0.1, 'layers.1.amp.d': 0.25 },
    cluster: soundId('sfx_impact_physical_cluster'),
    spatial: true,
    aggregate: true,
    captionKey: null,
    visualCue: null,
  },
  {
    // ≥ 8 bundled hits: one dense, wider impact instead of many (AUDIO 7.3).
    id: soundId('sfx_impact_physical_cluster'),
    bus: 'world',
    priority: 'feedback',
    render: 'baked',
    variants: 2,
    pitchRange: 0.06,
    volumeDb: -7,
    volumeRangeDb: 1,
    minInterval: 0.05,
    voiceLimit: 1,
    steal: 'oldest',
    duration: 0.42,
    layers: [
      { source: { kind: 'osc', wave: 'sine', freq: 115, glide: { to: 48, time: 0.14 } }, amp: { a: 0.002, d: 0.22, s: 0, r: 0.06 } },
      {
        source: { kind: 'noise', color: 'brown' },
        filter: { type: 'lowpass', freq: 900, q: 0.8, sweep: { to: 250, time: 0.25 } },
        amp: { a: 0.002, d: 0.24, s: 0, r: 0.08 },
        gainDb: -1,
      },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 1100, q: 1.4 },
        amp: { a: 0.001, d: 0.05, s: 0, r: 0.02 },
        gainDb: -5,
        delay: 0.03,
      },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 750, q: 1.4 },
        amp: { a: 0.001, d: 0.06, s: 0, r: 0.02 },
        gainDb: -6,
        delay: 0.075,
      },
    ],
    variation: { 'layers.2.filter.freq': 0.2, 'layers.3.filter.freq': 0.2 },
    aggregate: true,
    captionKey: null,
    visualCue: null,
  },
  {
    // Critical hit: bright, dry snap on top of the hit layer (AUDIO 6.7).
    id: soundId('sfx_impact_crit'),
    bus: 'world',
    priority: 'feedback',
    render: 'baked',
    variants: 2,
    pitchRange: 0.05,
    volumeDb: -10,
    volumeRangeDb: 1,
    minInterval: 0.08,
    voiceLimit: 2,
    steal: 'oldest',
    duration: 0.16,
    layers: [
      {
        source: { kind: 'noise', color: 'white' },
        filter: { type: 'bandpass', freq: 3800, q: 1.5 },
        amp: { a: 0.001, d: 0.03, s: 0, r: 0.015 },
      },
      {
        source: { kind: 'osc', wave: 'square', freq: 1760, glide: { to: 1170, time: 0.04 } },
        filter: { type: 'lowpass', freq: 6000, q: 0.7 },
        amp: { a: 0.001, d: 0.05, s: 0, r: 0.02 },
        gainDb: -12,
      },
    ],
    variation: { 'layers.0.filter.freq': 0.15 },
    captionKey: null,
    visualCue: null,
  },
  {
    // Player takes a hit < 10 % max. health: dull blow, the spark flickers (AUDIO 6.4).
    id: soundId('sfx_player_hurt_small'),
    bus: 'alerts',
    priority: 'alert',
    render: 'baked',
    variants: 3,
    pitchRange: 0.05,
    volumeDb: -6,
    volumeRangeDb: 1,
    minInterval: 0.15,
    voiceLimit: 1,
    steal: 'oldest',
    duration: 0.36,
    layers: [
      { source: { kind: 'osc', wave: 'sine', freq: 110, glide: { to: 55, time: 0.12 } }, amp: { a: 0.002, d: 0.2, s: 0, r: 0.05 } },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'lowpass', freq: 700, q: 0.9 },
        amp: { a: 0.001, d: 0.1, s: 0, r: 0.03 },
        gainDb: -4,
      },
      {
        source: { kind: 'fm', freq: 1320, modRatio: 2.76, index: 1.5, indexDecay: 0.2 },
        amp: { a: 0.005, d: 0.24, s: 0, r: 0.05 },
        lfo: [{ target: 'gain', rate: 18, depth: 0.8 }],
        gainDb: -15,
        delay: 0.02,
      },
    ],
    variation: { 'layers.0.source.freq': 0.08, 'layers.2.source.freq': 0.06 },
    captionKey: 'caption.sfx_player_hurt_small',
    visualCue: 'player_hurt_flash',
  },
  {
    // Player takes a hit ≥ 10 % max. health: heavy blow (mix-wide high cut needs ducking, M2 later).
    id: soundId('sfx_player_hurt_large'),
    bus: 'alerts',
    priority: 'alert',
    render: 'baked',
    variants: 2,
    pitchRange: 0.03,
    volumeDb: -4,
    minInterval: 0.15,
    voiceLimit: 1,
    steal: 'oldest',
    duration: 0.62,
    layers: [
      { source: { kind: 'osc', wave: 'sine', freq: 92, glide: { to: 40, time: 0.25 } }, amp: { a: 0.002, d: 0.34, s: 0, r: 0.08 } },
      { source: { kind: 'osc', wave: 'triangle', freq: 184, glide: { to: 90, time: 0.2 } }, amp: { a: 0.002, d: 0.2, s: 0, r: 0.05 }, gainDb: -6 },
      {
        source: { kind: 'noise', color: 'brown' },
        filter: { type: 'lowpass', freq: 600, q: 0.8, sweep: { to: 150, time: 0.3 } },
        amp: { a: 0.002, d: 0.3, s: 0, r: 0.08 },
        gainDb: -2,
      },
      {
        source: { kind: 'fm', freq: 990, modRatio: 3.1, index: 2, indexDecay: 0.3 },
        amp: { a: 0.01, d: 0.4, s: 0, r: 0.08 },
        lfo: [{ target: 'gain', rate: 14, depth: 0.9 }],
        gainDb: -16,
        delay: 0.04,
      },
    ],
    fx: [{ kind: 'saturate', curve: 'soft', amount: 0.3 }],
    variation: { 'layers.0.source.freq': 0.06 },
    captionKey: 'caption.sfx_player_hurt_large',
    visualCue: 'player_hurt_flash',
  },
];

const movement: readonly SoundPatchDef[] = [
  {
    // Dash: short burst of air with a warm spark tail (AUDIO 6.4).
    id: soundId('sfx_player_dash'),
    bus: 'player',
    priority: 'player',
    render: 'baked',
    variants: 3,
    pitchRange: 0.04,
    volumeDb: -9,
    volumeRangeDb: 1,
    minInterval: 0.1,
    voiceLimit: 1,
    steal: 'oldest',
    duration: 0.34,
    layers: [
      {
        source: { kind: 'noise', color: 'white' },
        filter: { type: 'bandpass', freq: 900, q: 0.8, sweep: { to: 3200, time: 0.12 } },
        amp: { a: 0.012, d: 0.17, s: 0, r: 0.06 },
      },
      {
        source: { kind: 'fm', freq: 1175, modRatio: 2, index: 0.8, indexDecay: 0.25 },
        amp: { a: 0.005, d: 0.22, s: 0, r: 0.05 },
        gainDb: -16,
        delay: 0.06,
      },
      {
        source: { kind: 'noise', color: 'white' },
        filter: { type: 'highpass', freq: 5000, q: 0.7 },
        amp: { a: 0.02, d: 0.18, s: 0, r: 0.04 },
        lfo: [{ target: 'gain', rate: 22, depth: 1 }],
        gainDb: -21,
        delay: 0.05,
      },
    ],
    variation: { 'layers.0.filter.freq': 0.15, 'layers.0.filter.sweep.to': 0.12 },
    captionKey: null,
    visualCue: null,
  },
  {
    // Dash ready again: very quiet glow. Played only if `audio_dash_ready_cue` is on (default off).
    id: soundId('sfx_player_dash_ready'),
    bus: 'player',
    priority: 'feedback',
    render: 'baked',
    variants: 1,
    volumeDb: -22,
    minInterval: 0.5,
    voiceLimit: 1,
    steal: 'none',
    duration: 0.42,
    layers: [
      { source: { kind: 'osc', wave: 'sine', freq: 1760 }, amp: { a: 0.03, d: 0.32, s: 0, r: 0.06 } },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 3500, q: 2 },
        amp: { a: 0.04, d: 0.25, s: 0, r: 0.05 },
        gainDb: -12,
      },
    ],
    params: { keyTracked: true },
    captionKey: null,
    visualCue: 'dash_ready_rim',
  },
];

const progression: readonly SoundPatchDef[] = [
  {
    // Level-up: first three notes of the spark motif (1–5–6), flare (AUDIO 6.14, 1.3).
    id: soundId('sfx_progression_level_up'),
    bus: 'alerts',
    priority: 'alert',
    render: 'baked',
    variants: 1,
    volumeDb: -5,
    minInterval: 0.3,
    voiceLimit: 1,
    steal: 'oldest',
    duration: 1.6,
    layers: [
      sparkBell(587.33, 0, -2),
      sparkBell(880, 0.14, -3),
      sparkBell(987.77, 0.28, -3, 1.1),
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 1200, q: 0.9, sweep: { to: 5000, time: 0.5 } },
        amp: { a: 0.25, d: 0.5, s: 0, r: 0.2 },
        gainDb: -15,
      },
      { source: { kind: 'osc', wave: 'triangle', freq: 293.66 }, amp: { a: 0.08, d: 0.9, s: 0, r: 0.3 }, gainDb: -13 },
    ],
    params: { keyTracked: true },
    captionKey: 'caption.sfx_progression_level_up',
    visualCue: 'level_up_burst',
  },
  {
    // Essence orb (small): glassy note of the spark ladder; climbs per pickup within 0.3 s.
    id: soundId('sfx_pickup_essence_small'),
    bus: 'world',
    priority: 'feedback',
    render: 'baked',
    variants: 1,
    volumeDb: -15,
    minInterval: 0.03,
    voiceLimit: 3,
    steal: 'oldest',
    duration: 0.3,
    layers: [
      { source: { kind: 'fm', freq: 1174.66, modRatio: 2.01, index: 0.6, indexDecay: 0.2 }, amp: { a: 0.002, d: 0.22, s: 0, r: 0.06 } },
      { source: { kind: 'osc', wave: 'sine', freq: 2349.32 }, amp: { a: 0.002, d: 0.1, s: 0, r: 0.03 }, gainDb: -14 },
    ],
    params: { ladder: SPARK_LADDER, keyTracked: true },
    captionKey: null,
    visualCue: null,
  },
  {
    id: soundId('sfx_pickup_essence_medium'),
    bus: 'world',
    priority: 'feedback',
    render: 'baked',
    variants: 1,
    volumeDb: -13,
    minInterval: 0.03,
    voiceLimit: 2,
    steal: 'oldest',
    duration: 0.4,
    layers: [
      { source: { kind: 'fm', freq: 587.33, modRatio: 2.01, index: 0.9, indexDecay: 0.3 }, amp: { a: 0.002, d: 0.3, s: 0, r: 0.08 } },
      { source: { kind: 'osc', wave: 'sine', freq: 1174.66 }, amp: { a: 0.002, d: 0.18, s: 0, r: 0.05 }, gainDb: -8 },
    ],
    params: { ladder: SPARK_LADDER, keyTracked: true },
    captionKey: null,
    visualCue: null,
  },
  {
    id: soundId('sfx_pickup_essence_large'),
    bus: 'world',
    priority: 'feedback',
    render: 'baked',
    variants: 1,
    volumeDb: -11,
    minInterval: 0.03,
    voiceLimit: 2,
    steal: 'oldest',
    duration: 0.55,
    layers: [
      { source: { kind: 'fm', freq: 293.66, modRatio: 2.01, index: 1.2, indexDecay: 0.4 }, amp: { a: 0.003, d: 0.42, s: 0, r: 0.1 } },
      { source: { kind: 'osc', wave: 'sine', freq: 587.33 }, amp: { a: 0.003, d: 0.3, s: 0, r: 0.08 }, gainDb: -5 },
      { source: { kind: 'osc', wave: 'sine', freq: 1174.66 }, amp: { a: 0.002, d: 0.15, s: 0, r: 0.05 }, gainDb: -14 },
    ],
    params: { ladder: SPARK_LADDER, keyTracked: true },
    captionKey: null,
    visualCue: null,
  },
];

/** UI sounds: short (≤ 0.4 s), dry, quiet, spark family (AUDIO 6.15). */
const ui: readonly SoundPatchDef[] = [
  {
    id: soundId('ui_hover'),
    bus: 'ui',
    priority: 'feedback',
    render: 'baked',
    variants: 2,
    pitchRange: 0.03,
    volumeDb: -14,
    minInterval: 0.05,
    voiceLimit: 2,
    steal: 'oldest',
    duration: 0.08,
    layers: [
      {
        source: { kind: 'noise', color: 'white' },
        filter: { type: 'bandpass', freq: 3000, q: 4 },
        amp: { a: 0.001, d: 0.02, s: 0, r: 0.01 },
      },
      { source: { kind: 'osc', wave: 'sine', freq: 2400 }, amp: { a: 0.001, d: 0.03, s: 0, r: 0.01 }, gainDb: -8 },
    ],
    variation: { 'layers.0.filter.freq': 0.1 },
    captionKey: null,
    visualCue: null,
  },
  {
    id: soundId('ui_confirm'),
    bus: 'ui',
    priority: 'player',
    render: 'baked',
    variants: 1,
    volumeDb: -10,
    minInterval: 0.05,
    voiceLimit: 2,
    steal: 'oldest',
    duration: 0.3,
    layers: [
      { source: { kind: 'fm', freq: 880, modRatio: 2, index: 0.7, indexDecay: 0.12 }, amp: { a: 0.002, d: 0.12, s: 0, r: 0.03 } },
      { source: { kind: 'fm', freq: 1174.66, modRatio: 2, index: 0.7, indexDecay: 0.15 }, amp: { a: 0.002, d: 0.18, s: 0, r: 0.05 }, delay: 0.06 },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'highpass', freq: 4000, q: 0.7 },
        amp: { a: 0.001, d: 0.04, s: 0, r: 0.01 },
        gainDb: -16,
      },
    ],
    captionKey: null,
    visualCue: null,
  },
  {
    id: soundId('ui_back'),
    bus: 'ui',
    priority: 'feedback',
    render: 'baked',
    variants: 1,
    volumeDb: -12,
    minInterval: 0.05,
    voiceLimit: 2,
    steal: 'oldest',
    duration: 0.18,
    layers: [
      {
        source: { kind: 'osc', wave: 'triangle', freq: 660, glide: { to: 440, time: 0.08 } },
        filter: { type: 'lowpass', freq: 3000, q: 0.7 },
        amp: { a: 0.002, d: 0.12, s: 0, r: 0.04 },
      },
    ],
    captionKey: null,
    visualCue: null,
  },
  {
    // Not possible (locked, too little currency, dash blocked): dull double knock.
    id: soundId('ui_denied'),
    bus: 'ui',
    priority: 'player',
    render: 'baked',
    variants: 1,
    volumeDb: -11,
    minInterval: 0.05,
    voiceLimit: 2,
    steal: 'oldest',
    duration: 0.22,
    layers: [
      {
        source: { kind: 'osc', wave: 'square', freq: 220 },
        filter: { type: 'lowpass', freq: 900, q: 1 },
        amp: { a: 0.001, d: 0.05, s: 0, r: 0.02 },
      },
      {
        source: { kind: 'osc', wave: 'square', freq: 208 },
        filter: { type: 'lowpass', freq: 800, q: 1 },
        amp: { a: 0.001, d: 0.06, s: 0, r: 0.03 },
        delay: 0.09,
      },
      { source: { kind: 'osc', wave: 'sine', freq: 311.13 }, amp: { a: 0.001, d: 0.06, s: 0, r: 0.02 }, gainDb: -9, delay: 0.09 },
    ],
    captionKey: null,
    visualCue: 'ui_denied_shake',
  },
];

/**
 * Danger warnings (AUDIO 6.12.1): rising pitch and filter over the whole
 * telegraph. `duration` is the canon minimum (0.6 s minor, 1.0 s major); the
 * cue's real telegraph length (`SoundCue.duration`, real time) stretches all
 * envelope, glide and sweep times within `params.duration`.
 */
const warnings: readonly SoundPatchDef[] = [
  {
    id: soundId('sfx_telegraph_minor'),
    bus: 'alerts',
    priority: 'alert',
    render: 'live',
    variants: 1,
    volumeDb: -9,
    minInterval: 0.1,
    voiceLimit: 4,
    steal: 'oldest',
    duration: 0.6,
    params: { duration: { min: 0.3, max: 6 } },
    layers: [
      {
        source: { kind: 'osc', wave: 'sawtooth', freq: 220, glide: { to: 440, time: 0.55 } },
        filter: { type: 'lowpass', freq: 600, q: 2, sweep: { to: 2600, time: 0.55 } },
        amp: { a: 0.35, d: 0.15, s: 0.7, r: 0.05 },
      },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 800, q: 2, sweep: { to: 3000, time: 0.55 } },
        amp: { a: 0.4, d: 0.1, s: 0.6, r: 0.05 },
        gainDb: -10,
      },
    ],
    captionKey: 'caption.sfx_telegraph_minor',
    visualCue: 'telegraph_marker',
  },
  {
    id: soundId('sfx_telegraph_major'),
    bus: 'alerts',
    priority: 'critical',
    render: 'live',
    variants: 1,
    volumeDb: -6,
    minInterval: 0.1,
    voiceLimit: 2,
    steal: 'oldest',
    duration: 1,
    params: { duration: { min: 0.5, max: 8 } },
    layers: [
      {
        source: { kind: 'osc', wave: 'sawtooth', freq: 110, glide: { to: 330, time: 0.95 } },
        filter: { type: 'lowpass', freq: 400, q: 3, sweep: { to: 3000, time: 0.95 } },
        amp: { a: 0.6, d: 0.2, s: 0.8, r: 0.06 },
      },
      { source: { kind: 'osc', wave: 'sine', freq: 55, glide: { to: 110, time: 0.95 } }, amp: { a: 0.5, d: 0.2, s: 0.9, r: 0.06 }, gainDb: -2 },
      {
        source: { kind: 'noise', color: 'brown' },
        filter: { type: 'bandpass', freq: 500, q: 1.5, sweep: { to: 2500, time: 0.95 } },
        amp: { a: 0.8, d: 0.1, s: 0.8, r: 0.06 },
        gainDb: -8,
      },
    ],
    fx: [{ kind: 'saturate', curve: 'soft', amount: 0.25 }],
    captionKey: 'caption.sfx_telegraph_major',
    visualCue: 'telegraph_marker_major',
  },
  {
    // Shared ignition tick 0.2 s before every attack (AUDIO 6.12.1 rule 3).
    id: soundId('sfx_telegraph_tick'),
    bus: 'alerts',
    priority: 'alert',
    render: 'baked',
    variants: 1,
    volumeDb: -8,
    voiceLimit: 4,
    steal: 'oldest',
    duration: 0.08,
    layers: [
      {
        source: { kind: 'noise', color: 'white' },
        filter: { type: 'bandpass', freq: 4000, q: 3 },
        amp: { a: 0.001, d: 0.015, s: 0, r: 0.01 },
      },
      { source: { kind: 'osc', wave: 'sine', freq: 1600 }, amp: { a: 0.001, d: 0.02, s: 0, r: 0.01 }, gainDb: -6 },
    ],
    captionKey: null,
    visualCue: 'telegraph_marker',
  },
];

/**
 * World loops (AUDIO 6.9, 3.7): started and stopped with `startLoop`/`stopLoop`
 * (`SoundCueBatch.loops`), paused with the game, live inputs ≤ 10 Hz.
 */
const loops: readonly SoundPatchDef[] = [
  {
    // Aura form: quiet hum in D with a drifting shimmer; louder with more auras (input `count`).
    id: soundId('amb_form_aura_loop'),
    bus: 'world',
    priority: 'ambient',
    render: 'live',
    volumeDb: -22,
    voiceLimit: 2,
    steal: 'oldest',
    loop: true,
    layers: [
      {
        source: { kind: 'osc', wave: 'triangle', freq: 146.83, detune: -5 },
        filter: { type: 'lowpass', freq: 700, q: 0.7 },
        amp: { a: 0.6, d: 0.4, s: 0.8, r: 0.6 },
        lfo: [{ target: 'gain', rate: 0.7, depth: 0.3 }],
      },
      { source: { kind: 'osc', wave: 'sine', freq: 220, detune: 6 }, amp: { a: 0.8, d: 0.4, s: 0.7, r: 0.6 }, gainDb: -6 },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 1800, q: 4 },
        amp: { a: 1, d: 0.5, s: 0.6, r: 0.6 },
        lfo: [{ target: 'filter', rate: 0.23, depth: 400 }],
        gainDb: -18,
      },
    ],
    params: {
      keyTracked: true,
      inputs: {
        count: { target: 'gain', in: [1, 4], out: [0.6, 1], initial: 1 },
        level: { target: 'filter', in: [0, 1], out: [0, 700], initial: 0 },
      },
    },
    captionKey: null,
    visualCue: null,
  },
];

/**
 * Instruments of `music_lost_forest` (AUDIO 3.3.1, 2.4). Instruments are live
 * loops: the note sets the pitch (`ratio`), note-off starts the release.
 */
const instruments: readonly SoundPatchDef[] = [
  {
    // l0: hurdy-gurdy drone with fog (two detuned saws, organ-like overtone, buzzing noise).
    id: soundId('inst_lost_forest_drone'),
    bus: 'music',
    priority: 'feedback',
    render: 'live',
    volumeDb: -17,
    voiceLimit: 4,
    steal: 'oldest',
    loop: true,
    layers: [
      {
        source: { kind: 'osc', wave: 'sawtooth', ratio: 1, detune: -6 },
        filter: { type: 'lowpass', freq: 650, q: 0.8 },
        amp: { a: 1.5, d: 0.6, s: 0.8, r: 2 },
        lfo: [{ target: 'filter', rate: 0.09, depth: 180 }],
      },
      {
        source: { kind: 'osc', wave: 'sawtooth', ratio: 1, detune: 7 },
        filter: { type: 'lowpass', freq: 600, q: 0.8 },
        amp: { a: 1.8, d: 0.6, s: 0.8, r: 2 },
        gainDb: -1,
      },
      { source: { kind: 'periodic', ratio: 2, harmonics: [1, 0.5, 0.3, 0.2] }, amp: { a: 2, d: 0.5, s: 0.7, r: 2 }, gainDb: -12 },
      {
        source: { kind: 'noise', color: 'brown' },
        filter: { type: 'bandpass', freq: 500, q: 1.2 },
        amp: { a: 2.5, d: 0.5, s: 0.8, r: 2 },
        lfo: [{ target: 'gain', rate: 0.15, depth: 0.6 }],
        gainDb: -16,
      },
    ],
    fx: [{ kind: 'reverbSend', amount: 0.35 }],
    captionKey: null,
    visualCue: null,
  },
  {
    // l1: muffled frame-drum heartbeat (low notes) and wood/bone knocks (high notes).
    id: soundId('inst_forest_perc'),
    bus: 'music',
    priority: 'feedback',
    render: 'live',
    volumeDb: -11,
    voiceLimit: 3,
    steal: 'oldest',
    loop: true,
    layers: [
      { source: { kind: 'osc', wave: 'sine', ratio: 1, glide: { to: 0.55, time: 0.08 } }, amp: { a: 0.002, d: 0.22, s: 0, r: 0.08 } },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 4, q: 6, keyTrack: true },
        amp: { a: 0.001, d: 0.04, s: 0, r: 0.02 },
        gainDb: -5,
      },
    ],
    fx: [{ kind: 'reverbSend', amount: 0.2 }],
    captionKey: null,
    visualCue: null,
  },
  {
    // l2: plucked violas (triangle + saw through a quickly closing low-pass).
    id: soundId('inst_viola_pizz'),
    bus: 'music',
    priority: 'ambient',
    render: 'live',
    volumeDb: -14,
    voiceLimit: 4,
    steal: 'oldest',
    loop: true,
    layers: [
      {
        source: { kind: 'osc', wave: 'triangle', ratio: 1 },
        filter: { type: 'lowpass', freq: 6, q: 1.5, keyTrack: true, sweep: { to: 1.5, time: 0.15 } },
        amp: { a: 0.003, d: 0.35, s: 0, r: 0.1 },
      },
      {
        source: { kind: 'osc', wave: 'sawtooth', ratio: 1 },
        filter: { type: 'lowpass', freq: 5, q: 1, keyTrack: true, sweep: { to: 1.2, time: 0.1 } },
        amp: { a: 0.002, d: 0.2, s: 0, r: 0.08 },
        gainDb: -8,
      },
    ],
    fx: [{ kind: 'reverbSend', amount: 0.3 }],
    captionKey: null,
    visualCue: null,
  },
  {
    // l3: bass flute (sine + soft second harmonic, vibrato, breath noise).
    id: soundId('inst_bass_flute'),
    bus: 'music',
    priority: 'feedback',
    render: 'live',
    volumeDb: -13,
    voiceLimit: 2,
    steal: 'oldest',
    loop: true,
    layers: [
      {
        source: { kind: 'osc', wave: 'sine', ratio: 1 },
        amp: { a: 0.18, d: 0.3, s: 0.75, r: 0.4 },
        lfo: [{ target: 'pitch', rate: 4.5, depth: 12 }],
      },
      { source: { kind: 'osc', wave: 'triangle', ratio: 2 }, amp: { a: 0.25, d: 0.3, s: 0.6, r: 0.35 }, gainDb: -15 },
      {
        source: { kind: 'noise', color: 'pink' },
        filter: { type: 'bandpass', freq: 2, q: 2, keyTrack: true },
        amp: { a: 0.08, d: 0.25, s: 0.4, r: 0.3 },
        gainDb: -18,
      },
    ],
    fx: [{ kind: 'reverbSend', amount: 0.45 }],
    captionKey: null,
    visualCue: null,
  },
  {
    // Spark fragment: celesta (FM bell) – the warm family (AUDIO 2.1).
    id: soundId('inst_celesta'),
    bus: 'music',
    priority: 'feedback',
    render: 'live',
    volumeDb: -15,
    voiceLimit: 3,
    steal: 'oldest',
    loop: true,
    layers: [
      { source: { kind: 'fm', ratio: 1, modRatio: 4, index: 1.1, indexDecay: 0.8 }, amp: { a: 0.002, d: 1.2, s: 0, r: 0.5 } },
      { source: { kind: 'osc', wave: 'sine', ratio: 2 }, amp: { a: 0.002, d: 0.6, s: 0, r: 0.3 }, gainDb: -12 },
    ],
    fx: [{ kind: 'reverbSend', amount: 0.5 }],
    captionKey: null,
    visualCue: null,
  },
];

export const soundPatches: readonly SoundPatchDef[] = [
  ...hits,
  ...movement,
  ...progression,
  ...ui,
  ...warnings,
  ...loops,
  ...instruments,
];
