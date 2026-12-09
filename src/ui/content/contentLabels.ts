import { MAX_LEVEL_BY_SLOT, type RarityId } from '@/shared/canon';
import { CONTENT_KINDS, type ContentKind, type ContentRegistry } from '@/shared/content';
import { contentTexts } from '../text/contentTexts';
import { resolveTextKey } from '../text/textLookup';
import { lookupText } from '../text/uiText';

/*
 * Display helpers for content references (`kind:id`). Texts come from the
 * content keys (`nameKey`) via `contentTexts` (loaded with the run screens) or
 * `uiText`; a missing text shows the key so the gap is noticed (tests/ui/text
 * guard every data key).
 */

/** Text for a content key from `contentTexts` or `uiText`; `undefined` if none exists. */
export function lookupContentText(key: string): string | undefined {
  return resolveTextKey(contentTexts, key) ?? lookupText(key);
}

/** Text for a content key; the key itself if no text exists yet. */
export function textOrKey(key: string): string {
  return lookupContentText(key) ?? key;
}

export interface ParsedRef {
  readonly kind: ContentKind;
  readonly id: string;
}

export function parseRef(ref: string): ParsedRef | undefined {
  const separator = ref.indexOf(':');
  if (separator <= 0) {
    return undefined;
  }
  const kind = ref.slice(0, separator);
  const id = ref.slice(separator + 1);
  const known = CONTENT_KINDS.find((candidate) => candidate === kind);
  return known === undefined || id === '' ? undefined : { kind: known, id };
}

/** Definition of a reference, if the registry knows it. */
export function findRef(registry: ContentRegistry, ref: string) {
  const parsed = parseRef(ref);
  return parsed === undefined ? undefined : registry.find(parsed.kind, parsed.id);
}

/**
 * Display name of a reference: the definition's `nameKey`, else the naming
 * convention `<kind>.<id>.name` (e.g. bosses before their data exist), else the id.
 */
export function refName(registry: ContentRegistry, ref: string): string {
  const parsed = parseRef(ref);
  if (parsed === undefined) {
    return ref;
  }
  const definition = registry.find(parsed.kind, parsed.id);
  if (definition !== undefined && 'nameKey' in definition) {
    return textOrKey(definition.nameKey);
  }
  return lookupContentText(`${parsed.kind}.${parsed.id}.name`) ?? parsed.id;
}

/** Up to two capital letters as icon placeholder until the art symbols exist (UI 5.2). */
export function monogram(name: string): string {
  const words = name.split(/[\s-]+/).filter((word) => word.length > 0);
  const letters = words.length > 1 ? `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}` : name.slice(0, 2);
  return letters.toUpperCase();
}

/** Maximum level of an item: the length of its level list, else the canon maximum. */
export function maxLevelOf(registry: ContentRegistry, ref: string): number {
  const definition = findRef(registry, ref);
  if (definition !== undefined && 'levels' in definition) {
    return definition.levels.length;
  }
  const parsed = parseRef(ref);
  switch (parsed?.kind) {
    case 'weapon':
      return MAX_LEVEL_BY_SLOT.weapon;
    case 'passive':
      return MAX_LEVEL_BY_SLOT.passive;
    case 'ability':
      return MAX_LEVEL_BY_SLOT.ability;
    default:
      return 1;
  }
}

/** Rarity notches (UI 5.2): 1–4; `corrupted` has a jagged frame instead. */
export const RARITY_NOTCHES: Readonly<Record<RarityId, number>> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  corrupted: 0,
};

/** "+20", "−5" with a real minus sign (UI 4.2). */
export function signOf(value: number): string {
  return value < 0 ? '−' : '+';
}
