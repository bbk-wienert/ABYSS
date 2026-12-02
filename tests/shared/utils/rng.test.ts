import { describe, expect, it } from 'vitest';
import { createRng, type Rng } from '@/shared/utils';

const UINT32_RANGE = 4294967296;
const SAMPLE_SIZE = 1000;

function takeFloats(rng: Rng, count: number): number[] {
  return Array.from({ length: count }, () => rng.next());
}

describe('createRng', () => {
  it('produces the same sequence for the same seed', () => {
    expect(takeFloats(createRng(1234), 20)).toEqual(takeFloats(createRng(1234), 20));
  });

  it('produces different sequences for different seeds', () => {
    expect(takeFloats(createRng(1), 5)).not.toEqual(takeFloats(createRng(2), 5));
  });

  it('keeps the Mulberry32 reference sequence (protects replays and seeds)', () => {
    const rng = createRng(42);

    expect([rng.next(), rng.next(), rng.next()].map((value) => value * UINT32_RANGE)).toEqual([
      2581720956, 1925393290, 3661312704,
    ]);
  });

  it('continues the same sequence from a saved state', () => {
    const original = createRng(987654);
    takeFloats(original, 7);
    const resumed = createRng(original.state);

    expect(takeFloats(resumed, 10)).toEqual(takeFloats(original, 10));
  });

  it('returns floats in [0, 1)', () => {
    const values = takeFloats(createRng(7), SAMPLE_SIZE);

    expect(values.every((value) => value >= 0 && value < 1)).toBe(true);
  });

  it('rejects non-finite seeds', () => {
    expect(() => createRng(Number.NaN)).toThrow(RangeError);
    expect(() => createRng(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  describe('nextInt', () => {
    it('returns integers within the inclusive range and reaches both bounds', () => {
      const rng = createRng(99);
      const seen = new Set<number>();
      for (let index = 0; index < SAMPLE_SIZE; index += 1) {
        const value = rng.nextInt(-2, 2);
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(-2);
        expect(value).toBeLessThanOrEqual(2);
        seen.add(value);
      }

      expect([...seen].sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2]);
    });

    it('returns the bound when min equals max', () => {
      expect(createRng(5).nextInt(3, 3)).toBe(3);
    });

    it('rejects inverted or non-integer ranges', () => {
      const rng = createRng(5);

      expect(() => rng.nextInt(2, 1)).toThrow(RangeError);
      expect(() => rng.nextInt(0.5, 2)).toThrow(RangeError);
      expect(() => rng.nextInt(0, Number.NaN)).toThrow(RangeError);
    });
  });

  describe('pick', () => {
    it('returns only elements of the list and can return each of them', () => {
      const rng = createRng(3);
      const items = ['a', 'b', 'c'] as const;
      const seen = new Set<string>();
      for (let index = 0; index < SAMPLE_SIZE; index += 1) {
        seen.add(rng.pick(items));
      }

      expect([...seen].sort()).toEqual(['a', 'b', 'c']);
    });

    it('throws on an empty list', () => {
      expect(() => createRng(3).pick([])).toThrow(RangeError);
    });
  });
});
