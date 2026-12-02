import { STARTER_CLASS_IDS, type ClassId } from '../canon/classes';
import { REGION_IDS, type BossId, type RegionId } from '../canon/world';

/**
 * Persistent progression (saved). Owned by the React/app layer; Phaser only
 * receives what a run needs via RunSetup. M1 skeleton – the progression
 * specialist extends it in later milestones (with a save migration).
 */
export interface MetaState {
  readonly lightshards: number;
  readonly sparkCores: number;
  /** Bosses defeated at least once; crowns are derived from this list. */
  readonly defeatedBossIds: readonly BossId[];
  readonly unlockedClassIds: readonly ClassId[];
  readonly unlockedRegionIds: readonly RegionId[];
  readonly isCorruptionUnlocked: boolean;
  readonly stats: MetaStats;
}

export interface MetaStats {
  readonly runsStarted: number;
  readonly runsFinished: number;
}

export function createInitialMetaState(): MetaState {
  return {
    lightshards: 0,
    sparkCores: 0,
    defeatedBossIds: [],
    unlockedClassIds: [...STARTER_CLASS_IDS],
    unlockedRegionIds: [REGION_IDS[0]],
    isCorruptionUnlocked: false,
    stats: { runsStarted: 0, runsFinished: 0 },
  };
}
