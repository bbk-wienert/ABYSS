/**
 * Upper bound for a single simulation step. Protects against huge jumps after a
 * stall (debugger, slow frame) – objects would otherwise tunnel through things.
 */
export const MAX_DELTA_SECONDS = 0.1;

/** Converts Phaser's frame delta (ms) into clamped seconds. Negative or invalid deltas become 0. */
export function toDeltaSeconds(deltaMs: number, maxDeltaSeconds = MAX_DELTA_SECONDS): number {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
    return 0;
  }
  const seconds = deltaMs / 1000;
  return seconds > maxDeltaSeconds ? maxDeltaSeconds : seconds;
}
