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

/**
 * Immutable result of a run, sent with `runEnded` (UI 8.17 result screen,
 * PROGRESSION 2.9). M2 fields are optional until the run systems fill them
 * (C3: `createRunSummary` merges the combat stats and `toRunSummaryFields`).
 */
export interface RunSummary {
  readonly setup: RunSetup;
  readonly outcome: RunOutcome;
  readonly elapsedSeconds: number;
  readonly levelReached: number;
  /** All kills incl. elites and bosses. */
  readonly kills: number;
  // M2 (optional until the run systems fill them)
  /** Share of `kills` that were elites (result „Kills 1.482 (Elites 2)“). */
  readonly eliteKills?: number;
  readonly bossesDefeated?: readonly BossId[];
  readonly specializationId?: SpecializationId;
  /** Final build: weapons, abilities, passives, relics with their level. */
  readonly build?: readonly RunBuildEntry[];
  /** Items gained by evolution in this run (progression `evolutions`). */
  readonly evolutions?: readonly ContentRef[];
  /** All lightshards gained in the run (pickups and fallback/skip/overflow); paid out from M3 on. */
  readonly lightshardsEarned?: number;
  /** Essence picked up (progression `essenceCollected`). */
  readonly essenceCollected?: number;
  readonly totalXp?: number;
  readonly chestsOpened?: number;
  /** Damage the player took after armour and barriers (result „erlittener Schaden“). */
  readonly damageTaken?: number;
  /** `defeat` only: what dealt the killing blow (`enemy:<id>` or `boss:<id>`). */
  readonly killedBy?: ContentRef;
  /**
   * Damage dealt per source (weapon, ability, evolution, relic effect), sorted
   * descending; the UI shows the top 6 with their share of the sum.
   */
  readonly damageBySource?: readonly RunDamageSource[];
}

export interface RunBuildEntry {
  readonly ref: ContentRef;
  readonly level: number;
}

export interface RunDamageSource {
  readonly ref: ContentRef;
  /** Rounded down. */
  readonly damage: number;
}
