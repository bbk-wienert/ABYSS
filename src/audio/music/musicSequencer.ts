import type { MusicLayerDef, MusicPieceDef, MusicPatternDef } from '@/shared/content';
import type { BeatInfo } from '@/shared/events';
import type { Rng } from '@/shared/utils';
import { degreeFrequency, keySemitone, modeIntervals } from './musicTheory';

/*
 * MusicSequencer (AUDIO_DESIGN.md 8.5, 8.6; TA 17.5) – pure planning logic.
 * "Two clocks": the director calls `schedule(now, lookahead)` every 25 ms with
 * the audio time; notes up to `now + lookahead` are handed to `onNote` with
 * exact audio times. Beat events from the game logic only correct the clock:
 * phase error ≤ 50 ms → tempo nudge of at most ±2 % (smoothed over 4 beats);
 * larger error or a new bpm → hard restart on beat 1 of the next bar.
 */

/** Reused for every note; consumers must not keep a reference. */
export interface NoteEvent {
  layer: string;
  instrument: string;
  /** Audio time of the note-on. */
  time: number;
  /** Seconds until note-off (release follows). */
  length: number;
  frequency: number;
  /** 0–1 velocity × layer gain (linear). */
  gain: number;
}

export const MAX_TEMPO_CORRECTION = 0.02;
export const HARD_RESYNC_THRESHOLD = 0.05;
const SMOOTHING_BEATS = 4;
/** Notes this far in the past are skipped, never caught up (AUDIO 8.6). */
const LATE_TOLERANCE = 0.005;
/** Start offset of a free-running piece after `start`. */
const START_DELAY = 0.05;

interface CompiledPattern {
  readonly steps: number;
  readonly notes: readonly (readonly [number, number, number, number, number])[];
}

interface LayerState {
  readonly name: string;
  readonly def: MusicLayerDef;
  readonly patterns: readonly CompiledPattern[];
  readonly gain: number;
  patternIndex: number;
  patternStartStep: number;
  noteIndex: number;
}

export interface SequencerIssue {
  readonly path: string;
  readonly message: string;
}

export class MusicSequencer {
  readonly piece: MusicPieceDef;
  readonly issues: readonly SequencerIssue[];
  private readonly rng: Rng;
  private readonly onNote: (note: NoteEvent) => void;
  private readonly layers: LayerState[] = [];
  private readonly rootSemitone: number;
  private readonly intervals: readonly number[];
  private readonly stepsPerBeat: number;
  private readonly beatsPerBar: number;
  private readonly note: NoteEvent = { layer: '', instrument: '', time: 0, length: 0, frequency: 0, gain: 0 };
  private readonly errors: number[] = [];

  private running = false;
  private waitDeadline: number | null = null;
  private anchorTime = 0;
  private anchorStep = 0;
  private secondsPerStep = 0;
  private baseSecondsPerStep = 0;
  private horizonStep = 0;
  private skipUntilStep = 0;
  /** Last measured phase error in s (observed − planned beat). */
  lastPhaseError = 0;
  hardResyncs = 0;

  constructor(piece: MusicPieceDef, rng: Rng, onNote: (note: NoteEvent) => void) {
    this.piece = piece;
    this.rng = rng;
    this.onNote = onNote;
    const issues: SequencerIssue[] = [];
    const path = `music[${piece.id}]`;
    const root = keySemitone(piece.key);
    if (root === undefined) {
      issues.push({ path: `${path}.key`, message: `unknown key "${piece.key}"` });
    }
    const intervals = modeIntervals(piece.mode);
    if (intervals === undefined) {
      issues.push({ path: `${path}.mode`, message: `unknown mode "${piece.mode}"` });
    }
    this.rootSemitone = root ?? 0;
    this.intervals = intervals ?? [0, 2, 4, 5, 7, 9, 11];
    this.stepsPerBeat = piece.stepsPerBeat;
    this.beatsPerBar = piece.meter[0];
    const stepsPerBar = this.stepsPerBeat * this.beatsPerBar;
    const patterns = new Map<string, CompiledPattern>();
    piece.patterns.forEach((pattern: MusicPatternDef, index) => {
      const steps = pattern.bars * stepsPerBar;
      let previous = -1;
      pattern.notes.forEach((note, noteIndex) => {
        if (note[0] < previous) {
          issues.push({ path: `${path}.patterns[${String(index)}].notes[${String(noteIndex)}]`, message: 'notes must be sorted by step' });
        }
        if (note[0] < 0 || note[0] >= steps) {
          issues.push({ path: `${path}.patterns[${String(index)}].notes[${String(noteIndex)}]`, message: 'step outside the pattern' });
        }
        previous = note[0];
      });
      patterns.set(pattern.id, { steps, notes: pattern.notes });
    });
    for (const [name, def] of Object.entries(piece.layers)) {
      const layerPatterns = def.patterns.flatMap((id) => {
        const pattern = patterns.get(id);
        return pattern === undefined ? [] : [pattern];
      });
      if (layerPatterns.length === 0) {
        issues.push({ path: `${path}.layers.${name}`, message: 'layer has no patterns' });
        continue;
      }
      this.layers.push({
        name,
        def,
        patterns: layerPatterns,
        gain: Math.pow(10, (def.gainDb ?? 0) / 20),
        patternIndex: 0,
        patternStartStep: 0,
        noteIndex: 0,
      });
    }
    this.issues = issues;
  }

