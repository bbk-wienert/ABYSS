import { AUDIO_PATCH_BUS_IDS, AUDIO_USER_BUS_IDS, type AudioPatchBusId, type AudioUserBusId } from '@/shared/content';
import { CONTROL_SMOOTHING, PATCH_BUS_ROUTING, STEAL_FADE, dbToGain } from '../mix';
import type { CompiledPatch } from '../synth/synthTypes';
import type { AudioBackend, BackendState, MusicGroup, VoiceHandle, VoiceStart } from './audioBackend';
import { NOISE_SECONDS, fillImpulseResponse, fillNoise, saturationCurve } from './dsp';
import { buildVoice, createGraphResources, type GraphResources, type VoiceControls } from './voiceGraph';

/*
 * Web Audio implementation of AudioBackend (AUDIO_DESIGN.md 8.2, 8.3, 8.8, 7.1).
 * One AudioContext for the whole app, created by the factory inside the first
 * user gesture. MixGraph: patch buses → user buses → master → limiter.
 */

type WebkitWindow = typeof globalThis & { webkitAudioContext?: typeof AudioContext };

const REVERB_SECONDS = 2.4;
const REVERB_RETURN_DB = -6;

/** Factory for the director; returns null if Web Audio is missing. */
export function createWebAudioBackend(): AudioBackend | null {
  const scope = globalThis as WebkitWindow;
  const Context = scope.AudioContext ?? scope.webkitAudioContext;
  if (Context === undefined) {
    return null;
  }
  return new WebAudioBackend(new Context({ latencyHint: 'interactive' }));
}

class WebAudioBackend implements AudioBackend {
  private readonly ctx: AudioContext;
  private readonly resources: GraphResources;
  private readonly userBuses: Record<AudioUserBusId, GainNode>;
  private readonly patchBuses: Record<AudioPatchBusId, GainNode>;
  private readonly reverbInput: AudioNode;
  private readonly baked = new Map<string, AudioBuffer[]>();
  private readonly noiseBuffers: Record<'white' | 'pink' | 'brown', AudioBuffer>;
  private readonly curves: Record<'soft' | 'hard', Float32Array<ArrayBuffer>>;
  private baking = false;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    const noise = (color: 'white' | 'pink' | 'brown', seed: number): AudioBuffer => {
      const buffer = ctx.createBuffer(1, Math.round(NOISE_SECONDS * ctx.sampleRate), ctx.sampleRate);
      fillNoise(buffer.getChannelData(0), color, seed);
      return buffer;
    };
    this.noiseBuffers = { white: noise('white', 11), pink: noise('pink', 23), brown: noise('brown', 37) };
    this.curves = { soft: saturationCurve('soft'), hard: saturationCurve('hard') };
    this.resources = createGraphResources(ctx, this.noiseBuffers, this.curves);

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    limiter.connect(ctx.destination);

    const userBuses = {} as Record<AudioUserBusId, GainNode>;
    for (const bus of AUDIO_USER_BUS_IDS) {
      const node = ctx.createGain();
      node.gain.value = 0;
      node.connect(bus === 'master' ? limiter : userBuses.master);
      userBuses[bus] = node;
    }
    this.userBuses = userBuses;

    const patchBuses = {} as Record<AudioPatchBusId, GainNode>;
    for (const bus of AUDIO_PATCH_BUS_IDS) {
      const routing = PATCH_BUS_ROUTING[bus];
      const node = ctx.createGain();
      node.gain.value = dbToGain(routing.db);
      node.connect(userBuses[routing.parent]);
      patchBuses[bus] = node;
    }
    this.patchBuses = patchBuses;

