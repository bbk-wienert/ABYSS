import { describe, expect, it } from 'vitest';
import {
  applyCarry,
  armorReduction,
  clampResistance,
  computeHitDamage,
  computePlayerHitDamage,
  critChance,
  critMultiplier,
  DamageResult,
  damageTypeIndex,
  dotPotency,
  dotTickValue,
  effectiveCooldown,
  areaSizeFactor,
  HitInput,
  playerHitRaw,
  rollCrit,
  roundHalfUp,
} from '@/game/systems/combat';

const PHYSICAL = damageTypeIndex('physical');
const FIRE = damageTypeIndex('fire');
const CORRUPTION = damageTypeIndex('corruption');
const RADIANT = damageTypeIndex('radiant');

function hit(setup: (input: HitInput) => void): DamageResult {
  const input = new HitInput();
  setup(input);
  const result = new DamageResult();
  computeHitDamage(input, result);
  return result;
}

describe('armour (4.6)', () => {
  it('0 → no reduction, 100 → 50 %, 10 000 → exactly 75 %', () => {
    expect(armorReduction(0)).toBe(0);
    expect(armorReduction(100)).toBeCloseTo(0.5, 10);
    expect(armorReduction(10_000)).toBe(0.75);
  });
  it('armor_break: 5 stacks halve the armour, a 6th changes nothing', () => {
    expect(armorReduction(80, 5)).toBeCloseTo(40 / 140, 10);
    expect(armorReduction(80, 6)).toBe(armorReduction(80, 5));
  });
});

describe('resistances (4.7)', () => {
  it('clamps per category and radiant', () => {
    expect(clampResistance(-2, PHYSICAL, 'normal')).toBe(-0.5);
    expect(clampResistance(2, PHYSICAL, 'normal')).toBe(0.75);
    expect(clampResistance(2, PHYSICAL, 'elite')).toBe(0.6);
    expect(clampResistance(2, PHYSICAL, 'boss')).toBe(0.5);
    expect(clampResistance(2, RADIANT, 'normal')).toBe(0.25);
  });
});

describe('crit (4.4)', () => {
  it('chance 0 never, ≥ 1 always; damage capped at 4.0; mark adds 0.15', () => {
    expect(rollCrit(critChance(0, 0, 0), 0)).toBe(false);
    expect(rollCrit(critChance(1.3, 0, 0), 0.9999)).toBe(true);
    expect(critMultiplier(3.5, 1)).toBe(4);
    expect(critChance(0.05, 0, 0.15)).toBeCloseTo(0.2, 10);
  });
});

describe('groups and rounding (4.3, 4.9)', () => {
  it('adds within a group and multiplies between groups; caps C and Vc', () => {
    const base = hit((input) => {
      input.baseDamage = 100;
      input.shares[PHYSICAL] = 1;
      input.power = 0.2;
      input.conditional = 3;
      input.corruption = 2;
    });
    expect(base.raw).toBeCloseTo(100 * 1.2 * 2.5 * 2, 8);
    const floor = hit((input) => {
      input.baseDamage = 100;
      input.shares[PHYSICAL] = 1;
      input.corruption = -1;
    });
    expect(floor.raw).toBeCloseTo(50, 8);
  });
  it('rounds .5 up and deals at least 1', () => {
    expect(roundHalfUp(2.5)).toBe(3);
    expect(roundHalfUp(2.49)).toBe(2);
    const tiny = hit((input) => {
      input.baseDamage = 0.1;
      input.shares[PHYSICAL] = 1;
    });
    expect(tiny.total).toBe(1);
  });
});

