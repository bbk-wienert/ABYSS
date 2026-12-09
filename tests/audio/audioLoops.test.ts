import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioDirector, createAudioModule } from '@/audio';
import { compilePatch } from '@/audio/synth/patchCompiler';
import { buildVoice, createGraphResources, voiceTiming } from '@/audio/backend/voiceGraph';
import { saturationCurve } from '@/audio/backend/dsp';
import { createWebAudioBackend } from '@/audio/backend/webAudioBackend';
import { soundPatches } from '@/data/audio';
import { soundId, type SoundPatchDef, type SoundRef } from '@/shared/content';
import { DEFAULT_SETTINGS } from '@/shared/state';
import { FakeBackend, FakeScheduler, audioRegistry, createFakeContext, fakeAudioGlobals } from './fakes';

/* Loops (TA 17.3 SoundLoopCue, AUDIO 3.7, 8.10) and PlaySfxOptions.duration. */

const AURA: SoundRef = 'sound:amb_form_aura_loop';
const AURA_ID = 'amb_form_aura_loop';

/** Test loop with all three live targets. */
const PROBE: SoundPatchDef = {
  id: soundId('amb_test_probe_loop'),
  bus: 'region',
  priority: 'ambient',
  render: 'live',
  volumeDb: -12,
  voiceLimit: 1,
  steal: 'none',
  loop: true,
  layers: [
    {
      source: { kind: 'osc', wave: 'sine', freq: 220 },
      filter: { type: 'lowpass', freq: 1000, q: 1 },
      amp: { a: 0.1, d: 0.1, s: 0.8, r: 0.4 },
    },
  ],
  params: {
    inputs: {
      strength: { target: 'gain', in: [0, 10], out: [0, 1], initial: 5 },
      speed: { target: 'pitch', in: [0, 1], out: [-1200, 1200], initial: 0.5 },
      glow: { target: 'filter', in: [0, 1], out: [0, 600] },
    },
  },
  captionKey: null,
  visualCue: null,
};

function setup(extra: readonly SoundPatchDef[] = []) {
  const backend = new FakeBackend();
  const scheduler = new FakeScheduler();
  const warn = vi.fn();
  const director = new AudioDirector(
    { content: audioRegistry([...soundPatches, ...extra]), settings: DEFAULT_SETTINGS.audio, seed: 7 },
    { backendFactory: () => backend, scheduler, warn },
  );
  const advance = (seconds: number): void => {
    const startMs = scheduler.now;
    const startAudio = backend.currentTime;
    scheduler.advance(seconds * 1000, (nowMs) => {
      backend.currentTime = startAudio + (nowMs - startMs) / 1000;
    });
    backend.currentTime = startAudio + seconds;
  };
  return { director, backend, scheduler, warn, advance };
}

