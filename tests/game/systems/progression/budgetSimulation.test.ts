import { describe, expect, it } from 'vitest';
import {
  abyssEssenceBudget,
  referenceEssenceBudget,
  progressionRules,
  type EssenceBudgetDef,
} from '@/data/progression';
import { essenceDropForKill } from '@/game/systems/progression';
import type { RegionId } from '@/shared/canon';
import { createSystem, resolveAll } from './fixtures';

/*
 * PROGRESSION 2.3.6 – budget simulation of the reference build (no xp_gain,
 * blood moon, herald and revenants off). The XP feed comes from the wave
 * assumptions of the doc (target kills × Ø essence per kill, elites and the
 * region guardian through `essenceDropForKill`), until G1 delivers real waves.
 */

interface Feed {
  readonly atSecond: number;
  readonly essence: number;
}

/** Kills spread evenly over each segment; elite/guardian kills at their time. */
function killFeed(budget: EssenceBudgetDef, regionId: RegionId): Feed[] {
  const feed: Feed[] = [];
  for (const segment of budget.segments) {
    const length = segment.toSecond - segment.fromSecond;
    for (let kill = 0; kill < segment.normalKills; kill += 1) {
      feed.push({ atSecond: segment.fromSecond + ((kill + 0.5) * length) / segment.normalKills, essence: segment.essencePerNormalKill });
    }
    for (const event of segment.events) {
      const essence = essenceDropForKill(event.source, { gameSeconds: event.atSecond, regionId }, progressionRules.essence)
        .reduce((sum, value) => sum + value, 0);
      feed.push({ atSecond: event.atSecond, essence: essence * event.count });
    }
  }
  return feed.sort((a, b) => a.atSecond - b.atSecond);
}

/** Target essence spread evenly in 0.1 s steps (the budget table itself). */
function budgetFeed(budget: EssenceBudgetDef): Feed[] {
  const feed: Feed[] = [];
  for (const segment of budget.segments) {
    const steps = (segment.toSecond - segment.fromSecond) * 10;
    for (let step = 0; step < steps; step += 1) {
      feed.push({ atSecond: segment.fromSecond + (step + 1) / 10, essence: segment.targetEssence / steps });
    }
  }
  return feed;
}

interface Timeline {
  /** Game second at which each level was reached. */
  readonly reachedAt: ReadonlyMap<number, number>;
  levelAt(second: number): number;
  readonly specializationOffers: number;
}

function simulate(feed: readonly Feed[], seed = 1): Timeline {
  const system = createSystem({ seed });
  const reachedAt = new Map<number, number>([[1, 0]]);
  let specializationOffers = 0;
  for (const { atSecond, essence } of feed) {
    for (const level of system.collectEssence(essence)) reachedAt.set(level, atSecond);
    if (system.currentChoice()?.type === 'specialization') specializationOffers += 1;
    resolveAll(system, (count) => (atSecond * 10) % count | 0);
  }
  return {
    reachedAt,
    specializationOffers,
    levelAt(second) {
      let level = 1;
      for (const [reached, at] of reachedAt) if (at <= second) level = Math.max(level, reached);
      return level;
    },
  };
}

describe('budget simulation (PROGRESSION 2.3.6)', () => {
  const target = referenceEssenceBudget.specializationTarget;

  it('kill-based essence per segment stays within ±15 % of the budget', () => {
    for (const budget of [referenceEssenceBudget, abyssEssenceBudget]) {
      for (const segment of budget.segments) {
        const feed = killFeed({ ...budget, segments: [segment] }, 'lost_forest');
        const essence = feed.reduce((sum, entry) => sum + entry.essence, 0);
        expect(Math.abs(essence / segment.targetEssence - 1)).toBeLessThanOrEqual(budget.segmentTolerance);
      }
    }
  });

  it.each([
    ['wave assumptions (kills × Ø essence)', () => killFeed(referenceEssenceBudget, 'lost_forest')],
    ['budget table', () => budgetFeed(referenceEssenceBudget)],
  ])('%s: level 15 at 4:00 ± 0:20, level 28–32 at 8:30, specialization once', (_, makeFeed) => {
    const timeline = simulate(makeFeed());
    const level15 = timeline.reachedAt.get(target.level);
    expect(level15).toBeDefined();
    expect(Math.abs((level15 ?? 0) - target.atSecond)).toBeLessThanOrEqual(target.toleranceSeconds);
    for (const goal of referenceEssenceBudget.levelTargets) {
      const level = timeline.levelAt(goal.atSecond);
      expect(level).toBeGreaterThanOrEqual(goal.minLevel);
      expect(level).toBeLessThanOrEqual(goal.maxLevel);
    }
    expect(timeline.specializationOffers).toBe(1);
  });

  it('abyss: level 30–34 at 9:00', () => {
    for (const feed of [killFeed(abyssEssenceBudget, 'lost_forest'), budgetFeed(abyssEssenceBudget)]) {
      const timeline = simulate(feed);
      for (const goal of abyssEssenceBudget.levelTargets) {
        const level = timeline.levelAt(goal.atSecond);
        expect(level).toBeGreaterThanOrEqual(goal.minLevel);
        expect(level).toBeLessThanOrEqual(goal.maxLevel);
      }
    }
  });

  it('is reproducible and independent of the offer seed', () => {
    const feed = killFeed(referenceEssenceBudget, 'lost_forest');
    expect([...simulate(feed, 1).reachedAt]).toEqual([...simulate(feed, 99).reachedAt]);
  });
});
