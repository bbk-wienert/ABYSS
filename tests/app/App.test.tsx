import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/app/App';
import { createErrorReportChannel } from '@/app/globalErrorHandlers';
import { gameBus } from '@/bridge/gameBus';
import { destroyGameNow } from '@/bridge/gameHost';
import { createRegistry } from '@/shared/content';
import type { ErrorReport } from '@/shared/errors';
import type { RunSetup } from '@/shared/state';
import { err, ok } from '@/shared/utils';
import { uiText } from '@/ui/text/uiText';
import { createValidBundle } from '../shared/content/fixtures';

const { createGameMock } = vi.hoisted(() => ({ createGameMock: vi.fn(() => ({ destroy: vi.fn() })) }));
vi.mock('@/game', () => ({ createGame: createGameMock }));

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

function startRun(): RunSetup[] {
  const commands: RunSetup[] = [];
  gameBus.on('startRun', (payload) => commands.push(payload));
  emitToUi(() => {
    gameBus.emit('gameReady');
  });
  fireEvent.click(startButton());
  return commands;
}

afterEach(() => {
  destroyGameNow();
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

  it('sends startRun with the M1 class, region and an integer seed and shows the HUD', () => {
    renderApp();

    const commands = startRun();

    expect(commands).toHaveLength(1);
    expect(commands[0]).toMatchObject({ classId: 'warrior', regionId: 'lost_forest' });
    expect(Number.isInteger(commands[0]?.seed)).toBe(true);
    expect(screen.getByRole('region', { name: uiText.hud.regionLabel })).toBeTruthy();
    expect(screen.queryByRole('button', { name: uiText.mainMenu.embark })).toBeNull();
  });

  it('shows the pause menu on gamePaused and sends resumeGame', () => {
    renderApp();
    startRun();
    const resume = vi.fn();
    gameBus.on('resumeGame', resume);

    emitToUi(() => {
      gameBus.emit('gamePaused', { reason: 'menu' });
    });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(uiText.pause.resume) }));

    expect(resume).toHaveBeenCalledTimes(1);
  });

  it('returns to the main menu on runEnded', () => {
    renderApp();
    startRun();

    emitToUi(() => {
      gameBus.emit('runEnded', { setup, outcome: 'abandoned', elapsedSeconds: 3, levelReached: 1, kills: 0 });
    });

    expect(startButton()).toBeTruthy();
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

  it('leaves no handler on the bus after unmount', () => {
    const { unmount } = renderApp();

    unmount();

    expect(gameBus.listenerCount()).toBe(0);
  });
});
