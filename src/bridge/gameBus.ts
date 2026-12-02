import {
  createEventBus,
  type EventEmitter,
  type GameEventBus,
  type GameEventMap,
  type UiSideBus,
  type UiToGameEvents,
} from '@/shared/events';

/**
 * The one event bus between React and Phaser (module singleton of the bridge).
 * Handler errors are re-thrown asynchronously by the bus and reach the global
 * error handlers (src/app/globalErrorHandlers.ts).
 *
 * Not exported from the bridge index: the UI uses the hooks, the game gets the
 * bus through `CreateGameOptions.bus`.
 */
export const gameBus: GameEventBus = createEventBus<GameEventMap>();

/** React-side view of the bus: listen to notifications, emit commands. */
export const uiBus: UiSideBus = gameBus;

/**
 * Command emitter handed out by `useGameCommands`. A separate object, so callers
 * cannot reach `on`/`clear` of the bus through it.
 */
export const gameCommands: EventEmitter<UiToGameEvents> = { emit: gameBus.emit };
