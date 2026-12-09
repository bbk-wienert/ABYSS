import type { RegionSpawnProfileDef } from '@/shared/content';
import type { RegionId } from '@/shared/canon';
import { lostForestSpawnProfile, lostForestWaveTuning } from './lostForest';
import type { RegionWaveTuning } from './types';

export * from './types';
export { lostForestSpawnProfile, lostForestWaveTuning } from './lostForest';

/**
 * Spawn plans per region (ENEMY_BOSS_DESIGN.md 8; owner: enemy-boss-designer).
 * One file per region (e.g. `lostForest.ts`); regions.ts references them as
 * `RegionDef.spawnProfile`, so validateContent checks them with the region.
 */
export const spawnProfiles: Readonly<Partial<Record<RegionId, RegionSpawnProfileDef>>> = {
  lost_forest: lostForestSpawnProfile,
};

/** Wave fields beyond the shared schema, per region (wish to the software-architect). */
export const waveTunings: Readonly<Partial<Record<RegionId, RegionWaveTuning>>> = {
  lost_forest: lostForestWaveTuning,
};
