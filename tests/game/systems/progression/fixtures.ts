import { passives } from '@/data/passives';
import { progressionRules } from '@/data/progression';
import { relics } from '@/data/relics';
import type { PathId, SchoolId, Tag, WeaponFamilyId } from '@/shared/canon';
import {
  abilityId,
  passiveId,
  specializationId,
  weaponId,
  type AbilityDef,
  type PassiveDef,
  type ProgressionRulesDef,
  type WeaponDef,
  type WeaponEvolutionDef,
} from '@/shared/content';
import {
  ProgressionSystem,
  type ClassOfferProfile,
  type ProgressionConfig,
  type ProgressionContent,
} from '@/game/systems/progression';

/*
 * Own test content: weapon data (src/data/weapons.ts) changes in parallel, so
 * offer tests use fixed fixture weapons and abilities. Passives and relics are
 * the real data of this package.
 */

const LEVELS = 5;

function weapon(
  id: string,
  family: WeaponFamilyId,
  baseWeight: number,
  tags: readonly Tag[],
  evolution?: { partner: WeaponEvolutionDef['partner']; result: string },
  levelCount = LEVELS,
): WeaponDef {
  return {
    id: weaponId(id),
    family,
    nameKey: `weapon.${id}.name`,
    descriptionKey: `weapon.${id}.description`,
    targeting: 'nearest',
    damageSplit: [{ type: 'physical', share: 1 }],
    levels: Array.from({ length: levelCount }, () => ({ damage: 10, attackInterval: 1, effects: [] })),
    tags: ['weapon', family, ...tags],
    baseWeight,
    synergyTags: [],
    ...(evolution === undefined ? {} : { evolution: { partner: evolution.partner, resultId: weaponId(evolution.result) } }),
  };
}

const PHYS: readonly Tag[] = ['physical_weapon', 'physical', 'melee'];
const MAGIC: readonly Tag[] = ['magic_weapon', 'projectile', 'fire'];
const HYBRID: readonly Tag[] = ['hybrid_weapon', 'melee', 'lightning'];

export const fixtureWeapons: readonly WeaponDef[] = [
  weapon('fx_sword', 'sword', 100, PHYS, { partner: 'crit_chance', result: 'fx_sword_evo' }),
  weapon('fx_sword_evo', 'sword', 100, PHYS, undefined, 1),
  weapon('fx_axe', 'axe', 70, PHYS, { partner: 'duration', result: 'fx_axe_evo' }),
  weapon('fx_axe_evo', 'axe', 70, PHYS, undefined, 1),
  weapon('fx_spear', 'spear', 45, PHYS),
  weapon('fx_hammer', 'hammer', 100, PHYS),
  weapon('fx_shield', 'shield', 100, ['physical_weapon', 'physical', 'melee', 'defense']),
  weapon('fx_bow', 'bow', 100, ['physical_weapon', 'physical', 'projectile']),
  weapon('fx_staff', 'staff', 100, MAGIC, { partner: 'area', result: 'fx_staff_evo' }),
  weapon('fx_staff_evo', 'staff', 100, MAGIC, undefined, 1),
  weapon('fx_wand', 'wand', 70, ['magic_weapon', 'projectile', 'shadow']),
  weapon('fx_focus', 'arcane_focus', 45, ['magic_weapon', 'orbit', 'chaos'], { partner: 'amount', result: 'fx_focus_evo' }),
  weapon('fx_focus_evo', 'arcane_focus', 45, ['magic_weapon', 'orbit', 'chaos'], undefined, 1),
  weapon('fx_eblade', 'elemental_blade', 100, HYBRID, { partner: 'cooldown_reduction', result: 'fx_eblade_evo' }),
  weapon('fx_eblade_evo', 'elemental_blade', 100, HYBRID, undefined, 1),
  weapon('fx_runeblade', 'rune_blade', 70, ['hybrid_weapon', 'melee', 'rune']),
];

function technique(id: string, tags: readonly Tag[], activation: AbilityDef['activation'] = 'auto'): AbilityDef {
  return {
    id: abilityId(id),
    category: 'technique',
    nameKey: `ability.${id}.name`,
    descriptionKey: `ability.${id}.description`,
    activation,
    damageTypes: ['physical'],
    levels: Array.from({ length: LEVELS }, () => ({ damage: 10, cooldown: 3, effects: [] })),
    tags: ['technique', ...tags],
    targeting: 'nearest',
    synergyTags: [],
  };
}

function spell(id: string, school: SchoolId, tags: readonly Tag[], activation: AbilityDef['activation'] = 'auto'): AbilityDef {
  return {
    id: abilityId(id),
    category: 'spell',
    school,
    nameKey: `ability.${id}.name`,
    descriptionKey: `ability.${id}.description`,
    activation,
    damageTypes: ['fire'],
    levels: Array.from({ length: LEVELS }, () => ({ damage: 10, cooldown: 3, cost: { resource: 'mana' as const, amount: 5 }, effects: [] })),
    tags: ['spell', school, ...tags],
    targeting: 'nearest',
    synergyTags: [],
  };
}

