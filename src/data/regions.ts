import type { RegionDef } from '@/shared/content';
import { LOST_FOREST_ENEMY_IDS } from './enemies';
import { lostForestSpawnProfile } from './waves/lostForest';

/**
 * M1: only the first region (canon 8.16) as placeholder play field.
 * Map size follows ART_DIRECTION.md (map 6000 u); multipliers are neutral.
 * M2 (A3): beat and obstacle map; values taken over from the former code
 * constants (`obstacleLayoutConstants`, `PROP_WEIGHTS` in regionMap.ts).
 */
export const regions = [
  {
    id: 'lost_forest',
    order: 1,
    nameKey: 'region.lost_forest.name',
    descriptionKey: 'region.lost_forest.description',
    bossId: 'bone_king',
    worldWidth: 6000,
    worldHeight: 6000,
    healthMultiplier: 1,
    damageMultiplier: 1,
    densityMultiplier: 1,
    // G1: the 7 enemies and 2 elites of ENEMY 5.1; the first one is also the `?stress=` enemy.
    enemyIds: LOST_FOREST_ENEMY_IDS,
    mechanicId: 'fog_bank',
    eventId: 'fog_wall',
    // Music beat only (no beat-synced enemies here): `music_lost_forest`
    // follows `regionBeat` (AUDIO 3.3.1: 70 BPM, 4/4).
    beat: { bpm: 70, beatsPerBar: 4 },
    map: {
      obstacles: {
        // About 10 obstacles in the visible 1920 × 1080 u; layout from the run seed.
        densityPerMillionU2: 5,
        minSize: 72,
        maxSize: 192,
        startClearRadius: 360,
        minGap: 96,
        maxAttempts: 12,
        // Two art pixels.
        positionStep: 6,
        kinds: [
          { prop: 'twisted_tree', weight: 4 },
          { prop: 'dead_trunk', weight: 3 },
          { prop: 'root_grave', weight: 2 },
          { prop: 'hunting_shrine', weight: 1 },
          { prop: 'palisade', weight: 1 },
          { prop: 'hunting_lantern', weight: 1 },
        ],
      },
    },
    spawnProfile: lostForestSpawnProfile,
  },
] as const satisfies readonly RegionDef[];
