import type { ContentRegistry } from '@/shared/content';
import type { GameHandle, GameModule } from '@/shared/contracts';
import { toErrorReport, type ErrorReport } from '@/shared/errors';
import type { Settings } from '@/shared/state';
import { readDebugOptions } from './debugOptions';
import { gameBus } from './gameBus';

/**
 * Owns the one Phaser instance (docs/TECHNICAL_ARCHITECTURE.md, section 7).
 *
 * - `acquireGame` / `releaseGame` keep a reference count.
 * - Reaching 0 only *schedules* destruction (`setTimeout(…, 0)`); a following
 *   `acquireGame` cancels it. React StrictMode's effect → cleanup → effect
 *   therefore creates exactly one instance.
 * - `@/game` is loaded with a dynamic `import()`: Phaser ends up in its own chunk
 *   and the bridge never sees a Phaser type.
 */

export interface AcquireGameOptions {
  readonly content: ContentRegistry;
  /** Read when the game is actually created (after the chunk loaded), so it is never stale. */
  readonly getSettings: () => Settings;
  /** Startup errors (dynamic import, `createGame`). */
  readonly onError: (report: ErrorReport) => void;
}

interface GameSession {
  readonly parent: HTMLElement;
  options: AcquireGameOptions;
  handle: GameHandle | null;
  isDestroyed: boolean;
}

const loadGameModule = (): Promise<GameModule> => import('@/game');

let session: GameSession | null = null;
let referenceCount = 0;
let destroyTimer: ReturnType<typeof setTimeout> | null = null;

export function acquireGame(parent: HTMLElement, options: AcquireGameOptions): void {
  if (session !== null && session.parent !== parent) {
    if (referenceCount > 0) {
      throw new Error('acquireGame: a game instance is already attached to another parent element');
    }
    // Only a scheduled destruction is pending: finish it before attaching elsewhere.
    destroyGameNow();
  }
  referenceCount += 1;
  cancelScheduledDestroy();

  if (session !== null) {
    session.options = options;
    return;
  }
  const newSession: GameSession = { parent, options, handle: null, isDestroyed: false };
  session = newSession;
  void startGame(newSession);
}

export function releaseGame(): void {
  if (referenceCount === 0) {
    if (import.meta.env.DEV && session !== null) {
      console.warn('releaseGame called without a matching acquireGame');
    }
    return;
  }
  referenceCount -= 1;
  if (referenceCount === 0) {
    cancelScheduledDestroy();
    destroyTimer = setTimeout(destroyGameNow, 0);
  }
}

/**
 * Destroys the instance immediately (also one that is still loading).
 * Used by the scheduled release, by HMR and for test teardown.
 */
export function destroyGameNow(): void {
  cancelScheduledDestroy();
  referenceCount = 0;
  const current = session;
  session = null;
  if (current === null) {
    return;
  }
  current.isDestroyed = true;
  const { handle } = current;
  current.handle = null;
  handle?.destroy();
}

async function startGame(target: GameSession): Promise<void> {
  try {
    const { createGame } = await loadGameModule();
    if (target.isDestroyed) {
      return;
    }
    target.handle = createGame({
      parent: target.parent,
      bus: gameBus,
      content: target.options.content,
      settings: target.options.getSettings(),
      debug: readDebugOptions(),
    });
  } catch (error) {
    const report = toErrorReport(error, 'bridge', true);
    if (target.isDestroyed) {
      // Nobody is waiting for this instance any more; log instead of reporting.
      console.error('Game startup failed after the game was released:', error);
      return;
    }
    target.options.onError(report);
  }
}

function cancelScheduledDestroy(): void {
  if (destroyTimer !== null) {
    clearTimeout(destroyTimer);
    destroyTimer = null;
  }
}

// A hot update in the game code re-executes this module: destroy the old
// instance first; the remounted GameContainer then creates a new one.
import.meta.hot?.dispose(() => {
  destroyGameNow();
});
