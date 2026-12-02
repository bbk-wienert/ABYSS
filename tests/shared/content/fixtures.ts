import { ATTRIBUTE_IDS } from '@/shared/canon';
import {
  abilityId,
  enemyId,
  weaponId,
  type NeutralPassiveDef,
  type AttributeDef,
  type ClassDef,
  type ContentBundle,
  type EnemyDef,
  type RegionDef,
  type SpellDef,
  type TechniqueDef,
  type ValidationCode,
  type ValidationIssue,
  type ValidationReport,
  type ValidationSeverity,
  type WeaponDef,
} from '@/shared/content';

/*
 * Minimal content bundle that satisfies every rule of validateContent
 * (docs/TECHNICAL_ARCHITECTURE.md, 10.5). Tests derive invalid variants from it.
 */

export const attributes: readonly AttributeDef[] = ATTRIBUTE_IDS.map((id) => ({
  id,
  base: 1,
  cap: id === 'revives' ? 3 : null,
}));

export const rustedSword: WeaponDef = {
  id: weaponId('rusted_sword'),
  family: 'sword',
  nameKey: 'weapon.rusted_sword.name',
  descriptionKey: 'weapon.rusted_sword.description',
  targeting: 'facing',
  damageSplit: [{ type: 'physical', share: 1 }],
  levels: [
    { damage: 10, attackInterval: 1 },
    { damage: 12, attackInterval: 0.9, modifiers: [{ attribute: 'area', mode: 'add', value: 0.1 }] },
  ],
  tags: ['weapon', 'physical_weapon', 'sword', 'melee', 'physical'],
};

export const emberStaff: WeaponDef = {
  id: weaponId('ember_staff'),
  family: 'staff',
  nameKey: 'weapon.ember_staff.name',
  descriptionKey: 'weapon.ember_staff.description',
  targeting: 'nearest',
  damageSplit: [{ type: 'fire', share: 1 }],
  levels: [{ damage: 8, attackInterval: 1.2 }],
  tags: ['weapon', 'magic_weapon', 'staff', 'projectile', 'fire'],
};

export const stormBlade: WeaponDef = {
  id: weaponId('storm_blade'),
  family: 'elemental_blade',
  nameKey: 'weapon.storm_blade.name',
  descriptionKey: 'weapon.storm_blade.description',
  targeting: 'facing',
  damageSplit: [
    { type: 'physical', share: 0.6 },
    { type: 'lightning', share: 0.4 },
  ],
  levels: [{ damage: 9, attackInterval: 1 }],
  tags: ['weapon', 'hybrid_weapon', 'elemental_blade', 'melee', 'lightning'],
};

export const cleave: TechniqueDef = {
  id: abilityId('cleave'),
  category: 'technique',
  nameKey: 'ability.cleave.name',
  descriptionKey: 'ability.cleave.description',
  activation: 'active',
  damageTypes: ['physical'],
  levels: [{ damage: 30, cooldown: 8, cost: { resource: 'resolve', amount: 20 } }],
  tags: ['technique', 'class_ability', 'melee'],
};

export const firestorm: SpellDef = {
  id: abilityId('firestorm'),
  category: 'spell',
  school: 'elemental_magic',
  nameKey: 'ability.firestorm.name',
  descriptionKey: 'ability.firestorm.description',
  activation: 'ultimate',
  damageTypes: ['fire'],
  levels: [{ damage: 100, cooldown: 60 }],
  tags: ['spell', 'elemental_magic', 'ultimate', 'aoe', 'fire'],
};

export const fireball: SpellDef = {
  id: abilityId('fireball'),
  category: 'spell',
  school: 'elemental_magic',
  nameKey: 'ability.fireball.name',
  descriptionKey: 'ability.fireball.description',
  activation: 'active',
  damageTypes: ['fire'],
  levels: [{ damage: 25, cooldown: 4, cost: { resource: 'mana', amount: 10 } }],
  tags: ['spell', 'elemental_magic', 'class_ability', 'projectile', 'fire'],
};

export const steadfast: NeutralPassiveDef = {
  id: abilityId('steadfast'),
  category: 'neutral',
  nameKey: 'ability.steadfast.name',
  descriptionKey: 'ability.steadfast.description',
  activation: 'class_passive',
  damageTypes: [],
  levels: [{ damage: 0, cooldown: 0 }],
  tags: ['passive', 'defense'],
};

export const warrior: ClassDef = {
  id: 'warrior',
  path: 'steel',
  nameKey: 'class.warrior.name',
  descriptionKey: 'class.warrior.description',
  isStarter: true,
  startWeaponId: rustedSword.id,
  classAbilityId: cleave.id,
  attributeModifiers: [{ attribute: 'max_health', mode: 'add', value: 20 }],
  tags: ['steel', 'melee'],
};

export const elementalist: ClassDef = {
  id: 'elementalist',
  path: 'arcane',
  nameKey: 'class.elementalist.name',
  descriptionKey: 'class.elementalist.description',
  isStarter: true,
  startWeaponId: emberStaff.id,
  classAbilityId: fireball.id,
  ultimateId: firestorm.id,
  primarySchool: 'elemental_magic',
  secondarySchool: 'necromancy',
  attributeModifiers: [],
  tags: ['arcane', 'elemental'],
};

export const magicSwordsman: ClassDef = {
  id: 'magic_swordsman',
  path: 'union',
  nameKey: 'class.magic_swordsman.name',
  descriptionKey: 'class.magic_swordsman.description',
  isStarter: true,
  startWeaponId: stormBlade.id,
  primarySchool: 'elemental_magic',
  attributeModifiers: [{ attribute: 'damage', mode: 'multiply', value: 1.1 }],
  tags: ['union'],
};

export const shambler: EnemyDef = {
  id: enemyId('shambler'),
  role: 'swarm',
  nameKey: 'enemy.shambler.name',
  baseHealth: 10,
  contactDamage: 5,
  moveSpeed: 60,
  radius: 12,
  essenceValue: 1,
  resistances: { radiant: 0.5, fire: -0.25 },
  tags: ['melee'],
};

export const lostForest: RegionDef = {
  id: 'lost_forest',
  order: 1,
  nameKey: 'region.lost_forest.name',
  descriptionKey: 'region.lost_forest.description',
  bossId: 'bone_king',
  worldWidth: 4000,
  worldHeight: 4000,
  healthMultiplier: 1,
  damageMultiplier: 1,
  densityMultiplier: 1,
  enemyIds: [shambler.id],
};

export function createValidBundle(): ContentBundle {
  return {
    attribute: attributes,
    class: [warrior, elementalist, magicSwordsman],
    weapon: [rustedSword, emberStaff, stormBlade],
    ability: [cleave, fireball, firestorm, steadfast],
    enemy: [shambler],
    region: [lostForest],
  };
}

/** Bundle with one content kind replaced. */
export function withKind<K extends keyof ContentBundle>(kind: K, definitions: ContentBundle[K]): ContentBundle {
  return { ...createValidBundle(), [kind]: definitions };
}

/** For values that the compiler would reject but runtime data could still contain. */
export function unchecked<T>(value: unknown): T {
  return value as T;
}

export interface IssueQuery {
  readonly code: ValidationCode;
  readonly path: string;
  readonly severity?: ValidationSeverity;
}

export function findIssue(report: ValidationReport, query: IssueQuery): ValidationIssue | undefined {
  const severity = query.severity ?? 'error';
  return report.issues.find(
    (issue) => issue.code === query.code && issue.path === query.path && issue.severity === severity,
  );
}
