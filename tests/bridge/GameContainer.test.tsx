import { StrictMode } from 'react';
import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { destroyAudioNow, readAudioVoiceStats } from '@/bridge/audioHost';
import { GameContainer } from '@/bridge/GameContainer';
import { gameBus } from '@/bridge/gameBus';
import { acquireGame, destroyGameNow, releaseGame, type AcquireGameOptions } from '@/bridge/gameHost';
import { createRegistry } from '@/shared/content';
import { DEBUG_OPTIONS_DISABLED, type CreateGame, type CreateGameOptions } from '@/shared/contracts';
import { DEFAULT_SETTINGS, type Settings } from '@/shared/state';
import { createValidBundle } from '../shared/content/fixtures';

// Phaser is never loaded in tests (docs/TECHNICAL_ARCHITECTURE.md 12.1).
const { createGameMock, destroyMock } = vi.hoisted(() => {
  const destroy = vi.fn();
  return { destroyMock: destroy, createGameMock: vi.fn<CreateGame>(() => ({ destroy })) };
});
vi.mock('@/game', () => ({ createGame: createGameMock }));

// The audio layer is replaced by a fake port: no Web Audio in jsdom.
const { createAudioMock, audioDisposeMock } = vi.hoisted(() => {
  const dispose = vi.fn();
  const port = {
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
    dispose,
  };
  return { audioDisposeMock: dispose, createAudioMock: vi.fn(() => port) };
});
vi.mock('@/audio', () => ({ createAudioModule: () => ({ createAudio: createAudioMock }) }));

const content = createRegistry(createValidBundle());

/** Lets the dynamic `import('@/game')` and the code after it finish. */
async function flushGameStart(): Promise<void> {
  await vi.dynamicImportSettled();
  for (let index = 0; index < 5; index += 1) {
    await Promise.resolve();
  }
}

function hostOptions(overrides: Partial<AcquireGameOptions> = {}): AcquireGameOptions {
  return { content, getSettings: () => DEFAULT_SETTINGS, onError: vi.fn(), ...overrides };
}

function lastCreateOptions(): CreateGameOptions {
  const options = createGameMock.mock.lastCall?.[0];
  if (options === undefined) {
    throw new Error('createGame was not called');
  }
  return options;
}

beforeEach(() => {
  // Only timers are faked; promises and the dynamic import run normally.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  destroyGameNow();
  destroyAudioNow();
  gameBus.clear();
});

