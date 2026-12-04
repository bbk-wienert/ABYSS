/* Scales and note frequencies for the sequencer (AUDIO_DESIGN.md 2.3, 8.5). */

const MODES: Readonly<Record<string, readonly number[]>> = {
  ionian: [0, 2, 4, 5, 7, 9, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
};

const NOTE_NAMES: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Reference key in which key-tracked patches are authored (Lost Forest, D dorian). */
export const REFERENCE_KEY_SEMITONE = 2;

export function modeIntervals(mode: string): readonly number[] | undefined {
  return MODES[mode];
}

/** 'D', 'F#', 'Bb' → semitone 0–11; undefined if malformed. */
export function keySemitone(key: string): number | undefined {
  const base = NOTE_NAMES[key.charAt(0).toUpperCase()];
  if (base === undefined || key.length > 2) {
    return undefined;
  }
  const accidental = key.charAt(1);
  if (accidental === '') {
    return base;
  }
  if (accidental === '#') {
    return (base + 1) % 12;
  }
  if (accidental === 'b') {
    return (base + 11) % 12;
  }
  return undefined;
}

/**
 * Frequency of a scale degree. `degree` is 1-based (8 = root one octave up,
 * 0 = seventh below); `octave` is the scientific octave of the root (D2 = 73.4 Hz).
 */
export function degreeFrequency(rootSemitone: number, intervals: readonly number[], degree: number, octave: number): number {
  const index = Math.round(degree) - 1;
  const size = intervals.length;
  const wrapped = ((index % size) + size) % size;
  const octaveShift = Math.floor(index / size);
  const midi = 12 * (octave + 1) + rootSemitone + (intervals[wrapped] ?? 0) + 12 * octaveShift;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Smallest transposition (−6 … +5 semitones) from the reference key to `key`. */
export function transpositionFromReference(key: string): number {
  const semitone = keySemitone(key);
  if (semitone === undefined) {
    return 0;
  }
  const diff = (((semitone - REFERENCE_KEY_SEMITONE) % 12) + 12) % 12;
  return diff > 5 ? diff - 12 : diff;
}
