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

/** Canon 8.16 – region bosses (`silent_choir` confirmed, DECISIONS Q3). */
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

/** Canon 4.3 – environment mechanic per region. */
export const REGION_MECHANIC_IDS = [
  'fog_bank',
  'shallow_water',
  'blood_pool',
  'ember_crack',
  'bell_tower',
  'void_zone',
] as const;
export type RegionMechanicId = (typeof REGION_MECHANIC_IDS)[number];

/** Canon 4.3 – region event per region. */
export const REGION_EVENT_IDS = ['fog_wall', 'flood', 'blood_moon', 'ember_storm', 'death_knell', 'rift'] as const;
export type RegionEventId = (typeof REGION_EVENT_IDS)[number];

export const REGION_MECHANIC: Readonly<Record<RegionId, RegionMechanicId>> = {
  lost_forest: 'fog_bank',
  sunken_kingdom: 'shallow_water',
  bloodlands: 'blood_pool',
  eternal_ash: 'ember_crack',
  damnation: 'bell_tower',
  abyss: 'void_zone',
};

export const REGION_EVENT: Readonly<Record<RegionId, RegionEventId>> = {
  lost_forest: 'fog_wall',
  sunken_kingdom: 'flood',
  bloodlands: 'blood_moon',
  eternal_ash: 'ember_storm',
  damnation: 'death_knell',
  abyss: 'rift',
};

/**
 * Canon 8.1 – world units (`u`). The visible world area is fixed for every
 * resolution (fixed camera zoom, no advantage from large screens).
 */
export const VISIBLE_WORLD_SIZE = { width: 1920, height: 1080 } as const;

/** ART_DIRECTION.md 2.3 (Q4) – art raster; one art pixel spans 3 u. */
export const ART_RASTER_SIZE = { width: 640, height: 360 } as const;
export const ART_PIXEL_SIZE = 3;

/** Canon 8.1 – player base speed in u/s at `move_speed` 1.00. */
export const PLAYER_BASE_MOVE_SPEED = 200;

/** Canon 2.4 (Q22) – default of the global time factor of the central game clock. */
export const DEFAULT_TIME_SCALE = 1;
