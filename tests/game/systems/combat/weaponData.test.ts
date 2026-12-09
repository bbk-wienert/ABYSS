import { describe, expect, it } from 'vitest';
import { WEAPON_BASE_WEIGHTS, WEAPON_FAMILIES } from '@/shared/canon';
import { passives } from '@/data/passives';
import { isOfferableWeapon, LEGACY_WEAPON_ALIASES, MVP_WEAPON_IDS, WEAPON_LEVEL_SCHEME, weaponCombatProfiles, weapons } from '@/data/weapons';
import { statusEffects } from '@/data/statusEffects';
import type { EffectDef, WeaponDef } from '@/shared/content';

/* WEAPON_SYSTEM.md 12 – data rules of the MVP weapons. */

const byId = new Map<string, WeaponDef>(weapons.map((weapon) => [weapon.id, weapon]));
const STEEL_STATUSES = new Set(['bleed', 'stun', 'slow', 'weaken', 'armor_break', 'mark']);

function allBlocks(blocks: readonly EffectDef[], out: EffectDef[] = []): EffectDef[] {
  for (const block of blocks) {
    out.push(block);
    allBlocks(block.children.map((child) => child.block), out);
    if (block.kind === 'trap') {
      allBlocks([block.detonate], out);
    }
  }
  return out;
}

describe('MVP weapon data (WEAPON 11, 12)', () => {
  it('contains every MVP weapon with 5 levels and a combat profile', () => {
    expect(MVP_WEAPON_IDS).toHaveLength(12);
    for (const id of MVP_WEAPON_IDS) {
      const weapon = byId.get(id);
      expect(weapon, id).toBeDefined();
      expect(weapon?.levels).toHaveLength(5);
      expect(weaponCombatProfiles[id], id).toBeDefined();
      expect(isOfferableWeapon(id)).toBe(true);
    }
  });
  it('base_weight is 100, 70 or 45 for every weapon (Q14)', () => {
    for (const weapon of weapons) {
      expect(WEAPON_BASE_WEIGHTS as readonly number[], weapon.id).toContain(weapon.baseWeight);
      expect('rarity' in weapon).toBe(false);
    }
  });
  it('MVP weapons of one family never share a base_weight', () => {
    const seen = new Set<string>();
    for (const id of MVP_WEAPON_IDS) {
      const weapon = byId.get(id);
      const key = `${weapon?.family ?? ''}:${String(weapon?.baseWeight)}`;
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
  });
  it('level factors 1.00 / 1.25 / 1.25 / 1.55 / 1.85 and cooldown ×0.9 from level 4', () => {
    expect(WEAPON_LEVEL_SCHEME.damageFactors).toEqual([1, 1.25, 1.25, 1.55, 1.85]);
    for (const id of MVP_WEAPON_IDS) {
      const weapon = byId.get(id);
      const profile = weaponCombatProfiles[id];
      const levels = weapon?.levels ?? [];
      const first = levels[0];
      for (let index = 0; index < levels.length; index += 1) {
        const level = levels[index];
        expect(level?.damage).toBeCloseTo((profile?.baseDamage ?? 0) * (WEAPON_LEVEL_SCHEME.damageFactors[index] ?? 0), 6);
        expect(level?.attackInterval).toBeCloseTo((first?.attackInterval ?? 0) * (WEAPON_LEVEL_SCHEME.cooldownFactors[index] ?? 0), 6);
      }
    }
  });
  it('evolutions only where the partner attribute is in the MVP passive pool; Ev 1.30; same family', () => {
    const partnerAttributes = new Set(passives.flatMap((passive) => passive.levels.flatMap((level) => level.modifiers.map((modifier) => modifier.attribute))));
    for (const id of MVP_WEAPON_IDS) {
      const weapon = byId.get(id);
      const evolution = weapon?.evolution;
      if (evolution === undefined) {
        continue;
      }
      expect(partnerAttributes.has(evolution.partner as never), `${id} → ${String(evolution.partner)}`).toBe(true);
      const result = byId.get(evolution.resultId);
      expect(result?.family).toBe(weapon?.family);
      expect(weaponCombatProfiles[evolution.resultId]?.evolutionFactor).toBe(1.3);
      expect(isOfferableWeapon(evolution.resultId)).toBe(false);
    }
    for (const id of ['yew_huntbow', 'chaos_shard_focus', 'soulcatcher']) {
      expect(byId.get(id)?.evolution, id).toBeUndefined();
    }
    expect(byId.get('woodcutters_grief')?.evolution?.partner).toBe('duration');
  });
  it('path filter: steel-capable families carry only steel statuses and no school', () => {
    for (const weapon of weapons) {
      const rule = WEAPON_FAMILIES[weapon.family];
      if (rule.category !== 'physical') {
        continue;
      }
      for (const level of weapon.levels) {
        for (const block of allBlocks(level.effects)) {
          expect(block.school, weapon.id).toBeUndefined();
          for (const status of block.statuses) {
            expect(STEEL_STATUSES.has(status.id), `${weapon.id}: ${status.id}`).toBe(true);
          }
        }
      }
    }
  });
  it('every family produces its own attack form', () => {
    const forms = new Map<string, string>();
    for (const id of MVP_WEAPON_IDS) {
      const weapon = byId.get(id);
      const form = (weapon?.levels[0]?.effects ?? []).map((block) => (block.kind === 'melee' ? `melee:${block.shape}` : block.kind)).join('+');
      forms.set(weapon?.family ?? '', form);
    }
    expect(forms.get('sword')).toBe('melee:arc');
    expect(forms.get('spear')).toBe('melee:thrust');
    expect(forms.get('hammer')).toBe('aoe');
    expect(forms.get('bow')).toBe('projectile');
    expect(forms.get('arcane_focus')).toBe('orbit');
  });
  it('legacy placeholder ids are aliases and never offered', () => {
    for (const [legacy, target] of Object.entries(LEGACY_WEAPON_ALIASES)) {
      expect(byId.has(legacy)).toBe(true);
      expect(weaponCombatProfiles[legacy]?.aliasOf).toBe(target);
      expect(isOfferableWeapon(legacy)).toBe(false);
    }
  });
  it('status data: 15 canon statuses with the 6.2 start values', () => {
    expect(statusEffects).toHaveLength(15);
    const chill = statusEffects.find((status) => status.id === 'chill');
    expect(chill?.maxStacks).toBe(5);
  });
});
