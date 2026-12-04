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
export type PassiveId = Brand<string, 'PassiveId'>;
export type RelicId = Brand<string, 'RelicId'>;
export type SpecializationId = Brand<string, 'SpecializationId'>;
/** Unique within its owner (COMBAT 12.1), e.g. for "same zones do not stack". */
export type EffectId = Brand<string, 'EffectId'>;
export type MusicPieceId = Brand<string, 'MusicPieceId'>;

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

export function passiveId(raw: string): PassiveId {
  return raw as PassiveId;
}

export function relicId(raw: string): RelicId {
  return raw as RelicId;
}

export function specializationId(raw: string): SpecializationId {
  return raw as SpecializationId;
}

export function effectId(raw: string): EffectId {
  return raw as EffectId;
}

export function musicPieceId(raw: string): MusicPieceId {
  return raw as MusicPieceId;
}

export function soundId(raw: string): SoundId {
  return raw as SoundId;
}

export function toSoundRef(id: SoundId): SoundRef {
  return `${SOUND_REF_PREFIX}${id}`;
}

/** Returns the sound id of a well-formed `sound:<id>` reference, else undefined. */
export function parseSoundRef(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith(SOUND_REF_PREFIX)) {
    return undefined;
  }
  const id = value.slice(SOUND_REF_PREFIX.length);
  return isSnakeCaseId(id) ? id : undefined;
}
