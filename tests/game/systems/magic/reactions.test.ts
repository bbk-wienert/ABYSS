import { describe, expect, it } from 'vitest';
import type { DamageType, StatusEffectId } from '@/shared/canon';
import { magicRules } from '@/data/abilities';
import { damageTypeIndex, HitEventData, statusIndex } from '@/game/systems/combat';
import { findReaction, MagicPassiveState, reactionHitMultiplier, type StatusReader } from '@/game/systems/magic';
import { createMagicHarness, FRAME, ORIGIN, step, type MagicHarness } from './magicHarness';

/* MAGIC 5.2 and 18 "Reaktionen" – overload, shatter, quench; MAGIC 13 passives. */

function reader(stacks: Partial<Record<StatusEffectId, number>>): StatusReader {
  return {
    stackCount: (_target, status) => {
      for (const [id, count] of Object.entries(stacks)) {
        if (statusIndex(id as StatusEffectId) === status) {
          return count;
        }
      }
      return 0;
    },
  };
}

const reaction = (element: 'fire' | 'frost' | 'lightning', stacks: Partial<Record<StatusEffectId, number>>): string | null =>
  findReaction(element, reader(stacks), 0)?.id ?? null;

describe('reaction rules (MAGIC 5.2)', () => {
  it('trigger in both orders', () => {
    expect(reaction('fire', { shock: 1 })).toBe('overload');
    expect(reaction('lightning', { burn: 1 })).toBe('overload');
    expect(reaction('lightning', { chill: 3 })).toBe('shatter');
    expect(reaction('lightning', { freeze: 1 })).toBe('shatter');
    expect(reaction('frost', { shock: 1, chill: 3 })).toBe('shatter');
    expect(reaction('fire', { chill: 1 })).toBe('quench');
    expect(reaction('frost', { burn: 1 })).toBe('quench');
  });

  it('no reaction without a status of another element', () => {
    expect(reaction('fire', { burn: 2 })).toBeNull();
    expect(reaction('lightning', { chill: 2 })).toBeNull();
    expect(reaction('frost', { shock: 1, chill: 2 })).toBeNull();
    expect(reaction('fire', {})).toBeNull();
  });

  it('multipliers: shatter +40 % (vs freeze +80 %), quench −25 %; prism_heart raises rewards and only lowers the price to 0', () => {
    const list = magicRules.reactions.list;
    const shatter = list.find((entry) => entry.id === 'shatter');
    const quench = list.find((entry) => entry.id === 'quench');
    if (shatter === undefined || quench === undefined) {
      throw new Error('missing reactions');
    }
    expect(reactionHitMultiplier(shatter, false, 0, 0)).toBeCloseTo(1.4);
    expect(reactionHitMultiplier(shatter, true, 0, 0)).toBeCloseTo(1.8);
    expect(reactionHitMultiplier(shatter, false, 0.3, 0)).toBeCloseTo(1.52);
    expect(reactionHitMultiplier(quench, false, 0.3, 0)).toBeCloseTo(0.75);
    const prism = new MagicPassiveState();
    for (let stage = 0; stage < 5; stage += 1) {
      prism.addStage('prism_heart', 2);
    }
    expect(prism.reactionBonus).toBeCloseTo(0.6);
    expect(reactionHitMultiplier(quench, false, 0, prism.quenchRelief(0.25))).toBeCloseTo(1);
  });
});

function applyStatus(harness: MagicHarness, target: number, id: StatusEffectId, stacks = 1): void {
  for (let stack = 0; stack < stacks; stack += 1) {
    harness.combat.statuses.apply(target, statusIndex(id), 'normal', 1, damageTypeIndex('fire'), 0);
  }
}

function hit(harness: MagicHarness, target: number, type: DamageType, amount: number, weaponSlot = -1): HitEventData {
  const event = new HitEventData();
  event.target = target;
  event.x = harness.targets.x(target);
  event.y = harness.targets.y(target);
  event.amount = amount;
  event.primaryType = type;
  event.hitClass = 'magical';
  event.weaponSlot = weaponSlot;
  return event;
}

