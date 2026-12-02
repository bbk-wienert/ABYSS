import type { Rng } from '@/shared/utils';
import type { MovementBounds, MutableVector2 } from './movement';

/**
 * Writes a random position on a ring around (centerX, centerY) into `out`,
 * clamped to `bounds`. Used to place stress test enemies outside the player's
 * immediate surroundings. No allocations.
 */
export function pickRingPosition(
  rng: Rng,
  centerX: number,
  centerY: number,
  minRadius: number,
  maxRadius: number,
  bounds: MovementBounds,
  out: MutableVector2,
): MutableVector2 {
  const angle = rng.next() * Math.PI * 2;
  const radius = minRadius + rng.next() * (maxRadius - minRadius);
  const x = centerX + Math.cos(angle) * radius;
  const y = centerY + Math.sin(angle) * radius;
  out.x = x < bounds.minX ? bounds.minX : x > bounds.maxX ? bounds.maxX : x;
  out.y = y < bounds.minY ? bounds.minY : y > bounds.maxY ? bounds.maxY : y;
  return out;
}
