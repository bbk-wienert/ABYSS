import type { RegionDef } from '@/shared/content';
import { PLACEHOLDER_ENEMY_ID } from './enemies';

/**
 * M1: only the first region (canon 8.16) as placeholder play field.
 * Map size follows ART_DIRECTION.md (map 6000 u); multipliers are neutral.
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
    enemyIds: [PLACEHOLDER_ENEMY_ID],
    mechanicId: 'fog_bank',
    eventId: 'fog_wall',
  },
] as const satisfies readonly RegionDef[];
