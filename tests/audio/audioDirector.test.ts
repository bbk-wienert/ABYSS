import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioDirector, createAudioModule, type AudioBackendFactory } from '@/audio';
import { musicPieceId, type SoundRef } from '@/shared/content';
import { DEFAULT_SETTINGS, type AudioSettings } from '@/shared/state';
import { FakeBackend, FakeScheduler, audioRegistry, fakeAudioGlobals } from './fakes';

const HIT: SoundRef = 'sound:sfx_impact_physical';
const FOREST = musicPieceId('music_lost_forest');

function setup(settings: Partial<AudioSettings> = {}, factory?: AudioBackendFactory) {
  const backend = new FakeBackend();
  const scheduler = new FakeScheduler();
  const warn = vi.fn();
  const backendFactory = vi.fn(factory ?? (() => backend));
  const director = new AudioDirector(
    { content: audioRegistry(), settings: { ...DEFAULT_SETTINGS.audio, ...settings }, seed: 42 },
    { backendFactory, scheduler, warn },
  );
  /** Advances audio and timer time together. */
  const advance = (seconds: number): void => {
    const startMs = scheduler.now;
    const startAudio = backend.currentTime;
    scheduler.advance(seconds * 1000, (nowMs) => {
      backend.currentTime = startAudio + (nowMs - startMs) / 1000;
    });
    backend.currentTime = startAudio + seconds;
  };
  return { director, backend, scheduler, warn, backendFactory, advance };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AudioDirector – before the first gesture (AUDIO 8.7, PERF P-I6)', () => {
  it('creates no backend (no AudioContext) and plays nothing before unlock()', () => {
    const { director, backendFactory, backend, warn, scheduler } = setup();
    director.playSfx(HIT);
    director.playSfx('sound:does_not_exist');
    director.startMusic(FOREST);
    director.setMuted(true);
    director.setBusVolume('music', 0.3);
    director.onBeat({ beatIndex: 0, beatInBar: 0, beatsPerBar: 4, bpm: 70, gameTime: 0 });
    expect(backendFactory).not.toHaveBeenCalled();
    expect(backend.voices).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
    expect(scheduler.pending).toBe(0);
    expect(director.isUnlocked).toBe(false);
  });

  it('does not construct an AudioContext through the public module before unlock()', async () => {
    const globals = fakeAudioGlobals();
    vi.stubGlobal('AudioContext', globals.FakeAudioContext);
    vi.stubGlobal('OfflineAudioContext', globals.FakeOfflineAudioContext);
    const port = createAudioModule().createAudio({ content: audioRegistry(), settings: DEFAULT_SETTINGS.audio, seed: 1 });
    port.playSfx(HIT);
    expect(globals.created).toHaveLength(0);
    await port.unlock();
    expect(globals.created).toHaveLength(1);
    expect(port.isUnlocked).toBe(true);
    port.playSfx(HIT);
    await port.unlock();
    expect(globals.created).toHaveLength(1);
    port.dispose();
  });

  it('applies mute and volumes stored before unlock when the context is created', async () => {
    const { director, backend } = setup({ muted: false });
    director.setMuted(true);
    director.setBusVolume('music', 0.5);
    await director.unlock();
    expect(backend.busGains.get('master')).toBe(0);
    expect(backend.busGains.get('music')).toBeCloseTo(0.1 * Math.pow(10, -4 / 20));
    expect(director.isMuted).toBe(true);
  });

  it('starts music requested before unlock once audio is unlocked', async () => {
    const { director, backend } = setup();
    director.startMusic(FOREST);
    await director.unlock();
    expect(backend.groups).toHaveLength(1);
    expect(backend.groups[0]?.fades[0]).toMatchObject({ gain: 1, duration: 3 });
  });

  it('never throws when audio is unavailable or blocked', async () => {
    const throwing = setup({}, () => {
      throw new Error('no audio');
    });
    await expect(throwing.director.unlock()).resolves.toBeUndefined();
    expect(throwing.director.isUnlocked).toBe(false);

    const missing = setup({}, () => null);
    await missing.director.unlock();
    expect(missing.director.isUnlocked).toBe(false);
    missing.director.playSfx(HIT);

    const blocked = setup();
    blocked.backend.blockResume = true;
    await blocked.director.unlock();
    expect(blocked.director.isUnlocked).toBe(false);
    blocked.backend.blockResume = false;
    await blocked.director.unlock();
    expect(blocked.director.isUnlocked).toBe(true);
    // The retry reuses the same context.
    expect(blocked.backendFactory).toHaveBeenCalledTimes(1);
  });
});

