import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAudioHost, MENU_MUSIC_ID, regionMusicId, type AudioHostOptions } from '@/bridge/audioHost';
import type { AudioUnlockGate, AudioUnlockListener } from '@/bridge/audioUnlock';
import { createRegistry, musicPieceId, type ContentBundle, type SoundRef } from '@/shared/content';
import type { AudioModule, AudioPort, AudioVoiceStats, CreateAudioOptions } from '@/shared/contracts';
import { createEventBus, type BeatInfo, type BossBeatInfo, type GameEventMap } from '@/shared/events';
import { DEFAULT_SETTINGS, type RunSummary, type Settings } from '@/shared/state';
import { createValidBundle } from '../shared/content/fixtures';

// Audio host (TA 17.3) against a fake AudioPort: no Web Audio, no window events.

const ZERO_STATS: AudioVoiceStats = { sfx: 0, music: 0, ambience: 0, ui: 0, dropped: 0 };

interface FakePort extends AudioPort {
  isUnlocked: boolean;
}

function createFakePort(): FakePort {
  const port: FakePort = {
    isUnlocked: false,
    unlock: vi.fn(() => {
      port.isUnlocked = true;
      return Promise.resolve();
    }),
    applySettings: vi.fn(),
    setMuted: vi.fn(),
    setBusVolume: vi.fn(),
    playSfx: vi.fn(),
    startMusic: vi.fn(),
    stopMusic: vi.fn(),
    onBeat: vi.fn(),
    voiceStats: vi.fn(() => ZERO_STATS),
    startLoop: vi.fn(),
    updateLoop: vi.fn(),
    stopLoop: vi.fn(),
    stopAllLoops: vi.fn(),
    setLoopsPaused: vi.fn(),
    dispose: vi.fn(),
  };
  return port;
}

interface FakeGate extends AudioUnlockGate {
  /** Simulates the first trusted gesture. */
  gesture(): void;
}

function createFakeGate(): FakeGate {
  const listeners: AudioUnlockListener[] = [];
  let unlocked = false;
  return {
    isUnlocked: () => unlocked,
    onUnlock: (listener) => {
      listeners.push(listener);
      return () => undefined;
    },
    dispose: vi.fn(),
    gesture: () => {
      unlocked = true;
      for (const listener of listeners.splice(0)) {
        listener();
      }
    },
  };
}

function bundleWithMenuMusic(): ContentBundle {
  const bundle = createValidBundle();
  const [piece] = bundle.music;
  if (piece === undefined) {
    throw new Error('fixture has no music piece');
  }
  return { ...bundle, music: [...bundle.music, { ...piece, id: MENU_MUSIC_ID }] };
}

function setupHost(options: { bundle?: ContentBundle; port?: FakePort } = {}) {
  const bus = createEventBus<GameEventMap>();
  const port = options.port ?? createFakePort();
  const gates: FakeGate[] = [];
  const createAudio = vi.fn((createOptions: CreateAudioOptions) => {
    void createOptions;
    return port;
  });
  const audioModule: AudioModule = { createAudio };
  const hostOptions: AudioHostOptions = {
    bus,
    content: createRegistry(options.bundle ?? createValidBundle()),
    settings: DEFAULT_SETTINGS.audio,
    audioModule,
    seed: 7,
    createUnlockGate: () => {
      const gate = createFakeGate();
      gates.push(gate);
      return gate;
    },
  };
  const host = createAudioHost(hostOptions);
  const lastGate = (): FakeGate => {
    const gate = gates.at(-1);
    if (gate === undefined) {
      throw new Error('no unlock gate');
    }
    return gate;
  };
  return { bus, port, host, gates, lastGate, createAudio };
}

const summary: RunSummary = {
  setup: { classId: 'warrior', regionId: 'lost_forest', seed: 1 },
  outcome: 'defeat',
  elapsedSeconds: 10,
  levelReached: 2,
  kills: 3,
};

const beat: BeatInfo = { beatIndex: 4, beatInBar: 0, beatsPerBar: 4, bpm: 70, gameTime: 3.4 };

let disposeHost: (() => void) | null = null;

afterEach(() => {
  disposeHost?.();
  disposeHost = null;
});