describe('GameContainer', () => {
  it('calls createGame once under StrictMode', async () => {
    const { container } = render(
      <StrictMode>
        <GameContainer content={content} settings={DEFAULT_SETTINGS} onError={vi.fn()} />
      </StrictMode>,
    );
    await flushGameStart();
    vi.runAllTimers();
    await flushGameStart();

    expect(createGameMock).toHaveBeenCalledTimes(1);
    expect(destroyMock).not.toHaveBeenCalled();
    const options = lastCreateOptions();
    expect(options.parent).toBe(container.querySelector('.game-container'));
    expect(options.bus).toBe(gameBus);
    expect(options.content).toBe(content);
    expect(options.settings).toBe(DEFAULT_SETTINGS);
    expect(options.debug).toEqual(DEBUG_OPTIONS_DISABLED);
  });

  it('destroys the game exactly once after unmount and the scheduled timer', async () => {
    const { unmount } = render(<GameContainer content={content} settings={DEFAULT_SETTINGS} onError={vi.fn()} />);
    await flushGameStart();

    unmount();
    expect(destroyMock).not.toHaveBeenCalled();

    vi.runAllTimers();
    expect(destroyMock).toHaveBeenCalledTimes(1);

    destroyGameNow();
    vi.runAllTimers();
    expect(destroyMock).toHaveBeenCalledTimes(1);
  });

  it('never creates an orphaned instance when unmounted while the game module loads', async () => {
    const { unmount } = render(<GameContainer content={content} settings={DEFAULT_SETTINGS} onError={vi.fn()} />);

    unmount();
    vi.runAllTimers();
    await flushGameStart();

    expect(createGameMock).not.toHaveBeenCalled();
    expect(destroyMock).not.toHaveBeenCalled();
  });

  it('creates a new instance when mounted again after a real destruction', async () => {
    const first = render(<GameContainer content={content} settings={DEFAULT_SETTINGS} onError={vi.fn()} />);
    await flushGameStart();
    first.unmount();
    vi.runAllTimers();

    render(<GameContainer content={content} settings={DEFAULT_SETTINGS} onError={vi.fn()} />);
    await flushGameStart();

    expect(createGameMock).toHaveBeenCalledTimes(2);
    expect(destroyMock).toHaveBeenCalledTimes(1);
  });

  it('passes the latest settings when the game is created after a re-render', async () => {
    const changed: Settings = { ...DEFAULT_SETTINGS, display: { showFps: true } };
    const { rerender } = render(<GameContainer content={content} settings={DEFAULT_SETTINGS} onError={vi.fn()} />);

    rerender(<GameContainer content={content} settings={changed} onError={vi.fn()} />);
    await flushGameStart();

    expect(createGameMock).toHaveBeenCalledTimes(1);
    expect(lastCreateOptions().settings).toBe(changed);
  });

  it('reports a failing createGame as a fatal bridge error', async () => {
    createGameMock.mockImplementationOnce(() => {
      throw new Error('WebGL unavailable');
    });
    const onError = vi.fn();

    render(<GameContainer content={content} settings={DEFAULT_SETTINGS} onError={onError} />);
    await flushGameStart();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ source: 'bridge', message: 'WebGL unavailable', isFatal: true }),
    );
  });

  it('creates one audio host under StrictMode, independent of the game, and disposes it after unmount', async () => {
    const settings: Settings = { ...DEFAULT_SETTINGS, audio: { ...DEFAULT_SETTINGS.audio, muted: true } };
    const { unmount } = render(
      <StrictMode>
        <GameContainer content={content} settings={settings} onError={vi.fn()} />
      </StrictMode>,
    );
    vi.runAllTimers();

    expect(createAudioMock).toHaveBeenCalledTimes(1);
    expect(createAudioMock).toHaveBeenCalledWith(expect.objectContaining({ content, settings: settings.audio }));
    expect(readAudioVoiceStats()).toEqual({ sfx: 0, music: 0, ambience: 0, ui: 0, dropped: 0 });

    unmount();
    expect(audioDisposeMock).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(audioDisposeMock).toHaveBeenCalledTimes(1);
    expect(readAudioVoiceStats()).toBeNull();
  });

  it('leaves no handler on the bus after unmount', async () => {
    const { unmount } = render(<GameContainer content={content} settings={DEFAULT_SETTINGS} onError={vi.fn()} />);
    await flushGameStart();

    unmount();
    vi.runAllTimers();

    expect(gameBus.listenerCount()).toBe(0);
  });
});

describe('gameHost', () => {
  it('keeps one instance while references remain', async () => {
    const parent = document.createElement('div');
    acquireGame(parent, hostOptions());
    acquireGame(parent, hostOptions());
    await flushGameStart();

    releaseGame();
    vi.runAllTimers();
    expect(destroyMock).not.toHaveBeenCalled();

    releaseGame();
    vi.runAllTimers();
    expect(createGameMock).toHaveBeenCalledTimes(1);
    expect(destroyMock).toHaveBeenCalledTimes(1);
  });

  it('cancels a scheduled destruction on acquire → release → acquire', async () => {
    const parent = document.createElement('div');
    acquireGame(parent, hostOptions());
    releaseGame();
    acquireGame(parent, hostOptions());
    vi.runAllTimers();
    await flushGameStart();

    expect(createGameMock).toHaveBeenCalledTimes(1);
    expect(destroyMock).not.toHaveBeenCalled();
  });

  it('throws when a live instance is acquired for another parent', () => {
    acquireGame(document.createElement('div'), hostOptions());

    expect(() => {
      acquireGame(document.createElement('div'), hostOptions());
    }).toThrow(/another parent/);
  });

  it('ignores releaseGame without a matching acquire', () => {
    expect(() => {
      releaseGame();
    }).not.toThrow();
    vi.runAllTimers();
    expect(destroyMock).not.toHaveBeenCalled();
  });

  it('reports startup errors to the onError of the latest acquire', async () => {
    createGameMock.mockImplementationOnce(() => {
      throw new Error('boom');
    });
    const parent = document.createElement('div');
    const firstOnError = vi.fn();
    const latestOnError = vi.fn();
    acquireGame(parent, hostOptions({ onError: firstOnError }));
    acquireGame(parent, hostOptions({ onError: latestOnError }));
    await flushGameStart();

    expect(firstOnError).not.toHaveBeenCalled();
    expect(latestOnError).toHaveBeenCalledWith(expect.objectContaining({ source: 'bridge', isFatal: true }));
  });
});
