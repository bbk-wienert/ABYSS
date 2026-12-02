import type { EventEmitter, UiToGameEvents } from '@/shared/events';
import { gameCommands } from './gameBus';

export type GameCommands = EventEmitter<UiToGameEvents>;

/** Stable reference for sending React → Phaser commands (same object on every render). */
export function useGameCommands(): GameCommands {
  return gameCommands;
}
