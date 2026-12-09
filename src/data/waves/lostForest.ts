import type { RegionSpawnProfileDef, WaveSegmentDef } from '@/shared/content';
import { ENEMY_IDS } from '../enemies';
import type { RegionWaveTuning } from './types';

/*
 * Wave plan of Region 1 (`lost_forest`, ENEMY_BOSS_DESIGN.md 8.5): segments
 * I-a … V, elites, horde, region guardian, fog wall, harbinger and boss.
 * Counts are active normal enemies before the region density (R1 = 1.0).
 * The guardian (`barrow_warden`) and the boss (`bone_king`) follow in G2;
 * until then their events carry no enemy ids and only steer the spawn rate.
 */

const { rootling, bogWisp, barrowSkeleton, hollowWoodsman, thornSpitter, antlerHound, fogWeaver, rotbarkColossus, wispMatron } =
  ENEMY_IDS;

const SIEGE_COMPOSITION = [
  { enemyId: rootling, weight: 35 },
  { enemyId: barrowSkeleton, weight: 12 },
  { enemyId: bogWisp, weight: 12 },
  { enemyId: hollowWoodsman, weight: 15 },
  { enemyId: thornSpitter, weight: 12 },
  { enemyId: antlerHound, weight: 10 },
  { enemyId: fogWeaver, weight: 4 },
] as const;

const SIEGE_CAPS = { charger: 12, brute: 18, support: 4 } as const;

const ONSLAUGHT_COMPOSITION = [
  { enemyId: rootling, weight: 55 },
  { enemyId: bogWisp, weight: 20 },
  { enemyId: thornSpitter, weight: 13 },
  { enemyId: antlerHound, weight: 12 },
] as const;

const SWARM_FLOOD_COMPOSITION = [
  { enemyId: rootling, weight: 40 },
  { enemyId: barrowSkeleton, weight: 15 },
  { enemyId: bogWisp, weight: 12 },
  { enemyId: hollowWoodsman, weight: 13 },
  { enemyId: thornSpitter, weight: 10 },
  { enemyId: antlerHound, weight: 10 },
] as const;

const segments: readonly WaveSegmentDef[] = [
  {
    id: 'lost_forest_i_a', startTime: 0, endTime: 40, aliveMinStart: 8, aliveMinEnd: 15, aliveMaxStart: 20, aliveMaxEnd: 25,
    spawnRate: 1, composition: [{ enemyId: rootling, weight: 100 }],
  },
  {
    id: 'lost_forest_i_b', startTime: 40, endTime: 90, aliveMinStart: 15, aliveMinEnd: 30, aliveMaxStart: 25, aliveMaxEnd: 45,
    spawnRate: 1.9, composition: [{ enemyId: rootling, weight: 70 }, { enemyId: bogWisp, weight: 30 }],
  },
  {
    id: 'lost_forest_ii_a', startTime: 90, endTime: 150, aliveMinStart: 35, aliveMinEnd: 45, aliveMaxStart: 50, aliveMaxEnd: 65,
    spawnRate: 2.6, composition: ONSLAUGHT_COMPOSITION, roleCaps: { ranged: 8, charger: 6 },
  },
  {
    id: 'lost_forest_ii_b', startTime: 150, endTime: 180, aliveMinStart: 45, aliveMinEnd: 50, aliveMaxStart: 65, aliveMaxEnd: 70,
    spawnRate: 2.6, composition: ONSLAUGHT_COMPOSITION, roleCaps: { ranged: 8, charger: 6 },
  },
  {
    id: 'lost_forest_iii_a', startTime: 180, endTime: 225, aliveMinStart: 55, aliveMinEnd: 75, aliveMaxStart: 75, aliveMaxEnd: 100,
    spawnRate: 3.2, composition: SWARM_FLOOD_COMPOSITION, roleCaps: { ranged: 12, charger: 8, brute: 10 },
  },
  {
    id: 'lost_forest_iii_b', startTime: 225, endTime: 270, aliveMinStart: 75, aliveMinEnd: 85, aliveMaxStart: 100, aliveMaxEnd: 110,
    spawnRate: 3.8, composition: [...SWARM_FLOOD_COMPOSITION, { enemyId: fogWeaver, weight: 4 }],
    roleCaps: { ranged: 12, charger: 8, brute: 10, support: 4 },
  },
  {
    id: 'lost_forest_iv_a', startTime: 300, endTime: 360, aliveMinStart: 85, aliveMinEnd: 100, aliveMaxStart: 110, aliveMaxEnd: 120,
    spawnRate: 4.6, composition: SIEGE_COMPOSITION, roleCaps: SIEGE_CAPS,
  },
  {
    id: 'lost_forest_iv_b', startTime: 360, endTime: 420, aliveMinStart: 100, aliveMinEnd: 110, aliveMaxStart: 120, aliveMaxEnd: 130,
    spawnRate: 5.2, composition: SIEGE_COMPOSITION, roleCaps: SIEGE_CAPS,
  },
  {
    id: 'lost_forest_v', startTime: 420, endTime: 495, aliveMinStart: 115, aliveMinEnd: 130, aliveMaxStart: 135, aliveMaxEnd: 150,
    spawnRate: 6.6,
    composition: [
      { enemyId: rootling, weight: 33 },
      { enemyId: barrowSkeleton, weight: 12 },
      { enemyId: bogWisp, weight: 10 },
      { enemyId: hollowWoodsman, weight: 17 },
      { enemyId: thornSpitter, weight: 14 },
      { enemyId: antlerHound, weight: 10 },
      { enemyId: fogWeaver, weight: 4 },
    ],
    roleCaps: SIEGE_CAPS,
  },
];