describe('reactions in the running system', () => {
  it('overload consumes burn and shock and explodes around the target; at most one reaction per 0.5 s per target', () => {
    const reactions: string[] = [];
    const harness = createMagicHarness('arcane', { events: { onReaction: (id) => reactions.push(id) } });
    harness.player.stats.critChance = 0;
    const target = harness.targets.add(ORIGIN + 200, ORIGIN, { health: 1e6 });
    const neighbour = harness.targets.add(ORIGIN + 240, ORIGIN, { health: 1e6 });
    step(harness, FRAME);
    applyStatus(harness, target, 'shock');
    applyStatus(harness, target, 'burn');
    harness.magic.onHit(hit(harness, target, 'fire', 20));
    expect(reactions).toEqual(['overload']);
    expect(harness.combat.statuses.stackCount(target, statusIndex('burn'))).toBe(0);
    expect(harness.combat.statuses.stackCount(target, statusIndex('shock'))).toBe(0);
    step(harness, FRAME * 3);
    const explosion = harness.hits.filter((entry) => entry.target === neighbour && entry.hitClass === 'none');
    expect(explosion).toHaveLength(1);
    expect(explosion[0]?.amount).toBe(12);
    applyStatus(harness, target, 'shock');
    harness.magic.onHit(hit(harness, target, 'fire', 20));
    expect(reactions).toEqual(['overload']);
    step(harness, 0.5);
    harness.magic.onHit(hit(harness, target, 'fire', 20));
    expect(reactions).toEqual(['overload', 'overload']);
  });

  it('shatter ends a freeze, adds the bonus as extra damage and chills targets around', () => {
    const multipliers: number[] = [];
    const harness = createMagicHarness('arcane', { events: { onReaction: (_id, _t, _x, _y, multiplier) => multipliers.push(multiplier) } });
    harness.player.stats.critChance = 0;
    const target = harness.targets.add(ORIGIN + 200, ORIGIN, { health: 1e6 });
    const neighbour = harness.targets.add(ORIGIN + 250, ORIGIN, { health: 1e6 });
    step(harness, FRAME);
    applyStatus(harness, target, 'chill', 5);
    expect(harness.combat.statuses.stackCount(target, statusIndex('freeze'))).toBe(1);
    harness.magic.onHit(hit(harness, target, 'lightning', 10));
    expect(multipliers).toEqual([1.8]);
    expect(harness.combat.statuses.stackCount(target, statusIndex('freeze'))).toBe(0);
    step(harness, FRAME * 3);
    const bonus = harness.hits.filter((entry) => entry.target === target && entry.hitClass === 'none' && entry.amount > 0);
    expect(bonus.map((entry) => entry.amount)).toEqual([8]);
    expect(harness.combat.statuses.stackCount(neighbour, statusIndex('chill'))).toBe(1);
  });

  it('quench consumes burn and chill (the price) and adds no damage', () => {
    const reactions: string[] = [];
    const harness = createMagicHarness('arcane', { events: { onReaction: (id) => reactions.push(id) } });
    const target = harness.targets.add(ORIGIN + 200, ORIGIN, { health: 1e6 });
    step(harness, FRAME);
    applyStatus(harness, target, 'burn');
    applyStatus(harness, target, 'chill', 2);
    harness.magic.onHit(hit(harness, target, 'fire', 20));
    expect(reactions).toEqual(['quench']);
    expect(harness.combat.statuses.stackCount(target, statusIndex('chill'))).toBe(0);
    expect(harness.combat.statuses.stackCount(target, statusIndex('burn'))).toBe(0);
    expect(harness.magic.pendingCasts).toBe(0);
  });

  it('ticks, kills and hits of class none never react', () => {
    const reactions: string[] = [];
    const harness = createMagicHarness('arcane', { events: { onReaction: (id) => reactions.push(id) } });
    const target = harness.targets.add(ORIGIN + 200, ORIGIN, { health: 1e6 });
    step(harness, FRAME);
    applyStatus(harness, target, 'shock');
    const tick = hit(harness, target, 'fire', 5);
    tick.isTick = true;
    harness.magic.onHit(tick);
    const none = hit(harness, target, 'fire', 5);
    none.hitClass = 'none';
    harness.magic.onHit(none);
    expect(reactions).toEqual([]);
  });

  it('a real cast chain: frost ring chills, arc lightning shatters', () => {
    const reactions: string[] = [];
    const harness = createMagicHarness('arcane', { seed: 4, events: { onReaction: (id) => reactions.push(id) } });
    harness.targets.add(ORIGIN + 120, ORIGIN, { health: 1e6 });
    harness.magic.equipAbility(0, 'frost_ring', 3);
    step(harness, 0.5);
    harness.magic.equipAbility(1, 'arc_lightning');
    step(harness, 0.5);
    expect(reactions).toContain('shatter');
  });
});

describe('magic passives (MAGIC 13)', () => {
  it('spell_weave: two schools on one target within 2 s weave it; further spell hits deal the bonus', () => {
    const harness = createMagicHarness('arcane');
    harness.player.stats.critChance = 0;
    const target = harness.targets.add(ORIGIN + 200, ORIGIN, { health: 1e6 });
    step(harness, FRAME);
    harness.magic.passives.addStage('spell_weave');
    harness.magic.onHit(hit(harness, target, 'shadow', 50));
    harness.magic.onHit(hit(harness, target, 'chaos', 50));
    expect(harness.magic.pendingCasts).toBe(0);
    harness.magic.onHit(hit(harness, target, 'chaos', 50));
    expect(harness.magic.pendingCasts).toBe(1);
    step(harness, FRAME * 3);
    const bonus = harness.hits.filter((entry) => entry.target === target && entry.hitClass === 'none');
    expect(bonus.map((entry) => entry.amount)).toEqual([3]);
    // Weapon hits never weave.
    harness.magic.onHit(hit(harness, target, 'fire', 50, 0));
    expect(harness.magic.pendingCasts).toBe(0);
  });

  it('mana_overflow: spells deal more damage only while mana ≥ 80', () => {
    const damage = (mana: number): number => {
      const harness = createMagicHarness('arcane', { applyStatuses: false });
      harness.player.stats.critChance = 0;
      const target = harness.targets.add(ORIGIN + 100, ORIGIN, { health: 1e6 });
      for (let stage = 0; stage < 5; stage += 1) {
        harness.magic.passives.addStage('mana_overflow');
      }
      harness.magic.mana.pay(100 - mana);
      harness.magic.equipAbility(0, 'hail_shards');
      step(harness, 0.2);
      return harness.hits.find((entry) => entry.target === target)?.amount ?? 0;
    };
    expect(damage(100)).toBe(13); // 11 × 1.17
    expect(damage(50)).toBe(11);
  });

  it('resonant_edge: longer attunement; from stage 3 spell cooldowns run 20 % faster during attunement', () => {
    const passives = new MagicPassiveState();
    passives.addStage('resonant_edge');
    passives.addStage('resonant_edge');
    expect(passives.attunementBonusSeconds).toBeCloseTo(1);
    expect(passives.cooldownSpeed(true)).toBe(1);
    passives.addStage('resonant_edge');
    expect(passives.cooldownSpeed(true)).toBeCloseTo(1.2);
    expect(passives.cooldownSpeed(false)).toBe(1);
  });
});
