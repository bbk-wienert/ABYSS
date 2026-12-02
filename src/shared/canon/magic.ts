import type { DamageType } from './combat';
import type { PathId } from './paths';

/** Canon 8.12 – magic schools. */
export const SCHOOL_IDS = [
  'elemental_magic',
  'necromancy',
  'blood_magic',
  'soul_magic',
  'chaos_magic',
  'shadow_magic',
  'corruption_magic',
] as const;
export type SchoolId = (typeof SCHOOL_IDS)[number];

/** Canon 8.12 – damage types a school deals. */
export const SCHOOL_DAMAGE_TYPES: Readonly<Record<SchoolId, readonly DamageType[]>> = {
  elemental_magic: ['fire', 'frost', 'lightning'],
  necromancy: ['necrotic'],
  blood_magic: ['blood'],
  soul_magic: ['soul'],
  chaos_magic: ['chaos'],
  shadow_magic: ['shadow'],
  corruption_magic: ['corruption'],
};

/** Canon 8.2 / 8.12 – schools a path may use. Steel uses no active magic. */
export const PATH_SCHOOLS: Readonly<Record<PathId, readonly SchoolId[]>> = {
  steel: [],
  arcane: SCHOOL_IDS,
  union: ['elemental_magic', 'blood_magic', 'soul_magic', 'chaos_magic', 'shadow_magic'],
};
