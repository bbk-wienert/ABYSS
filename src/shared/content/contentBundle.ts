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

/** Every content kind; each one is required in a bundle (an empty list is allowed). */
export const CONTENT_KINDS = [
  'attribute',
  'class',
  'weapon',
  'ability',
  'enemy',
  'region',
  'status_effect',
  'player_state',
  'passive',
  'relic',
  'specialization',
  'boss',
  'sound',
  'music',
] as const satisfies readonly ContentKind[];

// Compile-time guard: CONTENT_KINDS lists every kind of ContentDefByKind.
type Expect<T extends true> = T;
export type ContentKindListIsComplete = Expect<
  [Exclude<ContentKind, (typeof CONTENT_KINDS)[number]>] extends [never] ? true : false
>;

/** All content definitions, as exported by src/data. Keys are the content kinds. */
export type ContentBundle = {
  readonly [K in ContentKind]: readonly ContentDefByKind[K][];
};

/** Definitions of one kind (typed access for generic kind parameters). */
export function definitionsOf<K extends ContentKind>(
  bundle: ContentBundle,
  kind: K,
): readonly ContentDefByKind[K][] {
  return bundle[kind];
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
