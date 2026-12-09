import { describe, expect, it } from 'vitest';
import { PATH_RESOURCE, type ClassId } from '@/shared/canon';
import type { LevelUpOffer, PauseReason, SpecializationOffer } from '@/shared/events';
import type { RunState } from '@/shared/state';
import { ChoiceFlow, type ChoiceFlowPort } from '@/game/core/choiceFlow';
import { createFullRunSummary, RunReporter } from '@/game/core/runReporter';
import type { RunSystems } from '@/game/core/runSystems';
import { createRunState } from '@/game/systems/runLifecycle';
import { content, createHarness, stepUntil } from './runHarness';

class FakeChoicePort implements ChoiceFlowPort {
  readonly pauses: PauseReason[] = [];
  readonly offers: LevelUpOffer[] = [];
  readonly specializations: SpecializationOffer[] = [];
  resumed = 0;
  paused = false;
  private readonly systems: RunSystems;
  constructor(systems: RunSystems) {
    this.systems = systems;
  }
  pause(reason: PauseReason): void {
    this.paused = true;
    this.pauses.push(reason);
  }
  resume(): void {
    this.paused = false;
    this.resumed += 1;
  }
  emitLevelUp(offer: LevelUpOffer): void {
    this.offers.push(offer);
  }
  emitSpecialization(offer: SpecializationOffer): void {
    this.specializations.push(offer);
  }
  applyReward: ChoiceFlowPort['applyReward'] = (reward) => {
    this.systems.rewards.apply(reward);
  };
  warn(): void {}
}

function runStateOf(systems: RunSystems): RunState {
  return createRunState(systems.setup, systems.defense.maxHealth);
}

/** The three playable M2 classes (one per path). */
const M2_CLASSES: readonly ClassId[] = ['warrior', 'elementalist', 'magic_swordsman'];

