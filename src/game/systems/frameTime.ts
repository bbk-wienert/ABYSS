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

/**
 * Number of equal physics substeps for a frame of `deltaSeconds` so that no
 * substep is longer than `maxSubstepSeconds` (prevents tunnelling through
 * obstacles at dash speed after a slow frame). 0 for no time.
 */
export function substepCount(deltaSeconds: number, maxSubstepSeconds: number): number {
  if (!(deltaSeconds > 0) || !(maxSubstepSeconds > 0)) {
    return 0;
  }
  return Math.max(1, Math.ceil(deltaSeconds / maxSubstepSeconds - 1e-9));
}
