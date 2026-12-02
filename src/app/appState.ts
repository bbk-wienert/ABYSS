import type { ErrorReport } from '@/shared/errors';
import { createInitialMetaState, DEFAULT_SETTINGS, type MetaState, type Settings } from '@/shared/state';

/**
 * Screen state of the React app (docs/TECHNICAL_ARCHITECTURE.md, 5.2 and 8).
 * React-internal; Phaser owns the scene state and confirms transitions via events.
 */
export type AppScreen = 'mainMenu' | 'settings' | 'game' | 'error';

export interface AppState {
  readonly screen: AppScreen;
  /** `gameReady` received. */
  readonly isGameReady: boolean;
  /** 0–1 */
  readonly loadProgress: number;
  /** Set only from `gamePaused` / `gameResumed` (Phaser is the source of truth). */
  readonly isPaused: boolean;
  readonly settings: Settings;
  /** M1: in memory only. */
  readonly meta: MetaState;
  readonly error: ErrorReport | null;
}

export type AppAction =
  | { readonly type: 'loadProgressed'; readonly progress: number }
  | { readonly type: 'gameReady' }
  | { readonly type: 'runStartRequested' }
  | { readonly type: 'gamePaused' }
  | { readonly type: 'gameResumed' }
  | { readonly type: 'runEnded' }
  | { readonly type: 'settingsOpened' }
  | { readonly type: 'settingsClosed' }
  | { readonly type: 'settingsChanged'; readonly settings: Settings }
  | { readonly type: 'fatalError'; readonly report: ErrorReport };

export interface InitialAppStateOptions {
  readonly settings?: Settings;
  readonly meta?: MetaState;
  /** Startup error (e.g. content validation): the app starts on the error screen. */
  readonly error?: ErrorReport | null;
}

export function createInitialAppState(options: InitialAppStateOptions = {}): AppState {
  const error = options.error ?? null;
  return {
    screen: error === null ? 'mainMenu' : 'error',
    isGameReady: false,
    loadProgress: 0,
    isPaused: false,
    settings: options.settings ?? DEFAULT_SETTINGS,
    meta: options.meta ?? createInitialMetaState(),
    error,
  };
}

/** Pure reducer. Actions that do not fit the current screen leave the state unchanged. */
export function appReducer(state: AppState, action: AppAction): AppState {
  // The first fatal error stays on screen; the app only leaves it by reloading.
  if (state.screen === 'error') {
    return state;
  }
  switch (action.type) {
    case 'loadProgressed':
      return { ...state, loadProgress: clampProgress(action.progress) };
    case 'gameReady':
      return { ...state, isGameReady: true, loadProgress: 1 };
    case 'runStartRequested':
      return state.screen === 'mainMenu' && state.isGameReady
        ? { ...state, screen: 'game', isPaused: false }
        : state;
    case 'gamePaused':
      return state.screen === 'game' ? { ...state, isPaused: true } : state;
    case 'gameResumed':
      return state.isPaused ? { ...state, isPaused: false } : state;
    case 'runEnded':
      // M1: always back to the main menu (run summary follows in a later milestone).
      return state.screen === 'game' ? { ...state, screen: 'mainMenu', isPaused: false } : state;
    case 'settingsOpened':
      return state.screen === 'mainMenu' ? { ...state, screen: 'settings' } : state;
    case 'settingsClosed':
      return state.screen === 'settings' ? { ...state, screen: 'mainMenu' } : state;
    case 'settingsChanged':
      return { ...state, settings: action.settings };
    case 'fatalError':
      return { ...state, screen: 'error', isPaused: false, error: action.report };
  }
}

function clampProgress(progress: number): number {
  if (!Number.isFinite(progress)) {
    return 0;
  }
  return Math.min(1, Math.max(0, progress));
}
