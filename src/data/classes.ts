import { weaponId, type ClassDef } from '@/shared/content';

/**
 * M1 placeholders: the three starter classes of the canon (8.13), one per path.
 * No attribute modifiers, abilities, player states, specialisations or traits yet – these come from the
 * class-system-specialist (CLASS_SYSTEM.md) in the class milestone.
 */
export const classes = [
  {
    id: 'warrior',
    path: 'steel',
    nameKey: 'class.warrior.name',
    descriptionKey: 'class.warrior.description',
    isStarter: true,
    startWeaponId: weaponId('veteran_longsword'),
    attributeModifiers: [],
    playerStates: [],
    specializations: [],
    traitEffects: [],
    tags: ['steel', 'sword'],
  },
  {
    id: 'elementalist',
    path: 'arcane',
    nameKey: 'class.elementalist.name',
    descriptionKey: 'class.elementalist.description',
    isStarter: true,
    startWeaponId: weaponId('triad_staff'),
    primarySchool: 'elemental_magic',
    attributeModifiers: [],
    playerStates: [],
    specializations: [],
    traitEffects: [],
    tags: ['arcane', 'staff', 'elemental_magic'],
  },
  {
    id: 'magic_swordsman',
    path: 'union',
    nameKey: 'class.magic_swordsman.name',
    descriptionKey: 'class.magic_swordsman.description',
    isStarter: true,
    startWeaponId: weaponId('spellsteel_edge'),
    primarySchool: 'elemental_magic',
    attributeModifiers: [],
    playerStates: [],
    specializations: [],
    traitEffects: [],
    tags: ['union', 'elemental_blade', 'elemental_magic'],
  },
] as const satisfies readonly ClassDef[];
