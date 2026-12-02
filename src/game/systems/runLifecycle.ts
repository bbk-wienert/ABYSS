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

/** Immutable result for the `runEnded` event. Seconds are rounded down. */
export function createRunSummary(state: RunState, outcome: RunOutcome): RunSummary {
  return {
    setup: state.setup,
    outcome,
    elapsedSeconds: Math.floor(state.elapsedSeconds),
    levelReached: state.level,
    kills: state.kills,
  };
}
