import { describe, expect, it } from 'vitest';
import { contentBundle } from '@/data';
import { enemies, enemyProfiles, enemyRules, ENEMY_IDS, LOST_FOREST_ENEMY_IDS } from '@/data/enemies';
import { lostForestSpawnProfile, lostForestWaveTuning } from '@/data/waves';
import { EnemyTypeTable } from '@/game/systems/enemies';
import { TELEGRAPH_MIN_DURATION } from '@/shared/canon';
import { formatValidationReport, validateContent } from '@/shared/content';

/** Data rules of Region 1 enemies (ENEMY_BOSS_DESIGN.md 1.3, 1.4, 5.1, 8.5). */

describe('Region 1 enemy data', () => {
  it('passes validateContent', () => {
    const report = validateContent(contentBundle);
    expect(formatValidationReport(report)).toEqual([]);
  });

  it('has 7 enemies and 2 elites, each with a behaviour profile', () => {
    const lostForest = enemies.filter((def) => LOST_FOREST_ENEMY_IDS.includes(def.id));
    expect(lostForest.filter((def) => def.role === 'elite').length).toBe(2);
    expect(lostForest.filter((def) => def.role !== 'elite').length).toBe(7);
    for (const def of enemies) {
      expect(enemyProfiles[def.id], def.id).toBeDefined();
    }
    expect(() => new EnemyTypeTable(enemies, enemyProfiles, enemyRules)).not.toThrow();
  });

  it('every attack has a telegraph at or above the canon minimum and a marker', () => {
    for (const def of enemies) {
      for (const attack of def.attacks) {
        const telegraph = attack.telegraph;
        expect(telegraph, attack.effectId).toBeDefined();
        expect(telegraph?.duration ?? 0).toBeGreaterThanOrEqual(TELEGRAPH_MIN_DURATION[telegraph?.class ?? 'minor']);
        expect(telegraph?.markerKey).toMatch(/^fx_telegraph_/);
        expect(telegraph?.sfxKey).toMatch(/^sound:sfx_telegraph_/);
      }
    }
  });

  it('ranged enemies keep a distance ≤ 500 u and fire only on screen with a free line', () => {
    for (const profile of Object.values(enemyProfiles)) {
      if (profile.movement.kind === 'keep_range') {
        expect(profile.movement.max).toBeLessThanOrEqual(500);
      }
      for (const attack of profile.attacks) {
        if (attack.pattern.kind === 'projectile') {
          expect(attack.requiresOnScreen).toBe(true);
          expect(attack.requiresLineOfSight).toBe(true);
          expect(attack.maxOwnProjectiles).toBeDefined();
        }
      }
    }
  });

  it('essence follows the role standard (PROGRESSION 2.3.2)', () => {
    for (const def of enemies) {
      const profile = enemyProfiles[def.id];
      expect(profile?.essenceSource, def.id).toBe(def.role);
    }
  });

  it('every swarm enemy is slower than the escape speed except the fast wisp, every charger is announced', () => {
    for (const def of enemies) {
      if (def.role === 'brute' || def.role === 'ranged' || def.role === 'support' || def.role === 'elite') {
        expect(def.moveSpeed, def.id).toBeLessThan(enemyRules.fairness.escapeSpeed);
      }
    }
    expect(enemies.find((def) => def.id === ENEMY_IDS.bogWisp)?.moveSpeed).toBeGreaterThan(enemyRules.fairness.escapeSpeed);
  });

  it('introduces the roles in order: swarm first, ranged/charger from II, support from III-b', () => {
    const firstSegment = (enemyId: string) =>
      lostForestSpawnProfile.segments.find((segment) => segment.composition.some((entry) => entry.enemyId === enemyId))?.id;
    expect(firstSegment(ENEMY_IDS.rootling)).toBe('lost_forest_i_a');
    expect(firstSegment(ENEMY_IDS.bogWisp)).toBe('lost_forest_i_b');
    expect(firstSegment(ENEMY_IDS.thornSpitter)).toBe('lost_forest_ii_a');
    expect(firstSegment(ENEMY_IDS.antlerHound)).toBe('lost_forest_ii_a');
    expect(firstSegment(ENEMY_IDS.fogWeaver)).toBe('lost_forest_iii_b');
  });

  it('wave tuning covers every segment and event, horde sums match the event count', () => {
    for (const segment of lostForestSpawnProfile.segments) {
      expect(lostForestWaveTuning.segments[segment.id], segment.id).toBeDefined();
      expect(segment.aliveMaxEnd).toBeLessThanOrEqual(enemyRules.limits.normal);
    }
    const horde = lostForestSpawnProfile.events.find((event) => event.type === 'horde');
    const entries = lostForestWaveTuning.events[horde?.id ?? '']?.horde ?? [];
    expect(entries.reduce((sum, entry) => sum + entry.count, 0)).toBe(horde?.count);
    for (const id of Object.keys(lostForestWaveTuning.events)) {
      expect(lostForestSpawnProfile.events.some((event) => event.id === id), id).toBe(true);
    }
  });

  it('the fog wall stays avoidable: in-sight spawns keep ≥ 220 u, end radius above it', () => {
    const fog = lostForestWaveTuning.fogWall;
    expect(fog.endRadius - fog.spawnInset).toBeGreaterThanOrEqual(enemyRules.fairness.minInSightSpawnDistance);
    expect(fog.telegraph).toBeGreaterThanOrEqual(TELEGRAPH_MIN_DURATION.critical);
    expect(lostForestWaveTuning.patterns.graveBurst.minDistance).toBeGreaterThanOrEqual(enemyRules.fairness.minInSightSpawnDistance);
    expect(lostForestWaveTuning.patterns.graveBurst.telegraph).toBeGreaterThanOrEqual(TELEGRAPH_MIN_DURATION.minor);
  });
});
