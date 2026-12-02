import type { GameSideBus, PauseReason, Unsubscribe } from '@/shared/events';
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
      if (controller.getPhase() !== 'paused') {
        ignore('resumeGame');
        return;
      }
      controller.resumeRun();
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
