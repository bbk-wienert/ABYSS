import { describe, expect, it } from 'vitest';
import { classes } from '@/data/classes';
import { passives } from '@/data/passives';
import { progressionRules } from '@/data/progression';
import { relics } from '@/data/relics';
import { RARITY_IDS } from '@/shared/canon';
import { validateContent, type ContentBundle } from '@/shared/content';
import { createValidBundle } from '../../../shared/content/fixtures';

/** PROGRESSION 3.2 – MVP general passives: attribute and value per stage at `common`. */
const MVP_PASSIVES = {
  war_fervor: ['damage', 0.05, 100],
  vital_ember: ['max_health', 12, 100],
  mending_ash: ['health_regen', 0.3, 90],
  fleetfoot: ['move_speed', 0.04, 100],
  quick_hands: ['attack_speed', 0.06, 100],
  clear_mind: ['cooldown_reduction', 0.04, 100],
  wide_reach: ['area', 0.07, 100],
  lingering: ['duration', 0.08, 90],
  keen_eye: ['crit_chance', 0.03, 100],
  lodestar: ['pickup_radius', 0.25, 80],
} as const;

const MVP_RELICS = {
  ashen_locket: 'common',
  pilgrim_soles: 'common',
  veyrwald_whetstone: 'common',
  cracked_hourglass: 'common',
  lantern_wick: 'common',
  tallow_candle: 'common',
  hunters_tally: 'rare',
  vigil_lamp: 'rare',
  ember_heart: 'epic',
  bone_king_signet: 'epic',
} as const;

describe('passive data (PROGRESSION 3.2, 12)', () => {
  it('has the 10 general MVP passives with 5 stages and the values of 3.2', () => {
    expect(passives.map((p) => p.id).sort()).toEqual(Object.keys(MVP_PASSIVES).sort());
    for (const passive of passives) {
      const [attribute, value, weight] = MVP_PASSIVES[passive.id as keyof typeof MVP_PASSIVES];
      expect(passive.levels).toHaveLength(5);
      for (const level of passive.levels) expect(level.modifiers).toEqual([{ attribute, mode: 'add', value }]);
      expect(passive.tags).toContain('passive');
      expect(passive).toMatchObject({ baseWeight: weight, minLevel: 1, paths: ['steel', 'arcane', 'union'], source: 'general' });
    }
  });

  it('covers every MVP evolution partner attribute except amount and resource_gain (WEAPON 4.2)', () => {
    const attributes = new Set(passives.flatMap((p) => p.levels.flatMap((l) => l.modifiers.map((m) => m.attribute))));
    for (const partner of ['crit_chance', 'area', 'move_speed', 'duration', 'attack_speed', 'health_regen', 'max_health', 'damage', 'cooldown_reduction']) {
      expect(attributes.has(partner as never)).toBe(true);
    }
    expect(attributes.has('amount')).toBe(false);
    expect(attributes.has('resource_gain')).toBe(false);
  });
});

describe('relic data (PROGRESSION 4, 12)', () => {
  it('has the 10 MVP relics with their fixed rarity, offer data and no corrupted relic', () => {
    expect(Object.fromEntries(relics.map((r) => [r.id, r.rarity]))).toEqual(MVP_RELICS);
    for (const relic of relics) {
      expect(relic.unique).toBe(true);
      expect(relic.tags).toContain('relic');
      expect(relic.sources).toEqual(['chest_relic']);
      expect(relic.startable).toBe(relic.inStartPool);
    }
    const withTriggers = relics.filter((r) => r.triggers !== undefined).map((r) => r.id);
    expect(withTriggers.sort()).toEqual(
      ['ashen_locket', 'ember_heart', 'hunters_tally', 'lantern_wick', 'tallow_candle', 'veyrwald_whetstone', 'vigil_lamp'].sort(),
    );
  });

  it('start pool: 8 relics (7 + vigil_lamp); whetstone not for Arcane; no relic changes corruption', () => {
    const startPool = relics.filter((relic) => relic.inStartPool);
    expect(startPool).toHaveLength(8);
    expect(relics.find((relic) => relic.id === 'veyrwald_whetstone')?.paths).toEqual(['steel', 'union']);
    expect(startPool.filter((relic) => relic.paths.includes('arcane'))).toHaveLength(7);
  });
});

describe('data validation and ids', () => {
  it('passives and relics pass validateContent inside a valid bundle', () => {
    const bundle: ContentBundle = { ...createValidBundle(), passive: passives, relic: relics };
    const report = validateContent(bundle);
    expect(report.issues.filter((issue) => issue.path.startsWith('passive') || issue.path.startsWith('relic'))).toEqual([]);
  });

  it('starter classes carry their lead weapon families (CLASS 3.3)', () => {
    expect(Object.fromEntries(classes.map((c) => [c.id, c.leadWeaponFamilies]))).toEqual({
      warrior: ['sword', 'shield'],
      elementalist: ['staff'],
      magic_swordsman: ['elemental_blade', 'sword'],
    });
  });

  it('ids are unique across passives and relics', () => {
    const ids = [...passives.map((p) => p.id), ...relics.map((r) => r.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('rules are consistent', () => {
    const { rarity, offer, essence } = progressionRules;
    expect(Object.keys(rarity.weights)).toEqual(RARITY_IDS.filter((id) => id !== 'corrupted'));
    expect(offer.minOptionCount).toBeLessThanOrEqual(offer.baseOptionCount);
    expect(offer.baseOptionCount).toBeLessThanOrEqual(offer.maxOptionCount);
    expect(essence.timeMultipliers[0]?.fromSecond).toBe(0);
  });
});
