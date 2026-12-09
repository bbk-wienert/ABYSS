import { describe, expect, it } from 'vitest';
import { createRng } from '@/shared/utils';
import { abilities, magicRules } from '@/data/abilities';
import { ChaosRoller, ChaosVariantCache, ShadowStateTracker } from '@/game/systems/magic';
import { createMagicHarness, ORIGIN, step } from './magicHarness';

/* MAGIC 18 "Schulpreise" – chaos (9.2) and shadow (10.2). */

describe('chaos roll (MAGIC 9.2)', () => {
  it('the damage roll lies in [0.6; 1.6]; ultimates in [0.9; 1.3]', () => {
    const chaos = new ChaosRoller(createRng(5));
    let min = Number.POSITIVE_INFINITY;
    let max = 0;
    for (let roll = 0; roll < 10_000; roll += 1) {
      const value = chaos.rollDamage(false);
      min = Math.min(min, value);
      max = Math.max(max, value);
      const ultimate = chaos.rollDamage(true);
      expect(ultimate).toBeGreaterThanOrEqual(0.9);
      expect(ultimate).toBeLessThanOrEqual(1.3);
    }
    expect(min).toBeGreaterThanOrEqual(0.6);
    expect(max).toBeLessThanOrEqual(1.6);
    expect(min).toBeLessThan(0.62);
    expect(max).toBeGreaterThan(1.58);
  });

  it('the misfire rate over 10 000 rolls is 12 % ± 1; ultimates never misfire', () => {
    const chaos = new ChaosRoller(createRng(11));
    let misfires = 0;
    const kinds = new Map<string, number>();
    for (let roll = 0; roll < 10_000; roll += 1) {
      const misfire = chaos.rollMisfire(false);
      if (misfire !== null) {
        misfires += 1;
        kinds.set(misfire, (kinds.get(misfire) ?? 0) + 1);
      }
      expect(chaos.rollMisfire(true)).toBeNull();
    }
    expect(misfires / 10_000).toBeGreaterThan(0.11);
    expect(misfires / 10_000).toBeLessThan(0.13);
    expect([...kinds.keys()].sort()).toEqual(['backlash', 'drain', 'pent_surge', 'scatter']);
  });

  it('misfires never deal direct damage or loss of control to the player; backlash only curses', () => {
    const misfires: string[] = [];
    const harness = createMagicHarness('arcane', { seed: 3, events: { onMisfire: (_id, misfire) => misfires.push(misfire) } });
    harness.targets.add(ORIGIN + 200, ORIGIN, { health: 1e9 });
    harness.magic.equipAbility(0, 'chaos_bolt');
    harness.magic.mana.add(100);
    step(harness, 150);
    expect(misfires.length).toBeGreaterThan(3);
    expect(harness.host.curses.every((duration) => duration === magicRules.chaos.backlashCurseDuration)).toBe(true);
    expect(harness.host.curses.length).toBe(misfires.filter((misfire) => misfire === 'backlash').length);
    expect(harness.host.selfEffects).toEqual([]);
  });

  it('chaos bolts bounce to further targets and carry the rolled random status', () => {
    const harness = createMagicHarness('arcane', { seed: 9 });
    for (let index = 0; index < 5; index += 1) {
      harness.targets.add(ORIGIN + 200 + index * 60, ORIGIN, { health: 1e9 });
    }
    harness.magic.equipAbility(0, 'chaos_bolt', 2);
    step(harness, 1);
    const hitTargets = new Set(harness.hits.filter((hit) => hit.primaryType === 'chaos').map((hit) => hit.target));
    // Level 2: 1–4 bounces → at least two different targets.
    expect(hitTargets.size).toBeGreaterThanOrEqual(2);
  });

  it('variants are cached per combination (no growth per cast)', () => {
    const cache = new ChaosVariantCache();
    const bolt = abilities.find((ability) => ability.id === 'chaos_bolt')?.levels[0]?.effects[0];
    if (bolt === undefined) {
      throw new Error('missing chaos_bolt');
    }
    const first = cache.variant(bolt, 2, 0, 200, 'burn', 0.3);
    expect(cache.variant(bolt, 2, 0, 200, 'burn', 0.3)).toBe(first);
    expect(first.children.filter((child) => child.trigger === 'on_hit')).toHaveLength(1);
    expect(first.statuses).toEqual([{ id: 'burn', chance: 0.3 }]);
    cache.variant(bolt, 3, 1, 200, 'curse', 0.3);
    expect(cache.size).toBe(2);
  });
});

describe('shadow states (MAGIC 10.2)', () => {
  it('concealed after 1.0 s without enemy near and 1.5 s without hit; a hit exposes at once', () => {
    const shadow = new ShadowStateTracker();
    shadow.update(0.1, false, false);
    expect(shadow.state).toBe('concealed');
    shadow.onPlayerHit();
    expect(shadow.state).toBe('exposed');
    shadow.update(1.4, false, false);
    expect(shadow.state).toBe('exposed');
    shadow.update(0.2, false, false);
    expect(shadow.state).toBe('concealed');
    shadow.update(0.1, true, false);
    expect(shadow.state).toBe('neutral');
    shadow.update(0.95, false, false);
    expect(shadow.state).toBe('neutral');
    shadow.update(0.1, false, false);
    expect(shadow.state).toBe('concealed');
  });

  it('a dash conceals for 0.8 s even with enemies near; contact exposes for 1.5 s', () => {
    const shadow = new ShadowStateTracker();
    shadow.update(0.1, true, true);
    expect(shadow.state).toBe('exposed');
    shadow.onDash();
    expect(shadow.state).toBe('concealed');
    shadow.update(0.7, true, false);
    expect(shadow.state).toBe('concealed');
    shadow.update(0.2, true, false);
    expect(shadow.state).toBe('exposed');
    shadow.update(1.4, true, false);
    expect(shadow.state).toBe('neutral');
  });

  it('shadow spells snapshot the state at cast: concealed ×1.35, exposed ×0.75', () => {
    const damageIn = (expose: boolean): number => {
      const harness = createMagicHarness('arcane', { seed: 2, applyStatuses: false });
      harness.player.stats.critChance = 0;
      const target = harness.targets.add(ORIGIN + 300, ORIGIN, { health: 1e9 });
      step(harness, 1.2);
      if (expose) {
        harness.magic.onPlayerHit();
      }
      harness.magic.equipAbility(0, 'umbral_bolt');
      step(harness, 0.9);
      const hit = harness.hits.find((entry) => entry.target === target && entry.primaryType === 'shadow');
      return hit?.amount ?? 0;
    };
    expect(damageIn(false)).toBe(14); // 10 × 1.35 = 13.5, rounded half up
    expect(damageIn(true)).toBe(8); // 10 × 0.75 = 7.5
  });
});
