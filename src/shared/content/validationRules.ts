import { DAMAGE_TYPES } from '../canon/combat';
import { isEnemyKindTag, type Tag } from '../canon/tags';
import { CONTENT_KINDS, definitionsOf, type ContentBundle } from './contentBundle';
import type { DamageShare } from './effects';
import { parseSoundRef } from './ids';
import { checkNumber, checkOneOf, isOneOf, type IssueCollector } from './validation';

/** Small rules shared by the effect and M2 content validation. */

/**
 * Null-safe lookup by id (TA 10.5): a malformed entry (reported once by its own
 * guard) never causes a follow-up error at the definition that references it.
 */
export function findById<T extends { readonly id: string }>(
  definitions: readonly T[],
  id: unknown,
): T | undefined {
  return definitions.find((definition) => (definition as T | null | undefined)?.id === id);
}

/** Like findById, for references that only need to exist. */
export function hasId(definitions: readonly { readonly id: string }[], id: unknown): boolean {
  return findById(definitions, id) !== undefined;
}

/** True if `ref` is a `kind:id` reference to an existing definition of the bundle. */
export function hasDefinition(bundle: ContentBundle, ref: string): boolean {
  const separator = ref.indexOf(':');
  const kind = ref.slice(0, separator);
  const id = ref.slice(separator + 1);
  if (separator < 0 || !isOneOf(CONTENT_KINDS, kind)) {
    return false;
  }
  return hasId(definitionsOf(bundle, kind), id);
}

const SHARE_SUM_TOLERANCE = 1e-6;

export function checkSoundRef(
  issues: IssueCollector,
  path: string,
  ref: unknown,
  soundIds: ReadonlySet<string>,
): void {
  const id = parseSoundRef(ref);
  if (id === undefined) {
    issues.error('invalid_id', path, `"${String(ref)}" is not a sound:<snake_case_id> reference`);
  } else if (!soundIds.has(id)) {
    issues.error('unknown_reference', path, `unknown sound "${id}"`);
  }
}

/** Damage shares: known types, each type once, shares in (0, 1] summing to 1. */
export function checkDamageShares(
  issues: IssueCollector,
  path: string,
  shares: readonly DamageShare[],
): void {
  const seen = new Set<string>();
  let sum = 0;
  shares.forEach((share, index) => {
    const sharePath = `${path}[${String(index)}]`;
    checkNumber(issues, `${sharePath}.share`, share.share, { greaterThan: 0, max: 1 });
    sum += share.share;
    if (checkOneOf(issues, `${sharePath}.type`, DAMAGE_TYPES, share.type, 'damage type')) {
      if (seen.has(share.type)) {
        issues.error('invalid_value', path, `damage type "${share.type}" listed twice`);
      }
      seen.add(share.type);
    }
  });
  if (Math.abs(sum - 1) > SHARE_SUM_TOLERANCE) {
    issues.error('invalid_value', path, `shares must sum to 1, got ${String(sum)}`);
  }
}

/** Player content never carries enemy kind tags in `tags` (canon 8.11). */
export function checkPlayerTags(issues: IssueCollector, path: string, tags: readonly Tag[]): void {
  tags.forEach((tag, index) => {
    if (typeof tag === 'string' && isEnemyKindTag(tag)) {
      issues.error('path_rule', `${path}.tags[${String(index)}]`, `enemy kind tag "${tag}" on player content`);
    }
  });
}
