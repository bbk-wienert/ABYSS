import { describe, expect, it } from 'vitest';
import { contentBundle } from '@/data';
import { WEAPON_BASE_WEIGHTS } from '@/shared/canon';
import {
  ENFORCE_WEAPON_BASE_WEIGHTS,
  checkWeaponBaseWeight,
  createIssueCollector,
  formatValidationReport,
  validateContent,
  type ValidationReport,
  type ContentBundle,
  type RegionDef,
  type RegionObstacleLayoutDef,
} from '@/shared/content';
import {
  createValidBundle,
  emberStaff,
  findIssue,
  lostForest,
  rustedSword,
  stormBlade,
  unchecked,
  withKind,
  type IssueQuery,
} from './fixtures';

/*
 * MILESTONE_2_PLAN A3: weapon `baseWeight` from the canon set (Q14) and the
 * region map description (`RegionDef.map`).
 */

type Expectation = 'valid' | IssueQuery;

const err = (code: IssueQuery['code'], path: string): IssueQuery => ({ code, path });

function expectOutcome(bundle: ContentBundle, expected: Expectation): void {
  const report = validateContent(bundle);
  const lines = formatValidationReport(report);
  if (expected === 'valid') {
    expect(lines).toEqual([]);
    return;
  }
  expect(findIssue(report, expected), `expected ${expected.code} at ${expected.path}, got:\n${lines.join('\n')}`).toBeDefined();
}

const withSwordWeight = (baseWeight: number): ContentBundle =>
  withKind('weapon', [{ ...rustedSword, baseWeight }, emberStaff, stormBlade]);

const withRegion = (region: RegionDef): ContentBundle => withKind('region', [region]);

const withLayout = (changes: Partial<RegionObstacleLayoutDef>): ContentBundle =>
  withRegion({ ...lostForest, map: { obstacles: { ...lostForest.map.obstacles, ...changes } } });

const LAYOUT = 'region[lost_forest].map.obstacles';

describe('weapon baseWeight (Q14, WEAPON 3)', () => {
  const checkWeight = (baseWeight: number): ValidationReport => {
    const issues = createIssueCollector();
    checkWeaponBaseWeight(issues, 'w.baseWeight', baseWeight);
    return issues.report();
  };

  it.each(WEAPON_BASE_WEIGHTS)('accepts %d', (baseWeight) => {
    expect(checkWeight(baseWeight).issues).toEqual([]);
  });

  it.each([1, 50, 0, -100])('rejects %d', (baseWeight) => {
    expect(findIssue(checkWeight(baseWeight), err('canon_mismatch', 'w.baseWeight'))).toBeDefined();
  });

  it.each(WEAPON_BASE_WEIGHTS)('validateContent accepts weapons with %d', (baseWeight) => {
    expectOutcome(withSwordWeight(baseWeight), 'valid');
  });

  it('validateContent enforces the canon set (switched on in A4)', () => {
    expect(ENFORCE_WEAPON_BASE_WEIGHTS).toBe(true);
    expectOutcome(withSwordWeight(1), err('canon_mismatch', 'weapon[rusted_sword].baseWeight'));
    expectOutcome(withSwordWeight(0), err('canon_mismatch', 'weapon[rusted_sword].baseWeight'));
  });

  it('the real content bundle passes with the canon weights (E1)', () => {
    expect(formatValidationReport(validateContent(contentBundle))).toEqual([]);
  });
});

describe('region map (TA 17.6)', () => {
  const cases: readonly (readonly [string, ContentBundle, Expectation])[] = [
    ['the fixture map', createValidBundle(), 'valid'],
    ['a fixed seed', withLayout({ seed: 12345 }), 'valid'],
    ['no obstacle kinds (placeholder blocks)', withLayout({ kinds: [] }), 'valid'],
    ['zero density (no obstacles)', withLayout({ densityPerMillionU2: 0 }), 'valid'],
    ['a negative seed', withLayout({ seed: -1 }), err('out_of_range', `${LAYOUT}.seed`)],
    ['a fractional seed', withLayout({ seed: 1.5 }), err('out_of_range', `${LAYOUT}.seed`)],
    ['a negative density', withLayout({ densityPerMillionU2: -1 }), err('out_of_range', `${LAYOUT}.densityPerMillionU2`)],
    ['maxSize below minSize', withLayout({ minSize: 100, maxSize: 90 }), err('out_of_range', `${LAYOUT}.maxSize`)],
    ['zero placement attempts', withLayout({ maxAttempts: 0 }), err('out_of_range', `${LAYOUT}.maxAttempts`)],
    ['a position step off the art grid', withLayout({ positionStep: 4 }), err('invalid_value', `${LAYOUT}.positionStep`)],
    ['a prop weight of 0', withLayout({ kinds: [{ prop: 'twisted_tree', weight: 0 }] }), err('out_of_range', `${LAYOUT}.kinds[0].weight`)],
    ['a prop name that is not snake_case', withLayout({ kinds: [{ prop: 'Twisted-Tree', weight: 1 }] }), err('invalid_id', `${LAYOUT}.kinds[0].prop`)],
    [
      'a prop listed twice',
      withLayout({ kinds: [{ prop: 'twisted_tree', weight: 1 }, { prop: 'twisted_tree', weight: 2 }] }),
      err('duplicate_id', `${LAYOUT}.kinds[1].prop`),
    ],
    ['a region without map', withRegion(unchecked<RegionDef>({ ...lostForest, map: undefined })), err('invalid_structure', 'region[0]')],
  ];

  it.each(cases)('%s', (_name, bundle, expected) => {
    expectOutcome(bundle, expected);
  });
});
