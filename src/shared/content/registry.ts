import {
  ALL_CONTENT_KINDS,
  definitionsOf,
  type ContentBundle,
  type ContentDef,
  type ContentIdOf,
  type ContentKind,
} from './contentBundle';

/**
 * Read-only lookup of validated content. Created once at startup after
 * validateContent passed; shared by React and Phaser.
 */
export interface ContentRegistry {
  /** Throws if the ID is unknown (a programming error after validation). */
  get<K extends ContentKind>(kind: K, id: ContentIdOf<K>): ContentDef<K>;
  /** For untrusted IDs (save data, URL parameters). */
  find<K extends ContentKind>(kind: K, id: string): ContentDef<K> | undefined;
  has(kind: ContentKind, id: string): boolean;
  all<K extends ContentKind>(kind: K): readonly ContentDef<K>[];
}

export function createRegistry(bundle: ContentBundle): ContentRegistry {
  const indexes = new Map<ContentKind, ReadonlyMap<string, unknown>>();
  for (const kind of ALL_CONTENT_KINDS) {
    const index = new Map<string, unknown>();
    const definitions: readonly { readonly id: string }[] = definitionsOf(bundle, kind);
    for (const definition of definitions) {
      if (index.has(definition.id)) {
        throw new Error(`Duplicate ${kind} id "${definition.id}" – run validateContent first`);
      }
      index.set(definition.id, definition);
    }
    indexes.set(kind, index);
  }

  function find<K extends ContentKind>(kind: K, id: string): ContentDef<K> | undefined {
    // The index for `kind` only ever contains definitions of that kind.
    return indexes.get(kind)?.get(id) as ContentDef<K> | undefined;
  }

  return {
    get<K extends ContentKind>(kind: K, id: ContentIdOf<K>): ContentDef<K> {
      const definition = find(kind, id);
      if (definition === undefined) {
        throw new Error(`Unknown ${kind} id "${id}"`);
      }
      return definition;
    },
    find,
    has(kind: ContentKind, id: string): boolean {
      return indexes.get(kind)?.has(id) ?? false;
    },
    all<K extends ContentKind>(kind: K): readonly ContentDef<K>[] {
      return definitionsOf(bundle, kind);
    },
  };
}
