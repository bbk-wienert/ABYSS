import { describe, expect, it } from 'vitest';
import { MVP_WEAPON_IDS, weaponCombatProfiles, weaponRules } from '@/data/weapons';
import { createHarness, ORIGIN, run } from './harness';

/*
 * WEAPON 3.1 / 11: single-target DPS of every MVP weapon at level 1 against a
 * dummy at 95 u (radius 16), without statuses, crit 5 % × 1.5 – within ±15 %
 * of the reference value and the reference inside the corridor of its profile.
 */

const SECONDS = 600;

function simulateStDps(weaponId: string, level = 1, seed = 7): number {
  const { combat, targets } = createHarness({ seed, applyStatuses: false });
  targets.immortal = true;
  targets.add(ORIGIN + 95, ORIGIN, { radius: 16, health: 1e12 });
  combat.equipWeapon(0, weaponId, level);
  run(combat, SECONDS);
  return targets.totalDamage / SECONDS;
}

describe('ST-DPS simulation (WEAPON 3.1, 11)', () => {
  for (const id of MVP_WEAPON_IDS) {
    it(`${id} is within ±15 % of its reference and corridor`, () => {
      const profile = weaponCombatProfiles[id];
      expect(profile).toBeDefined();
      if (profile === undefined) {
        return;
      }
      const dps = simulateStDps(id);
      const corridor = weaponRules.dpsCorridors[profile.dpsProfile];
      expect(dps).toBeGreaterThanOrEqual(profile.referenceStDps * 0.85);
      expect(dps).toBeLessThanOrEqual(profile.referenceStDps * 1.15);
      expect(dps).toBeGreaterThanOrEqual(corridor.min * 0.85);
      expect(dps).toBeLessThanOrEqual(corridor.max * 1.15);
      expect(profile.referenceStDps).toBeGreaterThanOrEqual(corridor.min);
      expect(profile.referenceStDps).toBeLessThanOrEqual(corridor.max);
    });
  }
  for (const id of MVP_WEAPON_IDS) {
    it(`${id} level 5 scales by the level factors (≥ 1.85 / 0.9) and not above ×2.7 + 15 %`, () => {
      const level1 = simulateStDps(id, 1);
      const level5 = simulateStDps(id, 5);
      expect(level5 / level1).toBeGreaterThanOrEqual(1.85 / 0.9 - 0.02);
      expect(level5 / level1).toBeLessThanOrEqual(2.7 * 1.15);
    });
  }
});