  get isRunning(): boolean {
    return this.running;
  }

  /** Effective tempo in BPM (incl. phase correction); 0 before the start. */
  get bpm(): number {
    return this.secondsPerStep > 0 ? 60 / (this.secondsPerStep * this.stepsPerBeat) : 0;
  }

  /** Audio time of a music step (for tests and diagnostics). */
  timeOfStep(step: number): number {
    return this.anchorTime + (step - this.anchorStep) * this.secondsPerStep;
  }

  /**
   * Requests playback at audio time `now`. Free pieces start right away;
   * beat-coupled pieces wait for the next beat 1 (or free-run after
   * `transitions.waitForBeat` s at `transitions.freeRunBpm`).
   */
  start(now: number): void {
    const tempo = this.piece.tempo;
    if ('bpm' in tempo) {
      this.startAt(now + START_DELAY, this.stepDuration(tempo.bpm));
      return;
    }
    const wait = this.transitionNumber('waitForBeat');
    this.waitDeadline = wait !== undefined && this.transitionNumber('freeRunBpm') !== undefined ? now + wait : null;
  }

  stop(): void {
    this.running = false;
    this.waitDeadline = null;
  }

  /** Plans all notes up to `now + lookahead`. */
  schedule(now: number, lookahead: number): void {
    if (!this.running) {
      const freeBpm = this.transitionNumber('freeRunBpm');
      if (this.waitDeadline === null || now < this.waitDeadline || freeBpm === undefined) {
        return;
      }
      this.waitDeadline = null;
      this.startAt(now + START_DELAY, this.stepDuration(freeBpm));
    }
    const horizon = this.anchorStep + (now + lookahead - this.anchorTime) / this.secondsPerStep;
    for (const layer of this.layers) {
      this.scheduleLayer(layer, now, horizon);
    }
    if (horizon > this.horizonStep) {
      this.horizonStep = horizon;
    }
  }

  /**
   * Phase correction from a `regionBeat`/`bossBeat`. `observedTime` is the
   * audio time of the beat (event arrival minus output latency); `now` the
   * current audio time.
   */
  onBeat(beat: BeatInfo, observedTime: number, now: number, lookahead: number): void {
    if ('bpm' in this.piece.tempo || !(beat.bpm > 0)) {
      return;
    }
    const stepDuration = this.stepDuration(beat.bpm);
    if (!this.running) {
      this.waitDeadline = null;
      this.restartOnNextBar(beat, observedTime, now, lookahead, stepDuration, 0);
      return;
    }
    if (Math.abs(stepDuration - this.baseSecondsPerStep) > 1e-6) {
      this.restartOnNextBar(beat, observedTime, now, lookahead, stepDuration, this.nextBarStep());
      return;
    }
    const secondsPerBeat = this.baseSecondsPerStep * this.stepsPerBeat;
    const musicBeat = (this.anchorStep + (observedTime - this.anchorTime) / this.secondsPerStep) / this.stepsPerBeat;
    const position = beat.beatInBar % this.beatsPerBar;
    const nearest = Math.round((musicBeat - position) / this.beatsPerBar) * this.beatsPerBar + position;
    const error = observedTime - this.timeOfStep(nearest * this.stepsPerBeat);
    this.lastPhaseError = error;
    if (Math.abs(error) > HARD_RESYNC_THRESHOLD) {
      this.restartOnNextBar(beat, observedTime, now, lookahead, stepDuration, this.nextBarStep());
      return;
    }
    this.errors.push(error);
    if (this.errors.length > SMOOTHING_BEATS) {
      this.errors.shift();
    }
    const smoothed = this.errors.reduce((sum, value) => sum + value, 0) / this.errors.length;
    const correction = Math.max(
      -MAX_TEMPO_CORRECTION,
      Math.min(MAX_TEMPO_CORRECTION, smoothed / (SMOOTHING_BEATS * secondsPerBeat)),
    );
    this.setStepDuration(this.baseSecondsPerStep * (1 + correction));
  }