    // One hall for the music bus (AUDIO 2.2, 8.9: ≤ 2 convolvers, SFX stay dry).
    const convolver = ctx.createConvolver();
    const ir = ctx.createBuffer(2, Math.round(REVERB_SECONDS * ctx.sampleRate), ctx.sampleRate);
    fillImpulseResponse(ir.getChannelData(0), ir.getChannelData(1), ctx.sampleRate, 53);
    convolver.buffer = ir;
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = dbToGain(REVERB_RETURN_DB);
    convolver.connect(reverbReturn);
    reverbReturn.connect(patchBuses.music);
    this.reverbInput = convolver;
  }

  get currentTime(): number {
    return this.ctx.currentTime;
  }

  get outputLatency(): number {
    const latency = (this.ctx as AudioContext & { outputLatency?: number }).outputLatency;
    return typeof latency === 'number' && Number.isFinite(latency) ? latency : 0;
  }

  get state(): BackendState {
    const state = this.ctx.state as string;
    return state === 'running' ? 'running' : state === 'closed' ? 'closed' : 'suspended';
  }

  resume(): Promise<void> {
    return this.ctx.resume();
  }

  suspend(): Promise<void> {
    return this.ctx.suspend();
  }

  close(): Promise<void> {
    this.baked.clear();
    return this.ctx.close();
  }

  setBusGain(bus: AudioUserBusId, gain: number, rampTime: number): void {
    const param = this.userBuses[bus].gain;
    const now = this.ctx.currentTime;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(gain, now + Math.max(0.001, rampTime));
  }

  prepare(patches: readonly CompiledPatch[]): void {
    if (this.baking) {
      return;
    }
    const OfflineContext = (globalThis as typeof globalThis & { OfflineAudioContext?: typeof OfflineAudioContext })
      .OfflineAudioContext;
    if (OfflineContext === undefined) {
      return;
    }
    this.baking = true;
    void this.bakeAll(patches, OfflineContext).finally(() => {
      this.baking = false;
    });
  }

  isBaked(patch: CompiledPatch, variant: number): boolean {
    return this.baked.get(patch.id)?.[variant] !== undefined;
  }

  startVoice(start: VoiceStart): VoiceHandle {
    const destination = start.group !== null ? (start.group as WebMusicGroup).node : this.patchBuses[start.patch.bus];
    const buffer = this.baked.get(start.patch.id)?.[start.variant];
    if (buffer !== undefined && !start.patch.live) {
      return this.startBaked(buffer, start, destination);
    }
    const reverb = start.patch.bus === 'music' ? this.reverbInput : null;
    const voice = buildVoice(this.resources, start, destination, reverb);
    const first = voice.sources[0];
    if (first !== undefined) {
      first.onended = () => {
        for (const node of voice.nodes) {
          node.disconnect();
        }
      };
    }
    return createHandle(voice.output, voice.sources, voice.controls);
  }

  createMusicGroup(bus: AudioPatchBusId): MusicGroup {
    const node = this.ctx.createGain();
    node.gain.value = 0;
    node.connect(this.patchBuses[bus]);
    return new WebMusicGroup(this.ctx, node);
  }

  private startBaked(buffer: AudioBuffer, start: VoiceStart, destination: AudioNode): VoiceHandle {
    const ctx = this.ctx;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = start.pitch;
    const output = ctx.createGain();
    output.gain.value = start.gain;
    source.connect(output);
    let panner: StereoPannerNode | null = null;
    if (start.pan !== 0) {
      panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, start.pan));
      output.connect(panner);
      panner.connect(destination);
    } else {
      output.connect(destination);
    }
    source.onended = () => {
      source.disconnect();
      output.disconnect();
      panner?.disconnect();
    };
    source.start(start.when);
    return createHandle(output, [source], null);
  }

  /** Renders baked patches one after another (AUDIO 8.8: small packets, never waits). */
  private async bakeAll(patches: readonly CompiledPatch[], OfflineContext: typeof OfflineAudioContext): Promise<void> {
    const sampleRate = this.ctx.sampleRate;
    for (const patch of patches) {
      if (patch.live || this.baked.has(patch.id) || this.ctx.state === 'closed') {
        continue;
      }
      const buffers: AudioBuffer[] = [];
      try {
        for (let variant = 0; variant < patch.variants.length; variant += 1) {
          const offline = new OfflineContext(1, Math.ceil((patch.duration + 0.05) * sampleRate), sampleRate);
          const resources = createGraphResources(offline, this.noiseBuffers, this.curves);
          const start: VoiceStart = {
            patch,
            variant,
            when: 0,
            noteLength: 0,
            frequency: 0,
            pitch: 1,
            gain: 1,
            pan: 0,
            group: null,
          };
          buildVoice(resources, start, offline.destination, null);
          buffers.push(await offline.startRendering());
        }
        this.baked.set(patch.id, buffers);
      } catch {
        // Stays live (AUDIO 8.8 fallback); never blocks playback.
      }
    }
  }
}

class WebMusicGroup implements MusicGroup {
  readonly node: GainNode;
  private readonly ctx: AudioContext;

  constructor(ctx: AudioContext, node: GainNode) {
    this.ctx = ctx;
    this.node = node;
  }

  fadeTo(gain: number, when: number, duration: number): void {
    const param = this.node.gain;
    const at = Math.max(when, this.ctx.currentTime);
    param.cancelScheduledValues(at);
    param.setValueAtTime(param.value, at);
    param.linearRampToValueAtTime(gain, at + Math.max(0.01, duration));
  }

  dispose(when: number): void {
    const delayMs = Math.max(0, (when - this.ctx.currentTime) * 1000) + 100;
    setTimeout(() => {
      this.node.disconnect();
    }, delayMs);
  }
}

function createHandle(
  output: GainNode,
  sources: readonly AudioScheduledSourceNode[],
  controls: VoiceControls | null,
): VoiceHandle {
  return {
    setGain(gain, when) {
      output.gain.setTargetAtTime(gain, when, 0.01);
    },
    stop(when, fade = STEAL_FADE) {
      const length = Number.isFinite(fade) && fade > 0.005 ? fade : 0.005;
      // Firefox lacks cancelAndHoldAtTime (AUDIO 8.3): cancel + hold the current value.
      const param = output.gain;
      param.cancelScheduledValues(when);
      param.setValueAtTime(param.value, when);
      param.linearRampToValueAtTime(0, when + length);
      for (const source of sources) {
        try {
          source.stop(when + length + 0.005);
        } catch {
          // Already stopped.
        }
      }
    },
    setPan(pan, when) {
      controls?.panner?.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), when, CONTROL_SMOOTHING);
    },
    setControl(target, value, when) {
      if (controls === null || !Number.isFinite(value)) {
        return;
      }
      switch (target) {
        case 'gain':
          controls.gain?.gain.setTargetAtTime(Math.max(0, value), when, CONTROL_SMOOTHING);
          break;
        case 'pitch':
          controls.pitch?.offset.setTargetAtTime(value, when, CONTROL_SMOOTHING);
          break;
        case 'filter':
          controls.filter?.offset.setTargetAtTime(value, when, CONTROL_SMOOTHING);
          break;
      }
    },
  };
}
