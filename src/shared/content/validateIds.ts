import { ATTRIBUTE_IDS } from '../canon/attributes';
import { CLASS_IDS } from '../canon/classes';
import { PLAYER_STATE_IDS, STATUS_EFFECT_IDS } from '../canon/combat';
import { BOSS_IDS, REGION_IDS } from '../canon/world';
import {
  ALL_CONTENT_KINDS,
  CONTENT_KINDS,
  EXTENDED_CONTENT_KINDS,
  definitionsOf,
  type ContentBundle,
  type ContentKind,
} from './contentBundle';
import { isSnakeCaseId } from './ids';
import type { IssueCollector } from './validation';

/** Canon-fixed ID sets; open kinds are only format-checked. */
const CANON_IDS: Partial<Record<ContentKind, ReadonlySet<string>>> = {
  attribute: new Set<string>(ATTRIBUTE_IDS),
  class: new Set<string>(CLASS_IDS),
  region: new Set<string>(REGION_IDS),
  status_effect: new Set<string>(STATUS_EFFECT_IDS),
  player_state: new Set<string>(PLAYER_STATE_IDS),
  boss: new Set<string>(BOSS_IDS),
};

/**
 * Canon 8.1 / TA 17.6 – kinds that share one ID space: an ID may be used by
 * only one of them. M3 adds corruption boons and spark tree nodes; evolutions
 * are weapons, class traits are effects of their class.
 */
export const GLOBALLY_UNIQUE_KINDS = [
  'weapon',
  'ability',
  'passive',
  'relic',
  'specialization',
] as const satisfies readonly ContentKind[];

/** Core kinds must be arrays; optional M2 kinds may be missing but never malformed. */
export function hasArrayKinds(issues: IssueCollector, bundle: ContentBundle): boolean {
  let isComplete = true;
  const raw = bundle as Partial<Record<ContentKind, unknown>> | null | undefined;
  for (const kind of CONTENT_KINDS) {
    if (!Array.isArray(raw?.[kind])) {
      issues.error('invalid_structure', kind, `content kind "${kind}" must be an array`);
      isComplete = false;
    }
  }
  for (const kind of EXTENDED_CONTENT_KINDS) {
    const definitions = raw?.[kind];
    if (definitions !== undefined && !Array.isArray(definitions)) {
      issues.error('invalid_structure', kind, `content kind "${kind}" must be an array if present`);
      isComplete = false;
    }
  }
  return isComplete;
}

/** Format, canon membership, uniqueness per kind and across the shared ID space. */
export function checkIds(issues: IssueCollector, bundle: ContentBundle): void {
  const sharedSpace = new Map<string, ContentKind>();
  const sharedKinds = new Set<ContentKind>(GLOBALLY_UNIQUE_KINDS);
  for (const kind of ALL_CONTENT_KINDS) {
    const seen = new Set<string>();
    const canonIds = CANON_IDS[kind];
    const definitions: readonly unknown[] = definitionsOf(bundle, kind);
    definitions.forEach((definition, index) => {
      const path = `${kind}[${String(index)}]`;
      const id: unknown = (definition as { readonly id?: unknown } | null | undefined)?.id;
      if (typeof id !== 'string' || !isSnakeCaseId(id)) {
        issues.error('invalid_id', path, `"${String(id)}" is not a snake_case id`);
        return;
      }
      if (canonIds !== undefined && !canonIds.has(id)) {
        issues.error('canon_mismatch', path, `"${id}" is not a canon ${kind} id`);
      }
      if (seen.has(id)) {
        issues.error('duplicate_id', path, `duplicate ${kind} id "${id}"`);
      }
      seen.add(id);
      if (!sharedKinds.has(kind)) {
        return;
      }
      const owner = sharedSpace.get(id);
      if (owner !== undefined && owner !== kind) {
        issues.error('duplicate_id', path, `id "${id}" is already used by a ${owner} (canon 8.1)`);
      } else {
        sharedSpace.set(id, kind);
      }
    });
  }
}