describe('AudioDirector – SFX', () => {
  it('plays known sounds, warns once about unknown ones and stays silent', async () => {
    const { director, backend, warn } = setup();
    await director.unlock();
    director.playSfx('sound:sfx_player_dash', { pan: -0.4 });
    director.playSfx('sound:nope');
    director.playSfx('sound:nope');
    expect(backend.voicesOf('sfx_player_dash')).toHaveLength(1);
    expect(backend.voicesOf('sfx_player_dash')[0]?.start.pan).toBe(-0.4);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('drops SFX while muted', async () => {
    const { director, backend } = setup();
    await director.unlock();
    director.setMuted(true);
    director.playSfx('sound:sfx_player_dash');
    expect(backend.voices).toHaveLength(0);
  });

  it('merges hits inside 50 ms into one louder voice and switches to the cluster at n ≥ 8', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.playSfx(HIT);
    advance(0.02);
    director.playSfx(HIT, { count: 3 });
    const hits = backend.voicesOf('sfx_impact_physical');
    expect(hits).toHaveLength(1);
    const gains = hits[0]?.gains ?? [];
    expect(gains).toHaveLength(2);
    expect((gains[1] ?? 0) / (gains[0] ?? 1)).toBeCloseTo((0.55 + 0.15 * 2) / 0.55, 5);
    advance(0.2);
    director.playSfx(HIT, { count: 12 });
    expect(backend.voicesOf('sfx_impact_physical_cluster')).toHaveLength(1);
  });

  it('respects voice limits and the per-frame start budget through the pools', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.playSfx('sound:sfx_player_hurt_small');
    advance(0.05);
    director.playSfx('sound:sfx_player_hurt_small');
    // minInterval 0.15 s → second start dropped.
    expect(backend.voicesOf('sfx_player_hurt_small')).toHaveLength(1);
    advance(0.2);
    director.playSfx('sound:sfx_player_hurt_small');
    expect(backend.voicesOf('sfx_player_hurt_small')).toHaveLength(2);
    expect(director.voiceStats().sfx).toBe(1);
  });

  it('climbs the spark ladder for quick essence pickups and restarts after a pause', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    for (let index = 0; index < 3; index += 1) {
      director.playSfx('sound:sfx_pickup_essence_small');
      advance(0.1);
    }
    advance(0.5);
    director.playSfx('sound:sfx_pickup_essence_small');
    const pitches = backend.voicesOf('sfx_pickup_essence_small').map((voice) => voice.start.pitch);
    expect(pitches[0]).toBeCloseTo(1);
    expect(pitches[1]).toBeCloseTo(Math.pow(2, 2 / 12));
    expect(pitches[2]).toBeCloseTo(Math.pow(2, 3 / 12));
    expect(pitches[3]).toBeCloseTo(1);
  });

  it('chooses variants without immediate repeats', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    for (let index = 0; index < 20; index += 1) {
      director.playSfx('sound:sfx_player_dash');
      advance(0.5);
    }
    const variants = backend.voicesOf('sfx_player_dash').map((voice) => voice.start.variant);
    expect(variants).toHaveLength(20);
    for (let index = 1; index < variants.length; index += 1) {
      expect(variants[index]).not.toBe(variants[index - 1]);
    }
    expect(new Set(variants).size).toBe(3);
  });
});

describe('AudioDirector – mute (TA 17.3, AUDIO 7.1)', () => {
  it('ramps the master to 0 and suspends after 2 s of mute; unmute resumes', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    expect(backend.busGains.get('master')).toBeCloseTo(Math.pow(10, -8 / 20));
    director.setMuted(true);
    expect(backend.busGains.get('master')).toBe(0);
    advance(1.9);
    expect(backend.suspendCalls).toBe(0);
    advance(0.2);
    expect(backend.suspendCalls).toBe(1);
    const resumesBefore = backend.resumeCalls;
    director.setMuted(false);
    expect(backend.resumeCalls).toBe(resumesBefore + 1);
    expect(backend.busGains.get('master')).toBeGreaterThan(0);
  });

  it('does not suspend if unmuted within 2 s', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.setMuted(true);
    advance(1);
    director.setMuted(false);
    advance(5);
    expect(backend.suspendCalls).toBe(0);
  });

  it('applySettings sets all volumes and the mute flag', async () => {
    const { director, backend } = setup();
    await director.unlock();
    director.applySettings({ ...DEFAULT_SETTINGS.audio, uiVolume: 0, muted: true });
    expect(backend.busGains.get('ui')).toBe(0);
    expect(backend.busGains.get('master')).toBe(0);
  });
});

