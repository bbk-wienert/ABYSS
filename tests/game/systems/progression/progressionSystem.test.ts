import { describe, expect, it } from 'vitest';
import { progressionRules } from '@/data/progression';
import {
  buildAttributeModifiers,
  rarityWeights,
  rollRarity,
  RunBuild,
  toRunSummaryFields,
  type ProgressionSystem,
} from '@/game/systems/progression';
import type { RolledRarityId } from '@/shared/canon';
import { passiveId, specializationId, type ContentRef, type PassiveDef } from '@/shared/content';
import { createRng } from '@/shared/utils';
import { createSystem, levelUp, resolveAll } from './fixtures';

const rules = progressionRules;

function offerOf(system: ProgressionSystem): { offerId: number; options: readonly { type: string }[] } {
  const choice = system.currentChoice();
  if (choice?.type !== 'upgrade') throw new Error(`expected upgrade offer, got ${String(choice?.type)}`);
  return choice.offer;
}

describe('specialization at level 15 (PROGRESSION 2.7, Q8)', () => {
  it('comes exactly once, before the offer of level 15, also inside a multi level-up', () => {
    const system = createSystem();
    levelUp(system, 12);
    resolveAll(system);
    expect(system.level).toBe(13);
    // 13 → 17 in one burst.
    system.addXp(system.xpToNextLevel - system.xp + 104 + 114 + 123);
    expect(system.level).toBe(17);
    const order: string[] = [];
    for (;;) {
      const choice = system.currentChoice();
      if (choice === undefined) break;
      if (choice.type === 'specialization') {
        order.push('spec');
        expect(choice.offer.options).toEqual(['fx_spec_a']);
        const wrong = system.choose({ offerId: choice.offer.offerId, choice: { action: 'pick', optionIndex: 0 } });
        expect(wrong.accepted).toBe(false);
        const result = system.choose({ offerId: choice.offer.offerId, specializationId: specializationId('fx_spec_a') });
        expect(result).toMatchObject({ accepted: true, completedLevelUp: false });
      } else {
        order.push(`offer ${String(choice.offer.level)}`);
        system.choose({ offerId: choice.offer.offerId, choice: { action: 'pick', optionIndex: 0 } });
      }
    }
    expect(order).toEqual(['offer 14', 'spec', 'offer 15', 'offer 16', 'offer 17']);
    expect(system.build.specializationId).toBe('fx_spec_a');
    levelUp(system, 3);
    resolveAll(system);
    expect(system.createRunResult().specializationId).toBe('fx_spec_a');
  });

  it('cannot be skipped, rerolled or answered with an unknown specialization', () => {
    const system = createSystem({ selectionAids: { reroll: 3, banish: 3, skip: 3 } });
    levelUp(system, 14);
    for (let guard = 0; guard < 13; guard += 1) {
      const offer = offerOf(system);
      system.choose({ offerId: offer.offerId, choice: { action: 'pick', optionIndex: 0 } });
    }
    const choice = system.currentChoice();
    if (choice?.type !== 'specialization') throw new Error('specialization expected');
    expect(system.choose({ offerId: choice.offer.offerId, choice: { action: 'skip' } }).accepted).toBe(false);
    expect(system.choose({ offerId: choice.offer.offerId, specializationId: specializationId('other') }).reason).toBe('invalid_option');
    expect(system.selectionAids).toEqual({ reroll: 3, banish: 3, skip: 3 });
  });
});

