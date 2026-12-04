import type { RegionSpawnProfileDef } from '@/shared/content';
import type { RegionId } from '@/shared/canon';

/**
 * Spawn plans per region (ENEMY_BOSS_DESIGN.md 8; owner: enemy-boss-designer).
 * One file per region (e.g. `lostForest.ts`); regions.ts references them as
 * `RegionDef.spawnProfile`, so validateContent checks them with the region.
 */
export const spawnProfiles: Readonly<Partial<Record<RegionId, RegionSpawnProfileDef>>> = {};
