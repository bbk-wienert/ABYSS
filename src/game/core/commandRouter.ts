import type {
  GameSideBus,
  LevelUpChosenPayload,
  PauseReason,
  SpecializationChosenPayload,
  Unsubscribe,
} from '@/shared/events';
import type { RunSetup, Settings } from '@/shared/state';
import type { RunPhase } from './gameContext';

/**
 * What the router needs from the Phaser side. Implemented in
 * runController.ts; replaced by a fake in tests (no Phaser in tests).
 */
export interface RunController {
  getPhase(): RunPhase;
  /** True once assets are loaded (`gameReady` was sent). */
  isReady(): boolean;
  startRun(setup: RunSetup): void;
  pauseRun(reason: PauseReason): void;
  resumeRun(): void;
  abandonRun(): void;
  applySettings(settings: Settings): void;
  /**
   * False while the pause belongs to the game itself: an open level-up,
   * chest or specialization dialog (the game resumes after the answer) or a
   * lost WebGL context (TA 11.2).
   */
  canResume(): boolean;
  /** A level-up or chest dialog is waiting for `levelUpChosen`. */
  hasOpenOffer(): boolean;
  /** A specialization dialog is waiting for `specializationChosen`. */
  hasOpenSpecialization(): boolean;
  chooseLevelUp(answer: LevelUpChosenPayload): void;
  chooseSpecialization(answer: SpecializationChosenPayload): void;
}

export type WarnFn = (message: string) => void;

/**
 * Subscribes to all React → Phaser commands (docs/TECHNICAL_ARCHITECTURE.md 9.3)
 * and forwards valid ones to the controller. Commands in the wrong state are
 * ignored with a warning (8.2) – no error, no event.
 * Returns a function that removes every handler the router registered.
 */
export function startCommandRouter(
  bus: GameSideBus,
  controller: RunController,
  warn: WarnFn,
): Unsubscribe {
  function ignore(command: string): void {
    warn(`[game] Ignored command "${command}" in phase "${controller.getPhase()}"`);
  }

  const unsubscribers: Unsubscribe[] = [
    bus.on('startRun', (setup) => {
      if (!controller.isReady() || controller.getPhase() !== 'idle') {
        ignore('startRun');
        return;
      }
      controller.startRun(setup);
    }),
    bus.on('pauseGame', ({ reason }) => {
      if (controller.getPhase() !== 'running') {
        ignore('pauseGame');
        return;
      }
      controller.pauseRun(reason);
    }),
    bus.on('resumeGame', () => {
      if (controller.getPhase() !== 'paused' || !controller.canResume()) {
        ignore('resumeGame');
        return;
      }
      controller.resumeRun();
    }),
    bus.on('levelUpChosen', (answer) => {
      if (controller.getPhase() !== 'paused' || !controller.hasOpenOffer()) {
        ignore('levelUpChosen');
        return;
      }
      controller.chooseLevelUp(answer);
    }),
    bus.on('specializationChosen', (answer) => {
      if (controller.getPhase() !== 'paused' || !controller.hasOpenSpecialization()) {
        ignore('specializationChosen');
        return;
      }
      controller.chooseSpecialization(answer);
    }),
    bus.on('abandonRun', () => {
      if (controller.getPhase() === 'idle') {
        ignore('abandonRun');
        return;
      }
      controller.abandonRun();
    }),
    bus.on('settingsChanged', (settings) => {
      controller.applySettings(settings);
    }),
  ];

  let isStopped = false;
  return () => {
    if (isStopped) {
      return;
    }
    isStopped = true;
    for (const unsubscribe of unsubscribers) {
      unsubscribe();
    }
  };
}
