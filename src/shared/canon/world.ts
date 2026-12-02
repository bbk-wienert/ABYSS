/** Canon 8.16 – regions in their unlock order. */
export const REGION_IDS = [
  'lost_forest',
  'sunken_kingdom',
  'bloodlands',
  'eternal_ash',
  'damnation',
  'abyss',
] as const;
export type RegionId = (typeof REGION_IDS)[number];

/** Canon 8.16 – region bosses. `silent_choir` is still a proposal. */
export const BOSS_IDS = [
  'bone_king',
  'fallen_queen',
  'blood_judge',
  'devourer',
  'silent_choir',
  'the_origin',
] as const;
export type BossId = (typeof BOSS_IDS)[number];

export const REGION_BOSS: Readonly<Record<RegionId, BossId>> = {
  lost_forest: 'bone_king',
  sunken_kingdom: 'fallen_queen',
  bloodlands: 'blood_judge',
  eternal_ash: 'devourer',
  damnation: 'silent_choir',
  abyss: 'the_origin',
};

/**
 * Canon 8.15 – enemy roles. The corruption special enemies (`abyss_herald`,
 * `revenant`) are enemy definitions with their own IDs, not roles.
 */
export const ENEMY_ROLE_IDS = [
  'swarm',
  'brute',
  'ranged',
  'charger',
  'support',
  'elite',
  'miniboss',
  'boss',
] as const;
export type EnemyRoleId = (typeof ENEMY_ROLE_IDS)[number];
