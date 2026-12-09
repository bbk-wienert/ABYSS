import { describe, expect, it } from 'vitest';
import { progressionRules } from '@/data/progression';
import {
  applyXp,
  attractOrb,
  essenceDropForKill,
  essenceRegionMultiplier,
  essenceTimeMultiplier,
  essenceToXp,
  findMergeTarget,
  KillDropRoller,
  magnetRadius,
  orbSizeForValue,
  stepMagnetOrb,
  totalXpForLevel,
  xpToNext,
  type MagnetOrb,
} from '@/game/systems/progression';
import { REGION_IDS } from '@/shared/canon';
import { createRng } from '@/shared/utils';
import { createSystem } from './fixtures';

const rules = progressionRules;
const curve = rules.xpCurve;
const essence = rules.essence;

/** PROGRESSION 2.2 – [level, xp to next, total xp to reach the level]. */
const XP_TABLE: readonly (readonly [number, number, number])[] = [
  [1, 5, 0], [2, 10, 5], [3, 16, 15], [4, 21, 31], [5, 27, 52], [6, 34, 79], [7, 40, 113],
  [8, 47, 153], [9, 55, 200], [10, 62, 255], [11, 70, 317], [12, 78, 387], [13, 87, 465],
  [14, 95, 552], [15, 104, 647], [16, 114, 751], [17, 123, 865], [18, 133, 988], [19, 144, 1121],
  [20, 154, 1265], [21, 165, 1419], [22, 176, 1584], [23, 188, 1760], [24, 199, 1948],
  [25, 211, 2147], [26, 224, 2358], [27, 236, 2582], [28, 249, 2818], [29, 263, 3067],
  [30, 276, 3330], [31, 290, 3606], [32, 304, 3896], [33, 319, 4200], [34, 333, 4519],
];