describe('choices: stale answers and selection aids (2.4, 2.6)', () => {
  it('ignores stale offer ids and returns the next dialog', () => {
    const system = createSystem();
    levelUp(system, 2);
    const offer = offerOf(system);
    expect(system.choose({ offerId: offer.offerId + 99, choice: { action: 'pick', optionIndex: 0 } }).reason).toBe('stale_offer');
    const result = system.choose({ offerId: offer.offerId, choice: { action: 'pick', optionIndex: 0 } });
    expect(result).toMatchObject({ accepted: true, completedLevelUp: true, reward: { type: 'item_gained' } });
    expect(result.next?.type).toBe('upgrade');
    expect(result.next?.type === 'upgrade' ? result.next.payload.pendingCount : -1).toBe(0);
  });

  it('reroll, banish and skip use exactly one charge and fail without one', () => {
    const system = createSystem({ selectionAids: { reroll: 1, banish: 1, skip: 1 } });
    levelUp(system, 4);
    let offer = offerOf(system);
    expect(system.choose({ offerId: offer.offerId, choice: { action: 'reroll' } }).accepted).toBe(true);
    expect(system.choose({ offerId: offer.offerId, choice: { action: 'reroll' } }).reason).toBe('stale_offer');
    offer = offerOf(system);
    expect(system.choose({ offerId: offer.offerId, choice: { action: 'reroll' } }).reason).toBe('no_charges');

    const newIndex = offer.options.findIndex((o) => o.type === 'content' && 'kind' in o && o.kind === 'new');
    const banished = offer.options[newIndex];
    expect(system.choose({ offerId: offer.offerId, choice: { action: 'banish', optionIndex: newIndex } }).accepted).toBe(true);
    offer = offerOf(system);
    expect(offer.options).toHaveLength(3);
    expect(system.choose({ offerId: offer.offerId, choice: { action: 'banish', optionIndex: 0 } }).reason).toBe('no_charges');

    const skip = system.choose({ offerId: offer.offerId, choice: { action: 'skip' } });
    expect(skip).toMatchObject({ accepted: true, completedLevelUp: true, reward: { type: 'lightshards', amount: 10 } });
    offer = offerOf(system);
    expect(system.choose({ offerId: offer.offerId, choice: { action: 'skip' } }).reason).toBe('no_charges');
    expect(system.selectionAids).toEqual({ reroll: 0, banish: 0, skip: 0 });

    // The banished item never appears again in this run.
    const ref = banished !== undefined && banished.type === 'content' && 'ref' in banished ? (banished.ref as ContentRef) : undefined;
    expect(system.build.banished.has(ref ?? ('weapon:none' as ContentRef))).toBe(true);
    levelUp(system, 20);
    for (let guard = 0; guard < 40; guard += 1) {
      const choice = system.currentChoice();
      if (choice === undefined) break;
      if (choice.type === 'upgrade') {
        expect(choice.offer.options.some((o) => o.type !== 'fallback' && o.ref === ref)).toBe(false);
      }
      resolveAll(system);
    }
  });

  it('owned items are not banishable; Abyssal Compass locks reroll', () => {
    const system = createSystem({ selectionAids: { reroll: 1, banish: 1, skip: 0 }, rerollLocked: true });
    levelUp(system, 3);
    resolveAll(system);
    levelUp(system);
    const choice = system.currentChoice();
    if (choice?.type !== 'upgrade') throw new Error('offer expected');
    expect(choice.payload.rerollsLeft).toBe(0);
    expect(system.choose({ offerId: choice.offer.offerId, choice: { action: 'reroll' } }).reason).toBe('reroll_locked');
    const upgrade = choice.offer.options.findIndex((o) => o.type === 'content' && o.kind === 'upgrade');
    expect(upgrade).toBeGreaterThanOrEqual(0);
    expect(system.choose({ offerId: choice.offer.offerId, choice: { action: 'banish', optionIndex: upgrade } }).reason).toBe(
      'not_banishable',
    );
  });
});

