import type { ClassId } from '@/shared/canon';
import type { ErrorReport } from '@/shared/errors';
import type { PauseReason } from '@/shared/events';
import {
  createInitialMetaState,
  DEFAULT_SETTINGS,
  type MetaState,
  type RunSummary,
  type Settings,
} from '@/shared/state';

/**
 * Screen state of the React app (docs/TECHNICAL_ARCHITECTURE.md, 5.2 and 8).
 * React-internal; Phaser owns the scene state and confirms transitions via events.
 */
export type AppScreen = 'mainMenu' | 'settings' | 'characterSelect' | 'game' | 'result' | 'error';

export interface AppState {
  readonly screen: AppScreen;
  /** `gameReady` received. */
  readonly isGameReady: boolean;
  /** 0–1 */
  readonly loadProgress: number;
  /** Set only from `gamePaused` / `gameResumed` (Phaser is the source of truth). */
  readonly isPaused: boolean;
  /** Reason of the current pause (dialogs replace the pause menu, UI 6.5); `null` while running. */
  readonly pauseReason: PauseReason | null;
  /** Class of the last started run (pre-selection and "Erneut aufbrechen", UI 7.3). */
  readonly lastClassId: ClassId | null;
  /** Result of the last run for the result screen (UI 8.17). */
  readonly lastSummary: RunSummary | null;
  readonly settings: Settings;
  /** M1: in memory only. */
  readonly meta: MetaState;
  readonly error: ErrorReport | null;
}

export type AppAction =
  | { readonly type: 'loadProgressed'; readonly progress: number }
  | { readonly type: 'gameReady' }
  | { readonly type: 'characterSelectOpened' }
  | { readonly type: 'characterSelectClosed' }
  | { readonly type: 'runStartRequested'; readonly classId: ClassId }
  | { readonly type: 'gamePaused'; readonly reason: PauseReason }
  | { readonly type: 'gameResumed' }
  | { readonly type: 'runEnded'; readonly summary: RunSummary }
  | { readonly type: 'resultClosed' }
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
    pauseReason: null,
    lastClassId: null,
    lastSummary: null,
    settings: options.settings ?? DEFAULT_SETTINGS,
    meta: options.meta ?? createInitialMetaState(),
    error,
  };
}

const RUN_START_SCREENS: ReadonlySet<AppScreen> = new Set<AppScreen>(['mainMenu', 'characterSelect', 'result']);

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
    case 'characterSelectOpened':
      return state.screen === 'mainMenu' && state.isGameReady ? { ...state, screen: 'characterSelect' } : state;
    case 'characterSelectClosed':
      return state.screen === 'characterSelect' ? { ...state, screen: 'mainMenu' } : state;
    case 'runStartRequested':
      // From the character selection, or one click from the main menu / result ("Erneut aufbrechen").
      return state.isGameReady && RUN_START_SCREENS.has(state.screen)
        ? { ...state, screen: 'game', isPaused: false, pauseReason: null, lastClassId: action.classId }
        : state;
    case 'gamePaused':
      return state.screen === 'game' ? { ...state, isPaused: true, pauseReason: action.reason } : state;
    case 'gameResumed':
      return state.isPaused ? { ...state, isPaused: false, pauseReason: null } : state;
    case 'runEnded':
      return state.screen === 'game'
        ? { ...state, screen: 'result', isPaused: false, pauseReason: null, lastSummary: action.summary }
        : state;
    case 'resultClosed':
      return state.screen === 'result' ? { ...state, screen: 'mainMenu' } : state;
    case 'settingsOpened':
      return state.screen === 'mainMenu' ? { ...state, screen: 'settings' } : state;
    case 'settingsClosed':
      return state.screen === 'settings' ? { ...state, screen: 'mainMenu' } : state;
    case 'settingsChanged':
      return { ...state, settings: action.settings };
    case 'fatalError':
      return { ...state, screen: 'error', isPaused: false, pauseReason: null, error: action.report };
  }
}

function clampProgress(progress: number): number {
  if (!Number.isFinite(progress)) {
    return 0;
  }
  return Math.min(1, Math.max(0, progress));
}
