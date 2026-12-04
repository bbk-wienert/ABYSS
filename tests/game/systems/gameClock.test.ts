import { describe, expect, it } from 'vitest';
import { GameClock } from '@/game/systems/gameClock';
import { DEFAULT_TIME_SCALE } from '@/shared/canon';

describe('GameClock', () => {
  it('turns real milliseconds into game seconds and accumulates now', () => {
    const clock = new GameClock();
    expect(clock.timeScale).toBe(DEFAULT_TIME_SCALE);
    expect(clock.advance(16)).toBeCloseTo(0.016, 10);
    clock.advance(20);
    expect(clock.now).toBeCloseTo(0.036, 10);
    expect(clock.dt).toBeCloseTo(0.02, 10);
  });

  it('clamps long frames to maxStep and ignores invalid deltas', () => {
    const clock = new GameClock({ maxStepSeconds: 0.1 });
    expect(clock.advance(5000)).toBeCloseTo(0.1, 10);
    expect(clock.advance(-3)).toBe(0);
    expect(clock.advance(Number.NaN)).toBe(0);
  });

  it('applies the time scale', () => {
    const clock = new GameClock({ timeScale: 0.5 });
    expect(clock.advance(100)).toBeCloseTo(0.05, 10);
    clock.setTimeScale(2);
    expect(clock.advance(10)).toBeCloseTo(0.02, 10);
    expect(() => clock.setTimeScale(0)).toThrow(RangeError);
  });

  it('returns 0 while paused and continues after resume', () => {
    const clock = new GameClock();
    clock.advance(10);
    clock.pause();
    expect(clock.isPaused).toBe(true);
    expect(clock.advance(50)).toBe(0);
    expect(clock.now).toBeCloseTo(0.01, 10);
    clock.resume();
    expect(clock.advance(10)).toBeCloseTo(0.01, 10);
  });

  it('freezes game time during a hit-stop in real time, independent of the time scale', () => {
    const clock = new GameClock({ timeScale: 0.5 });
    clock.hitStop(0.04);
    expect(clock.isHitStopped).toBe(true);
    expect(clock.advance(30)).toBe(0);
    // 10 ms of hit-stop remain; the other 10 ms become (scaled) game time.
    expect(clock.advance(20)).toBeCloseTo(0.005, 10);
    expect(clock.isHitStopped).toBe(false);
  });

  it('does not stack hit-stops: the longer remaining duration wins', () => {
    const clock = new GameClock();
    clock.hitStop(0.04);
    clock.advance(30);
    clock.hitStop(0.02); // 0.01 left < 0.02 → extended to 0.02
    expect(clock.hitStopRemainingSeconds).toBeCloseTo(0.02, 10);
    clock.hitStop(0.005); // shorter, ignored
    expect(clock.hitStopRemainingSeconds).toBeCloseTo(0.02, 10);
  });

  it('ignores hit-stops when the setting is off', () => {
    const clock = new GameClock();
    clock.hitStop(0.04);
    clock.setHitStopEnabled(false);
    expect(clock.isHitStopped).toBe(false);
    clock.hitStop(0.04);
    expect(clock.advance(16)).toBeCloseTo(0.016, 10);
  });

  it('does not consume hit-stop while paused', () => {
    const clock = new GameClock();
    clock.hitStop(0.04);
    clock.pause();
    clock.advance(100);
    clock.resume();
    expect(clock.hitStopRemainingSeconds).toBeCloseTo(0.04, 10);
  });

  it('reset returns to time 0 and keeps the time scale', () => {
    const clock = new GameClock({ timeScale: 2 });
    clock.advance(50);
    clock.pause();
    clock.hitStop(1);
    clock.reset();
    expect(clock.now).toBe(0);
    expect(clock.isPaused).toBe(false);
    expect(clock.isHitStopped).toBe(false);
    expect(clock.timeScale).toBe(2);
  });

  it('rejects invalid options', () => {
    expect(() => new GameClock({ maxStepSeconds: 0 })).toThrow(RangeError);
    expect(() => new GameClock({ timeScale: -1 })).toThrow(RangeError);
  });
});
