import { describe, expect, it } from 'vitest';
import {
  FALLBACK_REWARD_IDS,
  PATH_IDS,
  PATH_OFFER_RULES,
  RELIC_SOURCE_IDS,
  ROLLED_RARITY_IDS,
  SLOT_COUNTS,
  SLOT_KINDS,
} from '@/shared/canon';
import {
  effectId,
  formatValidationReport,
  musicPieceId,
  validateContent,
  type ClassDef,
  type ContentBundle,
  type PassiveDef,
  type RelicDef,
  type RelicTriggerDef,
} from '@/shared/content';
import {
  createValidBundle,
  elementalist,
  emberHeart,
  findIssue,
  ironSkin,
  lostForest,
  magicSwordsman,
  unchecked,
  warrior,
  withKind,
  type IssueQuery,
} from './fixtures';

/*
 * MILESTONE_2_PLAN A4: offer fields of passives and relics, relic triggers,
 * `ClassDef.leadWeaponFamilies`, `RegionDef.musicId` and the new canon
 * constants. Every rule has a positive and a negative case.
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

const withPassive = (changes: Partial<PassiveDef>): ContentBundle => withKind('passive', [{ ...ironSkin, ...changes }]);
const withRelic = (changes: Partial<RelicDef>): ContentBundle => withKind('relic', [{ ...emberHeart, ...changes }]);
const withWarrior = (changes: Partial<ClassDef>): ContentBundle =>
  withKind('class', [{ ...warrior, ...changes }, elementalist, magicSwordsman]);

const P = 'passive[iron_skin]';
const R = 'relic[ember_heart]';

describe('canon constants (A4)', () => {
  it('slot counts follow canon 8.8 for every slot kind', () => {
    expect(Object.keys(SLOT_COUNTS).sort()).toEqual([...SLOT_KINDS].sort());
    expect(SLOT_COUNTS).toMatchObject({ weapon: 3, ability: 3, passive: 4, relic: 6, corruption_boon: 5 });
  });

  it('has a path offer rule per path, rolled rarities without corrupted, fallbacks and relic sources', () => {
    expect(Object.keys(PATH_OFFER_RULES).sort()).toEqual([...PATH_IDS].sort());
    expect(PATH_OFFER_RULES.steel.forbiddenSchools).toBe('all');
    expect(ROLLED_RARITY_IDS).toEqual(['common', 'rare', 'epic', 'legendary']);
    expect(FALLBACK_REWARD_IDS).toEqual(['fallback_heal', 'fallback_shards', 'fallback_relic_shards']);
    expect(RELIC_SOURCE_IDS).toEqual(['chest_relic', 'chest_corrupted']);
  });
});

describe('passive offer fields (PROGRESSION 2.5, 11)', () => {
  it.each<[string, Partial<PassiveDef>, Expectation]>([
    ['the valid fixture', {}, 'valid'],
    ['baseWeight 0', { baseWeight: 0 }, err('out_of_range', `${P}.baseWeight`)],
    ['minLevel 0', { minLevel: 0 }, err('out_of_range', `${P}.minLevel`)],
    ['a fractional minLevel', { minLevel: 1.5 }, err('out_of_range', `${P}.minLevel`)],
    ['no paths', { paths: [] }, err('invalid_value', `${P}.paths`)],
    ['an unknown path', { paths: unchecked(['steel', 'void']) }, err('invalid_value', `${P}.paths[1]`)],
    ['a path twice', { paths: ['steel', 'steel'] }, err('invalid_value', `${P}.paths`)],
    ['an unknown source', { source: unchecked('meta') }, err('invalid_value', `${P}.source`)],
    ['an unknown requires ref', { requires: ['weapon:nope'] }, err('unknown_reference', `${P}.requires[0]`)],
    ['an unknown excludes ref', { excludes: ['relic:nope'] }, err('unknown_reference', `${P}.excludes[0]`)],
    ['itself in requires', { requires: ['passive:iron_skin'] }, err('invalid_value', P)],
    [
      'the same ref required and excluded',
      { requires: ['weapon:rusted_sword'], excludes: ['weapon:rusted_sword'] },
      err('invalid_value', `${P}.excludes`),
    ],
  ])('%s', (_label, changes, expected) => {
    expectOutcome(withPassive(changes), expected);
  });
});

describe('relic offer fields (PROGRESSION 4, 11)', () => {
  it.each<[string, Partial<RelicDef>, Expectation]>([
    ['the valid fixture', {}, 'valid'],
    ['a start-only relic without sources', { sources: [], startable: true }, 'valid'],
    ['no paths', { paths: [] }, err('invalid_value', `${R}.paths`)],
    ['an unknown path', { paths: unchecked(['abyss']) }, err('invalid_value', `${R}.paths[0]`)],
    ['an unknown source', { sources: unchecked(['chest_elite']) }, err('invalid_value', `${R}.sources[0]`)],
    ['no source and not startable', { sources: [], startable: false }, err('invalid_value', `${R}.sources`)],
    ['a non-boolean startable', { startable: unchecked('yes') }, err('invalid_value', `${R}.startable`)],
    ['a non-boolean inStartPool', { inStartPool: unchecked(1) }, err('invalid_value', `${R}.inStartPool`)],
  ])('%s', (_label, changes, expected) => {
    expectOutcome(withRelic(changes), expected);
  });
});

describe('relic triggers', () => {
  const T = `${R}.triggers[0]`;
  it.each<[string, RelicTriggerDef, Expectation]>([
    ['heal_vial_bonus', { kind: 'heal_vial_bonus', maxHealthShare: 0.1 }, 'valid'],
    ['heal_vial_bonus above 1', { kind: 'heal_vial_bonus', maxHealthShare: 1.5 }, err('out_of_range', `${T}.maxHealthShare`)],
    ['damage_type_bonus', { kind: 'damage_type_bonus', damageType: 'physical', value: 0.12 }, 'valid'],
    [
      'damage_type_bonus with an unknown type',
      unchecked({ kind: 'damage_type_bonus', damageType: 'sonic', value: 0.1 }),
      err('invalid_value', `${T}.damageType`),
    ],
    ['periodic_pickup', { kind: 'periodic_pickup', pickup: 'spark_lure', intervalSeconds: 90, distance: 300 }, 'valid'],
    [
      'periodic_pickup of a chest',
      unchecked({ kind: 'periodic_pickup', pickup: 'chest_elite', intervalSeconds: 90, distance: 300 }),
      err('invalid_value', `${T}.pickup`),
    ],
    [
      'periodic_pickup without interval',
      { kind: 'periodic_pickup', pickup: 'spark_lure', intervalSeconds: 0, distance: 300 },
      err('out_of_range', `${T}.intervalSeconds`),
    ],
    ['start_resource', { kind: 'start_resource', resource: 'spark', amount: 30 }, 'valid'],
    [
      'start_resource of an unknown resource',
      unchecked({ kind: 'start_resource', resource: 'gold', amount: 30 }),
      err('invalid_value', `${T}.resource`),
    ],
    ['kill_milestone_damage', { kind: 'kill_milestone_damage', killsPerStep: 150, damagePerStep: 0.01, maxDamage: 0.15 }, 'valid'],
    [
      'kill_milestone_damage with a cap below one step',
      { kind: 'kill_milestone_damage', killsPerStep: 150, damagePerStep: 0.02, maxDamage: 0.01 },
      err('out_of_range', `${T}.maxDamage`),
    ],
    ['regen_without_hit', { kind: 'regen_without_hit', delaySeconds: 4, maxHealthSharePerSecond: 0.015 }, 'valid'],
    [
      'regen_without_hit with a negative delay',
      { kind: 'regen_without_hit', delaySeconds: -1, maxHealthSharePerSecond: 0.015 },
      err('out_of_range', `${T}.delaySeconds`),
    ],
    [
      'periodic_hit_discharge of an own effect',
      { kind: 'periodic_hit_discharge', intervalSeconds: 8, effectId: emberHeart.effects[0]?.effectId ?? effectId('x'), damagePerLevel: 8 },
      'valid',
    ],
    [
      'periodic_hit_discharge of a foreign effect',
      { kind: 'periodic_hit_discharge', intervalSeconds: 8, effectId: effectId('not_mine'), damagePerLevel: 8 },
      err('unknown_reference', `${T}.effectId`),
    ],
    ['an unknown kind', unchecked({ kind: 'on_full_moon' }), err('invalid_value', `${T}.kind`)],
  ])('%s', (_label, trigger, expected) => {
    expectOutcome(withRelic({ triggers: [trigger] }), expected);
  });
});

describe('class lead weapon families (CLASS 3.3)', () => {
  const F = 'class[warrior].leadWeaponFamilies';
  it.each<[string, ClassDef['leadWeaponFamilies'], Expectation]>([
    ['allowed families', ['sword', 'shield'], 'valid'],
    ['no lead family', [], 'valid'],
    ['a family of another path', ['staff'], err('path_rule', `${F}[0]`)],
    ['an unknown family', unchecked(['whip']), err('invalid_value', `${F}[0]`)],
    ['a family twice', ['sword', 'sword'], err('invalid_value', `${F}[1]`)],
  ])('%s', (_label, leadWeaponFamilies, expected) => {
    expectOutcome(withWarrior({ leadWeaponFamilies }), expected);
  });
});

describe('region music (AUDIO 3.3)', () => {
  it.each<[string, string | undefined, Expectation]>([
    ['without musicId', undefined, 'valid'],
    ['a known piece', 'music_lost_forest', 'valid'],
    ['an unknown piece', 'music_nowhere', err('unknown_reference', 'region[lost_forest].musicId')],
  ])('%s', (_label, id, expected) => {
    const region = id === undefined ? lostForest : { ...lostForest, musicId: musicPieceId(id) };
    expectOutcome({ ...createValidBundle(), region: [region] }, expected);
  });
});
