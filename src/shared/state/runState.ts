import type { ClassId } from '../canon/classes';
import type { BossId, RegionId } from '../canon/world';
import type { ContentRef } from '../content/contentBundle';
import type { SpecializationId } from '../content/ids';

/** Everything Phaser needs to start a run. Sent with the `startRun` command. */
export interface RunSetup {
  readonly classId: ClassId;
  readonly regionId: RegionId;
  /** Seed for the run's Rng (see shared/utils/rng). */
  readonly seed: number;
}

export type RunOutcome = 'victory' | 'defeat' | 'abandoned';

/**
 * In-run state. Owned and mutated only by the Phaser layer (hot path, therefore
 * mutable). React never sees this object, only snapshots (HudSnapshot, RunSummary).
 * Discarded at the end of the run. Specialists extend it via the architect.
 */
export interface RunState {
  readonly setup: RunSetup;
  elapsedSeconds: number;
  level: number;
  xp: number;
  health: number;
  maxHealth: number;
  kills: number;
  isPaused: boolean;
}

/** Immutable result of a run, sent with `runEnded`. */
export interface RunSummary {
  readonly setup: RunSetup;
  readonly outcome: RunOutcome;
  readonly elapsedSeconds: number;
  readonly levelReached: number;
  readonly kills: number;
  // M2 (optional until the run systems fill them)
  readonly bossesDefeated?: readonly BossId[];
  readonly specializationId?: SpecializationId;
  /** Final build: weapons, abilities, passives, relics with their level. */
  readonly build?: readonly RunBuildEntry[];
  readonly lightshardsEarned?: number;
}

export interface RunBuildEntry {
  readonly ref: ContentRef;
  readonly level: number;
}
