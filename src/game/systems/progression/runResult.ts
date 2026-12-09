import type { ContentRef, SpecializationId } from '@/shared/content';
import type { RunBuildEntry, RunSummary } from '@/shared/state';
import { evolvedRefs, toRunBuildEntries } from './offerPayload';
import type { RunBuild } from './runBuild';

/*
 * Run result of the progression (PROGRESSION 2.9) as plain data. No save
 * state and no meta payout in M2 (12); lightshards are only counted.
 */

export interface ProgressionRunResult {
  readonly levelReached: number;
  readonly totalXp: number;
  readonly essenceCollected: number;
  readonly specializationId?: SpecializationId;
  readonly build: readonly RunBuildEntry[];
  readonly evolutions: readonly ContentRef[];
  readonly chestsOpened: number;
  readonly relicChestConversions: number;
  /** Fallback, skip and chest-overflow lightshards (paid out from M3 on). */
  readonly lightshardsCounted: number;
}

export type ProgressionRunStats = Omit<ProgressionRunResult, 'build' | 'evolutions' | 'specializationId'>;

export function createRunResult(build: RunBuild, stats: ProgressionRunStats): ProgressionRunResult {
  return {
    ...stats,
    ...(build.specializationId === undefined ? {} : { specializationId: build.specializationId }),
    build: toRunBuildEntries(build),
    evolutions: evolvedRefs(build),
  };
}

/** Fields of `RunSummary` filled by the progression (merge into `createRunSummary`). */
export function toRunSummaryFields(result: ProgressionRunResult): Pick<RunSummary, 'levelReached' | 'build'> &
  Partial<Pick<RunSummary, 'specializationId'>> {
  return {
    levelReached: result.levelReached,
    build: result.build,
    ...(result.specializationId === undefined ? {} : { specializationId: result.specializationId }),
  };
}

/** Result statistics of the progression for `RunSummary` (TA 17.8, C3). */
export function toRunSummaryStats(
  result: ProgressionRunResult,
): Pick<RunSummary, 'evolutions' | 'essenceCollected' | 'totalXp' | 'chestsOpened'> {
  return {
    evolutions: result.evolutions,
    essenceCollected: result.essenceCollected,
    totalXp: result.totalXp,
    chestsOpened: result.chestsOpened,
  };
}
