import type { StatusEffectId } from './combat';

/**
 * Canon 8.3 – player attributes. Base values and caps are content and live in src/data.
 */
export const ATTRIBUTE_IDS = [
  'max_health',
  'health_regen',
  'armor',
  'move_speed',
  'damage',
  'attack_speed',
  'cooldown_reduction',
  'area',
  'amount',
  'duration',
  'projectile_speed',
  'crit_chance',
  'crit_damage',
  'pickup_radius',
  'xp_gain',
  'luck',
  'life_steal',
  'spark_gain',
  'resource_gain',
  'revives',
] as const;
export type AttributeId = (typeof ATTRIBUTE_IDS)[number];

/**
 * Canon 8.3 – rules attached to attributes (binding, not tuning values).
 * - `area`: +X covers X more surface; linear sizes grow with √(1 + X).
 * - `duration`: full on effects, zones and buffs; on status effects at most
 *   +0.50 and never on the listed control statuses.
 * - `life_steal`: additionally at most 0.04 × `max_health` per second.
 */
export const ATTRIBUTE_CANON_RULES = {
  areaLinearExponent: 0.5,
  statusDurationBonusCap: 0.5,
  statusDurationExcluded: ['stun', 'freeze', 'fear'],
  lifeStealMaxHealthSharePerSecond: 0.04,
} as const satisfies {
  readonly areaLinearExponent: number;
  readonly statusDurationBonusCap: number;
  readonly statusDurationExcluded: readonly StatusEffectId[];
  readonly lifeStealMaxHealthSharePerSecond: number;
};