export const fixtureAbilities: readonly AbilityDef[] = [
  technique('fx_whirl', ['melee', 'physical', 'aoe']),
  technique('fx_volley', ['projectile', 'physical']),
  technique('fx_war_cry', ['buff']),
  spell('fx_fire_bolt', 'elemental_magic', ['fire', 'projectile']),
  spell('fx_frost_ring', 'elemental_magic', ['frost', 'aoe']),
  spell('fx_bone_call', 'necromancy', ['necrotic', 'summon']),
  spell('fx_chaos_orb', 'chaos_magic', ['chaos', 'orbit']),
  spell('fx_blood_lance', 'blood_magic', ['blood', 'projectile']),
  // Not offered: class ability and ultimate.
  technique('fx_class_cleave', ['class_ability', 'melee'], 'active'),
  technique('fx_ultimate', ['ultimate', 'aoe'], 'ultimate'),
];

const ALL: readonly PathId[] = ['steel', 'arcane', 'union'];

function extraPassive(id: string, tags: readonly Tag[], synergyTags: readonly Tag[], extra: Partial<PassiveDef> = {}): PassiveDef {
  return {
    id: passiveId(id),
    nameKey: `passive.${id}.name`,
    descriptionKey: `passive.${id}.description`,
    rarity: 'common',
    levels: [{ modifiers: [{ attribute: 'amount', mode: 'add', value: 1 }] }],
    tags,
    synergyTags,
    baseWeight: 100,
    minLevel: 1,
    paths: ALL,
    source: 'general',
    ...extra,
  };
}

/** Test-only passives: syn. `spell` (allowed for Steel), arcane-only, class-only, `amount`. */
export const extraPassives: readonly PassiveDef[] = [
  extraPassive('fx_spellbound', ['passive'], ['spell']),
  extraPassive('fx_mana_well', ['passive'], ['spell'], { paths: ['arcane', 'union'], source: 'magic' }),
  extraPassive('fx_veteran', ['passive', 'defense'], [], { classOnly: 'warrior', source: 'class' }),
  extraPassive('fx_breach', ['passive'], [], {
    specializationOnly: specializationId('fx_spec_a'),
    minLevel: 15,
    source: 'class',
  }),
];

export function fixtureContent(overrides: Partial<ProgressionContent> = {}): ProgressionContent {
  return {
    weapons: fixtureWeapons,
    abilities: fixtureAbilities,
    passives: [...passives, ...extraPassives],
    relics,
    ...overrides,
  };
}

const PROFILES: Readonly<Record<'warrior' | 'elementalist' | 'magic_swordsman', ClassOfferProfile>> = {
  warrior: {
    classId: 'warrior',
    path: 'steel',
    startWeaponId: weaponId('fx_sword'),
    classAbilityId: abilityId('fx_class_cleave'),
    ultimateId: abilityId('fx_ultimate'),
    leadWeaponFamilies: ['sword', 'shield'],
    specializations: [specializationId('fx_spec_a')],
  },
  elementalist: {
    classId: 'elementalist',
    path: 'arcane',
    startWeaponId: weaponId('fx_staff'),
    primarySchool: 'elemental_magic',
    leadWeaponFamilies: ['staff'],
    specializations: [specializationId('fx_spec_b')],
  },
  magic_swordsman: {
    classId: 'magic_swordsman',
    path: 'union',
    startWeaponId: weaponId('fx_eblade'),
    primarySchool: 'elemental_magic',
    leadWeaponFamilies: ['elemental_blade', 'sword'],
    specializations: [specializationId('fx_spec_c')],
  },
};

export type FixtureClass = keyof typeof PROFILES;
export const FIXTURE_CLASSES = Object.keys(PROFILES) as readonly FixtureClass[];

export function fixtureProfile(classId: FixtureClass, overrides: Partial<ClassOfferProfile> = {}): ClassOfferProfile {
  return { ...PROFILES[classId], ...overrides };
}

export interface SystemOptions extends Partial<Omit<ProgressionConfig, 'profile' | 'content'>> {
  readonly classId?: FixtureClass;
  readonly profile?: Partial<ClassOfferProfile>;
  readonly content?: Partial<ProgressionContent>;
  readonly luck?: number;
  readonly xpGain?: number;
}

export function createSystem(options: SystemOptions = {}): ProgressionSystem {
  const { classId = 'warrior', profile, content, luck = 0, xpGain = 0, ...rest } = options;
  const rules: ProgressionRulesDef = rest.rules ?? progressionRules;
  return new ProgressionSystem({
    seed: 1,
    attribute: (id) => (id === 'luck' ? luck : id === 'xp_gain' ? xpGain : 0),
    ...rest,
    rules,
    content: fixtureContent(content),
    profile: fixtureProfile(classId, profile),
  });
}

/** Adds exactly enough XP to queue `count` level-ups. */
export function levelUp(system: ProgressionSystem, count = 1): void {
  for (let index = 0; index < count; index += 1) {
    system.addXp(system.xpToNextLevel - system.xp);
  }
}

/** Resolves every queued choice by picking option `pick(options)` (default 0). */
export function resolveAll(system: ProgressionSystem, pick: (count: number) => number = () => 0): void {
  for (let guard = 0; guard < 500; guard += 1) {
    const choice = system.currentChoice();
    if (choice === undefined) return;
    if (choice.type === 'specialization') {
      const [first] = choice.offer.options;
      if (first === undefined) throw new Error('empty specialization offer');
      system.choose({ offerId: choice.offer.offerId, specializationId: first });
    } else {
      const result = system.choose({
        offerId: choice.offer.offerId,
        choice: { action: 'pick', optionIndex: pick(choice.offer.options.length) },
      });
      if (!result.accepted) throw new Error(`choice rejected: ${String(result.reason)}`);
    }
  }
  throw new Error('choice loop did not end');
}