describe('calculation examples (4.12)', () => {
  it('example 1 – 28, with crit 41', () => {
    const setup = (input: HitInput): void => {
      input.baseDamage = 16 * 1.25;
      input.shares[PHYSICAL] = 1;
      input.power = 0.3;
      input.corruption = 0.2;
      input.vulnerability = 0.15;
      input.armor = 30;
    };
    expect(hit(setup).total).toBe(28);
    expect(
      hit((input) => {
        setup(input);
        input.critMultiplier = 1.5;
      }).total,
    ).toBe(41);
  });
  it('example 2 – hybrid hit 18, with +20 % fire 21', () => {
    const setup = (input: HitInput): void => {
      input.baseDamage = 18;
      input.shares[PHYSICAL] = 0.5;
      input.shares[FIRE] = 0.5;
      input.resistances[PHYSICAL] = 0.2;
      input.resistances[FIRE] = -0.25;
    };
    const plain = hit(setup);
    expect(plain.byType[PHYSICAL]).toBeCloseTo(7.2, 8);
    expect(plain.byType[FIRE]).toBeCloseTo(11.25, 8);
    expect(plain.total).toBe(18);
    expect(
      hit((input) => {
        setup(input);
        input.powerByType[FIRE] = 0.2;
      }).total,
    ).toBe(21);
  });
  it('example 3 – corruption cap and stage-4 component: 373', () => {
    const result = hit((input) => {
      input.baseDamage = 50;
      input.shares[PHYSICAL] = 1;
      input.shares[CORRUPTION] = 0.1;
      input.power = 0.5;
      input.conditional = 0.15;
      input.corruption = 1.325;
      input.critMultiplier = 2;
      input.resistances[CORRUPTION] = 0.2;
    });
    expect(result.byType[CORRUPTION]).toBeCloseTo(27.6, 8);
    expect(result.total).toBe(373);
  });
  it('example 4 – armour break: 71 instead of 56', () => {
    const at = (stacks: number): number =>
      hit((input) => {
        input.baseDamage = 100;
        input.shares[PHYSICAL] = 1;
        input.armor = 80;
        input.armorBreakStacks = stacks;
      }).total;
    expect(at(0)).toBe(56);
    expect(at(5)).toBe(71);
  });
  it('example 5 – DoT with carry: 8 then 9', () => {
    const potency = dotPotency(0.1, 22, 0.2, 0, 0);
    expect(potency).toBeCloseTo(2.64, 10);
    const tick = dotTickValue(potency + potency + 2.2, 0.15, 0, PHYSICAL, 'normal');
    expect(tick).toBeCloseTo(8.602, 3);
    const carry = new Float64Array(1);
    expect(applyCarry(tick, carry, 0)).toBe(8);
    expect(applyCarry(tick, carry, 0)).toBe(9);
  });
  it('DoT carry: sum of shown ticks = rounded total ± 1', () => {
    const carry = new Float64Array(1);
    let shown = 0;
    for (let index = 0; index < 1000; index += 1) {
      shown += applyCarry(1.37, carry, 0);
    }
    expect(Math.abs(shown - Math.round(1370))).toBeLessThanOrEqual(1);
  });
  it('example 6 – damage against the player: 14', () => {
    const input = { baseDamage: 20, enemyPower: 0.15, enemyWeakened: true, playerVulnerability: 0.1, playerArmor: 25, damageReduction: 0.1 };
    expect(playerHitRaw(input, 0.4)).toBeCloseTo(13.66, 2);
    expect(computePlayerHitDamage(input, 0.4)).toBe(14);
  });
  it('example 7 – standstill test: death after about 6 s (5–8 s)', () => {
    let health = 120;
    let time = 0;
    let invulnerable = 0;
    const dt = 1 / 60;
    while (health > 0 && time < 30) {
      time += dt;
      invulnerable -= dt;
      if (invulnerable <= 0) {
        health -= computePlayerHitDamage(
          { baseDamage: 11, enemyPower: 0, enemyWeakened: false, playerVulnerability: 0, playerArmor: 10, damageReduction: 0 },
          0.4,
        );
        invulnerable = 0.5;
      }
    }
    expect(time).toBeGreaterThanOrEqual(5);
    expect(time).toBeLessThanOrEqual(8);
  });
});

describe('player caps (4.11)', () => {
  it('total reduction never above 85 %, vulnerability never above +30 %', () => {
    const base = { baseDamage: 100, enemyPower: 0, enemyWeakened: false, playerVulnerability: 0 };
    expect(playerHitRaw({ ...base, playerArmor: 1e9, damageReduction: 5 }, 0.4)).toBeCloseTo(15, 8);
    expect(playerHitRaw({ ...base, playerVulnerability: 3, playerArmor: 0, damageReduction: 0 }, 0.4)).toBeCloseTo(130, 8);
  });
});

describe('attributes (5)', () => {
  it('cooldown: attack speed cap +1.5 and minimum 0.15 s', () => {
    expect(effectiveCooldown(1, 0.25)).toBeCloseTo(0.8, 10);
    expect(effectiveCooldown(1, 10)).toBeCloseTo(0.4, 10);
    expect(effectiveCooldown(0.2, 1.5)).toBe(0.15);
  });
  it('area: √(1 + area), projectiles at most ×1.5', () => {
    expect(areaSizeFactor(0.44)).toBeCloseTo(1.2, 10);
    expect(areaSizeFactor(3, true)).toBe(1.5);
  });
});
