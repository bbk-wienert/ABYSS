/**
 * Deterministic random number generator. All gameplay randomness goes through
 * an injected Rng so runs and tests are reproducible from a seed.
 */
export interface Rng {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [min, max], both inclusive. */
  nextInt(min: number, max: number): number;
  /** Uniformly picks one element. Throws on an empty list. */
  pick<T>(items: readonly T[]): T;
  /** Internal state; `createRng(rng.state)` continues the same sequence. */
  readonly state: number;
}

const MULBERRY_INCREMENT = 0x6d2b79f5;
const UINT32_RANGE = 4294967296;

/** Mulberry32: tiny, fast and good enough for gameplay (not for security). */
export function createRng(seed: number): Rng {
  if (!Number.isFinite(seed)) {
    throw new RangeError(`Rng seed must be a finite number, got ${String(seed)}`);
  }
  let state = seed | 0;

  function next(): number {
    state = (state + MULBERRY_INCREMENT) | 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / UINT32_RANGE;
  }

  function nextInt(min: number, max: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
      throw new RangeError(`Invalid integer range [${String(min)}, ${String(max)}]`);
    }
    return min + Math.floor(next() * (max - min + 1));
  }

  function pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new RangeError('Cannot pick from an empty list');
    }
    // Index is in range, so the cast only removes `undefined` from noUncheckedIndexedAccess.
    return items[nextInt(0, items.length - 1)] as T;
  }

  return {
    next,
    nextInt,
    pick,
    get state(): number {
      return state;
    },
  };
}