describe('AudioDirector – loop lifecycle', () => {
  it('starts one endless voice per id, ignores a second start and unknown ids', async () => {
    const { director, backend, warn } = setup();
    await director.unlock();
    director.startLoop(1, AURA, { pan: 0.25 });
    director.startLoop(1, AURA);
    director.updateLoop(99, { pan: 1 });
    director.stopLoop(99);
    const voices = backend.voicesOf(AURA_ID);
    expect(voices).toHaveLength(1);
    expect(voices[0]?.start.noteLength).toBe(Infinity);
    expect(voices[0]?.start.pan).toBe(0.25);
    expect(voices[0]?.start.controls).toEqual({ gain: 0.6, pitch: 0, filter: 0 });
    expect(director.voiceStats().sfx).toBe(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it('stops with the patch release by default and keeps the slot busy until silent', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.startLoop(1, AURA);
    advance(1);
    director.stopLoop(1);
    const voice = backend.voicesOf(AURA_ID)[0];
    expect(voice?.stoppedAt).toBeCloseTo(1);
    expect(voice?.stopFade).toBeCloseTo(0.6);
    expect(director.voiceStats().sfx).toBe(1);
    advance(0.7);
    expect(director.voiceStats().sfx).toBe(0);
    // The id is free again.
    director.startLoop(1, AURA);
    expect(backend.voicesOf(AURA_ID)).toHaveLength(2);
  });

  it('uses an explicit fadeOut and stops all loops at once', async () => {
    const { director, backend } = setup([PROBE]);
    await director.unlock();
    director.startLoop(1, AURA);
    director.startLoop(2, AURA);
    director.startLoop(3, 'sound:amb_test_probe_loop');
    director.stopLoop(2, 2);
    expect(backend.voicesOf(AURA_ID)[1]?.stopFade).toBe(2);
    director.stopAllLoops(0.5);
    expect(backend.voices.every((voice) => voice.stoppedAt !== null)).toBe(true);
    expect(backend.voicesOf(AURA_ID)[0]?.stopFade).toBe(0.5);
    director.updateLoop(1, { pan: 0.5 });
    expect(backend.voicesOf(AURA_ID)[0]?.pans).toEqual([]);
  });

  it('refuses one-shots and unknown sounds for startLoop and loops for playSfx', async () => {
    const { director, backend, warn } = setup();
    await director.unlock();
    director.startLoop(1, 'sound:sfx_player_dash');
    director.startLoop(2, 'sound:inst_celesta');
    director.startLoop(3, 'sound:nope');
    director.playSfx(AURA);
    expect(backend.voices).toHaveLength(0);
    expect(warn).toHaveBeenCalledTimes(4);
    expect(String(warn.mock.calls[3]?.[0])).toContain('startLoop');
  });
});

describe('AudioDirector – loops before unlock, mute and pause', () => {
  it('remembers loops before unlock with their latest values; stopped ones never start', async () => {
    const { director, backend } = setup();
    director.startLoop(1, AURA, { params: { count: 4 } });
    director.startLoop(2, AURA);
    director.updateLoop(1, { pan: -0.5 });
    director.stopLoop(2);
    director.setLoopsPaused(true);
    expect(backend.voices).toHaveLength(0);
    await director.unlock();
    const voices = backend.voicesOf(AURA_ID);
    expect(voices).toHaveLength(1);
    expect(voices[0]?.start.pan).toBe(-0.5);
    expect(voices[0]?.start.controls?.gain).toBeCloseTo(1);
    // Paused before unlock → starts silent.
    expect(voices[0]?.start.gain).toBe(0);
  });

  it('keeps loops running (silently) while muted, also after the context is suspended', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.setMuted(true);
    director.startLoop(1, AURA);
    advance(3);
    expect(backend.suspendCalls).toBe(1);
    director.startLoop(2, AURA);
    const voices = backend.voicesOf(AURA_ID);
    expect(voices).toHaveLength(2);
    expect(voices.every((voice) => voice.stoppedAt === null && voice.start.gain > 0)).toBe(true);
  });

  it('pauses by fading to 0 and resumes the same voice (AUDIO 3.7)', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.startLoop(1, AURA);
    const voice = backend.voicesOf(AURA_ID)[0];
    const gain = voice?.start.gain ?? 0;
    director.setLoopsPaused(true);
    director.setLoopsPaused(true);
    advance(5);
    director.startLoop(2, AURA);
    director.setLoopsPaused(false);
    expect(voice?.gains).toEqual([gain, 0, gain]);
    expect(voice?.stoppedAt).toBeNull();
    const second = backend.voicesOf(AURA_ID)[1];
    expect(second?.start.gain).toBe(0);
    expect(second?.gains.at(-1)).toBe(gain);
    expect(backend.voicesOf(AURA_ID)).toHaveLength(2);
  });
});

describe('AudioDirector – loop params (≤ 10 Hz, AUDIO 8.10)', () => {
  it('maps inputs onto gain, pitch and filter and ignores unknown names', async () => {
    const { director, backend, advance } = setup([PROBE]);
    await director.unlock();
    director.startLoop(1, 'sound:amb_test_probe_loop', { params: { speed: 1, unknown: 3 } });
    const voice = backend.voicesOf('amb_test_probe_loop')[0];
    expect(voice?.start.controls).toEqual({ gain: 0.5, pitch: 1200, filter: 0 });
    // Same instant as the start → throttled, applied by the next due tick.
    director.updateLoop(1, { params: { strength: 20, glow: 0.5, speed: -4 } });
    expect(voice?.controls).toEqual([]);
    advance(0.15);
    // Clamped to the input ranges.
    expect(voice?.controls.map(({ target, value }) => ({ target, value }))).toEqual([
      { target: 'gain', value: 1 },
      { target: 'pitch', value: -1200 },
      { target: 'filter', value: 300 },
    ]);
    expect(voice?.controls[0]?.when).toBeGreaterThanOrEqual(0.1);
  });

  it('applies at most every 0.1 s per loop and delivers the latest value on the tick', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.startLoop(1, AURA);
    const voice = backend.voicesOf(AURA_ID)[0];
    for (let frame = 0; frame < 60; frame += 1) {
      director.updateLoop(1, { pan: frame / 60, params: { count: 1 + (frame % 4) } });
      advance(1 / 60);
    }
    // One second of 60 Hz updates → about 10 applies, never two within 0.1 s.
    const times = (voice?.controls ?? []).filter((entry) => entry.target === 'gain').map((entry) => entry.when);
    expect(times.length).toBeGreaterThanOrEqual(8);
    expect(times.length).toBeLessThanOrEqual(11);
    for (let index = 1; index < times.length; index += 1) {
      expect((times[index] ?? 0) - (times[index - 1] ?? 0)).toBeGreaterThanOrEqual(0.1 - 1e-9);
    }
    advance(0.2);
    expect(voice?.pans.at(-1)).toBeCloseTo(59 / 60);
  });
});

