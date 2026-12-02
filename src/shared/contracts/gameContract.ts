import type { ContentRegistry } from '../content/registry';
import type { GameSideBus } from '../events/gameEvents';
import type { Settings } from '../state/settings';

/**
 * Contract between src/bridge (React side) and src/game (Phaser side).
 * src/game/index.ts exports `createGame` with this signature; the bridge loads
 * it via dynamic `import('@/game')` and never sees a Phaser type.
 */
export interface DebugOptions {
  /** Debug overlay and perf stats; only ever true in development builds. */
  readonly isEnabled: boolean;
  /** Spawns this many placeholder enemies for stress tests (0 = off). */
  readonly stressEnemyCount: number;
}

export interface CreateGameOptions {
  /** DOM element the canvas is attached to. Must stay mounted while the game lives. */
  readonly parent: HTMLElement;
  readonly bus: GameSideBus;
  readonly content: ContentRegistry;
  /** Initial settings; later changes arrive via the `settingsChanged` command. */
  readonly settings: Settings;
  readonly debug: DebugOptions;
}

export interface GameHandle {
  /**
   * Destroys the Phaser instance, removes the canvas and unregisters every bus
   * handler the game registered. Idempotent.
   */
  destroy(): void;
}

export type CreateGame = (options: CreateGameOptions) => GameHandle;

/** Shape of the `@/game` module as seen by the bridge. */
export interface GameModule {
  readonly createGame: CreateGame;
}