describe('XP curve (PROGRESSION 2.2)', () => {
  it.each(XP_TABLE)('level %i needs %i to the next level and %i in total', (level, next, total) => {
    expect(xpToNext(level, curve)).toBe(next);
    expect(totalXpForLevel(level, curve)).toBe(total);
  });

  it('has no maximum level', () => {
    expect(xpToNext(200, curve)).toBeGreaterThan(xpToNext(199, curve));
  });

  it('carries excess XP over and reaches several levels in order', () => {
    const progress = { level: 1, xp: 0 };
    expect(applyXp(progress, 54, curve)).toEqual([2, 3, 4, 5]);
    expect(progress).toEqual({ level: 5, xp: 2 });
  });

  it('queues one level-up entry per level of a large essence burst, in order', () => {
    const system = createSystem();
    expect(system.collectEssence(200)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(system.pendingChoiceCount).toBe(8);
    const first = system.currentChoice();
    expect(first?.type === 'upgrade' ? first.offer.level : undefined).toBe(2);
  });

  it('does not miss a level through decimal sums', () => {
    const progress = { level: 1, xp: 0 };
    for (let step = 0; step < 50; step += 1) applyXp(progress, 0.1, curve);
    expect(progress.level).toBe(2);
  });
});

describe('essence (PROGRESSION 2.1, 2.3)', () => {
  const r1 = { gameSeconds: 0, regionId: 'lost_forest' as const };

  it('orbs are worth 1 / 2 / 10', () => {
    expect(essence.orbValues).toEqual({ small: 1, medium: 2, large: 10 });
  });

  it.each([
    ['swarm', [1]], ['ranged', [2]], ['charger', [2]], ['support', [2]], ['brute', [2, 2]],
    ['elite', [10, 10, 10, 10]], ['boss', []], ['boss_add', [1]], ['abyss_herald', [10, 10, 10, 10]],
  ] as const)('%s drops %j', (source, values) => {
    expect(essenceDropForKill(source, r1, essence)).toEqual(values);
  });

  it('region guardian drops 12 large orbs (120 essence)', () => {
    const values = essenceDropForKill('miniboss', r1, essence);
    expect(values).toHaveLength(12);
    expect(values.reduce((sum, value) => sum + value, 0)).toBe(120);
  });

  it('revenant drops twice the list of its original', () => {
    expect(essenceDropForKill('brute', { ...r1, isRevenant: true }, essence)).toEqual([2, 2, 2, 2]);
  });

  it.each([
    [359, 1], [360, 1.25], [419, 1.25], [420, 1.5],
  ])('time factor at %i s is %f', (seconds, factor) => {
    expect(essenceTimeMultiplier(seconds, essence)).toBe(factor);
  });

  it('time and region factor apply to normal enemies, not to elites', () => {
    const late = { gameSeconds: 420, regionId: 'abyss' as const };
    expect(essenceDropForKill('ranged', late, essence)[0]).toBeCloseTo(2 * 1.5 * 0.67, 10);
    expect(essenceDropForKill('elite', late, essence)).toEqual([10, 10, 10, 10]);
  });

  it('has a region factor for R1–R6', () => {
    expect(REGION_IDS.map((id) => essenceRegionMultiplier(id, essence))).toEqual([1, 0.91, 0.83, 0.77, 0.71, 0.67]);
  });

  it('caps xp_gain at +100 %', () => {
    expect(essenceToXp(10, 0.35, essence)).toBeCloseTo(13.5, 10);
    expect(essenceToXp(10, 2.5, essence)).toBe(20);
    const system = createSystem({ xpGain: 3 });
    system.collectEssence(2.5);
    expect(system.level).toBe(2);
    expect(system.totalXpGained).toBe(5);
  });

  it('display size follows the summed value', () => {
    expect([1, 1.9, 2, 9.99, 10].map((value) => orbSizeForValue(value, essence))).toEqual([
      'small', 'small', 'medium', 'medium', 'large',
    ]);
  });

  it('merges only above 150 orbs, into the nearest orb within 200 u, keeping the exact sum', () => {
    const rng = createRng(7);
    const orbs = Array.from({ length: 150 }, () => ({ x: rng.nextInt(0, 2000), y: rng.nextInt(0, 2000), value: 0.67 }));
    expect(findMergeTarget(orbs, 100, 100, essence)).toBe(-1);
    orbs.push({ x: 100, y: 100, value: 1.25 });
    orbs.push({ x: 500, y: 500, value: 0.91 });
    const before = orbs.reduce((sum, orb) => sum + orb.value, 0);
    const target = findMergeTarget(orbs, 102, 101, essence);
    expect(target).toBe(150);
    const orb = orbs[target];
    if (orb === undefined) throw new Error('missing target');
    orb.value += 0.83;
    expect(orbs.reduce((sum, value) => sum + value.value, 0)).toBeCloseTo(before + 0.83, 12);
    expect(findMergeTarget(orbs, 5000, 5000, essence)).toBe(-1);
  });
});

describe('magnet and bonus drops', () => {
  const magnet = rules.magnet;

  it('radius is 60 u per pickup_radius', () => {
    expect(magnetRadius(1, magnet)).toBe(60);
    expect(magnetRadius(1.25, magnet)).toBe(75);
  });

  it('pulls orbs inside the radius and collects them; ignores orbs outside', () => {
    const near: MagnetOrb = { x: 50, y: 0, speed: 0, attracted: false };
    const far: MagnetOrb = { x: 100, y: 0, speed: 0, attracted: false };
    let collected = false;
    for (let frame = 0; frame < 60 && !collected; frame += 1) {
      collected = stepMagnetOrb(near, 0, 0, 60, 1 / 60, magnet);
    }
    expect(collected).toBe(true);
    expect(stepMagnetOrb(far, 0, 0, 60, 1 / 60, magnet)).toBe(false);
    expect(far.x).toBe(100);
  });

  it('a spark lure attracts orbs at any distance', () => {
    const orb: MagnetOrb = { x: 1500, y: 0, speed: 0, attracted: false };
    attractOrb(orb, magnet);
    let frames = 0;
    while (!stepMagnetOrb(orb, 0, 0, 60, 1 / 60, magnet)) frames += 1;
    expect(frames).toBeLessThan(180);
  });

  it('bonus drops follow chance, luck and minimum intervals', () => {
    const roller = new KillDropRoller(createRng(3), rules.bonusDrops);
    let shards = 0;
    let vials = 0;
    let lastVial = Number.NEGATIVE_INFINITY;
    const kills = 200_000;
    for (let kill = 0; kill < kills; kill += 1) {
      const time = kill * 0.01;
      const drops = roller.roll(time, 100, 'lost_forest');
      shards += drops.lightshards;
      if (drops.healVial) {
        expect(time - lastVial).toBeGreaterThanOrEqual(20);
        lastVial = time;
        vials += 1;
      }
    }
    // 2 % × 1.5 at luck 100.
    expect(shards / kills).toBeCloseTo(0.03, 2);
    expect(vials).toBeGreaterThan(0);
  });
});
