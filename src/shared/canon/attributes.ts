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
