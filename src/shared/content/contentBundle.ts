import type { MusicPieceDef, SoundPatchDef } from './audioDefinitions';
import type {
  AbilityDef,
  AttributeDef,
  ClassDef,
  EnemyDef,
  RegionDef,
  WeaponDef,
} from './definitions';
import type { PassiveDef, RelicDef, SpecializationDef } from './progressionDefinitions';
import type { PlayerStateDef, StatusEffectDef } from './statusDefinitions';
import type { BossDef } from './worldDefinitions';

/** Maps each content kind to its definition type. Extend here for new kinds. */
export interface ContentDefByKind {
  attribute: AttributeDef;
  class: ClassDef;
  weapon: WeaponDef;
  ability: AbilityDef;
  enemy: EnemyDef;
  region: RegionDef;
  status_effect: StatusEffectDef;
  player_state: PlayerStateDef;
  passive: PassiveDef;
  relic: RelicDef;
  specialization: SpecializationDef;
  boss: BossDef;
  /** Sound patches; other data reference them as `sound:<id>` (canon 8.1). */
  sound: SoundPatchDef;
  music: MusicPieceDef;
}

export type ContentKind = keyof ContentDefByKind;
export type ContentDef<K extends ContentKind> = ContentDefByKind[K];
export type ContentIdOf<K extends ContentKind> = ContentDefByKind[K]['id'];

/** Core kinds (M1): every bundle must contain them. */
export const CONTENT_KINDS = [
  'attribute',
  'class',
  'weapon',
  'ability',
  'enemy',
  'region',
] as const satisfies readonly ContentKind[];
export type CoreContentKind = (typeof CONTENT_KINDS)[number];

/**
 * M2 kinds (TA 17.6). Optional in a bundle while data and test fixtures are
 * migrated; a missing kind counts as empty. They move into CONTENT_KINDS once
 * every bundle carries them.
 */
export const EXTENDED_CONTENT_KINDS = [
  'status_effect',
  'player_state',
  'passive',
  'relic',
  'specialization',
  'boss',
  'sound',
  'music',
] as const satisfies readonly ContentKind[];
export type ExtendedContentKind = (typeof EXTENDED_CONTENT_KINDS)[number];

export const ALL_CONTENT_KINDS: readonly ContentKind[] = [...CONTENT_KINDS, ...EXTENDED_CONTENT_KINDS];

// Compile-time guard: the two lists cover every kind exactly.
type Expect<T extends true> = T;
export type ContentKindListsAreComplete = Expect<
  [Exclude<ContentKind, CoreContentKind | ExtendedContentKind>] extends [never] ? true : false
>;

/** All content definitions, as exported by src/data. Keys are the content kinds. */
export type ContentBundle = {
  readonly [K in CoreContentKind]: readonly ContentDefByKind[K][];
} & {
  readonly [K in ExtendedContentKind]?: readonly ContentDefByKind[K][];
};

const NO_DEFINITIONS: readonly never[] = [];

/** Definitions of one kind; a missing optional kind yields an empty list. */
export function definitionsOf<K extends ContentKind>(
  bundle: ContentBundle,
  kind: K,
): readonly ContentDefByKind[K][] {
  const definitions: readonly ContentDefByKind[K][] | undefined = (
    bundle as { readonly [P in ContentKind]?: readonly ContentDefByKind[P][] }
  )[kind];
  return definitions ?? NO_DEFINITIONS;
}

/**
 * Typed reference across kinds, e.g. `weapon:rusted_sword` (canon 8.1). Only used
 * where a field can point to different kinds (unlocks, evolution partners, save
 * data). Single-kind fields use the plain typed ID.
 */
export type ContentRef = `${ContentKind}:${string}`;

export function toContentRef<K extends ContentKind>(kind: K, id: ContentIdOf<K>): ContentRef {
  return `${kind}:${id}`;
}
