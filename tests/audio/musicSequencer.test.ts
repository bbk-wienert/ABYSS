import { describe, expect, it } from 'vitest';
import { MusicSequencer, type NoteEvent } from '@/audio/music/musicSequencer';
import { degreeFrequency, transpositionFromReference } from '@/audio/music/musicTheory';
import { musicPieceId, soundId, type MusicPieceDef, type MusicTempo } from '@/shared/content';
import type { BeatInfo } from '@/shared/events';
import { createRng } from '@/shared/utils';

const TICK = 0.025;
const LOOKAHEAD = 0.12;

/** One bar, a note on every beat; the downbeat has velocity 1 (marker). */
function testPiece(tempo: MusicTempo, transitions?: MusicPieceDef['transitions']): MusicPieceDef {
  return {
    id: musicPieceId('music_test'),
    key: 'D',
    mode: 'dorian',
    meter: [4, 4],
    stepsPerBeat: 4,
    phraseBars: 1,
    tempo,
    layers: { l1: { instrument: soundId('inst_test'), patterns: ['beat'], pick: 'sequence' } },
    patterns: [
      {
        id: 'beat',
        bars: 1,
        notes: [
          [0, 1, 3, 1, 1],
          [4, 5, 3, 1, 0.5],
          [8, 3, 3, 1, 0.5],
          [12, 5, 3, 1, 0.5],
        ],
      },
    ],
    ...(transitions === undefined ? {} : { transitions }),
  };
}

interface Played {
  readonly time: number;
  readonly downbeat: boolean;
  readonly length: number;
}

function createSequencer(piece: MusicPieceDef) {
  const played: Played[] = [];
  const sequencer = new MusicSequencer(piece, createRng(7), (note: NoteEvent) => {
    played.push({ time: note.time, downbeat: note.gain === 1, length: note.length });
  });
  return { sequencer, played };
}

interface GameBeat {
  readonly trueTime: number;
  readonly info: BeatInfo;
}

/** Game beat clock: `bpm` from `startTime`, optional per-beat delivery jitter (frame-quantised events). */
function gameBeats(startTime: number, bpm: number, count: number, firstIndex = 0): GameBeat[] {
  const spb = 60 / bpm;
  return Array.from({ length: count }, (_, offset) => {
    const index = firstIndex + offset;
    return {
      trueTime: startTime + offset * spb,
      info: { beatIndex: index, beatInBar: index % 4, beatsPerBar: 4, bpm, gameTime: offset * spb },
    };
  });
}

/** Deterministic delivery delay 0–17 ms (events arrive with the next frame). */
const jitter = (index: number): number => ((index * 7919) % 17) / 1000;

/** Runs planning ticks and delivers beats when they "arrive" (true time + jitter). */
function simulate(sequencer: MusicSequencer, beats: readonly GameBeat[], from: number, until: number): void {
  let next = 0;
  for (let now = from; now <= until; now += TICK) {
    while (next < beats.length) {
      const beat = beats[next];
      if (beat === undefined || beat.trueTime + jitter(next) > now) {
        break;
      }
      // The director passes "arrival time − output latency" as the observed time.
      sequencer.onBeat(beat.info, beat.trueTime + jitter(next), now, LOOKAHEAD);
      next += 1;
    }
    sequencer.schedule(now, LOOKAHEAD);
  }
}

function nearestDistance(time: number, targets: readonly number[]): number {
  return Math.min(...targets.map((target) => Math.abs(target - time)));
}

describe('music theory', () => {
  it('maps degrees of D dorian to frequencies', () => {
    const dorian = [0, 2, 3, 5, 7, 9, 10];
    expect(degreeFrequency(2, dorian, 1, 2)).toBeCloseTo(73.42, 1);
    expect(degreeFrequency(2, dorian, 5, 4)).toBeCloseTo(440, 1);
    expect(degreeFrequency(2, dorian, 8, 2)).toBeCloseTo(146.83, 1);
    expect(degreeFrequency(2, dorian, 0, 2)).toBeCloseTo(65.41, 1);
    expect(degreeFrequency(2, dorian, 6, 4)).toBeCloseTo(493.88, 1);
  });

  it('transposes key-tracked sounds by the smallest interval from D', () => {
    expect(transpositionFromReference('D')).toBe(0);
    expect(transpositionFromReference('G')).toBe(5);
    expect(transpositionFromReference('A')).toBe(-5);
    expect(transpositionFromReference('C')).toBe(-2);
  });
});

