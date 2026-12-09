import { createRng } from '@/shared/utils';

/*
 * Own random streams per purpose (PROGRESSION 1.6 `offer_rng`): combat or drop
 * randomness never shifts the offers of the same seed.
 */

const STREAM_SALTS = {
  offer: 0x6f666672,
  drops: 0x64726f70,
} as const;

export type ProgressionStream = keyof typeof STREAM_SALTS;

/** Deterministic seed of a stream, derived from the run seed. */
export function deriveStreamSeed(seed: number, stream: ProgressionStream): number {
  const mixer = createRng((seed ^ STREAM_SALTS[stream]) | 0);
  return Math.floor(mixer.next() * 0x100000000) | 0;
}
