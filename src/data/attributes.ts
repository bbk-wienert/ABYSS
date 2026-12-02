import type { AttributeDef } from '@/shared/content';

/**
 * Canon 8.3 – base value and cap of every player attribute.
 * Percentages as decimals (0.05 = 5 %), multipliers as factors (1.0 = 100 %).
 * M1 placeholder owner: gameplay-developer; handed to combat-weapon-specialist in M2.
 */
export const attributes = [
  { id: 'max_health', base: 100, cap: null },
  { id: 'health_regen', base: 0, cap: null },
  { id: 'armor', base: 0, cap: 0.75 },
  { id: 'move_speed', base: 1, cap: 1.6 },
  { id: 'damage', base: 0, cap: null },
  { id: 'attack_speed', base: 0, cap: 1.5 },
  { id: 'cooldown_reduction', base: 0, cap: 0.5 },
  { id: 'area', base: 0, cap: 1.5 },
  { id: 'amount', base: 0, cap: 6 },
  { id: 'duration', base: 0, cap: 1.5 },
  { id: 'projectile_speed', base: 0, cap: 1 },
  { id: 'crit_chance', base: 0.05, cap: 1 },
  { id: 'crit_damage', base: 1.5, cap: 4 },
  { id: 'pickup_radius', base: 1, cap: 4 },
  { id: 'xp_gain', base: 0, cap: 1 },
  { id: 'luck', base: 0, cap: 100 },
  { id: 'life_steal', base: 0, cap: 0.03 },
  { id: 'spark_gain', base: 0, cap: 1.5 },
  { id: 'resource_gain', base: 0, cap: 1 },
  { id: 'revives', base: 0, cap: 2 },
] as const satisfies readonly AttributeDef[];
