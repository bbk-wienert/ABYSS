import type { ContentRegistry } from '@/shared/content';
import type { EventEmitter, GameToUiEvents } from '@/shared/events';
import type { RunOutcome, RunState, RunSummary } from '@/shared/state';
import type { DashConfig, DashState } from '../systems/dash';
import { ActionBarTracker, LoadoutBuilder, type ActionBarSource, type FixedSkillView } from '../systems/hudChannels';
import { HudReporter } from '../systems/hudReporter';
import { toRunSummaryFields, toRunSummaryStats } from '../systems/progression';
import { createRunSummary } from '../systems/runLifecycle';
import type { RunSystems } from './runSystems';

export type RunEventSink = EventEmitter<GameToUiEvents>;

/**
 * The run's view for the UI (TA 17.8): `hudUpdated` (≤ 10 Hz, rounded
 * changes), `actionsUpdated`, `loadoutUpdated` and `playerStatesUpdated` on
 * change, and the `RunSummary` at the end. Reads the run systems once per
 * frame; snapshots are allocated only when something changed.
 */
export class RunReporter implements ActionBarSource {
  private readonly hud = new HudReporter();
  private readonly actions = new ActionBarTracker();
  private readonly loadout: LoadoutBuilder;
  private dash: DashState | null = null;
  private dashConfig: DashConfig | null = null;
  private readonly systems: RunSystems;

  private readonly bus: RunEventSink;

  constructor(bus: RunEventSink, systems: RunSystems, content: ContentRegistry) {
    this.bus = bus;
    this.systems = systems;
    this.loadout = new LoadoutBuilder(systems.offerPool, content.all('relic'));
  }

  /** The dash lives in the scene (player avatar); the action bar reads it. */
  setDash(state: DashState, config: DashConfig): void {
    this.dash = state;
    this.dashConfig = config;
  }

  /** Forces all channels on the next `report` (run start). */
  reset(): void {
    this.hud.reset();
    this.actions.reset();
    this.systems.loadoutDirty = true;
  }

  /** Once per frame after the systems stepped. `dt` in game seconds. */
  report(dt: number, runState: RunState, timeScale: number): void {
    const systems = this.systems;
    syncRunState(systems, runState);
    const bus = this.bus;
    const hud = this.hud.update(dt, runState, systems.progression.xpToNextLevel, systems.hudExtras);
    if (hud !== null) {
      bus.emit('hudUpdated', hud);
    }
    const actions = this.actions.update(this, timeScale);
    if (actions !== null) {
      bus.emit('actionsUpdated', actions);
    }
    if (systems.loadoutDirty) {
      systems.loadoutDirty = false;
      bus.emit('loadoutUpdated', this.loadout.build(systems.progression.build));
    }
    const states = systems.playerStates.take();
    if (states !== null) {
      bus.emit('playerStatesUpdated', states);
    }
  }

  // ------------------------------------------------------ ActionBarSource

  dashCharges(): number {
    return this.dash?.charges ?? 0;
  }
  dashMaxCharges(): number {
    return this.dashConfig?.charges ?? 0;
  }
  dashRechargeRemaining(): number {
    return this.dash?.rechargeRemaining ?? 0;
  }
  dashCooldown(): number {
    return this.dashConfig?.cooldownSeconds ?? 0;
  }
  classAbility(): FixedSkillView {
    return this.systems.magic.classAbility;
  }
  ultimate(): FixedSkillView {
    return this.systems.magic.ultimate;
  }
}

/** Copies the values the HUD and the summary read into the RunState. */
export function syncRunState(systems: RunSystems, runState: RunState): void {
  runState.elapsedSeconds = systems.now;
  runState.health = systems.defense.health;
  runState.maxHealth = systems.defense.maxHealth;
  runState.level = systems.progression.level;
  runState.xp = systems.progression.xp;
  runState.kills = systems.counters.kills;
}

/** Complete `RunSummary` (TA 17.8) from the run systems. */
export function createFullRunSummary(systems: RunSystems, runState: RunState, outcome: RunOutcome): RunSummary {
  syncRunState(systems, runState);
  const result = systems.progression.createRunResult();
  const counters = systems.counters;
  const killedBy = outcome === 'defeat' ? counters.killedBy : null;
  return createRunSummary(runState, outcome, {
    ...toRunSummaryFields(result),
    ...toRunSummaryStats(result),
    eliteKills: counters.eliteKills,
    // TODO(G2): bosses defeated once the boss fight exists.
    bossesDefeated: [],
    // Pickups plus fallback, skip and chest-overflow lightshards (counted once in RunCounters).
    lightshardsEarned: counters.lightshards,
    damageTaken: Math.floor(counters.damageTaken),
    damageBySource: systems.ledger.toSources(),
    ...(killedBy === null ? {} : { killedBy }),
  });
}
