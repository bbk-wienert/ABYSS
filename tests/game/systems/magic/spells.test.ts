import { describe, expect, it } from 'vitest';
import { MVP_SPELL_IDS } from '@/data/abilities';
import { HitEventData } from '@/game/systems/combat';
import { createMagicHarness, ORIGIN, step } from './magicHarness';

/* MAGIC 4–10 spells and CLASS 4–6 class abilities / ultimates in the running system. */

describe('MVP spells (smoke)', () => {
  for (const id of MVP_SPELL_IDS) {
    for (const level of [1, 5]) {
      it(`${id} level ${level} hits a target in front of the player`, () => {
        const harness = createMagicHarness('arcane', { seed: 6 });
        const target = harness.targets.add(ORIGIN + 120, ORIGIN, { health: 1e9 });
        harness.magic.equipAbility(0, id, level);
        step(harness, 3);
        expect(harness.hits.some((hit) => hit.target === target && hit.weaponSlot < 0)).toBe(true);
      });
    }
  }

  it('storm_orbs end after their duration (level 1: 4 s)', () => {
    const harness = createMagicHarness('arcane');
    harness.targets.add(ORIGIN + 80, ORIGIN, { health: 1e9 });
    harness.magic.equipAbility(0, 'storm_orbs');
    step(harness, 0.5);
    expect(harness.magic.activeOrbits).toBe(1);
    harness.magic.unequipAbility(0);
    step(harness, 3.4);
    expect(harness.magic.activeOrbits).toBe(1);
    step(harness, 0.3);
    expect(harness.magic.activeOrbits).toBe(0);
  });
});

describe('class abilities and ultimates', () => {
  it('element_shift cycles the lead element fire → lightning → frost and casts only its nova', () => {
    const leads: string[] = [];
    const harness = createMagicHarness('arcane', { events: { onLeadElementChanged: (element) => leads.push(element) } });
    const target = harness.targets.add(ORIGIN + 100, ORIGIN, { health: 1e9 });
    harness.magic.setClassAbility('element_shift');
    for (let cast = 0; cast < 3; cast += 1) {
      expect(harness.magic.requestClassAbility()).toBe('cast');
      step(harness, 4.1);
    }
    expect(leads).toEqual(['lightning', 'frost', 'fire']);
    const types = harness.hits.filter((hit) => hit.target === target && !hit.isTick).map((hit) => hit.primaryType);
    expect(types).toEqual(['lightning', 'frost', 'fire']);
  });

  it('triune_cataclysm strikes fire, lightning, frost after 0/1/2 s and scales with the player level', () => {
    const harness = createMagicHarness('union', { applyStatuses: false });
    harness.player.stats.critChance = 0;
    const target = harness.targets.add(ORIGIN + 300, ORIGIN, { health: 1e9 });
    harness.host.level = 5;
    harness.host.resources.spark = 100;
    harness.magic.setUltimate('triune_cataclysm');
    expect(harness.magic.requestUltimate()).toBe(true);
    expect(harness.host.resources.spark).toBe(0);
    expect(harness.magic.mana.current).toBe(100);
    step(harness, 2.2);
    const strikes = harness.hits.filter((hit) => hit.target === target);
    expect(strikes.map((hit) => hit.primaryType)).toEqual(['fire', 'lightning', 'frost']);
    // 100 + 20 per player level (level 5) = 200 per strike.
    expect(strikes.every((hit) => hit.amount === 200)).toBe(true);
    expect(harness.magic.requestUltimate()).toBe(false);
  });

  it('accord: attunement for 8 s, weapon hits echo sickle waves at most 3 per second', () => {
    const harness = createMagicHarness('union');
    const target = harness.targets.add(ORIGIN + 100, ORIGIN, { health: 1e9 });
    harness.host.resources.spark = 100;
    harness.magic.setClassAbility('sickle_wave');
    harness.magic.setUltimate('accord');
    expect(harness.magic.requestUltimate()).toBe(true);
    expect(harness.host.attunements).toEqual([8]);
    const weaponHit = new HitEventData();
    weaponHit.target = target;
    weaponHit.x = ORIGIN + 100;
    weaponHit.y = ORIGIN;
    weaponHit.amount = 10;
    weaponHit.primaryType = 'physical';
    weaponHit.hitClass = 'physical';
    weaponHit.weaponSlot = 0;
    for (let hit = 0; hit < 10; hit += 1) {
      harness.magic.onHit(weaponHit);
    }
    expect(harness.magic.pendingCasts).toBe(3);
    step(harness, 0.5);
    for (let hit = 0; hit < 10; hit += 1) {
      harness.magic.onHit(weaponHit);
    }
    expect(harness.magic.pendingCasts).toBe(1);
  });

  it('sickle_wave is free during attunement and returns from level 3', () => {
    const harness = createMagicHarness('union', { applyStatuses: false });
    const near = harness.targets.add(ORIGIN + 100, ORIGIN, { health: 1e9 });
    harness.host.attuned = true;
    harness.magic.setClassAbility('sickle_wave', 3);
    expect(harness.magic.requestClassAbility()).toBe('cast');
    expect(harness.host.resources.resonance).toBe(0);
    step(harness, 1.6);
    const hitsOnNear = harness.hits.filter((hit) => hit.target === near && hit.primaryType === 'fire');
    // Level 3: two waves out, two back.
    expect(hitsOnNear.length).toBeGreaterThanOrEqual(3);
  });
});
