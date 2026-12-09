import { describe, expect, it } from 'vitest';
import { magicRules } from '@/data/abilities';
import { HitEventData } from '@/game/systems/combat';
import { ManaPool } from '@/game/systems/magic';
import { createMagicHarness, FRAME, ORIGIN, step, type MagicHarness } from './magicHarness';

/* MAGIC 18 "Mana" and "Union" – the mana rule (Q5) and free union spells. */

interface CastLog {
  readonly id: string;
  readonly time: number;
}

function withCastLog(path: 'arcane' | 'union' | 'steel', seed = 1): { harness: MagicHarness; casts: CastLog[]; failures: string[] } {
  const casts: CastLog[] = [];
  const failures: string[] = [];
  const holder: { harness: MagicHarness | null } = { harness: null };
  const harness = createMagicHarness(path, {
    seed,
    events: {
      onCast: (id) => casts.push({ id, time: holder.harness?.combat.now ?? 0 }),
      onClassAbilityFailed: (reason) => failures.push(reason),
    },
  });
  holder.harness = harness;
  harness.player.stats.critChance = 0;
  return { harness, casts, failures };
}

function weaponHit(slot: number, hitClass: HitEventData['hitClass']): HitEventData {
  const event = new HitEventData();
  event.weaponSlot = slot;
  event.hitClass = hitClass;
  event.target = 0;
  event.amount = 5;
  return event;
}

describe('mana pool (canon 8.4)', () => {
  it('starts at 100, regenerates 5/s with resource_gain and never leaves 0–100', () => {
    const mana = new ManaPool();
    expect(mana.current).toBe(100);
    mana.pay(60);
    mana.update(1, 0);
    expect(mana.current).toBeCloseTo(45);
    mana.update(1, 0.5);
    expect(mana.current).toBeCloseTo(52.5);
    mana.update(100, 0);
    expect(mana.current).toBe(100);
    expect(mana.pay(150)).toBe(100);
    expect(mana.current).toBe(0);
  });

  it('magic weapon hits give +1 each, at most +5 per second', () => {
    const { harness } = withCastLog('arcane');
    const magic = harness.magic;
    magic.mana.pay(100);
    for (let hit = 0; hit < 20; hit += 1) {
      magic.onHit(weaponHit(0, 'magical'));
    }
    expect(magic.mana.current).toBeCloseTo(5);
    magic.onHit(weaponHit(0, 'physical'));
    magic.onHit(weaponHit(-1, 'magical'));
    expect(magic.mana.current).toBeCloseTo(5);
    magic.mana.update(1, 0);
    for (let hit = 0; hit < 20; hit += 1) {
      magic.onHit(weaponHit(0, 'magical'));
    }
    expect(magic.mana.current).toBeCloseTo(15);
  });
});

