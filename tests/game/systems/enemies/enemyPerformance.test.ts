import { describe, expect, it } from 'vitest';
import { ENEMY_IDS, LOST_FOREST_ENEMY_IDS, enemyRules } from '@/data/enemies';
import { createHarness, FRAME } from './enemyTestKit';

/*
 * Smoke test of the 300-enemy budget (ENEMY 9.4): all slots filled with a
 * mix of Region 1 enemies around a moving player. The budget for the enemy
 * update in the browser is ≈ 3 ms per frame; Node is used as a rough proxy
 * with a generous bound so the test stays stable on slow CI machines.
 */
describe('enemy runtime with 300 enemies', () => {
  it('fills the pool to the limit and updates a frame well inside the frame budget', () => {
    const harness = createHarness();
    const { system, player } = harness;
    const ids = LOST_FOREST_ENEMY_IDS.filter((id) => id !== ENEMY_IDS.rotbarkColossus && id !== ENEMY_IDS.wispMatron);
    let spawned = 0;
    for (let index = 0; spawned < enemyRules.limits.normal && index < 2000; index += 1) {
      const enemyId = ids[index % ids.length] ?? ENEMY_IDS.rootling;
      const angle = index * 2.399;
      const radius = 150 + (index % 40) * 25;
      if (system.spawnEnemy(enemyId, player.x + Math.cos(angle) * radius, player.y + Math.sin(angle) * radius) >= 0) {
        spawned += 1;
      }
    }
    for (let index = 0; index < 20; index += 1) {
      system.spawnEnemy(index % 2 === 0 ? ENEMY_IDS.rotbarkColossus : ENEMY_IDS.wispMatron, player.x + 600, player.y + index * 10);
    }
    expect(system.pool.normalCount).toBeLessThanOrEqual(enemyRules.limits.normal);
    expect(system.pool.usedCount).toBeLessThanOrEqual(enemyRules.limits.total);
    // Warm-up (JIT), then measure.
    harness.run(1, () => {
      player.x += 2;
    });
    const frames = 300;
    const start = performance.now();
    harness.run(frames * FRAME, () => {
      player.x += 2;
      player.vx = 120;
    });
    const perFrame = (performance.now() - start) / frames;
    expect(system.pool.usedCount).toBeGreaterThan(250);
    expect(system.telegraphs.usedCount).toBeLessThanOrEqual(enemyRules.limits.telegraphMarkers);
    expect(system.projectiles.activeCount).toBeLessThanOrEqual(enemyRules.limits.enemyProjectiles);
    expect(perFrame).toBeLessThan(8);
  });
});
