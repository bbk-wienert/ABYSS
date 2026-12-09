import type { MagnetRules } from '@/shared/content';

/*
 * Pickup magnet (canon 8.3 `pickup_radius`: 1.0 = 60 u; PROGRESSION 2.1
 * `spark_lure`). Hot path: mutates the orb in place, no allocations.
 */

export interface MagnetOrb {
  x: number;
  y: number;
  /** Current flight speed in u/s (0 = resting). */
  speed: number;
  /** Once attracted, an orb flies to the player until collected. */
  attracted: boolean;
}

/** Attraction radius in u for the final `pickup_radius` attribute. */
export function magnetRadius(pickupRadius: number, rules: MagnetRules): number {
  return Math.max(0, pickupRadius) * rules.radiusPerPickupRadius;
}

/** `spark_lure`, victory harvest: every orb flies to the player. */
export function attractOrb(orb: MagnetOrb, rules: MagnetRules): void {
  if (!orb.attracted) {
    orb.attracted = true;
    orb.speed = rules.startSpeed;
  }
}

/**
 * Advances one orb by `dt` game seconds. Returns true when the orb reached the
 * player and counts as collected (the caller credits its essence).
 */
export function stepMagnetOrb(
  orb: MagnetOrb,
  playerX: number,
  playerY: number,
  radius: number,
  dt: number,
  rules: MagnetRules,
): boolean {
  const dx = playerX - orb.x;
  const dy = playerY - orb.y;
  const distanceSq = dx * dx + dy * dy;
  if (distanceSq <= rules.collectDistance * rules.collectDistance) {
    return true;
  }
  if (!orb.attracted) {
    if (distanceSq > radius * radius) {
      return false;
    }
    attractOrb(orb, rules);
  }
  orb.speed = Math.min(rules.maxSpeed, orb.speed + rules.acceleration * dt);
  const distance = Math.sqrt(distanceSq);
  const step = orb.speed * dt;
  if (step >= distance - rules.collectDistance) {
    orb.x = playerX;
    orb.y = playerY;
    return true;
  }
  orb.x += (dx / distance) * step;
  orb.y += (dy / distance) * step;
  return false;
}