describe('AudioDirector – dropped and lost loop voices', () => {
  it('counts refused loop starts once, retries and restarts when room is free', async () => {
    const { director, backend, advance } = setup([PROBE]);
    await director.unlock();
    director.startLoop(1, 'sound:amb_test_probe_loop');
    // voiceLimit 1 and steal none → the second loop of the same patch is refused.
    director.startLoop(2, 'sound:amb_test_probe_loop');
    expect(director.voiceStats().dropped).toBe(1);
    advance(1);
    expect(director.voiceStats().dropped).toBe(1);
    expect(backend.voicesOf('amb_test_probe_loop')).toHaveLength(1);
    director.stopLoop(1, 0.1);
    advance(0.5);
    expect(backend.voicesOf('amb_test_probe_loop')).toHaveLength(2);
    expect(director.voiceStats().dropped).toBe(1);
  });

  it('counts stolen voices, not minInterval', async () => {
    const { director } = setup();
    await director.unlock();
    director.playSfx('sound:sfx_player_hurt_small');
    director.playSfx('sound:sfx_player_hurt_small');
    expect(director.voiceStats().dropped).toBe(0);
    // voiceLimit 4, steal oldest, no minInterval → the fifth start steals one voice.
    for (let index = 0; index < 5; index += 1) {
      director.playSfx('sound:sfx_telegraph_tick');
    }
    expect(director.voiceStats().dropped).toBe(1);
  });

  it('lets a new loop steal an old one without ping-pong between the loops', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.startLoop(1, AURA);
    director.startLoop(2, AURA);
    director.startLoop(3, AURA);
    advance(3);
    // voiceLimit 2: loop 1 lost its voice and waits; the retries never steal.
    expect(backend.voicesOf(AURA_ID)).toHaveLength(3);
    expect(director.voiceStats().dropped).toBe(1);
    director.stopLoop(3);
    advance(1);
    const voices = backend.voicesOf(AURA_ID);
    expect(voices).toHaveLength(4);
    expect(voices[3]?.stoppedAt).toBeNull();
    expect(director.voiceStats().dropped).toBe(1);
  });

  it('reports dropped = 0 before unlock', () => {
    const { director } = setup();
    expect(director.voiceStats()).toEqual({ sfx: 0, music: 0, ambience: 0, ui: 0, dropped: 0 });
  });
});

describe('PlaySfxOptions.duration (telegraphs, real time)', () => {
  it('stretches live patches with a duration input within their range', async () => {
    const { director, backend, advance } = setup();
    await director.unlock();
    director.playSfx('sound:sfx_telegraph_minor', { duration: 1.8 });
    advance(0.5);
    director.playSfx('sound:sfx_telegraph_minor', { duration: 100 });
    advance(0.5);
    director.playSfx('sound:sfx_telegraph_minor');
    const scales = backend.voicesOf('sfx_telegraph_minor').map((voice) => voice.start.timeScale);
    expect(scales[0]).toBeCloseTo(3);
    expect(scales[1]).toBeCloseTo(10);
    expect(scales[2]).toBeCloseTo(1);
    // The voice occupies its slot for the stretched length.
    expect(director.voiceStats().sfx).toBe(3);
    advance(1.5);
    expect(director.voiceStats().sfx).toBe(1);
  });

  it('ignores duration for patches without a duration input', async () => {
    const { director, backend } = setup();
    await director.unlock();
    director.playSfx('sound:sfx_player_dash', { duration: 3 });
    expect(backend.voicesOf('sfx_player_dash')[0]?.start.timeScale).toBe(1);
  });

  it('scales the graph timing (envelope, glide, length)', () => {
    const def = soundPatches.find((patch) => patch.id === 'sfx_telegraph_minor');
    expect(def).toBeDefined();
    const { patch, issues } = compilePatch(def as SoundPatchDef);
    expect(issues).toEqual([]);
    expect(patch.durationInput).toEqual({ min: 0.3, max: 6 });
    const start = { patch, variant: 0, when: 2, noteLength: 0, frequency: 0, pitch: 1, gain: 1, pan: 0, group: null };
    expect(voiceTiming({ ...start, timeScale: 2 }).end - voiceTiming(start).end).toBeCloseTo(0.6);
  });
});