/** ENEMY 8.5 – spawn plan of Region 1 (shared schema). */
export const lostForestSpawnProfile: RegionSpawnProfileDef = {
  segments,
  events: [
    { id: 'lost_forest_elite_1', time: 150, type: 'elite', enemyIds: [rotbarkColossus], count: 1, spawnRateMult: 0.8 },
    { id: 'lost_forest_horde', time: 225, type: 'horde', enemyIds: [rootling, barrowSkeleton], count: 42, spawnRateMult: 0.5, duration: 10 },
    // G2 adds `barrow_warden`; until then the event only lowers the spawn rate (×0.3).
    { id: 'lost_forest_guardian', time: 270, type: 'miniboss', enemyIds: [], spawnRateMult: 0.3 },
    { id: 'lost_forest_elite_2', time: 345, type: 'elite', enemyIds: [wispMatron], count: 1, spawnRateMult: 0.8 },
    { id: 'lost_forest_fog_wall', time: 360, type: 'region_event', enemyIds: [], spawnRateMult: 1, duration: 40 },
    { id: 'lost_forest_elite_3', time: 420, type: 'elite_pair', enemyIds: [rotbarkColossus, wispMatron], count: 2, spawnRateMult: 0.7 },
    { id: 'lost_forest_harbinger', time: 495, type: 'harbinger', enemyIds: [], spawnRateMult: 0, duration: 15 },
    // G2 adds `bone_king`; the boss fight runs without normal spawns.
    { id: 'lost_forest_boss', time: 510, type: 'boss', enemyIds: [], spawnRateMult: 0 },
  ],
  bossTime: 510,
  midnightTime: 690,
};

const STANDARD_PATTERNS = [
  { pattern: 'edge_ring', weight: 70 },
  { pattern: 'cluster', weight: 20 },
  { pattern: 'flock', weight: 10 },
] as const;

const FLOOD_PATTERNS = [
  { pattern: 'edge_ring', weight: 60 },
  { pattern: 'cluster', weight: 20 },
  { pattern: 'flock', weight: 10 },
  { pattern: 'grave_burst', weight: 10 },
] as const;

const RANGED_SHARE = { ranged: 0.2 } as const;

/** ENEMY 8.2–8.5 – fields beyond the shared schema (see `./types`). */
export const lostForestWaveTuning: RegionWaveTuning = {
  directorInterval: 0.25,
  budgetCapSeconds: 2,
  refillFactor: 2,
  eliteUnrestSeconds: 60,
  segments: {
    lost_forest_i_a: { patterns: [{ pattern: 'edge_ring', weight: 100 }] },
    lost_forest_i_b: { patterns: [{ pattern: 'edge_ring', weight: 70 }, { pattern: 'flock', weight: 30 }] },
    lost_forest_ii_a: { patterns: STANDARD_PATTERNS },
    lost_forest_ii_b: { patterns: STANDARD_PATTERNS },
    lost_forest_iii_a: { patterns: FLOOD_PATTERNS },
    lost_forest_iii_b: { patterns: FLOOD_PATTERNS },
    lost_forest_iv_a: { patterns: FLOOD_PATTERNS, roleCapShares: RANGED_SHARE },
    lost_forest_iv_b: { patterns: FLOOD_PATTERNS, roleCapShares: RANGED_SHARE },
    lost_forest_v: {
      patterns: [
        { pattern: 'edge_ring', weight: 55 },
        { pattern: 'cluster', weight: 25 },
        { pattern: 'flock', weight: 10 },
        { pattern: 'grave_burst', weight: 10 },
      ],
      roleCapShares: RANGED_SHARE,
    },
  },
  events: {
    lost_forest_elite_1: { pattern: 'edge_ring', relief: { duration: 15, spawnRateMult: 0.6 } },
    lost_forest_horde: {
      pattern: 'encircle',
      relief: { duration: 15, spawnRateMult: 0.5 },
      horde: [
        { enemyId: rootling, count: 36 },
        { enemyId: barrowSkeleton, count: 6 },
      ],
    },
    lost_forest_guardian: { relief: { duration: 20, spawnRateMult: 0.6 }, rageAfter: 90 },
    lost_forest_elite_2: { pattern: 'edge_ring', relief: { duration: 15, spawnRateMult: 0.6 } },
    lost_forest_elite_3: { pattern: 'edge_ring', healthMultiplier: 0.8, relief: { duration: 15, spawnRateMult: 0.6 } },
  },
  fogWall: {
    telegraph: 3,
    startRadius: 1100,
    endRadius: 500,
    shrinkTime: 30,
    dissolveTime: 10,
    pushSpeed: 60,
    spawnInset: 60,
    playerSlow: 0.3,
  },
  patterns: {
    edgeRing: { marginMin: 80, marginMax: 300, forwardShare: 0.6, forwardSpread: 60 },
    cluster: { min: 4, max: 8, spread: 60 },
    graveBurst: { min: 2, max: 4, telegraph: 0.6, minDistance: 220, maxDistance: 480, spread: 50, maxConcurrent: 8 },
    encircle: { radius: 500, gapDegrees: 30, telegraph: 1 },
    attempts: 6,
  },
};
