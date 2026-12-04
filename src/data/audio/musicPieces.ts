import { musicPieceId, soundId, type MusicPatternDef, type MusicPieceDef } from '@/shared/content';

/*
 * Music pieces with their patterns (AUDIO_DESIGN.md 8.5; owner: audio-designer).
 * Notes: `[step, degree, octave, length, velocity]`; steps are sixteenths
 * (fractional steps drag a note behind the grid), degrees are 1-based in the
 * piece's mode (0 = seventh below), octave is the root's scientific octave.
 * No lyrics, no vocal syllables (DECISIONS Z2).
 */

type Note = readonly [number, number, number, number, number];

const STEPS_PER_BAR = 16;

/** Repeats a rhythm over bars, one chord (list of degrees) per bar. */
function ostinato(
  offsets: readonly number[],
  chords: readonly (readonly number[])[],
  velocities: readonly number[],
  length: number,
  octave: number,
): Note[] {
  return chords.flatMap((degrees, bar) =>
    offsets.map((offset, index): Note => [
      bar * STEPS_PER_BAR + offset,
      degrees[index] ?? 1,
      octave,
      length,
      velocities[index] ?? 0.5,
    ]),
  );
}

/** Heartbeat (low D, muffled, no double beat) and dragged wood/bone knocks. */
function pulseBar(bar: number, notes: readonly Note[]): Note[] {
  return notes.map(([step, degree, octave, length, velocity]): Note => [bar * STEPS_PER_BAR + step, degree, octave, length, velocity]);
}

const lostForestPatterns: readonly MusicPatternDef[] = [
  // l0 – ground: drone on D with fifth; variant b dips to C (dorian colour).
  { id: 'lf_l0_a', bars: 4, notes: [[0, 1, 2, 60, 0.8], [0, 5, 2, 60, 0.5]] },
  { id: 'lf_l0_b', bars: 4, notes: [[0, 1, 2, 28, 0.8], [0, 5, 2, 60, 0.45], [32, 0, 2, 28, 0.7]] },
  // l1 – pulse ("verschleppte Viertel": knocks half a sixteenth late).
  {
    id: 'lf_l1_a',
    bars: 4,
    notes: [0, 1, 2, 3].flatMap((bar) =>
      pulseBar(bar, [
        [0, 1, 2, 2, 0.9],
        [4.5, 5, 5, 1, 0.35],
        [8, 1, 2, 2, 0.55],
        [12.5, 4, 5, 1, 0.3],
        ...(bar === 3 ? ([[14.5, 6, 5, 1, 0.25]] as const) : []),
      ]),
    ),
  },
  {
    id: 'lf_l1_b',
    bars: 4,
    notes: [0, 1, 2, 3].flatMap((bar) =>
      pulseBar(bar, [
        [0, 1, 2, 2, 0.85],
        [6.5, 5, 5, 1, 0.3],
        [10.5, 4, 5, 1, 0.25],
        ...(bar % 2 === 1 ? ([[12, 1, 2, 2, 0.4]] as const) : []),
      ]),
    ),
  },
  // l2 – harmony: pizzicato violas, Dm – Dm(6) – C – Dsus.
  {
    id: 'lf_l2_a',
    bars: 4,
    notes: ostinato(
      [0, 3, 6.5, 8, 11, 14.5],
      [
        [1, 5, 3, 8, 5, 3],
        [1, 5, 3, 8, 6, 5],
        [0, 4, 2, 7, 4, 2],
        [1, 5, 4, 8, 5, 2],
      ],
      [0.75, 0.5, 0.55, 0.65, 0.5, 0.45],
      2,
      3,
    ),
  },
  {
    id: 'lf_l2_b',
    bars: 4,
    notes: ostinato(
      [0, 6.5, 8, 14.5],
      [
        [1, 3, 5, 3],
        [1, 3, 6, 5],
        [0, 2, 4, 2],
        [1, 4, 5, 2],
      ],
      [0.7, 0.5, 0.6, 0.45],
      3,
      3,
    ),
  },
  // l3 – lead: bass flute; "rest" leaves the fog room to breathe.
  {
    id: 'lf_l3_a',
    bars: 4,
    notes: [
      [0, 5, 3, 12, 0.7],
      [12, 3, 3, 4, 0.55],
      [16, 2, 3, 8, 0.6],
      [24, 1, 3, 8, 0.55],
      [32, 0, 3, 8, 0.6],
      [40, 1, 3, 4, 0.5],
      [44, 3, 3, 4, 0.55],
      [48, 2, 3, 14, 0.6],
    ],
  },
  {
    id: 'lf_l3_b',
    bars: 4,
    notes: [
      [32, 8, 3, 6, 0.6],
      [38, 7, 3, 2, 0.45],
      [40, 5, 3, 8, 0.55],
      [48, 6, 3, 6, 0.55],
      [54, 5, 3, 8, 0.5],
    ],
  },
  { id: 'lf_l3_rest', bars: 4, notes: [] },
  // Spark motif as a three-note celesta fragment that breaks off in the fog (1–5–6).
  { id: 'lf_spark_a', bars: 4, notes: [[40, 1, 5, 2, 0.5], [42, 5, 5, 2, 0.45], [44, 6, 5, 6, 0.4]] },
  { id: 'lf_spark_rest', bars: 4, notes: [] },
];

export const musicPieces: readonly MusicPieceDef[] = [
  {
    // Region 1 "Verloren im Nebel" (AUDIO 3.3.1): 70 BPM, 4/4, D dorian.
    // The game logic owns the beat (TA 17.5): the piece follows `regionBeat`;
    // without beats it free-runs at 70 BPM after 1.5 s and re-aligns on the next bar.
    id: musicPieceId('music_lost_forest'),
    key: 'D',
    mode: 'dorian',
    meter: [4, 4],
    stepsPerBeat: 4,
    phraseBars: 4,
    tempo: { source: 'region_beat' },
    layers: {
      l0: { instrument: soundId('inst_lost_forest_drone'), patterns: ['lf_l0_a', 'lf_l0_a', 'lf_l0_b'], pick: 'sequence', gainDb: -2 },
      l1: { instrument: soundId('inst_forest_perc'), patterns: ['lf_l1_a', 'lf_l1_b'], pick: 'weighted_no_repeat', pulse: true },
      l2: { instrument: soundId('inst_viola_pizz'), patterns: ['lf_l2_a', 'lf_l2_b'], pick: 'weighted_no_repeat', gainDb: -3 },
      l3: { instrument: soundId('inst_bass_flute'), patterns: ['lf_l3_a', 'lf_l3_b', 'lf_l3_rest'], pick: 'weighted_no_repeat', gainDb: -2 },
      l3_spark: {
        instrument: soundId('inst_celesta'),
        patterns: ['lf_spark_rest', 'lf_spark_rest', 'lf_spark_a'],
        pick: 'sequence',
        gainDb: -4,
      },
    },
    patterns: lostForestPatterns,
    transitions: { freeRunBpm: 70, waitForBeat: 1.5, fadeIn: 3, fadeOut: 2 },
  },
];