describe('mana rule for automatic spells (MAGIC 1.3)', () => {
  it('a spell without enough mana waits, never fails, casts as soon as the mana suffices; its cooldown starts after the cast', () => {
    const { harness, casts } = withCastLog('arcane');
    harness.targets.add(ORIGIN + 200, ORIGIN);
    const magic = harness.magic;
    magic.equipAbility(0, 'ember_volley');
    magic.mana.pay(100);
    step(harness, 0.2);
    expect(casts).toHaveLength(0);
    expect(magic.slots[0]?.waitReason).toBe('mana');
    step(harness, 0.5);
    expect(casts).toHaveLength(1);
    // 3 mana at 5/s: ready after 0.6 s; then the cooldown of 1.5 s starts.
    expect(casts[0]?.time).toBeCloseTo(0.6, 1);
    expect(magic.slots[0]?.waitReason).toBe('none');
    expect(magic.slots[0]?.cooldownLeft).toBeGreaterThan(1.3);
    expect(magic.mana.current).toBeLessThan(1);
  });

  it('waiting spells cast in the order they became ready (FIFO); a cheaper later spell does not overtake', () => {
    const { harness, casts } = withCastLog('arcane');
    harness.targets.add(ORIGIN + 200, ORIGIN);
    const magic = harness.magic;
    magic.equipAbility(0, 'storm_orbs');
    magic.equipAbility(1, 'ember_volley');
    magic.mana.pay(100);
    step(harness, 1.9);
    expect(casts).toHaveLength(0);
    expect(magic.slots[1]?.waitReason).toBe('mana');
    step(harness, 1);
    expect(casts.map((cast) => cast.id)).toEqual(['storm_orbs', 'ember_volley']);
    expect(casts[0]?.time).toBeCloseTo(2, 1);
    expect(casts[1]?.time).toBeCloseTo(2.6, 1);
  });

  it('without a target a spell holds without cost and re-checks every 0.25 s (rule 4)', () => {
    const { harness, casts } = withCastLog('arcane');
    const magic = harness.magic;
    magic.equipAbility(0, 'ember_volley');
    step(harness, 1);
    expect(casts).toHaveLength(0);
    expect(magic.slots[0]?.waitReason).toBe('target');
    expect(magic.mana.current).toBe(100);
    harness.targets.add(ORIGIN + 200, ORIGIN);
    step(harness, 0.3);
    expect(casts).toHaveLength(1);
    expect(magic.mana.current).toBeLessThan(99);
  });

  it('cooldown_reduction shortens the cooldown but not the cost (rule 6)', () => {
    const { harness } = withCastLog('arcane');
    harness.targets.add(ORIGIN + 200, ORIGIN);
    const magic = harness.magic;
    magic.stats.cooldownReduction = 0.3;
    magic.equipAbility(0, 'ember_volley');
    step(harness, FRAME * 2);
    expect(magic.slots[0]?.cooldownLeft).toBeCloseTo(1.5 * 0.7, 1);
    expect(magic.mana.current).toBeCloseTo(97, 0);
    magic.stats.cooldownReduction = 0.9;
    expect(magic.autoCooldown(magic.slots[0]?.def ?? fail(), 1)).toBeCloseTo(1.5 * (1 - magicRules.cooldownReductionCap));
  });

  it('there is no mana reserve: automatic spells may spend mana down to 0 (M3)', () => {
    const { harness } = withCastLog('arcane');
    harness.targets.add(ORIGIN + 200, ORIGIN);
    const magic = harness.magic;
    magic.equipAbility(0, 'storm_orbs');
    magic.mana.pay(90);
    step(harness, FRAME * 2);
    expect(magic.mana.current).toBeLessThan(0.5);
  });
});

describe('class ability and ultimate (MAGIC 1.3 rule 5, 1.6)', () => {
  it('without mana the input is buffered 0.4 s, then fails without cost and without cooldown', () => {
    const { harness, failures } = withCastLog('arcane');
    const magic = harness.magic;
    magic.setClassAbility('element_shift');
    magic.mana.pay(90);
    expect(magic.requestClassAbility()).toBe('buffered');
    step(harness, 0.35);
    expect(failures).toEqual([]);
    step(harness, 0.1);
    expect(failures).toEqual(['resource']);
    expect(magic.classAbility.cooldownLeft).toBe(0);
    expect(magic.mana.current).toBeCloseTo(10 + 5 * 0.45, 1);
  });

  it('the buffered input casts when the mana arrives within 0.4 s', () => {
    const { harness, casts, failures } = withCastLog('arcane');
    const magic = harness.magic;
    magic.setClassAbility('element_shift');
    magic.mana.pay(81);
    expect(magic.requestClassAbility()).toBe('buffered');
    step(harness, 0.4);
    expect(casts.map((cast) => cast.id)).toEqual(['element_shift']);
    expect(failures).toEqual([]);
    expect(magic.classAbility.cooldownLeft).toBeGreaterThan(3.5);
    expect(magic.requestClassAbility()).toBe('cooldown');
  });

  it('ultimates cost no mana, only the full spark', () => {
    const { harness, casts } = withCastLog('arcane');
    const magic = harness.magic;
    magic.setUltimate('triune_cataclysm');
    expect(magic.requestUltimate()).toBe(false);
    harness.host.resources.spark = 100;
    magic.mana.pay(100);
    expect(magic.requestUltimate()).toBe(true);
    expect(casts.map((cast) => cast.id)).toEqual(['triune_cataclysm']);
    expect(harness.host.resources.spark).toBe(0);
    expect(magic.mana.current).toBe(0);
  });

  it('steel pays the class technique with resolve; steel can never equip a spell', () => {
    const { harness, casts } = withCastLog('steel');
    const magic = harness.magic;
    magic.setClassAbility('rampart_sweep');
    expect(() => magic.equipAbility(0, 'ember_volley')).toThrow(RangeError);
    harness.host.resources.resolve = 40;
    expect(magic.requestClassAbility()).toBe('cast');
    expect(casts).toHaveLength(1);
    expect(harness.host.resources.resolve).toBe(10);
    expect(magic.classAbility.cooldownLeft).toBeCloseTo(6);
    expect(harness.host.selfEffects.map((block) => block.kind)).toEqual(['buff']);
  });

  it('the class ability cooldown never drops below the path minimum (CLASS 1.3)', () => {
    const { harness } = withCastLog('arcane');
    const magic = harness.magic;
    magic.stats.cooldownReduction = 0.5;
    magic.setClassAbility('element_shift');
    expect(magic.classCooldown(magic.classAbility.def ?? fail(), 1)).toBe(magicRules.classAbilityMinCooldown.arcane);
  });
});