describe('createAudioHost', () => {
  it('creates the audio layer once with content, audio settings and seed, without unlocking', () => {
    const { port, createAudio, host } = setupHost();
    disposeHost = host.dispose;

    expect(createAudio).toHaveBeenCalledTimes(1);
    expect(createAudio.mock.calls[0]?.[0]).toMatchObject({ settings: DEFAULT_SETTINGS.audio, seed: 7 });
    expect(port.unlock).not.toHaveBeenCalled();
    expect(port.playSfx).not.toHaveBeenCalled();
    expect(host.port).toBe(port);
  });

  it('unlocks only on the first user gesture', () => {
    const { port, lastGate, host } = setupHost();
    disposeHost = host.dispose;

    expect(port.unlock).not.toHaveBeenCalled();
    lastGate().gesture();
    expect(port.unlock).toHaveBeenCalledTimes(1);
  });

  it('re-arms the gate when a gesture did not unlock the context (browser blocked)', async () => {
    const port = createFakePort();
    port.unlock = vi.fn(() => Promise.resolve());
    const { gates, lastGate, host } = setupHost({ port });
    disposeHost = host.dispose;

    lastGate().gesture();
    await Promise.resolve();
    await Promise.resolve();

    expect(gates).toHaveLength(2);
    expect(gates[0]?.dispose).toHaveBeenCalled();
    lastGate().gesture();
    expect(port.unlock).toHaveBeenCalledTimes(2);
  });

  it('applies the audio settings on every settingsChanged (mute included)', () => {
    const { bus, port, host } = setupHost();
    disposeHost = host.dispose;
    const muted: Settings = { ...DEFAULT_SETTINGS, audio: { ...DEFAULT_SETTINGS.audio, muted: true } };
    const quieter: Settings = { ...DEFAULT_SETTINGS, audio: { ...DEFAULT_SETTINGS.audio, musicVolume: 0.2 } };

    bus.emit('settingsChanged', muted);
    bus.emit('settingsChanged', quieter);

    expect(port.applySettings).toHaveBeenNthCalledWith(1, muted.audio);
    expect(port.applySettings).toHaveBeenNthCalledWith(2, quieter.audio);
  });

  it('plays every cue with count, pan and duration, then applies loops in order', () => {
    const { bus, port, host } = setupHost();
    disposeHost = host.dispose;
    const hit: SoundRef = 'sound:hit_flesh';
    const roar: SoundRef = 'sound:boss_roar';
    const amb: SoundRef = 'sound:amb_forest';
    const calls: string[] = [];
    vi.mocked(port.playSfx).mockImplementation(() => calls.push('sfx'));
    vi.mocked(port.startLoop).mockImplementation(() => calls.push('start'));
    vi.mocked(port.updateLoop).mockImplementation(() => calls.push('update'));
    vi.mocked(port.stopLoop).mockImplementation(() => calls.push('stop'));

    bus.emit('soundCuesEmitted', {
      cues: [
        { sound: hit, count: 3, pan: -0.5 },
        { sound: roar, count: 1, duration: 1.25 },
      ],
      loops: [
        { action: 'start', loopId: 1, sound: amb, pan: 0.2, params: { intensity: 0.5 } },
        { action: 'update', loopId: 1, params: { intensity: 0.9 } },
        { action: 'stop', loopId: 1, fadeOut: 0.4 },
        { action: 'stop', loopId: 2 },
      ],
    });

    expect(calls).toEqual(['sfx', 'sfx', 'start', 'update', 'stop', 'stop']);
    expect(port.playSfx).toHaveBeenNthCalledWith(1, hit, expect.objectContaining({ count: 3, pan: -0.5 }));
    expect(port.playSfx).toHaveBeenNthCalledWith(2, roar, expect.objectContaining({ count: 1, duration: 1.25 }));
    expect(port.startLoop).toHaveBeenCalledWith(1, amb, expect.objectContaining({ pan: 0.2, params: { intensity: 0.5 } }));
    expect(port.updateLoop).toHaveBeenCalledWith(1, expect.objectContaining({ params: { intensity: 0.9 } }));
    expect(port.stopLoop).toHaveBeenNthCalledWith(1, 1, 0.4);
    expect(port.stopLoop).toHaveBeenNthCalledWith(2, 2, undefined);
  });

  it('forwards regionBeat and bossBeat to the music clock', () => {
    const { bus, port, host } = setupHost();
    disposeHost = host.dispose;
    const bossBeat: BossBeatInfo = { ...beat, bossId: 'bone_king', phase: 1 };

    bus.emit('regionBeat', beat);
    bus.emit('bossBeat', bossBeat);

    expect(port.onBeat).toHaveBeenNthCalledWith(1, beat);
    expect(port.onBeat).toHaveBeenNthCalledWith(2, bossBeat);
  });

  it('starts the region music on run start and stops it (and all loops) on run end', () => {
    const { bus, port, host } = setupHost();
    disposeHost = host.dispose;

    bus.emit('runStarted', { setup: summary.setup });
    expect(port.startMusic).toHaveBeenCalledWith(musicPieceId('music_lost_forest'));

    bus.emit('runEnded', summary);
    expect(port.stopAllLoops).toHaveBeenCalled();
    expect(port.stopMusic).toHaveBeenCalledTimes(1);
  });

  it('stops loops and music on abandonRun', () => {
    const { bus, port, host } = setupHost();
    disposeHost = host.dispose;
    bus.emit('runStarted', { setup: summary.setup });
    vi.mocked(port.stopAllLoops).mockClear();

    bus.emit('abandonRun');

    expect(port.stopAllLoops).toHaveBeenCalledTimes(1);
    expect(port.stopMusic).toHaveBeenCalledTimes(1);
  });

  it('plays the menu music at start and after the run only if it exists', () => {
    const { bus, port, host } = setupHost({ bundle: bundleWithMenuMusic() });
    disposeHost = host.dispose;
    expect(port.startMusic).toHaveBeenNthCalledWith(1, MENU_MUSIC_ID);

    bus.emit('runStarted', { setup: summary.setup });
    bus.emit('runEnded', summary);

    expect(port.startMusic).toHaveBeenNthCalledWith(2, regionMusicId('lost_forest'));
    expect(port.startMusic).toHaveBeenNthCalledWith(3, MENU_MUSIC_ID);
    expect(port.stopMusic).not.toHaveBeenCalled();
  });

  it('does not start music for a region without a piece', () => {
    const bundle = createValidBundle();
    const { bus, port, host } = setupHost({ bundle: { ...bundle, music: [] } });
    disposeHost = host.dispose;

    bus.emit('runStarted', { setup: summary.setup });

    expect(port.startMusic).not.toHaveBeenCalled();
    expect(port.stopMusic).toHaveBeenCalledTimes(1);
  });

  it('pauses and resumes the world loops with the game', () => {
    const { bus, port, host } = setupHost();
    disposeHost = host.dispose;
    bus.emit('runStarted', { setup: summary.setup });

    bus.emit('gamePaused', { reason: 'level_up' });
    bus.emit('gamePaused', { reason: 'menu' });
    bus.emit('gameResumed');

    expect(port.setLoopsPaused).toHaveBeenCalledTimes(2);
    expect(port.setLoopsPaused).toHaveBeenNthCalledWith(1, true);
    expect(port.setLoopsPaused).toHaveBeenNthCalledWith(2, false);
    expect(port.stopMusic).not.toHaveBeenCalled();
  });

  it('releases the loop pause when the run ends while paused', () => {
    const { bus, port, host } = setupHost();
    disposeHost = host.dispose;
    bus.emit('gamePaused', { reason: 'menu' });

    bus.emit('runEnded', summary);

    expect(port.setLoopsPaused).toHaveBeenLastCalledWith(false);
  });

  it('cleans up on dispose: no bus handlers, gate disposed, sound stopped (idempotent)', () => {
    const { bus, port, host, lastGate } = setupHost();

    host.dispose();
    host.dispose();

    expect(bus.listenerCount()).toBe(0);
    expect(lastGate().dispose).toHaveBeenCalled();
    expect(port.stopAllLoops).toHaveBeenCalledTimes(1);
    expect(port.dispose).toHaveBeenCalledTimes(1);
    bus.emit('soundCuesEmitted', { cues: [{ sound: 'sound:hit_flesh', count: 1 }] });
    expect(port.playSfx).not.toHaveBeenCalled();
  });
});