describe('Loop patches – compiler and graph', () => {
  it('compiles inputs and reports misuse', () => {
    const aura = compilePatch(soundPatches.find((patch) => patch.id === AURA_ID) as SoundPatchDef);
    expect(aura.issues).toEqual([]);
    expect(aura.patch.inputs.map((input) => input.name)).toEqual(['count', 'level']);
    const bad = compilePatch({
      ...PROBE,
      id: soundId('amb_bad'),
      loop: undefined,
      duration: 1,
      render: 'baked',
      params: { duration: { min: 0.2, max: 2 }, inputs: { x: { target: 'volume', in: [1, 1] } } },
    } as unknown as SoundPatchDef);
    expect(bad.issues.join('\n')).toMatch(/inputs: live inputs are for loops only/);
    expect(bad.issues.join('\n')).toMatch(/needs render 'live'/);
    expect(bad.issues.join('\n')).toMatch(/target/);
    expect(bad.patch.live).toBe(true);
  });

  it('builds a controlled voice with a panner and one control node per used target', () => {
    const { patch } = compilePatch(PROBE);
    const { ctx, stats } = createFakeContext();
    const noise = ctx.createBuffer(1, 96000, 48000) as unknown as AudioBuffer;
    const resources = createGraphResources(
      ctx as unknown as BaseAudioContext,
      { white: noise, pink: noise, brown: noise },
      { soft: saturationCurve('soft'), hard: saturationCurve('hard') },
    );
    const destination = ctx.createGain() as unknown as AudioNode;
    const base = { patch, variant: 0, when: 0, noteLength: Infinity, frequency: 0, pitch: 1, gain: 0.5, pan: 0, group: null };
    const plain = buildVoice(resources, base, destination, null);
    expect(plain.controls).toBeNull();
    expect(plain.endTime).toBe(Infinity);
    const before = stats.sources;
    const voice = buildVoice(resources, { ...base, controls: { gain: 0.5, pitch: 0, filter: 0 } }, destination, null);
    expect(voice.controls?.panner).not.toBeNull();
    expect(voice.controls?.gain).not.toBeNull();
    expect(voice.controls?.pitch).not.toBeNull();
    expect(voice.controls?.filter).not.toBeNull();
    // Oscillator + two control sources.
    expect(stats.sources - before).toBe(3);
  });
});

describe('Loops on the Web Audio backend (fake context)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts, updates, pauses and stops a loop with valid automation values', async () => {
    const globals = fakeAudioGlobals();
    vi.stubGlobal('AudioContext', globals.FakeAudioContext);
    vi.stubGlobal('OfflineAudioContext', globals.FakeOfflineAudioContext);
    const port = createAudioModule().createAudio({
      content: audioRegistry([...soundPatches, PROBE]),
      settings: DEFAULT_SETTINGS.audio,
      seed: 3,
    });
    port.startLoop?.(1, AURA, { pan: -0.3, params: { count: 2 } });
    await port.unlock();
    const stats = globals.created[0]?.stats;
    expect(stats?.sources ?? 0).toBeGreaterThan(0);
    port.startLoop?.(2, 'sound:amb_test_probe_loop');
    port.updateLoop?.(2, { pan: 0.8, params: { strength: 2, speed: 0.1, glow: 1 } });
    port.setLoopsPaused?.(true);
    port.setLoopsPaused?.(false);
    port.playSfx('sound:sfx_telegraph_major', { duration: 2.5 });
    port.stopLoop?.(1);
    port.stopAllLoops?.(0.2);
    expect(port.voiceStats().dropped).toBe(0);
    port.dispose();
  });

  it('drives pan and live targets through the voice handle', () => {
    const globals = fakeAudioGlobals();
    vi.stubGlobal('AudioContext', globals.FakeAudioContext);
    const backend = createWebAudioBackend();
    expect(backend).not.toBeNull();
    const { patch } = compilePatch(PROBE);
    const handle = backend?.startVoice({
      patch,
      variant: 0,
      when: 0,
      noteLength: Infinity,
      frequency: 0,
      pitch: 1,
      gain: 0.5,
      pan: 0,
      group: null,
      controls: { gain: 1, pitch: 0, filter: 0 },
    });
    expect(() => {
      handle?.setPan(2, 0.1);
      handle?.setControl('gain', 0.3, 0.1);
      handle?.setControl('pitch', -700, 0.1);
      handle?.setControl('filter', 1200, 0.1);
      handle?.setControl('gain', Number.NaN, 0.1);
      handle?.stop(0.2, 0.6);
    }).not.toThrow();
  });
});