describe('chests (PROGRESSION 2.8)', () => {
  it('at most 6 chests per run; further elites overflow into a large orb and 10 LS', () => {
    const system = createSystem();
    const results = Array.from({ length: 8 }, () => system.openEliteChest());
    expect(results.slice(0, 6).every((r) => r.type === 'queued')).toBe(true);
    expect(results.slice(6)).toEqual([
      { type: 'overflow', essenceOrb: 'large', lightshards: 10 },
      { type: 'overflow', essenceOrb: 'large', lightshards: 10 },
    ]);
    expect(system.pendingChoiceCount).toBe(6);
  });

  it('converts at most one elite chest into a relic chest per run', () => {
    for (let seed = 0; seed < 300; seed += 1) {
      const system = createSystem({ seed, luck: 100 });
      const relicChests = Array.from({ length: 6 }, () => system.openEliteChest()).filter(
        (r) => r.type === 'queued' && r.source === 'chest_relic',
      );
      expect(relicChests.length).toBeLessThanOrEqual(1);
    }
  });

  it('elite chests offer upgrades with G2; relic chests unlocked, path-allowed, not owned relics', () => {
    const system = createSystem({ classId: 'elementalist', seed: 11 });
    system.openEliteChest();
    const elite = system.currentChoice();
    expect(elite?.type === 'upgrade' ? elite.source : undefined).toMatch(/^chest_/);
    resolveAll(system);
    for (let round = 0; round < 3; round += 1) {
      system.openRelicChest();
      const choice = system.currentChoice();
      if (choice?.type !== 'upgrade' || choice.source !== 'chest_relic') throw new Error('relic chest expected');
      const refs = choice.offer.options.map((o) => (o.type === 'fallback' ? o.fallbackId : o.ref));
      expect(refs).toHaveLength(3);
      expect(refs).not.toContain('relic:veyrwald_whetstone');
      expect(refs).not.toContain('relic:ember_heart');
      expect(refs).not.toContain('relic:bone_king_signet');
      for (const ref of system.build.relics) expect(refs).not.toContain(ref);
      const result = system.choose({ offerId: choice.offer.offerId, choice: { action: 'pick', optionIndex: 0 } });
      expect(result.reward?.type).toBe('relic_gained');
    }
    expect(system.build.relics).toHaveLength(3);
  });

  it('a relic chest without available relics gives 25 LS; full slots allow replace or decline (+25 LS)', () => {
    const empty = createSystem({ unlockedRelics: [] });
    empty.openRelicChest();
    expect(empty.currentChoice()).toBeUndefined();
    expect(empty.takeAutoRewards()).toEqual([{ type: 'lightshards', amount: 25 }]);

    const full = createSystem({ seed: 2 });
    full.build.relics.push('relic:a' as ContentRef, 'relic:b' as ContentRef, 'relic:c' as ContentRef);
    full.build.relics.push('relic:d' as ContentRef, 'relic:e' as ContentRef, 'relic:f' as ContentRef);
    full.openRelicChest();
    let offer = offerOf(full);
    expect(full.choose({ offerId: offer.offerId, choice: { action: 'pick', optionIndex: 0 } }).reason).toBe('relic_slots_full');
    const payload = full.currentChoice();
    expect(payload?.type === 'upgrade' ? payload.payload : undefined).toMatchObject({ source: 'chest_relic', relics: full.build.relics });
    const replaced = full.choose({ offerId: offer.offerId, choice: { action: 'pick', optionIndex: 0, replaceRelicIndex: 2 } });
    expect(replaced.reward).toMatchObject({ type: 'relic_gained', replaced: 'relic:c' });
    full.openRelicChest();
    offer = offerOf(full);
    expect(full.choose({ offerId: offer.offerId, choice: { action: 'skip' } }).reward).toEqual({ type: 'lightshards', amount: 25 });
    expect(full.build.relics).toHaveLength(6);
  });

  it('relic rarity falls back to the next lower, then next higher rarity', () => {
    // Only epic relics unlocked: every roll must end at an epic relic.
    const system = createSystem({ unlockedRelics: ['ember_heart', 'bone_king_signet'] as never[] });
    system.openRelicChest();
    const offer = offerOf(system);
    expect(offer.options.map((o) => ('ref' in o ? o.ref : o.type)).sort()).toEqual(['relic:bone_king_signet', 'relic:ember_heart']);
  });
});

