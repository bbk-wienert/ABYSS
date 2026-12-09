import { abilityId, weaponId, type ClassDef } from '@/shared/content';
import { STARTER_CLASS_ABILITIES } from './abilities';

/**
 * The three starter classes of the canon (8.13), one per path. Class ability and ultimate come from the
 * magic data (`STARTER_CLASS_ABILITIES`, MAGIC 14). No attribute modifiers, player states, specialisations or
 * traits yet – these come from the class-system-specialist (CLASS_SYSTEM.md, package I1). Lead weapon families: CLASS_SYSTEM.md 3.3
 * (offer weight ×2, PROGRESSION 2.5.4).
 */
export const classes = [
  {
    id: 'warrior',
    path: 'steel',
    nameKey: 'class.warrior.name',
    descriptionKey: 'class.warrior.description',
    isStarter: true,
    startWeaponId: weaponId('veteran_longsword'),
    classAbilityId: abilityId(STARTER_CLASS_ABILITIES.warrior.classAbilityId),
    ultimateId: abilityId(STARTER_CLASS_ABILITIES.warrior.ultimateId),
    attributeModifiers: [],
    playerStates: [],
    specializations: [],
    traitEffects: [],
    leadWeaponFamilies: ['sword', 'shield'],
    tags: ['steel', 'sword'],
  },
  {
    id: 'elementalist',
    path: 'arcane',
    nameKey: 'class.elementalist.name',
    descriptionKey: 'class.elementalist.description',
    isStarter: true,
    startWeaponId: weaponId('triad_staff'),
    classAbilityId: abilityId(STARTER_CLASS_ABILITIES.elementalist.classAbilityId),
    ultimateId: abilityId(STARTER_CLASS_ABILITIES.elementalist.ultimateId),
    primarySchool: 'elemental_magic',
    attributeModifiers: [],
    playerStates: [],
    specializations: [],
    traitEffects: [],
    leadWeaponFamilies: ['staff'],
    tags: ['arcane', 'staff', 'elemental_magic'],
  },
  {
    id: 'magic_swordsman',
    path: 'union',
    nameKey: 'class.magic_swordsman.name',
    descriptionKey: 'class.magic_swordsman.description',
    isStarter: true,
    startWeaponId: weaponId('spellsteel_edge'),
    classAbilityId: abilityId(STARTER_CLASS_ABILITIES.magic_swordsman.classAbilityId),
    ultimateId: abilityId(STARTER_CLASS_ABILITIES.magic_swordsman.ultimateId),
    primarySchool: 'elemental_magic',
    attributeModifiers: [],
    playerStates: [],
    specializations: [],
    traitEffects: [],
    leadWeaponFamilies: ['elemental_blade', 'sword'],
    tags: ['union', 'elemental_blade', 'elemental_magic'],
  },
] as const satisfies readonly ClassDef[];
