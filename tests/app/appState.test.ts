import { describe, expect, it } from 'vitest';
import { appReducer, createInitialAppState, type AppAction, type AppState } from '@/app/appState';
import type { ErrorReport } from '@/shared/errors';
import { DEFAULT_SETTINGS, type Settings } from '@/shared/state';

const fatal: ErrorReport = { source: 'game', message: 'context lost', isFatal: true };

function reduce(state: AppState, ...actions: AppAction[]): AppState {
  return actions.reduce(appReducer, state);
}

function readyMenu(): AppState {
  return reduce(createInitialAppState(), { type: 'gameReady' });
}

function inRun(): AppState {
  return reduce(readyMenu(), { type: 'runStartRequested' });
}

describe('createInitialAppState', () => {
  it('starts on the main menu with defaults while the game loads', () => {
    const state = createInitialAppState();

    expect(state).toMatchObject({
      screen: 'mainMenu',
      isGameReady: false,
      loadProgress: 0,
      isPaused: false,
      settings: DEFAULT_SETTINGS,
      error: null,
    });
  });

  it('starts on the error screen with a startup error', () => {
    const state = createInitialAppState({ error: fatal });

    expect(state.screen).toBe('error');
    expect(state.error).toBe(fatal);
  });
});

describe('appReducer', () => {
  it('tracks load progress clamped to 0–1', () => {
    const state = createInitialAppState();

    expect(appReducer(state, { type: 'loadProgressed', progress: 0.4 }).loadProgress).toBe(0.4);
    expect(appReducer(state, { type: 'loadProgressed', progress: 1.5 }).loadProgress).toBe(1);
    expect(appReducer(state, { type: 'loadProgressed', progress: -1 }).loadProgress).toBe(0);
    expect(appReducer(state, { type: 'loadProgressed', progress: Number.NaN }).loadProgress).toBe(0);
  });

  it('marks the game ready with full progress', () => {
    expect(readyMenu()).toMatchObject({ isGameReady: true, loadProgress: 1, screen: 'mainMenu' });
  });

  it('ignores a run start before the game is ready', () => {
    const state = createInitialAppState();

    expect(appReducer(state, { type: 'runStartRequested' })).toBe(state);
  });

  it('switches to the game screen on run start', () => {
    expect(inRun()).toMatchObject({ screen: 'game', isPaused: false });
  });

  it('pauses and resumes only on confirmation events during a run', () => {
    const paused = appReducer(inRun(), { type: 'gamePaused' });
    expect(paused.isPaused).toBe(true);
    expect(appReducer(paused, { type: 'gameResumed' }).isPaused).toBe(false);

    const menu = readyMenu();
    expect(appReducer(menu, { type: 'gamePaused' })).toBe(menu);
  });

  it('returns to the main menu when the run ends, also from the pause menu', () => {
    const ended = reduce(inRun(), { type: 'gamePaused' }, { type: 'runEnded' });

    expect(ended).toMatchObject({ screen: 'mainMenu', isPaused: false });
  });

  it('ignores runEnded outside a run', () => {
    const menu = readyMenu();

    expect(appReducer(menu, { type: 'runEnded' })).toBe(menu);
  });

  it('opens and closes the settings from the main menu only', () => {
    const settings = appReducer(readyMenu(), { type: 'settingsOpened' });
    expect(settings.screen).toBe('settings');
    expect(appReducer(settings, { type: 'settingsClosed' }).screen).toBe('mainMenu');

    const run = inRun();
    expect(appReducer(run, { type: 'settingsOpened' })).toBe(run);
  });

  it('stores changed settings', () => {
    const next: Settings = { ...DEFAULT_SETTINGS, accessibility: { reduceScreenShake: true } };

    expect(appReducer(createInitialAppState(), { type: 'settingsChanged', settings: next }).settings).toBe(next);
  });

  it('shows the error screen on a fatal error from any screen', () => {
    const state = appReducer(reduce(inRun(), { type: 'gamePaused' }), { type: 'fatalError', report: fatal });

    expect(state).toMatchObject({ screen: 'error', isPaused: false, error: fatal });
  });

  it('keeps the first fatal error and ignores everything afterwards', () => {
    const failed = appReducer(readyMenu(), { type: 'fatalError', report: fatal });
    const second: ErrorReport = { source: 'react', message: 'later', isFatal: true };

    expect(appReducer(failed, { type: 'fatalError', report: second })).toBe(failed);
    expect(appReducer(failed, { type: 'runStartRequested' })).toBe(failed);
    expect(appReducer(failed, { type: 'settingsOpened' })).toBe(failed);
  });
});