describe('union spells (MAGIC 1.4, 12.2)', () => {
  it('cost no mana, get the union factor ×1.2 on the cooldown and imbue the weapon', () => {
    const { harness, casts } = withCastLog('union');
    harness.targets.add(ORIGIN + 200, ORIGIN);
    const magic = harness.magic;
    magic.mana.pay(100);
    magic.equipAbility(0, 'ember_volley');
    step(harness, FRAME * 2);
    expect(casts).toHaveLength(1);
    expect(magic.manaCostOf(magic.slots[0]?.def ?? fail(), 1)).toBe(0);
    expect(magic.slots[0]?.cooldownLeft).toBeCloseTo(1.5 * 1.2, 1);
    expect(harness.combat.imbue.isActive).toBe(true);
    expect(harness.combat.imbue.chargesLeft).toBe(3);
    expect(harness.combat.imbue.componentType).toBe('fire');
    expect(harness.combat.imbue.componentShare).toBeCloseTo(0.2);
  });

  it('arcane spells never imbue', () => {
    const { harness } = withCastLog('arcane');
    harness.targets.add(ORIGIN + 200, ORIGIN);
    harness.magic.equipAbility(0, 'ember_volley');
    step(harness, FRAME * 2);
    expect(harness.combat.imbue.isActive).toBe(false);
  });

  it('the union class ability costs resonance, nothing during attunement, and imbues', () => {
    const { harness, casts } = withCastLog('union');
    const magic = harness.magic;
    magic.setClassAbility('sickle_wave');
    harness.host.resources.resonance = 30;
    expect(magic.requestClassAbility()).toBe('cast');
    expect(harness.host.resources.resonance).toBe(5);
    expect(harness.combat.imbue.isActive).toBe(true);
    step(harness, 4.1);
    harness.host.attuned = true;
    expect(magic.requestClassAbility()).toBe('cast');
    expect(harness.host.resources.resonance).toBe(5);
    expect(casts).toHaveLength(2);
  });
});

describe('global time factor (DECISIONS Q22)', () => {
  it('at factor 0.5 cooldowns and mana regeneration run half as fast; dt = 0 changes nothing', () => {
    const run = (factor: number): { mana: number; cooldown: number } => {
      const { harness } = withCastLog('arcane');
      harness.targets.add(ORIGIN + 200, ORIGIN);
      const magic = harness.magic;
      magic.equipAbility(0, 'ember_volley');
      step(harness, FRAME * 2, FRAME * factor);
      magic.mana.pay(100);
      for (let frame = 0; frame < 60; frame += 1) {
        harness.combat.update(FRAME * factor);
        magic.update(FRAME * factor);
      }
      return { mana: magic.mana.current, cooldown: magic.slots[0]?.cooldownLeft ?? 0 };
    };
    const full = run(1);
    const half = run(0.5);
    expect(full.mana).toBeCloseTo(5, 1);
    expect(half.mana).toBeCloseTo(2.5, 1);
    expect(1.5 - half.cooldown).toBeCloseTo((1.5 - full.cooldown) / 2, 1);
    const { harness } = withCastLog('arcane');
    harness.magic.mana.pay(50);
    harness.magic.update(0);
    expect(harness.magic.mana.current).toBe(50);
  });
});

function fail(): never {
  throw new Error('missing value');
}