describe('MusicSequencer – free tempo (AUDIO 8.6)', () => {
  it('plans notes ahead on the audio clock with exact times', () => {
    const { sequencer, played } = createSequencer(testPiece({ bpm: 120 }));
    sequencer.start(0);
    for (let now = 0; now <= 2; now += TICK) {
      sequencer.schedule(now, LOOKAHEAD);
    }
    const times = played.map((note) => note.time);
    expect(times.slice(0, 5)).toEqual([0.05, 0.55, 1.05, 1.55, 2.05].map((t) => expect.closeTo(t, 9) as unknown as number));
    expect(new Set(times).size).toBe(times.length);
    // Never further ahead than the lookahead.
    expect(Math.max(...times)).toBeLessThanOrEqual(2 + LOOKAHEAD);
    expect(played[0]?.length).toBeCloseTo(0.125);
  });

  it('skips notes that are already in the past instead of catching up', () => {
    const { sequencer, played } = createSequencer(testPiece({ bpm: 120 }));
    sequencer.start(0);
    sequencer.schedule(3, LOOKAHEAD);
    expect(played.map((note) => note.time)).toEqual([expect.closeTo(3.05, 9)]);
  });
});

describe('MusicSequencer – coupled to regionBeat (TA 17.5, AUDIO 8.6)', () => {
  it('waits for the game beat and starts on the next beat 1', () => {
    const { sequencer, played } = createSequencer(testPiece({ source: 'region_beat' }));
    sequencer.start(0);
    sequencer.schedule(0.2, LOOKAHEAD);
    expect(played).toEqual([]);
    const beat: BeatInfo = { beatIndex: 6, beatInBar: 2, beatsPerBar: 4, bpm: 120, gameTime: 3 };
    sequencer.onBeat(beat, 0.3, 0.3, LOOKAHEAD);
    for (let now = 0.3; now <= 2; now += TICK) {
      sequencer.schedule(now, LOOKAHEAD);
    }
    expect(played[0]).toMatchObject({ time: expect.closeTo(1.3, 9), downbeat: true });
    expect(played[1]?.time).toBeCloseTo(1.8, 9);
  });

  it('keeps the audible beat within ±20 ms of the game beat despite frame jitter', () => {
    const { sequencer, played } = createSequencer(testPiece({ source: 'region_beat' }));
    sequencer.start(0);
    const beats = gameBeats(0.5, 70, 70);
    simulate(sequencer, beats, 0, 60);
    const beatTimes = beats.map((beat) => beat.trueTime);
    const downbeats = beats.filter((beat) => beat.info.beatInBar === 0).map((beat) => beat.trueTime);
    const checked = played.filter((note) => note.time > 10 && note.time < 58);
    expect(checked.length).toBeGreaterThan(50);
    for (const note of checked) {
      expect(nearestDistance(note.time, beatTimes)).toBeLessThanOrEqual(0.02);
      if (note.downbeat) {
        expect(nearestDistance(note.time, downbeats)).toBeLessThanOrEqual(0.02);
      }
    }
    expect(Math.abs(sequencer.bpm / 70 - 1)).toBeLessThanOrEqual(0.02);
    expect(sequencer.hardResyncs).toBe(0);
  });

  it('corrects a small drift (< 50 ms) by tempo only, at most ±2 %', () => {
    const { sequencer, played } = createSequencer(testPiece({ source: 'region_beat' }));
    sequencer.start(0);
    // Game beats until 20 s, then the game clock is 40 ms later (e.g. a short hit-stop).
    const first = gameBeats(0.5, 70, 23);
    const last = first[first.length - 1];
    const shifted = gameBeats((last?.trueTime ?? 0) + 60 / 70 + 0.04, 70, 40, 23);
    const beats = [...first, ...shifted];
    let maxDeviation = 0;
    let next = 0;
    for (let now = 0; now <= 55; now += TICK) {
      while (next < beats.length && (beats[next]?.trueTime ?? Infinity) <= now) {
        const beat = beats[next];
        if (beat !== undefined) {
          sequencer.onBeat(beat.info, beat.trueTime, now, LOOKAHEAD);
        }
        next += 1;
      }
      sequencer.schedule(now, LOOKAHEAD);
      if (sequencer.isRunning) {
        maxDeviation = Math.max(maxDeviation, Math.abs(sequencer.bpm / 70 - 1));
      }
    }
    expect(sequencer.hardResyncs).toBe(0);
    expect(maxDeviation).toBeLessThanOrEqual(0.02 + 1e-9);
    expect(maxDeviation).toBeGreaterThan(0);
    const settled = played.filter((note) => note.time > 40 && note.time < 54);
    const shiftedTimes = shifted.map((beat) => beat.trueTime);
    for (const note of settled) {
      expect(nearestDistance(note.time, shiftedTimes)).toBeLessThanOrEqual(0.01);
    }
  });

  it('restarts hard on the next bar when the bpm changes', () => {
    const { sequencer, played } = createSequencer(testPiece({ source: 'region_beat' }));
    sequencer.start(0);
    const slow = gameBeats(0.5, 70, 16);
    const lastSlow = slow[slow.length - 1]?.trueTime ?? 0;
    const fast = gameBeats(lastSlow + 60 / 70, 84, 40, 16);
    simulate(sequencer, [...slow, ...fast], 0, 40);
    expect(sequencer.hardResyncs).toBe(1);
    expect(sequencer.bpm).toBeCloseTo(84, 0);
    const fastTimes = fast.map((beat) => beat.trueTime);
    const fastDownbeats = fast.filter((beat) => beat.info.beatInBar === 0).map((beat) => beat.trueTime);
    const afterChange = played.filter((note) => note.time > (fastDownbeats[1] ?? 0) && note.time < 38);
    expect(afterChange.length).toBeGreaterThan(20);
    for (const note of afterChange) {
      expect(nearestDistance(note.time, fastTimes)).toBeLessThanOrEqual(0.02);
      if (note.downbeat) {
        expect(nearestDistance(note.time, fastDownbeats)).toBeLessThanOrEqual(0.02);
      }
    }
  });

  it('free-runs after waitForBeat without beats and re-aligns once beats arrive', () => {
    const { sequencer, played } = createSequencer(
      testPiece({ source: 'region_beat' }, { freeRunBpm: 70, waitForBeat: 1.5 }),
    );
    sequencer.start(0);
    sequencer.schedule(1.4, LOOKAHEAD);
    expect(sequencer.isRunning).toBe(false);
    for (let now = 1.5; now <= 5; now += TICK) {
      sequencer.schedule(now, LOOKAHEAD);
    }
    expect(sequencer.isRunning).toBe(true);
    expect(played[0]?.time).toBeCloseTo(1.55, 2);
    // Game beats out of phase with the free-running clock → one hard restart.
    const beats = gameBeats(5.3, 70, 30);
    simulate(sequencer, beats, 5, 30);
    expect(sequencer.hardResyncs).toBe(1);
    const beatTimes = beats.map((beat) => beat.trueTime);
    for (const note of played.filter((entry) => entry.time > 12 && entry.time < 29)) {
      expect(nearestDistance(note.time, beatTimes)).toBeLessThanOrEqual(0.02);
    }
  });

  it('ignores beats for free-tempo pieces', () => {
    const { sequencer } = createSequencer(testPiece({ bpm: 60 }));
    sequencer.start(0);
    sequencer.onBeat({ beatIndex: 0, beatInBar: 0, beatsPerBar: 4, bpm: 120, gameTime: 0 }, 0.5, 0.5, LOOKAHEAD);
    expect(sequencer.bpm).toBeCloseTo(60);
  });
});
