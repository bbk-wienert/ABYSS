/*
 * Enemy runtime of ABYSS (G1, ENEMY_BOSS_DESIGN.md 8–9): pure logic without
 * Phaser. Hosts use `EnemySystem`; the other exports serve renderers and tests.
 */
export * from './attackGeometry';
export * from './enemyBrain';
export * from './enemyDeathFeed';
export * from './enemyMovement';
export * from './enemyObstacles';
export * from './enemyPool';
export * from './enemyPorts';
export * from './enemyRuntime';
export * from './enemyScaling';
export * from './enemySpawner';
export * from './enemySystem';
export * from './enemyTargeting';
export * from './enemyTypes';
export * from './fogWall';
export * from './spawnDirector';
export * from './spawnPlacement';
export * from './telegraphPool';
