import { describe, expect, it } from 'vitest';
import type { ClassId, RegionId, Tag } from '@/shared/canon';
import {
  abilityId,
  CONTENT_KINDS,
  enemyId,
  formatValidationReport,
  validateContent,
  weaponId,
  type AbilityDef,
  type ClassDef,
  type ContentBundle,
  type ValidationReport,
  type WeaponDef,
} from '@/shared/content';
import {
  attributes,
  berserker,
  cleave,
  createValidBundle,
  elementalist,
  emberStaff,
  findIssue,
  fireball,
  firestorm,
  lostForest,
  magicSwordsman,
  rustedSword,
  shambler,
  spellblade,
  steadfast,
  stormBlade,
  unchecked,
  warrior,
  withKind,
  type IssueQuery,
} from './fixtures';

function expectIssue(bundle: ContentBundle, query: IssueQuery): ValidationReport {
  const report = validateContent(bundle);
  const issue = findIssue(report, query);
  expect(issue, `expected ${query.severity ?? 'error'} ${query.code} at ${query.path}, got:\n${formatValidationReport(report).join('\n')}`).toBeDefined();
  return report;
}

function withWeapon(weapon: WeaponDef): ContentBundle {
  return withKind('weapon', [weapon, emberStaff, stormBlade]);
}

function withAbility(ability: AbilityDef): ContentBundle {
  return withKind('ability', [cleave, fireball, firestorm, steadfast, ability]);
}

function withoutPrimarySchool(classDef: ClassDef): ClassDef {
  const copy: { -readonly [K in keyof ClassDef]: ClassDef[K] } = { ...classDef };
  delete copy.primarySchool;
  return copy;
}

