import type {
  AbilityDef,
  AttributeDef,
  ClassDef,
  EnemyDef,
  RegionDef,
  WeaponDef,
} from './definitions';

/** Maps each content kind to its definition type. Extend here for new kinds. */
export interface ContentDefByKind {
  attribute: AttributeDef;
  class: ClassDef;
  weapon: WeaponDef;
  ability: AbilityDef;
  enemy: EnemyDef;
  region: RegionDef;
}

export type ContentKind = keyof ContentDefByKind;
export type ContentDef<K extends ContentKind> = ContentDefByKind[K];
export type ContentIdOf<K extends ContentKind> = ContentDefByKind[K]['id'];

export const CONTENT_KINDS = [
  'attribute',
  'class',
  'weapon',
  'ability',
  'enemy',
  'region',
] as const satisfies readonly ContentKind[];

/** All content definitions, as exported by src/data. Keys are the content kinds. */
export type ContentBundle = {
  readonly [K in ContentKind]: readonly ContentDefByKind[K][];
};

/**
 * Typed reference across kinds, e.g. `weapon:rusted_sword` (canon 8.1). Only used
 * where a field can point to different kinds (unlocks, evolution partners, save
 * data). Single-kind fields use the plain typed ID.
 */
export type ContentRef = `${ContentKind}:${string}`;

export function toContentRef<K extends ContentKind>(kind: K, id: ContentIdOf<K>): ContentRef {
  return `${kind}:${id}`;
}
