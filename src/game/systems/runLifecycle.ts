import type { RunOutcome, RunSetup, RunState, RunSummary } from '@/shared/state';

/** Fresh state at the start of a run. */
export function createRunState(setup: RunSetup, maxHealth: number): RunState {
  return {
    setup,
    elapsedSeconds: 0,
    level: 1,
    xp: 0,
    health: maxHealth,
    maxHealth,
    kills: 0,
    isPaused: false,
  };
}

/** M2 result fields gathered by the run systems (TA 17.8). */
export type RunSummaryExtras = Partial<Omit<RunSummary, 'setup' | 'outcome' | 'elapsedSeconds' | 'kills'>>;

/**
 * Immutable result for the `runEnded` event. Seconds are rounded down.
 * `extras` (progression result, combat statistics) override `levelReached`.
 */
export function createRunSummary(state: RunState, outcome: RunOutcome, extras?: RunSummaryExtras): RunSummary {
  return {
    setup: state.setup,
    outcome,
    elapsedSeconds: Math.floor(state.elapsedSeconds),
    levelReached: state.level,
    kills: state.kills,
    ...extras,
  };
}
