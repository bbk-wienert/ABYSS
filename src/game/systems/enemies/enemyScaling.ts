import type { TelegraphClass } from '@/shared/canon';
import type { EnemyRules } from '@/data/enemies';

/*
 * Time and region scaling of enemies (ENEMY_BOSS_DESIGN.md 2.1–2.4). Values
 * are snapshots taken at spawn time; times are game seconds.
 */

type ScalingRules = EnemyRules['scaling'];

function curveAt(points: readonly number[], minutes: number, slopeAfter: number): number {
  const last = points.length - 1;
  if (minutes <= 0) {
    return points[0] ?? 1;
  }
  if (minutes >= last) {
    return (points[last] ?? 1) + (minutes - last) * slopeAfter;
  }
  const index = Math.floor(minutes);
  const from = points[index] ?? 1;
  const to = points[index + 1] ?? from;
  return from + (to - from) * (minutes - index);
}

/** 2.2 – health factor at spawn time; `swarm` uses its flatter curve until its last point. */
export function healthCurveFactor(rules: ScalingRules, curve: 'standard' | 'swarm', gameSeconds: number): number {
  const minutes = gameSeconds / 60;
  const swarm = rules.swarmHealthCurve;
  if (curve === 'swarm' && minutes < swarm.length - 1) {
    return curveAt(swarm, minutes, 0);
  }
  return curveAt(rules.healthCurve, minutes, rules.healthSlopeAfterCurve);
}

/** 2.1 – damage factor `(1 + damage_per_minute × t) × region` (before the fairness cap). */
export function damageScale(damagePerMinute: number, gameSeconds: number, regionDamageMultiplier: number): number {
  return (1 + damagePerMinute * (gameSeconds / 60)) * regionDamageMultiplier;
}

/** 2.4 – reference max health of the player at `gameSeconds` in region `regionOrder` (1-based). */
export function referenceMaxHealth(rules: ScalingRules, gameSeconds: number, regionOrder: number): number {
  const reference = rules.referenceHealth;
  return (reference.base + reference.perMinute * (gameSeconds / 60)) * (1 + reference.perRegion * (regionOrder - 1));
}

/** 2.4 – cap share of an attack class; `null` = contact, projectile without ground marker, zone tick. */
export function fairnessCapShare(rules: ScalingRules, attackClass: TelegraphClass | null): number {
  return attackClass === null ? rules.fairnessCaps.contact : rules.fairnessCaps[attackClass];
}

/** Damage of one hit: base × scale, capped at `capShare` × reference health (caps win over multipliers). */
export function cappedDamage(base: number, scale: number, capShare: number, referenceHealth: number): number {
  return Math.min(base * scale, capShare * referenceHealth);
}
