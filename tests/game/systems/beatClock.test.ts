import { describe, expect, it } from 'vitest';
import { regions } from '@/data/regions';
import { BeatClock } from '@/game/systems/beatClock';
import { GameClock } from '@/game/systems/gameClock';

function collect(beat: BeatClock, now: number): number[] {
  const indices: number[] = [];
  for (let index = beat.nextBeat(now); index >= 0; index = beat.nextBeat(now)) {
    indices.push(index);
  }
  return indices;
}

describe('BeatClock', () => {
  it('reports beat 0 at game time 0 and then one beat per 60 / bpm game seconds', () => {
    const beat = new BeatClock({ bpm: 60, beatsPerBar: 4 });
    expect(collect(beat, 0)).toEqual([0]);
    expect(collect(beat, 0.999)).toEqual([]);
    expect(collect(beat, 1)).toEqual([1]);
    expect(collect(beat, 3.5)).toEqual([2, 3]);
    expect(beat.upcomingIndex).toBe(4);
  });

  it('builds the regionBeat payload with bar position, game time and bpm × timeScale', () => {
    const beat = new BeatClock({ bpm: 72, beatsPerBar: 4 });
    expect(beat.createBeatInfo(5, 1)).toEqual({ beatIndex: 5, beatInBar: 1, beatsPerBar: 4, bpm: 72, gameTime: 5 * (60 / 72) });
    expect(beat.createBeatInfo(8, 0.5).bpm).toBe(36);
    expect(beat.createBeatInfo(8, 0.5).beatInBar).toBe(0);
  });

  it('follows the GameClock: no beats while paused or hit-stopped', () => {
    const clock = new GameClock();
    const beat = new BeatClock({ bpm: 120, beatsPerBar: 4 });
    const beats: number[] = [];
    const frame = (ms: number): void => {
      clock.advance(ms);
      beats.push(...collect(beat, clock.now));
    };
    frame(0);
    clock.pause();
    for (let i = 0; i < 100; i += 1) {
      frame(16);
    }
    expect(beats).toEqual([0]);
    clock.resume();
    clock.hitStop(0.5);
    for (let i = 0; i < 30; i += 1) {
      frame(16);
    }
    // 480 ms of hit-stop: no game time yet.
    expect(beats).toEqual([0]);
    for (let i = 0; i < 40; i += 1) {
      frame(16);
    }
    // 640 ms more real time, 20 ms hit-stop left → 0.62 s game time → beat 1 (0.5 s).
    expect(beats).toEqual([0, 1]);
  });

  it('runs faster in real time with a larger time scale (bpm stays the game-time tempo)', () => {
    const clock = new GameClock({ timeScale: 2 });
    const beat = new BeatClock({ bpm: 60, beatsPerBar: 4 });
    let count = 0;
    for (let i = 0; i < 10; i += 1) {
      clock.advance(100);
      count += collect(beat, clock.now).length;
    }
    // 1 s real = 2 s game: beats 0, 1, 2.
    expect(count).toBe(3);
  });

  it('resets to beat 0 and rejects invalid tempo data', () => {
    const beat = new BeatClock({ bpm: 70, beatsPerBar: 4 });
    collect(beat, 10);
    beat.reset();
    expect(collect(beat, 0)).toEqual([0]);
    expect(() => new BeatClock({ bpm: 0, beatsPerBar: 4 })).toThrow(RangeError);
    expect(() => new BeatClock({ bpm: 70, beatsPerBar: 0 })).toThrow(RangeError);
  });

  it('accepts the beat of lost_forest', () => {
    const def = regions[0].beat;
    const beat = new BeatClock(def);
    expect(beat.period).toBeCloseTo(60 / 70, 10);
  });
});