describe('validateContent', () => {
  it('accepts the minimal valid bundle without errors or warnings', () => {
    const report = validateContent(createValidBundle());

    expect(formatValidationReport(report)).toEqual([]);
    expect(report).toEqual({ issues: [], errorCount: 0, warningCount: 0, isValid: true });
  });

  describe('ids', () => {
    it('reports ids that are not snake_case', () => {
      const bundle = withWeapon({ ...rustedSword, id: weaponId('Rusted-Sword') });

      expectIssue(bundle, { code: 'invalid_id', path: 'weapon[0]' });
    });

    it('reports duplicate ids per kind', () => {
      const bundle = withKind('enemy', [shambler, { ...shambler, radius: 20 }]);

      expectIssue(bundle, { code: 'duplicate_id', path: 'enemy[1]' });
    });

    it('allows the same id in different kinds', () => {
      const bundle = withKind('enemy', [shambler, { ...shambler, id: enemyId('rusted_sword') }]);
      const regionBundle: ContentBundle = {
        ...bundle,
        region: [{ ...lostForest, enemyIds: [shambler.id, enemyId('rusted_sword')] }],
      };

      expect(validateContent(regionBundle).isValid).toBe(true);
    });

    it('reports non-canon ids for canon kinds', () => {
      const bundle = withKind('class', [{ ...warrior, id: unchecked<ClassId>('peasant') }]);

      expectIssue(bundle, { code: 'canon_mismatch', path: 'class[0]' });
    });
  });

  describe('attributes', () => {
    it('reports canon attributes without a definition', () => {
      const bundle = withKind(
        'attribute',
        attributes.filter((attribute) => attribute.id !== 'luck'),
      );

      expectIssue(bundle, { code: 'missing_definition', path: 'attribute[luck]' });
    });

    it('reports a cap below the base value', () => {
      const bundle = withKind(
        'attribute',
        attributes.map((attribute) => (attribute.id === 'armor' ? { ...attribute, base: 5, cap: 2 } : attribute)),
      );

      expectIssue(bundle, { code: 'out_of_range', path: 'attribute[armor].cap' });
    });

    it('reports non-finite base values', () => {
      const bundle = withKind(
        'attribute',
        attributes.map((attribute) => (attribute.id === 'area' ? { ...attribute, base: Number.NaN } : attribute)),
      );

      expectIssue(bundle, { code: 'out_of_range', path: 'attribute[area].base' });
    });
  });

  describe('weapons', () => {
    it('reports a level count of zero or above the canon maximum', () => {
      const level = { damage: 1, attackInterval: 1, effects: [] };

      expectIssue(withWeapon({ ...rustedSword, levels: [] }), {
        code: 'out_of_range',
        path: 'weapon[rusted_sword].levels.length',
      });
      expectIssue(withWeapon({ ...rustedSword, levels: Array.from({ length: 6 }, () => level) }), {
        code: 'out_of_range',
        path: 'weapon[rusted_sword].levels.length',
      });
    });

    it('reports negative damage and non-positive attack intervals', () => {
      const bundle = withWeapon({ ...rustedSword, levels: [{ damage: -1, attackInterval: 0, effects: [] }] });

      expectIssue(bundle, { code: 'out_of_range', path: 'weapon[rusted_sword].levels[0].damage' });
      expectIssue(bundle, { code: 'out_of_range', path: 'weapon[rusted_sword].levels[0].attackInterval' });
    });

    it('reports non-finite modifier values', () => {
      const bundle = withWeapon({
        ...rustedSword,
        levels: [{ damage: 1, attackInterval: 1, modifiers: [{ attribute: 'area', mode: 'add', value: Infinity }], effects: [] }],
      });

      expectIssue(bundle, { code: 'out_of_range', path: 'weapon[rusted_sword].levels[0].modifiers[0].value' });
    });

    it('reports damage shares that are not positive or do not sum to 1', () => {
      expectIssue(withWeapon({ ...rustedSword, damageSplit: [{ type: 'physical', share: 0 }] }), {
        code: 'out_of_range',
        path: 'weapon[rusted_sword].damageSplit[0].share',
      });
      expectIssue(withWeapon({ ...rustedSword, damageSplit: [{ type: 'physical', share: 0.5 }] }), {
        code: 'invalid_value',
        path: 'weapon[rusted_sword].damageSplit',
      });
    });

    it('reports a damage type listed twice', () => {
      const bundle = withWeapon({
        ...rustedSword,
        damageSplit: [
          { type: 'physical', share: 0.5 },
          { type: 'physical', share: 0.5 },
        ],
      });

      expectIssue(bundle, { code: 'invalid_value', path: 'weapon[rusted_sword].damageSplit' });
    });

    it('accepts shares that sum to 1 within floating point tolerance', () => {
      // 0.7 + 0.2 + 0.1 === 0.9999999999999999 in floating point.
      const bundle = withKind('weapon', [
        rustedSword,
        emberStaff,
        {
          ...stormBlade,
          damageSplit: [
            { type: 'physical', share: 0.7 },
            { type: 'lightning', share: 0.2 },
            { type: 'fire', share: 0.1 },
          ],
        },
      ]);

      expect(formatValidationReport(validateContent(bundle))).toEqual([]);
    });

    it('reports physical damage on magical weapons', () => {
      const bundle = withKind('weapon', [
        rustedSword,
        { ...emberStaff, damageSplit: [{ type: 'physical', share: 1 }] },
        stormBlade,
      ]);

      expectIssue(bundle, { code: 'path_rule', path: 'weapon[ember_staff].damageSplit' });
    });

    it('reports hybrid weapons without physical plus another damage type', () => {
      const bundle = withKind('weapon', [
        rustedSword,
        emberStaff,
        { ...stormBlade, damageSplit: [{ type: 'physical', share: 1 }] },
      ]);

      expectIssue(bundle, { code: 'path_rule', path: 'weapon[storm_blade].damageSplit' });
    });

    it('warns about physical weapons without physical damage', () => {
      const bundle = withWeapon({ ...rustedSword, damageSplit: [{ type: 'radiant', share: 1 }] });

      const report = expectIssue(bundle, {
        code: 'path_rule',
        path: 'weapon[rusted_sword].damageSplit',
        severity: 'warning',
      });
      expect(report.isValid).toBe(true);
    });
  });

  describe('abilities', () => {
    it('reports more levels than the canon maximum of the activation', () => {
      const bundle = withKind('ability', [
        cleave,
        fireball,
        steadfast,
        { ...firestorm, levels: Array.from({ length: 4 }, () => ({ damage: 1, cooldown: 1, effects: [] })) },
      ]);

      expectIssue(bundle, { code: 'out_of_range', path: 'ability[firestorm].levels.length' });
    });

    it('reports negative cooldowns and non-positive costs', () => {
      const bundle = withKind('ability', [
        { ...cleave, levels: [{ damage: 1, cooldown: -1, cost: { resource: 'resolve', amount: 0 }, effects: [] }] },
        fireball,
        firestorm,
        steadfast,
      ]);

      expectIssue(bundle, { code: 'out_of_range', path: 'ability[cleave].levels[0].cooldown' });
      expectIssue(bundle, { code: 'out_of_range', path: 'ability[cleave].levels[0].cost.amount' });
    });

    it('reports spells without the spell or school tag', () => {
      const bundle = withAbility({ ...fireball, id: abilityId('spark'), tags: ['spell', 'projectile'] });

      expectIssue(bundle, { code: 'path_rule', path: 'ability[spark].tags' });
    });

    it('warns about spell damage types outside the school', () => {
      const bundle = withAbility({ ...fireball, id: abilityId('odd_bolt'), damageTypes: ['blood'] });

      const report = expectIssue(bundle, {
        code: 'path_rule',
        path: 'ability[odd_bolt].damageTypes',
        severity: 'warning',
      });
      expect(report.isValid).toBe(true);
    });

    it('reports techniques with a spell or school tag', () => {
      const bundle = withAbility({ ...cleave, id: abilityId('flame_cut'), tags: ['technique', 'elemental_magic'] });

      expectIssue(bundle, { code: 'path_rule', path: 'ability[flame_cut].tags' });
    });

    it('reports techniques with damage other than physical or radiant', () => {
      const bundle = withAbility({ ...cleave, id: abilityId('fire_cut'), damageTypes: ['physical', 'fire'] });

      expectIssue(bundle, { code: 'path_rule', path: 'ability[fire_cut].damageTypes' });
    });

    it('accepts radiant techniques', () => {
      const bundle = withAbility({ ...cleave, id: abilityId('holy_cut'), damageTypes: ['radiant'] });

      expect(validateContent(bundle).isValid).toBe(true);
    });

    it('reports summons that are not spells', () => {
      const bundle = withAbility({
        ...cleave,
        id: abilityId('war_hound'),
        tags: ['technique', 'summon'],
      });

      expectIssue(bundle, { code: 'path_rule', path: 'ability[war_hound]' });
    });

    it('reports neutral class passives with a school tag', () => {
      const bundle = withAbility({ ...steadfast, id: abilityId('odd_passive'), tags: ['passive', 'necromancy'] });

      expectIssue(bundle, { code: 'path_rule', path: 'ability[odd_passive].tags' });
    });
  });

  describe('enemies', () => {
    it('reports non-positive health and radius and negative values', () => {
      const bundle = withKind('enemy', [
        { ...shambler, baseHealth: 0, radius: 0, contactDamage: -1, moveSpeed: -1, essenceValue: -1 },
      ]);

      for (const field of ['baseHealth', 'radius', 'contactDamage', 'moveSpeed', 'essenceValue']) {
        expectIssue(bundle, { code: 'out_of_range', path: `enemy[shambler].${field}` });
      }
    });

    it('reports immunity against radiant damage', () => {
      const bundle = withKind('enemy', [{ ...shambler, resistances: { radiant: 1 } }]);

      expectIssue(bundle, { code: 'path_rule', path: 'enemy[shambler].resistances.radiant' });
    });

    it('allows full immunity against other damage types', () => {
      const bundle = withKind('enemy', [{ ...shambler, resistances: { necrotic: 1 } }]);

      expect(validateContent(bundle).isValid).toBe(true);
    });

    it('reports resistances above 1', () => {
      const bundle = withKind('enemy', [{ ...shambler, resistances: { fire: 1.5 } }]);

      expectIssue(bundle, { code: 'out_of_range', path: 'enemy[shambler].resistances.fire' });
    });
  });

  describe('classes', () => {
    it('reports a class on a path the canon does not assign', () => {
      const bundle = withKind('class', [{ ...warrior, path: 'union', primarySchool: 'elemental_magic' }, elementalist]);

      expectIssue(bundle, { code: 'canon_mismatch', path: 'class[warrior].path' });
    });

    it('reports an unknown start weapon', () => {
      const bundle = withKind('class', [{ ...warrior, startWeaponId: weaponId('missing_blade') }]);

      expectIssue(bundle, { code: 'unknown_reference', path: 'class[warrior].startWeaponId' });
    });

    it('reports a start weapon family the path may not use', () => {
      const bundle = withKind('class', [{ ...warrior, startWeaponId: emberStaff.id }]);

      expectIssue(bundle, { code: 'path_rule', path: 'class[warrior].startWeaponId' });
    });

    it('reports unknown class abilities and ultimates', () => {
      const bundle = withKind('class', [
        { ...elementalist, classAbilityId: abilityId('nothing'), ultimateId: abilityId('nothing_either') },
      ]);

      expectIssue(bundle, { code: 'unknown_reference', path: 'class[elementalist].classAbilityId' });
      expectIssue(bundle, { code: 'unknown_reference', path: 'class[elementalist].ultimateId' });
    });

    it('reports class abilities and ultimates with the wrong activation', () => {
      const bundle = withKind('class', [{ ...elementalist, classAbilityId: firestorm.id, ultimateId: fireball.id }]);

      expectIssue(bundle, { code: 'invalid_value', path: 'class[elementalist].classAbilityId' });
      expectIssue(bundle, { code: 'invalid_value', path: 'class[elementalist].ultimateId' });
    });

    it('reports spells on steel classes and techniques on arcane classes', () => {
      const steelWithSpell = withKind('class', [{ ...warrior, classAbilityId: fireball.id }]);
      const arcaneWithTechnique = withKind('class', [{ ...elementalist, classAbilityId: cleave.id }]);

      expectIssue(steelWithSpell, { code: 'path_rule', path: 'class[warrior].classAbilityId' });
      expectIssue(arcaneWithTechnique, { code: 'path_rule', path: 'class[elementalist].classAbilityId' });
    });

    it('reports spells of a school the union path may not use', () => {
      const necroBolt: AbilityDef = {
        ...fireball,
        id: abilityId('necro_bolt'),
        school: 'necromancy',
        damageTypes: ['necrotic'],
        tags: ['spell', 'necromancy', 'projectile'],
      };
      const bundle: ContentBundle = {
        ...withAbility(necroBolt),
        class: [{ ...magicSwordsman, classAbilityId: necroBolt.id }],
      };

      expectIssue(bundle, { code: 'path_rule', path: 'class[magic_swordsman].classAbilityId' });
    });

    it('reports summons outside the arcane path', () => {
      const summon: AbilityDef = { ...fireball, id: abilityId('spirit_wolf'), tags: ['spell', 'elemental_magic', 'summon'] };
      const bundle: ContentBundle = {
        ...withAbility(summon),
        class: [{ ...magicSwordsman, classAbilityId: summon.id }],
      };

      expectIssue(bundle, { code: 'path_rule', path: 'class[magic_swordsman].classAbilityId' });
    });

    it('allows summons for arcane classes', () => {
      const summon: AbilityDef = { ...fireball, id: abilityId('spirit_wolf'), tags: ['spell', 'elemental_magic', 'summon'] };
      const bundle: ContentBundle = {
        ...withAbility(summon),
        class: [{ ...elementalist, classAbilityId: summon.id }],
      };

      expect(validateContent(bundle).isValid).toBe(true);
    });

    it('reports companions outside the steel path', () => {
      const companion: AbilityDef = { ...fireball, id: abilityId('bound_hound'), tags: ['spell', 'elemental_magic', 'companion'] };
      const bundle: ContentBundle = {
        ...withAbility(companion),
        class: [{ ...elementalist, classAbilityId: companion.id }],
      };

      expectIssue(bundle, { code: 'path_rule', path: 'class[elementalist].classAbilityId' });
    });

    it('reports arcane and union classes without a primary school', () => {
      const bundle = withKind('class', [withoutPrimarySchool(elementalist), withoutPrimarySchool(magicSwordsman)]);

      expectIssue(bundle, { code: 'path_rule', path: 'class[elementalist].primarySchool' });
      expectIssue(bundle, { code: 'path_rule', path: 'class[magic_swordsman].primarySchool' });
    });

    it('reports schools on steel classes and schools the path may not use', () => {
      const bundle = withKind('class', [
        { ...warrior, primarySchool: 'elemental_magic' },
        { ...magicSwordsman, secondarySchool: 'corruption_magic' },
      ]);

      expectIssue(bundle, { code: 'path_rule', path: 'class[warrior].primarySchool' });
      expectIssue(bundle, { code: 'path_rule', path: 'class[magic_swordsman].secondarySchool' });
    });

    it('reports a secondary school equal to the primary school', () => {
      const bundle = withKind('class', [{ ...elementalist, secondarySchool: 'elemental_magic' }]);

      expectIssue(bundle, { code: 'invalid_value', path: 'class[elementalist].secondarySchool' });
    });

    it('reports non-finite attribute modifiers', () => {
      const bundle = withKind('class', [
        { ...warrior, attributeModifiers: [{ attribute: 'armor', mode: 'add', value: Number.NaN }] },
      ]);

      expectIssue(bundle, { code: 'out_of_range', path: 'class[warrior].attributeModifiers[0].value' });
    });
  });

  describe('regions', () => {
    it('reports a boss or order that differs from the canon', () => {
      const bundle = withKind('region', [{ ...lostForest, bossId: 'the_origin', order: 2 }]);

      expectIssue(bundle, { code: 'canon_mismatch', path: 'region[lost_forest].bossId' });
      expectIssue(bundle, { code: 'canon_mismatch', path: 'region[lost_forest].order' });
    });

    it('reports unknown enemies', () => {
      const bundle = withKind('region', [{ ...lostForest, enemyIds: [shambler.id, enemyId('ghost')] }]);

      expectIssue(bundle, { code: 'unknown_reference', path: 'region[lost_forest].enemyIds[1]' });
    });

    it('reports non-positive world sizes and multipliers', () => {
      const bundle = withKind('region', [
        { ...lostForest, worldWidth: 0, worldHeight: -1, healthMultiplier: 0, damageMultiplier: 0, densityMultiplier: 0 },
      ]);

      for (const field of ['worldWidth', 'worldHeight', 'healthMultiplier', 'damageMultiplier', 'densityMultiplier']) {
        expectIssue(bundle, { code: 'out_of_range', path: `region[lost_forest].${field}` });
      }
    });

    it('reports non-canon region ids', () => {
      const bundle = withKind('region', [{ ...lostForest, id: unchecked<RegionId>('candy_land') }]);

      expectIssue(bundle, { code: 'canon_mismatch', path: 'region[0]' });
    });
  });

  describe('tags', () => {
    it('reports unknown tags', () => {
      const bundle = withKind('enemy', [{ ...shambler, tags: ['melee', unchecked<Tag>('slimy')] }]);

      expectIssue(bundle, { code: 'invalid_value', path: 'enemy[shambler].tags[1]' });
    });

    it('accepts status tags and warns about duplicate tags', () => {
      const bundle = withKind('enemy', [{ ...shambler, tags: ['status_burn', 'melee', 'melee'] }]);

      const report = expectIssue(bundle, {
        code: 'invalid_value',
        path: 'enemy[shambler].tags[2]',
        severity: 'warning',
      });
      expect(report.errorCount).toBe(0);
      expect(report.warningCount).toBe(1);
      expect(report.isValid).toBe(true);
    });
  });

  describe('report', () => {
    it('counts errors and warnings and is invalid with at least one error', () => {
      const bundle = withKind('enemy', [{ ...shambler, baseHealth: 0, tags: ['melee', 'melee'] }]);

      const report = validateContent(bundle);

      expect(report.errorCount).toBe(1);
      expect(report.warningCount).toBe(1);
      expect(report.isValid).toBe(false);
    });

    it('formats issues as readable lines', () => {
      const report = validateContent(withKind('enemy', [{ ...shambler, baseHealth: 0 }]));

      expect(formatValidationReport(report)).toEqual([
        '[error] out_of_range at enemy[shambler].baseHealth: must be > 0, got 0',
      ]);
    });
  });
});

