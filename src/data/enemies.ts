import { enemyId, type EnemyDef } from '@/shared/content';

/** ID of the M1 stress test enemy (also referenced by the placeholder region). */
export const PLACEHOLDER_ENEMY_ID = enemyId('placeholder_swarmling');

/**
 * M1: one technical placeholder enemy for the stress test (`?stress=N`).
 * Real enemies come from the enemy-boss-designer (ENEMY_BOSS_DESIGN.md) in M2.
 */
export const enemies = [
  {
    id: PLACEHOLDER_ENEMY_ID,
    role: 'swarm',
    nameKey: 'enemy.placeholder_swarmling.name',
    baseHealth: 10,
    contactDamage: 5,
    moveSpeed: 90,
    radius: 12,
    essenceValue: 1,
    tags: [],
    kindTags: [],
    attacks: [],
  },
] as const satisfies readonly EnemyDef[];
