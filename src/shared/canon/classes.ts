import type { PathId } from './paths';

/** Canon 8.13 – Way of Steel classes. */
export const STEEL_CLASS_IDS = [
  'warrior',
  'knight',
  'paladin',
  'berserker',
  'assassin',
  'weaponmaster',
  'gladiator',
  'duelist',
  'spearmaster',
  'hunter',
] as const;

/** Canon 8.13 – Arcane Power classes. */
export const ARCANE_CLASS_IDS = [
  'elementalist',
  'necromancer',
  'warlock',
  'arcanist',
  'druid',
  'summoner',
  'illusionist',
  'runemage',
  'soul_mage',
] as const;

/** Canon 8.13 – Union classes. */
export const UNION_CLASS_IDS = [
  'magic_swordsman',
  'battlemage',
  'runeknight',
  'bloodblade',
  'shadowblade',
  'dragon_knight',
  'soul_warrior',
  'storm_knight',
  'arcane_duelist',
] as const;

export const CLASS_IDS = [...STEEL_CLASS_IDS, ...ARCANE_CLASS_IDS, ...UNION_CLASS_IDS] as const;
export type ClassId = (typeof CLASS_IDS)[number];

export const CLASS_IDS_BY_PATH: Readonly<Record<PathId, readonly ClassId[]>> = {
  steel: STEEL_CLASS_IDS,
  arcane: ARCANE_CLASS_IDS,
  union: UNION_CLASS_IDS,
};

/** Canon 8.13 – one starter class per path. */
export const STARTER_CLASS_IDS = [
  'warrior',
  'elementalist',
  'magic_swordsman',
] as const satisfies readonly ClassId[];