/*
 * Content may later come from untyped sources (JSON). Data is built as `unknown`
 * and only cast at the call, so the compiler cannot prevent malformed values.
 * validateContent must never throw and must report them (TECHNICAL_ARCHITECTURE.md 10.5).
 */
describe('validateContent with untyped data', () => {
  const UNKNOWN_VALUE = 'banana';

  function validateUntyped(data: unknown): ValidationReport {
    const run = (): ValidationReport => validateContent(data as ContentBundle);
    expect(run).not.toThrow();
    return run();
  }

  function expectUntypedIssue(data: unknown, query: IssueQuery): ValidationReport {
    const report = validateUntyped(data);
    expect(
      findIssue(report, query),
      `expected ${query.code} at ${query.path}, got:\n${formatValidationReport(report).join('\n')}`,
    ).toBeDefined();
    return report;
  }

  function issuesAt(report: ValidationReport, pathPrefix: string) {
    return report.issues.filter((issue) => issue.path.startsWith(pathPrefix));
  }

  function untypedBundle(overrides: Record<string, unknown>): unknown {
    return { ...createValidBundle(), ...overrides };
  }

  /** M1 region shape: no spawn profile that references enemies by id. */
  const m1Region: Record<string, unknown> = { ...lostForest, spawnProfile: undefined };

  function withUntypedAbility(ability: unknown): unknown {
    return untypedBundle({ ability: [cleave, fireball, firestorm, steadfast, ability] });
  }

  it('reports an unknown weapon family without follow-up path rule errors', () => {
    const data = untypedBundle({ weapon: [{ ...rustedSword, family: UNKNOWN_VALUE }, emberStaff, stormBlade] });

    const report = expectUntypedIssue(data, { code: 'invalid_value', path: 'weapon[rusted_sword].family' });

    expect(issuesAt(report, 'class[warrior]')).toEqual([]);
    expect(report.issues.filter((issue) => issue.code === 'path_rule')).toEqual([]);
  });

  it('reports an unknown class path without canon or path rule errors', () => {
    const data = untypedBundle({ class: [{ ...warrior, path: UNKNOWN_VALUE }, elementalist, magicSwordsman] });

    const report = expectUntypedIssue(data, { code: 'invalid_value', path: 'class[warrior].path' });

    expect(issuesAt(report, 'class[warrior]').map((issue) => issue.code)).toEqual(['invalid_value']);
  });

  it('reports an unknown spell school without damage type warnings', () => {
    const data = withUntypedAbility({ ...fireball, id: 'odd_spell', school: UNKNOWN_VALUE, damageTypes: ['fire', 'blood'] });

    const report = expectUntypedIssue(data, { code: 'invalid_value', path: 'ability[odd_spell].school' });

    expect(report.warningCount).toBe(0);
    expect(issuesAt(report, 'ability[odd_spell].damageTypes')).toEqual([]);
  });

  it('reports an unknown primary school', () => {
    const data = untypedBundle({ class: [warrior, { ...elementalist, primarySchool: UNKNOWN_VALUE }, magicSwordsman] });

    expectUntypedIssue(data, { code: 'invalid_value', path: 'class[elementalist].primarySchool' });
  });

  const probeAbility = { ...cleave, id: 'probe' };

  it.each<[string, unknown, string]>([
    [
      'targeting',
      untypedBundle({ weapon: [{ ...rustedSword, targeting: UNKNOWN_VALUE }, emberStaff, stormBlade] }),
      'weapon[rusted_sword].targeting',
    ],
    [
      'damage split type',
      untypedBundle({ weapon: [{ ...rustedSword, damageSplit: [{ type: UNKNOWN_VALUE, share: 1 }] }, emberStaff, stormBlade] }),
      'weapon[rusted_sword].damageSplit[0].type',
    ],
    [
      'ability damage type',
      withUntypedAbility({ ...probeAbility, damageTypes: ['physical', UNKNOWN_VALUE] }),
      'ability[probe].damageTypes[1]',
    ],
    [
      'resistance key',
      untypedBundle({ enemy: [{ ...shambler, resistances: { [UNKNOWN_VALUE]: 0.5 } }] }),
      `enemy[shambler].resistances.${UNKNOWN_VALUE}`,
    ],
    ['activation', withUntypedAbility({ ...probeAbility, activation: UNKNOWN_VALUE }), 'ability[probe].activation'],
    ['category', withUntypedAbility({ ...probeAbility, category: UNKNOWN_VALUE }), 'ability[probe].category'],
    [
      'cost resource',
      withUntypedAbility({ ...probeAbility, levels: [{ damage: 1, cooldown: 1, cost: { resource: UNKNOWN_VALUE, amount: 1 }, effects: [] }] }),
      'ability[probe].levels[0].cost.resource',
    ],
    ['enemy role', untypedBundle({ enemy: [{ ...shambler, role: UNKNOWN_VALUE }] }), 'enemy[shambler].role'],
    ['boss id', untypedBundle({ region: [{ ...lostForest, bossId: UNKNOWN_VALUE }] }), 'region[lost_forest].bossId'],
    [
      'modifier attribute',
      untypedBundle({ class: [{ ...warrior, attributeModifiers: [{ attribute: UNKNOWN_VALUE, mode: 'add', value: 1 }] }] }),
      'class[warrior].attributeModifiers[0].attribute',
    ],
    [
      'modifier mode',
      untypedBundle({ class: [{ ...warrior, attributeModifiers: [{ attribute: 'armor', mode: UNKNOWN_VALUE, value: 1 }] }] }),
      'class[warrior].attributeModifiers[0].mode',
    ],
  ])('reports an unknown %s as invalid_value', (_label, data, path) => {
    expectUntypedIssue(data, { code: 'invalid_value', path });
  });

  it('reports non-string tags', () => {
    const data = untypedBundle({ enemy: [{ ...shambler, tags: [42, 'melee'] }] });

    expectUntypedIssue(data, { code: 'invalid_value', path: 'enemy[shambler].tags[0]' });
  });

  it('reports a definition without levels once and keeps checking the others', () => {
    const weaponWithoutLevels = { ...rustedSword, levels: undefined };
    const data = untypedBundle({
      weapon: [weaponWithoutLevels, { ...emberStaff, levels: [{ damage: -1, attackInterval: 1, effects: [] }] }, stormBlade],
    });

    const report = validateUntyped(data);

    expect(report.issues.filter((issue) => issue.code === 'invalid_structure').map((issue) => issue.path)).toEqual([
      'weapon[0]',
    ]);
    expect(findIssue(report, { code: 'out_of_range', path: 'weapon[ember_staff].levels[0].damage' })).toBeDefined();
  });

  it('reports a null entry once and keeps checking the others', () => {
    const data = untypedBundle({ enemy: [null, { ...shambler, baseHealth: 0 }], region: [m1Region] });

    const report = validateUntyped(data);

    expect(report.issues.filter((issue) => issue.code === 'invalid_structure').map((issue) => issue.path)).toEqual([
      'enemy[0]',
    ]);
    expect(findIssue(report, { code: 'out_of_range', path: 'enemy[shambler].baseHealth' })).toBeDefined();
  });

  it('does not report region errors because of a null enemy', () => {
    const data = untypedBundle({ enemy: [null, shambler], region: [m1Region] });

    const report = validateUntyped(data);

    expect(issuesAt(report, 'region[')).toEqual([]);
  });

  /* Q1 defect (fixed in A2): M2 cross-references look up ids null-safely (TA 10.5). */
  it.each<[string, Record<string, unknown>, string]>([
    ['region spawn profiles', { enemy: [null, shambler] }, 'enemy[0]'],
    ['weapon evolutions and passive partners', { weapon: [null, rustedSword, emberStaff, stormBlade] }, 'weapon[0]'],
    ['class specializations', { specialization: [null, berserker, spellblade] }, 'specialization[0]'],
  ])('reports a null entry once without follow-up errors in %s', (_label, overrides, nullPath) => {
    const report = validateUntyped(untypedBundle(overrides));

    expect(report.issues.filter((issue) => issue.code === 'invalid_structure').map((issue) => issue.path)).toEqual([nullPath]);
  });

  it.each<[string, unknown]>([
    ['an empty object', {}],
    ['null', null],
  ])('reports one invalid_structure issue per required kind for %s', (_label, data) => {
    const report = validateUntyped(data);

    expect(report.issues).toHaveLength(CONTENT_KINDS.length);
    expect(report.issues.every((issue) => issue.code === 'invalid_structure')).toBe(true);
    expect(report.isValid).toBe(false);
  });

  it('reports neutral abilities that are not class passives', () => {
    const data = withUntypedAbility({ ...steadfast, id: 'odd_passive', activation: 'active' });

    expectUntypedIssue(data, { code: 'invalid_value', path: 'ability[odd_passive].activation' });
  });

  it('reports non-string ids as invalid_id', () => {
    const data = withUntypedAbility({ ...steadfast, id: 42 });

    expectUntypedIssue(data, { code: 'invalid_id', path: 'ability[4]' });
  });
});
