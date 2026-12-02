import { describe, expect, it } from 'vitest';
import { MAX_DELTA_SECONDS, toDeltaSeconds } from '@/game/systems/frameTime';
import { PerfSampler } from '@/game/systems/perfSampler';
import { createRateLimiter } from '@/game/systems/rateLimiter';

describe('toDeltaSeconds', () => {
  it('converts ms to seconds', () => {
    expect(toDeltaSeconds(16)).toBeCloseTo(0.016, 10);
  });

  it('clamps long frames', () => {
    expect(toDeltaSeconds(5000)).toBe(MAX_DELTA_SECONDS);
  });

  it('turns negative or invalid deltas into 0', () => {
    expect(toDeltaSeconds(-5)).toBe(0);
    expect(toDeltaSeconds(Number.NaN)).toBe(0);
  });
});

describe('createRateLimiter', () => {
  it('allows at most maxHz acquisitions per second', () => {
    const limiter = createRateLimiter(10);
    let granted = 0;
    for (let now = 0; now < 1000; now += 5) {
      if (limiter.tryAcquire(now)) {
        granted += 1;
      }
    }
    expect(granted).toBe(10);
  });

  it('grants again after reset', () => {
    const limiter = createRateLimiter(1);
    expect(limiter.tryAcquire(0)).toBe(true);
    expect(limiter.tryAcquire(10)).toBe(false);
    limiter.reset();
    expect(limiter.tryAcquire(20)).toBe(true);
  });

  it('rejects invalid rates', () => {
    expect(() => createRateLimiter(0)).toThrow(RangeError);
    expect(() => createRateLimiter(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('PerfSampler', () => {
  it('reports averages once per window (2 Hz)', () => {
    const sampler = new PerfSampler();
    let windows = 0;
    for (let frame = 0; frame < 120; frame += 1) {
      if (sampler.sample(1000 / 60)) {
        windows += 1;
      }
    }
    expect(windows).toBe(4);
    expect(sampler.fps).toBe(60);
    expect(sampler.frameTimeMs).toBeCloseTo(16.67, 2);
  });

  it('reports 0 fps before the first window and after reset', () => {
    const sampler = new PerfSampler();
    expect(sampler.fps).toBe(0);
    sampler.sample(600);
    expect(sampler.fps).toBeGreaterThan(0);
    sampler.reset();
    expect(sampler.fps).toBe(0);
  });

  it('ignores invalid deltas', () => {
    const sampler = new PerfSampler();
    expect(sampler.sample(-1)).toBe(false);
    expect(sampler.sample(Number.NaN)).toBe(false);
  });
});
