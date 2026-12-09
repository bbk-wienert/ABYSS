import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { createErrorReportChannel } from '@/app/globalErrorHandlers';
import { destroyAudioNow } from '@/bridge/audioHost';
import { gameBus } from '@/bridge/gameBus';
import { destroyGameNow } from '@/bridge/gameHost';
import { createRegistry } from '@/shared/content';
import type { ErrorReport } from '@/shared/errors';
import type { RunSetup, Settings } from '@/shared/state';
import { err, ok } from '@/shared/utils';
import { uiText } from '@/ui/text/uiText';
import { createValidBundle } from '../shared/content/fixtures';

const { createGameMock } = vi.hoisted(() => ({ createGameMock: vi.fn(() => ({ destroy: vi.fn() })) }));
vi.mock('@/game', () => ({ createGame: createGameMock }));
// No Web Audio in jsdom: the audio layer is a silent fake (the host itself is tested in tests/bridge).
vi.mock('@/audio', () => ({
  createAudioModule: () => ({
    createAudio: () => ({
      isUnlocked: false,
      unlock: () => Promise.resolve(),
      applySettings: () => undefined,
      setMuted: () => undefined,
      setBusVolume: () => undefined,
      playSfx: () => undefined,
      startMusic: () => undefined,
      stopMusic: () => undefined,
      onBeat: () => undefined,
      voiceStats: () => ({ sfx: 0, music: 0, ambience: 0, ui: 0, dropped: 0 }),
      startLoop: () => undefined,
      updateLoop: () => undefined,
      stopLoop: () => undefined,
      stopAllLoops: () => undefined,
      setLoopsPaused: () => undefined,
      dispose: () => undefined,
    }),
  }),
}));

const content = ok(createRegistry(createValidBundle()));
const setup: RunSetup = { classId: 'warrior', regionId: 'lost_forest', seed: 1 };

function renderApp(props: Partial<Parameters<typeof App>[0]> = {}) {
  return render(
    <StrictMode>
      <App content={content} {...props} />
    </StrictMode>,
  );
}

function emitToUi(action: () => void): void {
  act(action);
}

function startButton(): HTMLElement {
  return screen.getByRole('button', { name: uiText.mainMenu.embark });
}

/** Main menu "Aufbrechen" → character selection (lazy) → "Aufbrechen" with the pre-selected class. */
async function startRun(): Promise<RunSetup[]> {
  const commands: RunSetup[] = [];
  gameBus.on('startRun', (payload) => commands.push(payload));
  emitToUi(() => {
    gameBus.emit('gameReady');
  });
  fireEvent.click(startButton());
  await screen.findByRole('heading', { name: uiText.characterSelect.title });
  fireEvent.click(screen.getByRole('button', { name: uiText.characterSelect.embark }));
  await screen.findByRole('region', { name: uiText.hud.regionLabel });
  return commands;
}

afterEach(() => {
  destroyGameNow();
  destroyAudioNow();
  gameBus.clear();
});

describe('App', () => {
  it('keeps the start button disabled until the game is ready', () => {
    renderApp();
    const commands: RunSetup[] = [];
    gameBus.on('startRun', (payload) => commands.push(payload));

    expect(startButton().getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(startButton());
    expect(commands).toEqual([]);

    emitToUi(() => {
      gameBus.emit('gameReady');
    });
    expect(startButton().getAttribute('aria-disabled')).toBeNull();
  });

  it('opens the character selection and sends startRun with the chosen class, region 1 and an integer seed', async () => {
    renderApp();

    const commands = await startRun();

    expect(commands).toHaveLength(1);
    expect(commands[0]).toMatchObject({ classId: 'warrior', regionId: 'lost_forest' });
    expect(Number.isInteger(commands[0]?.seed)).toBe(true);
    expect(screen.queryByRole('heading', { name: uiText.characterSelect.title })).toBeNull();
  });

  it('returns from the character selection to the main menu with Escape', async () => {
    renderApp();
    emitToUi(() => {
      gameBus.emit('gameReady');
    });
    fireEvent.click(startButton());
    await screen.findByRole('heading', { name: uiText.characterSelect.title });

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

    expect(startButton()).toBeTruthy();
  });

  it('shows the pause menu on gamePaused and sends resumeGame', async () => {
    renderApp();
    await startRun();
    const resume = vi.fn();
    gameBus.on('resumeGame', resume);

    emitToUi(() => {
      gameBus.emit('gamePaused', { reason: 'menu' });
    });
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(uiText.pause.resume) }));

    expect(resume).toHaveBeenCalledTimes(1);
  });

  it('shows the result screen on runEnded and offers the quick restart in the main menu afterwards', async () => {
    renderApp();
    const commands = await startRun();

    emitToUi(() => {
      gameBus.emit('runEnded', { setup, outcome: 'abandoned', elapsedSeconds: 3, levelReached: 1, kills: 0 });
    });
    await screen.findByRole('heading', { name: uiText.result.titleAbandoned });
    fireEvent.click(screen.getByRole('button', { name: uiText.result.mainMenu }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(uiText.mainMenu.quickRestart) }));

    expect(commands.map((command) => command.classId)).toEqual(['warrior', 'warrior']);
    expect(await screen.findByRole('region', { name: uiText.hud.regionLabel })).toBeTruthy();
  });

  it('toggles audio.muted on muteToggleRequested and sends settingsChanged each time', async () => {
    renderApp();
    await startRun();
    const changes: Settings[] = [];
    gameBus.on('settingsChanged', (settings) => changes.push(settings));

    emitToUi(() => {
      gameBus.emit('muteToggleRequested');
    });
    emitToUi(() => {
      gameBus.emit('muteToggleRequested');
    });

    expect(changes.map((settings) => settings.audio.muted)).toEqual([true, false]);
  });

  it('shows the error screen on a fatal gameError', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderApp();

    emitToUi(() => {
      gameBus.emit('gameError', { kind: 'webgl_context_lost', message: 'context lost', isFatal: true });
    });

    expect(screen.getByRole('heading', { name: uiText.error.title })).toBeTruthy();
  });

  it('stays on the current screen for a non-fatal gameError', () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    renderApp();

    emitToUi(() => {
      gameBus.emit('gameError', { kind: 'asset_load', message: 'missing sfx', isFatal: false, assetKey: 'sfx' });
    });

    expect(startButton()).toBeTruthy();
    expect(consoleWarn).toHaveBeenCalled();
  });

  it('starts on the error screen without creating a game when content is invalid', async () => {
    const report: ErrorReport = { source: 'content', message: 'invalid', isFatal: true };

    renderApp({ content: err(report) });
    await vi.dynamicImportSettled();

    expect(screen.getByRole('heading', { name: uiText.error.title })).toBeTruthy();
    expect(createGameMock).not.toHaveBeenCalled();
  });

  it('shows the error screen for reports from the global error handlers', () => {
    const errorReports = createErrorReportChannel();
    renderApp({ errorReports });

    emitToUi(() => {
      errorReports.report({ source: 'window', message: 'uncaught', isFatal: true });
    });

    expect(screen.getByRole('heading', { name: uiText.error.title })).toBeTruthy();
  });

  it('leaves no handler on the bus after unmount and the scheduled audio release', async () => {
    const { unmount } = renderApp();

    unmount();
    // The audio host (like the game host) is disposed in a setTimeout(0) after the last release.
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(gameBus.listenerCount()).toBe(0);
  });
});
