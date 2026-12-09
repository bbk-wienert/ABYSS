import type {
  AudioBackend,
  BackendState,
  MusicGroup,
  TickScheduler,
  VoiceHandle,
  VoiceStart,
} from '@/audio';
import { musicPieces, soundPatches } from '@/data/audio';
import type { AudioUserBusId, ContentBundle, ContentRegistry, MusicPieceDef, SoundPatchDef } from '@/shared/content';
import { createRegistry } from '@/shared/content';

/* Test doubles for the audio layer: no browser, no Web Audio, manual time. */

export interface FakeVoice {
  readonly start: VoiceStart;
  stoppedAt: number | null;
  /** Fade passed to `stop` (undefined = default steal fade). */
  stopFade: number | undefined;
  readonly gains: number[];
  readonly pans: number[];
  readonly controls: { target: string; value: number; when: number }[];
}

export class FakeBackend implements AudioBackend {
  currentTime = 0;
  outputLatency = 0;
  state: BackendState = 'suspended';
  blockResume = false;
  readonly voices: FakeVoice[] = [];
  readonly busGains = new Map<AudioUserBusId, number>();
  readonly groups: { fades: { gain: number; when: number; duration: number }[]; disposedAt: number | null }[] = [];
  readonly baked = new Set<string>();
  prepared = 0;
  suspendCalls = 0;
  resumeCalls = 0;
  closeCalls = 0;

  resume(): Promise<void> {
    this.resumeCalls += 1;
    if (!this.blockResume) {
      this.state = 'running';
    }
    return Promise.resolve();
  }

  suspend(): Promise<void> {
    this.suspendCalls += 1;
    this.state = 'suspended';
    return Promise.resolve();
  }

  close(): Promise<void> {
    this.closeCalls += 1;
    this.state = 'closed';
    return Promise.resolve();
  }

  setBusGain(bus: AudioUserBusId, gain: number): void {
    this.busGains.set(bus, gain);
  }

  prepare(): void {
    this.prepared += 1;
  }

  isBaked(patch: { readonly id: string }): boolean {
    return this.baked.has(patch.id);
  }

  startVoice(start: VoiceStart): VoiceHandle {
    const voice: FakeVoice = {
      // Snapshot: the director reuses its controls object for later updates.
      start: start.controls ? { ...start, controls: { ...start.controls } } : { ...start },
      stoppedAt: null,
      stopFade: undefined,
      gains: [start.gain],
      pans: [],
      controls: [],
    };
    this.voices.push(voice);
    return {
      setGain: (gain) => {
        voice.gains.push(gain);
      },
      stop: (when, fade) => {
        voice.stoppedAt = when;
        voice.stopFade = fade;
      },
      setPan: (pan) => {
        voice.pans.push(pan);
      },
      setControl: (target, value, when) => {
        voice.controls.push({ target, value, when });
      },
    };
  }

  createMusicGroup(): MusicGroup {
    const group = { fades: [] as { gain: number; when: number; duration: number }[], disposedAt: null as number | null };
    this.groups.push(group);
    return {
      fadeTo: (gain, when, duration) => {
        group.fades.push({ gain, when, duration });
      },
      dispose: (when) => {
        group.disposedAt = when;
      },
    };
  }

  voicesOf(id: string): FakeVoice[] {
    return this.voices.filter((voice) => voice.start.patch.id === id);
  }
}

/** Manual timers: `advance(ms)` runs due callbacks in order. */
export class FakeScheduler implements TickScheduler {
  now = 0;
  private timers: { due: number; interval: number | null; callback: () => void; cancelled: boolean }[] = [];

  every(intervalMs: number, callback: () => void): () => void {
    const timer = { due: this.now + intervalMs, interval: intervalMs, callback, cancelled: false };
    this.timers.push(timer);
    return () => {
      timer.cancelled = true;
    };
  }

  after(delayMs: number, callback: () => void): () => void {
    const timer = { due: this.now + delayMs, interval: null, callback, cancelled: false };
    this.timers.push(timer);
    return () => {
      timer.cancelled = true;
    };
  }

  get pending(): number {
    return this.timers.filter((timer) => !timer.cancelled).length;
  }

  advance(ms: number, onStep?: (now: number) => void): void {
    const end = this.now + ms;
    for (;;) {
      const next = this.timers
        .filter((timer) => !timer.cancelled && timer.due <= end)
        .sort((a, b) => a.due - b.due)[0];
      if (next === undefined) {
        break;
      }
      this.now = next.due;
      onStep?.(this.now);
      if (next.interval === null) {
        next.cancelled = true;
      } else {
        next.due += next.interval;
      }
      next.callback();
    }
    this.now = end;
    this.timers = this.timers.filter((timer) => !timer.cancelled);
  }
}

/** Content registry with only the audio kinds filled (other agents' data stays out of these tests). */
export function audioBundle(
  sound: readonly SoundPatchDef[] = soundPatches,
  music: readonly MusicPieceDef[] = musicPieces,
): ContentBundle {
  return {
    attribute: [],
    class: [],
    weapon: [],
    ability: [],
    enemy: [],
    region: [],
    status_effect: [],
    player_state: [],
    passive: [],
    relic: [],
    specialization: [],
    boss: [],
    sound,
    music,
  };
}

