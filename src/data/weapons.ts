import { weaponId, type WeaponDef } from '@/shared/content';

/**
 * M1 placeholder start weapons of the three starter classes (working IDs from
 * CLASS_SYSTEM.md). Numbers are technical placeholders only; final values and
 * levels come from the combat-weapon-specialist (WEAPON_SYSTEM.md) in M2.
 */
export const weapons = [
  {
    id: weaponId('veteran_longsword'),
    family: 'sword',
    nameKey: 'weapon.veteran_longsword.name',
    descriptionKey: 'weapon.veteran_longsword.description',
    targeting: 'facing',
    damageSplit: [{ type: 'physical', share: 1 }],
    levels: [{ damage: 10, attackInterval: 1, effects: [] }],
    tags: ['weapon', 'physical_weapon', 'sword', 'melee', 'physical'],
    baseWeight: 1,
    synergyTags: [],
  },
  {
    id: weaponId('triad_staff'),
    family: 'staff',
    nameKey: 'weapon.triad_staff.name',
    descriptionKey: 'weapon.triad_staff.description',
    targeting: 'cursor',
    damageSplit: [{ type: 'fire', share: 1 }],
    levels: [{ damage: 10, attackInterval: 1, effects: [] }],
    tags: ['weapon', 'magic_weapon', 'staff', 'projectile', 'fire', 'elemental'],
    baseWeight: 1,
    synergyTags: [],
  },
  {
    id: weaponId('spellsteel_edge'),
    family: 'elemental_blade',
    nameKey: 'weapon.spellsteel_edge.name',
    descriptionKey: 'weapon.spellsteel_edge.description',
    targeting: 'facing',
    damageSplit: [
      { type: 'physical', share: 0.5 },
      { type: 'fire', share: 0.25 },
      { type: 'lightning', share: 0.25 },
    ],
    levels: [{ damage: 10, attackInterval: 1, effects: [] }],
    tags: ['weapon', 'hybrid_weapon', 'elemental_blade', 'melee', 'physical', 'fire', 'lightning', 'elemental'],
    baseWeight: 1,
    synergyTags: [],
  },
] as const satisfies readonly WeaponDef[];