  private stepDuration(bpm: number): number {
    return 60 / bpm / this.stepsPerBeat;
  }

  private transitionNumber(key: string): number | undefined {
    const value = this.piece.transitions?.[key];
    return typeof value === 'number' && value > 0 ? value : undefined;
  }

  private startAt(time: number, stepDuration: number): void {
    this.running = true;
    this.anchorTime = time;
    this.anchorStep = 0;
    this.horizonStep = 0;
    this.skipUntilStep = 0;
    this.secondsPerStep = stepDuration;
    this.baseSecondsPerStep = stepDuration;
    this.errors.length = 0;
    for (const layer of this.layers) {
      layer.patternIndex = this.firstPattern(layer);
      layer.patternStartStep = 0;
      layer.noteIndex = 0;
    }
  }

  private nextBarStep(): number {
    const stepsPerBar = this.stepsPerBeat * this.beatsPerBar;
    return Math.ceil(this.horizonStep / stepsPerBar - 1e-9) * stepsPerBar;
  }

  /** Hard restart: music bar `musicStep` lands on the game's next beat 1 after the planned window. */
  private restartOnNextBar(
    beat: BeatInfo,
    observedTime: number,
    now: number,
    lookahead: number,
    stepDuration: number,
    musicStep: number,
  ): void {
    const secondsPerBeat = stepDuration * this.stepsPerBeat;
    const position = beat.beatInBar % this.beatsPerBar;
    let target = observedTime + (this.beatsPerBar - position) * secondsPerBeat;
    while (target < now + lookahead) {
      target += this.beatsPerBar * secondsPerBeat;
    }
    if (!this.running) {
      this.startAt(target, stepDuration);
    } else {
      this.hardResyncs += 1;
      this.anchorTime = target;
      this.anchorStep = musicStep;
      this.skipUntilStep = musicStep;
      this.secondsPerStep = stepDuration;
      this.baseSecondsPerStep = stepDuration;
      this.errors.length = 0;
    }
    this.lastPhaseError = 0;
  }

  private setStepDuration(stepDuration: number): void {
    if (stepDuration === this.secondsPerStep) {
      return;
    }
    // Re-anchor after everything already planned, so planned notes keep their times.
    const anchor = Math.max(this.horizonStep, this.anchorStep);
    this.anchorTime = this.timeOfStep(anchor);
    this.anchorStep = anchor;
    this.secondsPerStep = stepDuration;
  }

  private scheduleLayer(layer: LayerState, now: number, horizon: number): void {
    for (;;) {
      const pattern = layer.patterns[layer.patternIndex];
      if (pattern === undefined) {
        return;
      }
      const note = pattern.notes[layer.noteIndex];
      if (note === undefined) {
        // Pattern end = phrase end: pick the next pattern (AUDIO 8.5).
        if (layer.patternStartStep + pattern.steps >= horizon) {
          return;
        }
        layer.patternStartStep += pattern.steps;
        layer.patternIndex = this.nextPattern(layer);
        layer.noteIndex = 0;
        continue;
      }
      const step = layer.patternStartStep + note[0];
      if (step >= horizon) {
        return;
      }
      layer.noteIndex += 1;
      if (step < this.skipUntilStep) {
        continue;
      }
      const time = this.timeOfStep(step);
      if (time < now - LATE_TOLERANCE) {
        continue;
      }
      const event = this.note;
      event.layer = layer.name;
      event.instrument = layer.def.instrument;
      event.time = time;
      event.length = note[3] * this.secondsPerStep;
      event.frequency = degreeFrequency(this.rootSemitone, this.intervals, note[1], note[2]);
      event.gain = note[4] * layer.gain;
      this.onNote(event);
    }
  }

  private firstPattern(layer: LayerState): number {
    return layer.def.pick === 'sequence' ? 0 : this.rng.nextInt(0, layer.patterns.length - 1);
  }

  private nextPattern(layer: LayerState): number {
    const count = layer.patterns.length;
    if (count <= 1) {
      return 0;
    }
    switch (layer.def.pick) {
      case 'sequence':
        return (layer.patternIndex + 1) % count;
      case 'random':
        return this.rng.nextInt(0, count - 1);
      case 'weighted_no_repeat': {
        const pick = this.rng.nextInt(0, count - 2);
        return pick >= layer.patternIndex ? pick + 1 : pick;
      }
    }
  }
}
