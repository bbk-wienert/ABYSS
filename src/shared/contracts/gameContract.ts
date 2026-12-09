import { DEFAULT_TIME_SCALE } from '../canon/world';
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
  /**
   * Global time factor of the GameClock (TA 17.4, canon 2.4); development
   * only, no player option. Read it with `debugTimeScale()`. Optional until
   * the bridge sets it (A3 → B2); missing = `DEFAULT_TIME_SCALE`.
   */
  readonly timeScale?: number;
  /** Arcade physics debug drawing (bodies, velocities). Missing = off. */
  readonly physicsDebug?: boolean;
}

/** TA 17.4 – allowed range of the debug time factor; values outside are clamped. */
export const DEBUG_TIME_SCALE_RANGE = { min: 0.1, max: 4 } as const;

/** Production value: everything off. */
export const DEBUG_OPTIONS_DISABLED: DebugOptions = {
  isEnabled: false,
  stressEnemyCount: 0,
  timeScale: DEFAULT_TIME_SCALE,
  physicsDebug: false,
};

/**
 * Normalises a raw time factor (URL parameter, debug field): non-numbers,
 * NaN and values ≤ 0 → `DEFAULT_TIME_SCALE`, otherwise clamped to
 * `DEBUG_TIME_SCALE_RANGE`. Accepts numeric strings (`"0.5"`).
 */
export function normalizeDebugTimeScale(value: unknown): number {
  const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof parsed !== 'number' || !Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_TIME_SCALE;
  }
  return Math.min(DEBUG_TIME_SCALE_RANGE.max, Math.max(DEBUG_TIME_SCALE_RANGE.min, parsed));
}

/** Effective time factor of a debug configuration (always valid for the GameClock). */
export function debugTimeScale(debug: DebugOptions): number {
  return normalizeDebugTimeScale(debug.timeScale);
}

/**
 * TA 11.2 (A4): a lost WebGL context is not fatal at first. The game pauses
 * the run (`focus_lost`), sends a non-fatal `gameError` (`webgl_context_lost`)
 * and waits this long (real time) for `contextrestored`; then it rebuilds its
 * runtime textures and stays paused. Without a restore it sends the same error
 * with `isFatal: true` (error screen, reload).
 */
export const WEBGL_CONTEXT_RESTORE_TIMEOUT_MS = 5000;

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
