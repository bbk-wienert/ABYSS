import { describe, expect, it, vi } from 'vitest';
import { startCommandRouter, type RunController } from '@/game/core/commandRouter';
import type { RunPhase } from '@/game/core/gameContext';
import { createEventBus, type GameEventMap } from '@/shared/events';
import { DEFAULT_SETTINGS, type RunSetup } from '@/shared/state';

const SETUP: RunSetup = { classId: 'warrior', regionId: 'lost_forest', seed: 1 };

function createFakeController(phase: RunPhase, isReady = true) {
  const state = { phase, isReady, canResume: true, offer: false, specialization: false };
  const controller = {
    getPhase: () => state.phase,
    isReady: () => state.isReady,
    startRun: vi.fn<RunController['startRun']>(() => {
      state.phase = 'running';
    }),
    pauseRun: vi.fn<RunController['pauseRun']>(() => {
      state.phase = 'paused';
    }),
    resumeRun: vi.fn<RunController['resumeRun']>(() => {
      state.phase = 'running';
    }),
    abandonRun: vi.fn<RunController['abandonRun']>(() => {
      state.phase = 'idle';
    }),
    applySettings: vi.fn<RunController['applySettings']>(),
    canResume: () => state.canResume,
    hasOpenOffer: () => state.offer,
    hasOpenSpecialization: () => state.specialization,
    chooseLevelUp: vi.fn<RunController['chooseLevelUp']>(),
    chooseSpecialization: vi.fn<RunController['chooseSpecialization']>(),
  } satisfies RunController;
  return { controller, state };
}

function setup(phase: RunPhase, isReady = true) {
  const bus = createEventBus<GameEventMap>();
  const { controller, state } = createFakeController(phase, isReady);
  const warn = vi.fn<(message: string) => void>();
  const stop = startCommandRouter(bus, controller, warn);
  return { bus, controller, state, warn, stop };
}

describe('startCommandRouter', () => {
  it('starts a run when idle and ready', () => {
    const { bus, controller, warn } = setup('idle');
    bus.emit('startRun', SETUP);
    expect(controller.startRun).toHaveBeenCalledWith(SETUP);
    expect(warn).not.toHaveBeenCalled();
  });

  it('ignores startRun before gameReady', () => {
    const { bus, controller, warn } = setup('idle', false);
    bus.emit('startRun', SETUP);
    expect(controller.startRun).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('ignores startRun while a run is active', () => {
    const { bus, controller, warn } = setup('running');
    bus.emit('startRun', SETUP);
    expect(controller.startRun).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('pauses only a running run', () => {
    const running = setup('running');
    running.bus.emit('pauseGame', { reason: 'menu' });
    expect(running.controller.pauseRun).toHaveBeenCalledWith('menu');

    const idle = setup('idle');
    idle.bus.emit('pauseGame', { reason: 'menu' });
    expect(idle.controller.pauseRun).not.toHaveBeenCalled();
    expect(idle.warn).toHaveBeenCalledTimes(1);
  });

  it('resumes only a paused run', () => {
    const paused = setup('paused');
    paused.bus.emit('resumeGame');
    expect(paused.controller.resumeRun).toHaveBeenCalledTimes(1);

    const running = setup('running');
    running.bus.emit('resumeGame');
    expect(running.controller.resumeRun).not.toHaveBeenCalled();
    expect(running.warn).toHaveBeenCalledTimes(1);
  });

  it('abandons running or paused runs, but not when idle', () => {
    for (const phase of ['running', 'paused'] as const) {
      const active = setup(phase);
      active.bus.emit('abandonRun');
      expect(active.controller.abandonRun).toHaveBeenCalledTimes(1);
    }
    const idle = setup('idle');
    idle.bus.emit('abandonRun');
    expect(idle.controller.abandonRun).not.toHaveBeenCalled();
    expect(idle.warn).toHaveBeenCalledTimes(1);
  });

  it('applies settings in every phase', () => {
    for (const phase of ['idle', 'running', 'paused'] as const) {
      const routed = setup(phase);
      routed.bus.emit('settingsChanged', DEFAULT_SETTINGS);
      expect(routed.controller.applySettings).toHaveBeenCalledWith(DEFAULT_SETTINGS);
    }
  });

  it('runs a full start → pause → resume → abandon cycle', () => {
    const { bus, state, warn } = setup('idle');
    bus.emit('startRun', SETUP);
    bus.emit('pauseGame', { reason: 'focus_lost' });
    expect(state.phase).toBe('paused');
    bus.emit('resumeGame');
    expect(state.phase).toBe('running');
    bus.emit('abandonRun');
    expect(state.phase).toBe('idle');
    expect(warn).not.toHaveBeenCalled();
  });

  it('ignores resumeGame while the game owns the pause (open offer, lost context)', () => {
    const { bus, controller, state, warn } = setup('paused');
    state.canResume = false;
    bus.emit('resumeGame');
    expect(controller.resumeRun).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('forwards level-up and specialization answers only to an open dialog', () => {
    const { bus, controller, state, warn } = setup('paused');
    const answer = { offerId: 3, choice: { action: 'pick', optionIndex: 1 } } as const;
    bus.emit('levelUpChosen', answer);
    expect(controller.chooseLevelUp).not.toHaveBeenCalled();
    state.offer = true;
    bus.emit('levelUpChosen', answer);
    expect(controller.chooseLevelUp).toHaveBeenCalledWith(answer);

    const special = { offerId: 4, specializationId: 'warlord' } as const;
    bus.emit('specializationChosen', special as never);
    expect(controller.chooseSpecialization).not.toHaveBeenCalled();
    state.specialization = true;
    bus.emit('specializationChosen', special as never);
    expect(controller.chooseSpecialization).toHaveBeenCalledWith(special);
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it('ignores answers while the run is running', () => {
    const { bus, controller, state } = setup('running');
    state.offer = true;
    bus.emit('levelUpChosen', { offerId: 1, choice: { action: 'skip' } });
    expect(controller.chooseLevelUp).not.toHaveBeenCalled();
  });

  it('removes every handler on stop and is idempotent', () => {
    const { bus, controller, stop } = setup('idle');
    expect(bus.listenerCount()).toBe(7);
    stop();
    stop();
    expect(bus.listenerCount()).toBe(0);
    bus.emit('startRun', SETUP);
    expect(controller.startRun).not.toHaveBeenCalled();
  });
});