describe('rarity (PROGRESSION 2.5.7, 2.5.8)', () => {
  const TABLE: Readonly<Record<number, Record<RolledRarityId, number>>> = {
    0: { common: 0.65, rare: 0.25, epic: 0.08, legendary: 0.02 },
    50: { common: 0.526, rare: 0.304, epic: 0.13, legendary: 0.04 },
    100: { common: 0.442, rare: 0.34, epic: 0.163, legendary: 0.054 },
  };

  it.each([0, 50, 100])('100 000 rolls at luck %i match the table within 0.5 pp', (luck) => {
    const rng = createRng(luck + 1);
    const counts: Record<RolledRarityId, number> = { common: 0, rare: 0, epic: 0, legendary: 0 };
    for (let roll = 0; roll < 100_000; roll += 1) counts[rollRarity(rng, luck, 0, rules.rarity)] += 1;
    for (const rarity of ['common', 'rare', 'epic', 'legendary'] as const) {
      expect(Math.abs(counts[rarity] / 100_000 - (TABLE[luck]?.[rarity] ?? 0))).toBeLessThan(0.005);
    }
  });

  it('caps effective luck at 150 (source bonus may exceed 100)', () => {
    expect(rarityWeights(150, rules.rarity)).toEqual(rarityWeights(Math.min(150, 140 + 25), rules.rarity));
    const total = Object.values(rarityWeights(150, rules.rarity)).reduce((a, b) => a + b, 0);
    expect(rarityWeights(150, rules.rarity).common / total).toBeCloseTo(0.381, 3);
  });

  it('never rolls corrupted', () => {
    const rng = createRng(3);
    for (let roll = 0; roll < 10_000; roll += 1) expect(rollRarity(rng, 100, 50, rules.rarity)).not.toBe('corrupted');
  });
});

describe('attribute modifiers of the build', () => {
  const multitude: PassiveDef = {
    id: passiveId('fx_multitude'),
    nameKey: 'n',
    descriptionKey: 'd',
    rarity: 'common',
    levels: [1, 2, 3].map(() => ({ modifiers: [{ attribute: 'amount' as const, mode: 'add' as const, value: 1 }] })),
    tags: ['passive'],
    synergyTags: [],
    baseWeight: 100,
    minLevel: 1,
    paths: ['steel', 'arcane', 'union'],
    source: 'general',
  };

  it('integer attributes sum decimals and round down: 1.6 + 1.0 → 2', () => {
    const build = new RunBuild();
    const item = build.add('passive:fx_multitude', 'passive', 3, 'epic');
    item.level = 2;
    item.stageRarities.push('common');
    const modifiers = buildAttributeModifiers(build, new Map([['passive:fx_multitude' as ContentRef, multitude]]), new Map(), rules.rarity);
    expect(modifiers).toEqual([{ attribute: 'amount', mode: 'add', value: 2 }]);
  });

  it('multiplies each passive stage by its rarity and adds relic modifiers', () => {
    const system = createSystem();
    system.build.add('passive:war_fervor', 'passive', 5, 'legendary').level = 1;
    system.build.relics.push('relic:bone_king_signet');
    const modifiers = system.attributeModifiers();
    expect(modifiers.find((m) => m.attribute === 'damage')?.value).toBeCloseTo(0.1 - 0.08, 10);
    expect(modifiers.find((m) => m.attribute === 'amount')?.value).toBe(1);
  });
});

describe('run result (2.9, M2 without save state)', () => {
  it('contains level, build, specialization and counted lightshards', () => {
    const system = createSystem({ seed: 4 });
    system.collectEssence(700);
    resolveAll(system);
    const result = system.createRunResult();
    expect(result.levelReached).toBe(15);
    expect(result.essenceCollected).toBe(700);
    expect(result.specializationId).toBe('fx_spec_a');
    expect(result.build[0]).toMatchObject({ ref: expect.stringMatching(/^weapon:/) });
    expect(toRunSummaryFields(result)).toEqual({ levelReached: 15, build: result.build, specializationId: 'fx_spec_a' });
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });
});
