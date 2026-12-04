import { DAMAGE_TYPES, STATUS_EFFECT_IDS, type DamageType, type StatusEffectId } from './combat';
import { SCHOOL_IDS, type SchoolId } from './magic';
import { PATH_IDS, type PathId } from './paths';
import { WEAPON_FAMILY_IDS, type WeaponFamilyId } from './weapons';

/** Canon 8.11 – object kind tags. */
export const OBJECT_KIND_TAGS = [
  'weapon',
  'spell',
  'technique',
  'passive',
  'relic',
  'corruption_boon',
  'class_ability',
  'ultimate',
  'summon',
  'companion',
] as const;
export type ObjectKindTag = (typeof OBJECT_KIND_TAGS)[number];

/** Canon 8.11 – weapon category tags. */
export const WEAPON_CATEGORY_TAGS = ['physical_weapon', 'magic_weapon', 'hybrid_weapon'] as const;
export type WeaponCategoryTag = (typeof WEAPON_CATEGORY_TAGS)[number];

/** Canon 8.11 – form tags. Specialists may extend this list via their documents. */
export const FORM_TAGS = [
  'melee',
  'projectile',
  'aoe',
  'aura',
  'chain',
  'beam',
  'cone',
  'orbit',
  'zone',
  'trap',
  'rune',
  'dash_effect',
  'dot',
  'stance',
  'leap',
  'transformation',
  'buff',
  'imbue',
] as const;
export type FormTag = (typeof FORM_TAGS)[number];

/** Canon 8.11 – trigger tags. */
export const TRIGGER_TAGS = [
  'on_hit',
  'on_crit',
  'on_kill',
  'on_damaged',
  'on_dash',
  'on_level_up',
  'on_status_applied',
  'timed',
] as const;
export type TriggerTag = (typeof TRIGGER_TAGS)[number];

/** Canon 8.11 – theme tags. */
export const THEME_TAGS = [
  'crit',
  'defense',
  'movement',
  'heal',
  'oath',
  'radiant',
  'resource',
  'pickup',
] as const;
export type ThemeTag = (typeof THEME_TAGS)[number];

/**
 * Canon 8.11 – enemy kind tags. Only for enemy data and conditions
 * (e.g. "+damage against undead"), never on player content.
 */
export const ENEMY_KIND_TAGS = [
  'undead',
  'spirit',
  'abyssal',
  'cursed_mortal',
  'plant',
  'beast',
  'construct',
] as const;
export type EnemyKindTag = (typeof ENEMY_KIND_TAGS)[number];

/** Canon 8.11 – `status_` + status effect ID. */
export type StatusTag = `status_${StatusEffectId}`;

export type DamageTag = DamageType | 'elemental';

/**
 * Every valid tag (closed union, canon 8.11). Definitions carry two fields:
 * `tags` (what the object is; drives path filters and the active-magic check)
 * and `synergyTags` (references to other objects; never makes an object magic).
 */
export type Tag =
  | PathId
  | ObjectKindTag
  | WeaponCategoryTag
  | WeaponFamilyId
  | DamageTag
  | SchoolId
  | FormTag
  | TriggerTag
  | ThemeTag
  | EnemyKindTag
  | StatusTag;

export function toStatusTag(statusId: StatusEffectId): StatusTag {
  return `status_${statusId}`;
}

let tagLookup: ReadonlySet<string> | undefined;

function getTagLookup(): ReadonlySet<string> {
  if (tagLookup === undefined) {
    tagLookup = new Set<string>([
      ...PATH_IDS,
      ...OBJECT_KIND_TAGS,
      ...WEAPON_CATEGORY_TAGS,
      ...WEAPON_FAMILY_IDS,
      ...DAMAGE_TYPES,
      'elemental',
      ...SCHOOL_IDS,
      ...FORM_TAGS,
      ...TRIGGER_TAGS,
      ...THEME_TAGS,
      ...ENEMY_KIND_TAGS,
      ...STATUS_EFFECT_IDS.map(toStatusTag),
    ]);
  }
  return tagLookup;
}

/** Runtime check for data that did not pass the compiler (e.g. JSON). */
export function isTag(value: string): value is Tag {
  return getTagLookup().has(value);
}

let enemyKindLookup: ReadonlySet<string> | undefined;

/** True for tags of the category `enemy_kind` (allowed on enemy data only). */
export function isEnemyKindTag(value: string): value is EnemyKindTag {
  enemyKindLookup ??= new Set<string>(ENEMY_KIND_TAGS);
  return enemyKindLookup.has(value);
}