describe('RunSystems (C3 integration, no Phaser)', () => {
  it.each(M2_CLASSES)('%s: enemies come and die, essence is collected, a level-up is offered', (classId) => {
    const { systems } = createHarness(classId);
    expect(systems.combat.slots[0]?.def?.id).toBe(systems.classDef.startWeaponId);
    expect(systems.magic.classAbility.def?.id).toBe(systems.classDef.classAbilityId);
    expect(systems.magic.ultimate.def?.id).toBe(systems.classDef.ultimateId);
    expect(systems.hudExtras.pathResourceId).toBe(PATH_RESOURCE[systems.path]);

    let maxAlive = 0;
    stepUntil(
      systems,
      () => {
        maxAlive = Math.max(maxAlive, systems.enemies.aliveCount);
        return systems.progression.currentChoice() !== undefined;
      },
      90,
    );
    expect(maxAlive).toBeGreaterThan(0);
    expect(systems.counters.kills).toBeGreaterThan(0);
    expect(systems.progression.createRunResult().essenceCollected).toBeGreaterThan(0);
    expect(systems.progression.currentChoice()?.type).toBe('upgrade');
    expect(systems.ledger.toSources().length).toBeGreaterThan(0);
    expect(systems.outcome).toBeNull();
  });

  it('class ability and ultimate requests reach the magic system', () => {
    const { systems } = createHarness('warrior');
    systems.resources.add('spark', 100);
    systems.resources.add('resolve', 100);
    systems.requestClassAbility();
    systems.requestUltimate();
    systems.step(1 / 30);
    const used = systems.magic.classAbility.cooldownLeft > 0 || systems.magic.classAbilityBuffered;
    expect(used).toBe(true);
  });

  it('level-up flow: pause with level_up, offer, answer, apply, resume', () => {
    const { systems } = createHarness('elementalist');
    const port = new FakeChoicePort(systems);
    const flow = new ChoiceFlow(systems.progression, port);
    stepUntil(systems, () => systems.progression.currentChoice() !== undefined, 90);
    systems.loadoutDirty = false;
    expect(flow.update()).toBe(true);
    expect(port.pauses).toEqual(['level_up']);
    expect(port.offers).toHaveLength(1);
    expect(flow.isOpen).toBe(true);
    // A second update while the dialog is open sends nothing new.
    expect(flow.update()).toBe(false);
    expect(port.offers).toHaveLength(1);

    const offer = port.offers[0];
    if (offer === undefined) {
      throw new Error('no offer');
    }
    // Answer every queued offer with its first option until the run resumes.
    for (let guard = 0; guard < 20 && flow.isOpen; guard += 1) {
      const open = flow.openChoice;
      if (open?.type === 'upgrade') {
        flow.answer({ offerId: open.payload.offerId, choice: { action: 'pick', optionIndex: 0 } });
      } else if (open?.type === 'specialization') {
        const [specializationId] = open.offer.options;
        if (specializationId !== undefined) {
          flow.answer({ offerId: open.offer.offerId, specializationId });
        }
      }
    }
    expect(flow.isOpen).toBe(false);
    expect(port.resumed).toBe(1);
    expect(systems.loadoutDirty).toBe(true);
  });

  it('a rejected answer re-sends the open offer and keeps the run paused', () => {
    const { systems } = createHarness('warrior');
    const port = new FakeChoicePort(systems);
    const flow = new ChoiceFlow(systems.progression, port);
    stepUntil(systems, () => systems.progression.currentChoice() !== undefined, 90);
    flow.update();
    flow.answer({ offerId: -1, choice: { action: 'pick', optionIndex: 0 } });
    expect(port.offers).toHaveLength(2);
    expect(port.resumed).toBe(0);
    expect(flow.isOpen).toBe(true);
  });

  it('elite chest: pause reason chest', () => {
    const { systems } = createHarness('magic_swordsman', { director: false });
    const port = new FakeChoicePort(systems);
    const flow = new ChoiceFlow(systems.progression, port);
    const chest = systems.progression.openEliteChest();
    expect(chest.type).not.toBe('overflow');
    flow.update();
    expect(port.pauses).toEqual(['chest']);
  });

  it('stress mode auto-picks offers, keeps N enemies and the player alive', () => {
    const { systems } = createHarness('warrior', { stressEnemyCount: 40 });
    const port = new FakeChoicePort(systems);
    const flow = new ChoiceFlow(systems.progression, port, true);
    for (let frame = 0; frame < 30 * 30; frame += 1) {
      systems.step(1 / 30);
      flow.update();
    }
    expect(systems.enemies.pool.usedCount).toBeGreaterThanOrEqual(30);
    expect(port.pauses).toEqual([]);
    expect(systems.outcome).toBeNull();
    expect(systems.defense.health).toBeGreaterThan(0);
  });

  it('defeat: the run ends with killedBy and a full summary', () => {
    const { systems } = createHarness('warrior');
    systems.defense.health = 1;
    stepUntil(systems, () => systems.outcome !== null, 120);
    expect(systems.outcome).toBe('defeat');
    const summary = createFullRunSummary(systems, runStateOf(systems), 'defeat');
    expect(summary.outcome).toBe('defeat');
    expect(summary.killedBy).toMatch(/^enemy:/);
    expect(summary.damageTaken).toBeGreaterThan(0);
    expect(summary.build?.length).toBeGreaterThan(0);
    expect(summary).toMatchObject({ eliteKills: 0, chestsOpened: 0, bossesDefeated: [] });
    expect(summary.elapsedSeconds).toBe(Math.floor(systems.now));
    // Stepping after the end does nothing.
    const time = systems.now;
    systems.step(1);
    expect(systems.now).toBe(time);
  });

  it('interim victory at the end of the timeline (TODO G2), no killedBy', () => {
    const { systems } = createHarness('elementalist', { director: false });
    stepUntil(systems, () => systems.outcome !== null, 700, 0.25);
    expect(systems.outcome).toBe('victory');
    expect(systems.now).toBeGreaterThanOrEqual(600);
    const summary = createFullRunSummary(systems, runStateOf(systems), 'victory');
    expect(summary.killedBy).toBeUndefined();
    expect(summary.elapsedSeconds).toBeGreaterThanOrEqual(600);
  });

  it('is deterministic for the same seed', () => {
    const a = createHarness('magic_swordsman', {}, 99).systems;
    const b = createHarness('magic_swordsman', {}, 99).systems;
    for (let frame = 0; frame < 30 * 20; frame += 1) {
      a.step(1 / 30);
      b.step(1 / 30);
    }
    expect(a.counters.kills).toBe(b.counters.kills);
    expect(a.defense.health).toBe(b.defense.health);
    expect(a.ledger.toSources()).toEqual(b.ledger.toSources());
  });

  it('RunReporter sends all HUD channels at the start and only changes afterwards', () => {
    const { systems } = createHarness('elementalist');
    const events: string[] = [];
    const payloads = new Map<string, unknown>();
    const reporter = new RunReporter(
      {
        emit: (name: string, payload?: unknown) => {
          events.push(name);
          payloads.set(name, payload);
        },
      } as never,
      systems,
      content(),
    );
    reporter.setDash({ charges: 2, rechargeRemaining: 0 } as never, { charges: 2, cooldownSeconds: 2 } as never);
    const state = runStateOf(systems);
    reporter.reset();
    reporter.report(0, state, 1);
    expect(events).toEqual(['hudUpdated', 'actionsUpdated', 'loadoutUpdated', 'playerStatesUpdated']);
    expect(payloads.get('hudUpdated')).toMatchObject({ pathResourceId: 'mana', level: 1 });
    events.length = 0;
    reporter.report(0.01, state, 1);
    expect(events).toEqual([]);
  });
});
