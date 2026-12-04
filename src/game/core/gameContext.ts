import type { ContentRegistry } from '@/shared/content';
import type { CreateGameOptions, DebugOptions } from '@/shared/contracts';
import type { GameSideBus } from '@/shared/events';
import type { Settings } from '@/shared/state';
import type { RenderLayout } from '../systems/renderScale';

/**
 * Lifecycle of a run as seen by the command router:
 * - `idle`: no run (menus); the game loop sleeps.
 * - `running`: GameScene simulates.
 * - `paused`: GameScene is paused; React owns the input.
 */
export type RunPhase = 'idle' | 'running' | 'paused';

/** Mutable session flags shared by scenes and the command router. */
export interface GameSession {
  phase: RunPhase;
  /** True after the PreloadScene finished without a fatal error (`gameReady` sent). */
  isReady: boolean;
}

/**
 * Everything a scene needs, injected via the constructor instead of module
 * singletons (docs/TECHNICAL_ARCHITECTURE.md 6.1).
 */
export interface GameContext {
  readonly bus: GameSideBus;
  readonly content: ContentRegistry;
  readonly debug: DebugOptions;
  /** Current settings; replaced on `settingsChanged`. */
  settings: Settings;
  readonly session: GameSession;
  /** Current render layout (TA 17.1); updated by the render scaler on resize. */
  readonly render: { layout: RenderLayout };
}

export function createGameContext(options: CreateGameOptions, layout: RenderLayout): GameContext {
  return {
    render: { layout },
    bus: options.bus,
    content: options.content,
    debug: options.debug,
    settings: options.settings,
    session: { phase: 'idle', isReady: false },
  };
}