export function audioRegistry(sound?: readonly SoundPatchDef[], music?: readonly MusicPieceDef[]): ContentRegistry {
  return createRegistry(audioBundle(sound, music));
}

/* ---- Minimal fake of the Web Audio node API (graph tests) ---- */

export interface FakeAudioStats {
  nodes: number;
  sources: number;
}

function checkFinite(value: number, what: string): void {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${what} must be finite, got ${String(value)}`);
  }
}

function fakeParam(initial = 0) {
  const param = {
    value: initial,
    setValueAtTime(value: number, time: number) {
      checkFinite(value, 'value');
      checkFinite(time, 'time');
      return param;
    },
    linearRampToValueAtTime(value: number, time: number) {
      checkFinite(value, 'value');
      checkFinite(time, 'time');
      return param;
    },
    exponentialRampToValueAtTime(value: number, time: number) {
      checkFinite(time, 'time');
      if (!(value > 0)) {
        throw new RangeError(`exponential ramp target must be > 0, got ${String(value)}`);
      }
      return param;
    },
    setTargetAtTime(value: number, time: number, constant: number) {
      checkFinite(value, 'value');
      checkFinite(time, 'time');
      checkFinite(constant, 'timeConstant');
      return param;
    },
    cancelScheduledValues(time: number) {
      checkFinite(time, 'time');
      return param;
    },
  };
  return param;
}

function fakeNode(stats: FakeAudioStats, extra: Record<string, unknown>, source = false) {
  stats.nodes += 1;
  if (source) {
    stats.sources += 1;
  }
  return {
    connect: () => undefined,
    disconnect: () => undefined,
    onended: null as unknown,
    ...(source
      ? {
          start: (time = 0) => {
            checkFinite(time, 'start time');
          },
          stop: (time = 0) => {
            checkFinite(time, 'stop time');
          },
        }
      : {}),
    ...extra,
  };
}

function fakeBuffer(channels: number, length: number, sampleRate: number) {
  const data = Array.from({ length: channels }, () => new Float32Array(length));
  return {
    duration: length / sampleRate,
    length,
    sampleRate,
    numberOfChannels: channels,
    getChannelData: (index: number) => data[index] ?? new Float32Array(length),
  };
}

/** Fake BaseAudioContext: counts nodes and validates automation values. */
export function createFakeContext(sampleRate = 48000) {
  const stats: FakeAudioStats = { nodes: 0, sources: 0 };
  const ctx = {
    sampleRate,
    currentTime: 0,
    state: 'suspended' as string,
    destination: fakeNode(stats, {}),
    createGain: () => fakeNode(stats, { gain: fakeParam(1) }),
    createOscillator: () =>
      fakeNode(stats, { type: 'sine', frequency: fakeParam(440), detune: fakeParam(0), setPeriodicWave: () => undefined }, true),
    createBufferSource: () =>
      fakeNode(stats, { buffer: null, loop: false, playbackRate: fakeParam(1), detune: fakeParam(0) }, true),
    createBiquadFilter: () =>
      fakeNode(stats, { type: 'lowpass', frequency: fakeParam(350), Q: fakeParam(1), gain: fakeParam(0), detune: fakeParam(0) }),
    createConstantSource: () => fakeNode(stats, { offset: fakeParam(1) }, true),
    createStereoPanner: () => fakeNode(stats, { pan: fakeParam(0) }),
    createWaveShaper: () => fakeNode(stats, { curve: null }),
    createDelay: () => fakeNode(stats, { delayTime: fakeParam(0) }),
    createConvolver: () => fakeNode(stats, { buffer: null }),
    createDynamicsCompressor: () =>
      fakeNode(stats, {
        threshold: fakeParam(),
        knee: fakeParam(),
        ratio: fakeParam(),
        attack: fakeParam(),
        release: fakeParam(),
      }),
    createPeriodicWave: () => ({}),
    createBuffer: (channels: number, length: number, rate: number) => fakeBuffer(channels, length, rate),
    resume() {
      ctx.state = 'running';
      return Promise.resolve();
    },
    suspend() {
      ctx.state = 'suspended';
      return Promise.resolve();
    },
    close() {
      ctx.state = 'closed';
      return Promise.resolve();
    },
  };
  return { ctx, stats };
}

/** Constructor stubs for `AudioContext` / `OfflineAudioContext` built on the fake. */
export function fakeAudioGlobals() {
  const created: ReturnType<typeof createFakeContext>[] = [];
  class FakeAudioContext {
    constructor() {
      const fake = createFakeContext();
      created.push(fake);
      return fake.ctx as unknown as FakeAudioContext;
    }
  }
  let offlineRenders = 0;
  class FakeOfflineAudioContext {
    constructor(channels: number, length: number, sampleRate: number) {
      const fake = createFakeContext(sampleRate);
      return Object.assign(fake.ctx, {
        startRendering: () => {
          offlineRenders += 1;
          return Promise.resolve(fakeBuffer(channels, length, sampleRate));
        },
      }) as unknown as FakeOfflineAudioContext;
    }
  }
  return {
    FakeAudioContext,
    FakeOfflineAudioContext,
    created,
    get offlineRenders() {
      return offlineRenders;
    },
  };
}
