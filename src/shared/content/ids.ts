/**
 * IDs of open content sets (not fixed by the canon) are branded strings, so a
 * WeaponId can never be passed where an EnemyId is expected. Canon-fixed sets
 * (classes, regions, attributes …) are literal unions in shared/canon.
 */
declare const brand: unique symbol;
export type Brand<TBase, TName extends string> = TBase & { readonly [brand]: TName };

export type WeaponId = Brand<string, 'WeaponId'>;
export type AbilityId = Brand<string, 'AbilityId'>;
export type EnemyId = Brand<string, 'EnemyId'>;

/**
 * Canon 8.1 – sound keys are their own ID type. Other content references them
 * with the prefix form `sound:<id>` (schema: AUDIO_DESIGN.md 8.4).
 */
export type SoundId = Brand<string, 'SoundId'>;
export type SoundRef = `sound:${string}`;
export const SOUND_REF_PREFIX = 'sound:';

/**
 * Localisation key, e.g. `class.warrior.name`. Display names are data, never
 * identifiers in code (canon 8.1).
 */
export type TextKey = string;

/** Canon 8.1: lower snake_case, starts with a letter. */
export const SNAKE_CASE_ID_PATTERN = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;

export function isSnakeCaseId(value: string): boolean {
  return SNAKE_CASE_ID_PATTERN.test(value);
}

// Constructors for data files. Format and uniqueness are checked by validateContent.
export function weaponId(raw: string): WeaponId {
  return raw as WeaponId;
}

export function abilityId(raw: string): AbilityId {
  return raw as AbilityId;
}

export function enemyId(raw: string): EnemyId {
  return raw as EnemyId;
}

export function soundId(raw: string): SoundId {
  return raw as SoundId;
}

export function toSoundRef(id: SoundId): SoundRef {
  return `${SOUND_REF_PREFIX}${id}`;
}