describe('AudioDirector – music', () => {
  it('waits for regionBeat, then plays the Lost Forest on the next bar inside the music budget', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.startMusic(FOREST);
    advance(1);
    expect(backend.voices).toHaveLength(0);
    director.onBeat({ beatIndex: 2, beatInBar: 2, beatsPerBar: 4, bpm: 70, gameTime: 1.7 });
    const beatTime = backend.currentTime;
    advance(30);
    const notes = backend.voices.filter((voice) => voice.start.patch.instrument);
    expect(notes.length).toBeGreaterThan(50);
    expect(notes.every((voice) => voice.start.group !== null)).toBe(true);
    const first = Math.min(...notes.map((voice) => voice.start.when));
    expect(first).toBeCloseTo(beatTime + 2 * (60 / 70), 5);
    expect(director.voiceStats().music).toBeLessThanOrEqual(24);
  });

  it('free-runs without beats after the wait time (music never depends on the game)', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.startMusic(FOREST);
    advance(5);
    expect(backend.voices.length).toBeGreaterThan(0);
  });

  it('ignores boss beats for region music and fades out on stop', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.startMusic(FOREST);
    director.onBeat({ beatIndex: 0, beatInBar: 0, beatsPerBar: 4, bpm: 70, gameTime: 0, bossId: 'bone_king' as never, phase: 0 });
    advance(1);
    expect(backend.voices).toHaveLength(0);
    advance(5);
    director.stopMusic(1);
    const group = backend.groups[0];
    expect(group?.fades.at(-1)).toMatchObject({ gain: 0, duration: 1 });
    expect(group?.disposedAt).toBeCloseTo(backend.currentTime + 1);
    const count = backend.voices.length;
    advance(5);
    expect(backend.voices.length).toBe(count);
  });

  it('suspends music planning while muted-suspended', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.startMusic(FOREST);
    advance(4);
    director.setMuted(true);
    advance(2.5);
    const count = backend.voices.length;
    advance(10);
    expect(backend.voices.length).toBe(count);
  });
});

describe('AudioDirector – dispose', () => {
  it('closes the context once, stops timers and ignores later calls', async () => {
    const { director, backend, scheduler } = setup();
    await director.unlock();
    director.startMusic(FOREST);
    director.dispose();
    director.dispose();
    expect(backend.closeCalls).toBe(1);
    expect(scheduler.pending).toBe(0);
    director.playSfx(HIT);
    await director.unlock();
    expect(director.isUnlocked).toBe(false);
  });
});

describe('Web Audio backend (fake context)', () => {
  it('bakes baked patches off-line and plays them as one cheap source', async () => {
    const globals = fakeAudioGlobals();
    vi.stubGlobal('AudioContext', globals.FakeAudioContext);
    vi.stubGlobal('OfflineAudioContext', globals.FakeOfflineAudioContext);
    const port = createAudioModule().createAudio({ content: audioRegistry(), settings: DEFAULT_SETTINGS.audio, seed: 1 });
    await port.unlock();
    for (let index = 0; index < 200 && globals.offlineRenders < 1; index += 1) {
      await Promise.resolve();
    }
    // Let the baking loop finish.
    for (let index = 0; index < 2000; index += 1) {
      await Promise.resolve();
    }
    const stats = globals.created[0]?.stats;
    expect(stats).toBeDefined();
    const before = { ...(stats ?? { nodes: 0, sources: 0 }) };
    port.playSfx('sound:ui_confirm');
    const baked = { nodes: (stats?.nodes ?? 0) - before.nodes, sources: (stats?.sources ?? 0) - before.sources };
    expect(globals.offlineRenders).toBeGreaterThan(0);
    expect(baked).toEqual({ nodes: 2, sources: 1 });
    const beforeLive = { ...(stats ?? { nodes: 0, sources: 0 }) };
    port.playSfx('sound:sfx_telegraph_minor', { pan: 0.5 });
    expect((stats?.nodes ?? 0) - beforeLive.nodes).toBeGreaterThan(2);
    port.dispose();
  });
});
