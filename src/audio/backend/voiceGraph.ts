import type { VoiceStart } from './audioBackend';
import type { NoiseColor, SynthEnvelope, SynthFilter, SynthLayer, SynthPitch } from '../synth/synthTypes';

/*
 * SynthEngine core (AUDIO_DESIGN.md 8.3): builds the node graph of one voice
 * from a compiled patch on any BaseAudioContext (live AudioContext or the
 * OfflineAudioContext of the PatchBaker). All automation is planned once at
 * start; nothing is touched per frame. Envelopes start and end at 0.
 */

export interface GraphResources {
  readonly context: BaseAudioContext;
  noise(color: NoiseColor): AudioBuffer;
  curve(kind: 'soft' | 'hard'): Float32Array<ArrayBuffer>;
  periodicWave(harmonics: readonly number[]): PeriodicWave;
}

export interface BuiltVoice {
  readonly output: GainNode;
  readonly sources: readonly AudioScheduledSourceNode[];
  readonly nodes: readonly AudioNode[];
  /** Audio time when the voice is silent (Infinity for running loops). */
  readonly endTime: number;
}

/** Floor for exponential ramps (must be > 0). */
const EPSILON = 0.0001;
const MARGIN = 0.02;
let noiseCursor = 0;

export function createGraphResources(
  context: BaseAudioContext,
  noiseBuffers: Readonly<Record<NoiseColor, AudioBuffer>>,
  curves: Readonly<Record<'soft' | 'hard', Float32Array<ArrayBuffer>>>,
): GraphResources {
  const waves = new Map<readonly number[], PeriodicWave>();
  return {
    context,
    noise: (color) => noiseBuffers[color],
    curve: (kind) => curves[kind],
    periodicWave(harmonics) {
      let wave = waves.get(harmonics);
      if (wave === undefined) {
        const real = new Float32Array(harmonics.length + 1);
        const imag = new Float32Array(harmonics.length + 1);
        harmonics.forEach((amplitude, index) => {
          imag[index + 1] = amplitude;
        });
        wave = context.createPeriodicWave(real, imag);
        waves.set(harmonics, wave);
      }
      return wave;
    },
  };
}

/** Times of a voice: one-shots end after `duration`; notes after note-off + release. */
export function voiceTiming(start: VoiceStart): { readonly noteOff: number; readonly end: number } {
  const { patch, when } = start;
  if (patch.loop) {
    const noteOff = when + start.noteLength;
    return { noteOff, end: noteOff + patch.release + MARGIN };
  }
  return { noteOff: Number.NaN, end: when + patch.duration + MARGIN };
}

export function buildVoice(
  resources: GraphResources,
  start: VoiceStart,
  destination: AudioNode,
  reverbInput: AudioNode | null,
): BuiltVoice {
  const ctx = resources.context;
  const { patch } = start;
  const nodes: AudioNode[] = [];
  const sources: AudioScheduledSourceNode[] = [];
  const { noteOff, end } = voiceTiming(start);

  const output = ctx.createGain();
  output.gain.value = start.gain;
  nodes.push(output);
  let tail: AudioNode = output;
  if (start.pan !== 0) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, start.pan));
    output.connect(panner);
    nodes.push(panner);
    tail = panner;
  }
  tail.connect(destination);

  // Insert effects between the layer sum and the output.
  let sum: AudioNode = output;
  for (const fx of patch.fx) {
    if (fx.kind === 'saturate') {
      const drive = ctx.createGain();
      drive.gain.value = 1 + fx.amount * 4;
      const shaper = ctx.createWaveShaper();
      shaper.curve = resources.curve(fx.curve);
      const makeup = ctx.createGain();
      makeup.gain.value = 1 / Math.sqrt(1 + fx.amount * 4);
      drive.connect(shaper);
      shaper.connect(makeup);
      makeup.connect(sum);
      nodes.push(drive, shaper, makeup);
      sum = drive;
    } else if (fx.kind === 'echo') {
      const delay = ctx.createDelay(2);
      delay.delayTime.value = fx.time;
      const feedback = ctx.createGain();
      feedback.gain.value = fx.feedback;
      const wet = ctx.createGain();
      wet.gain.value = fx.mix;
      output.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wet);
      wet.connect(tail === output ? destination : tail);
      nodes.push(delay, feedback, wet);
    } else if (reverbInput !== null && fx.amount > 0) {
      const send = ctx.createGain();
      send.gain.value = fx.amount;
      output.connect(send);
      send.connect(reverbInput);
      nodes.push(send);
    }
  }

  const layers = patch.variants[Math.min(start.variant, patch.variants.length - 1)] ?? [];
  for (const layer of layers) {
    buildLayer(resources, layer, start, noteOff, end, sum, nodes, sources);
  }

  return { output, sources, nodes, endTime: patch.loop && !Number.isFinite(start.noteLength) ? Infinity : end };
}

function buildLayer(
  resources: GraphResources,
  layer: SynthLayer,
  start: VoiceStart,
  noteOff: number,
  end: number,
  destination: AudioNode,
  nodes: AudioNode[],
  sources: AudioScheduledSourceNode[],
): void {
  const ctx = resources.context;
  const t0 = start.when + layer.delay;
  const env = ctx.createGain();
  nodes.push(env);
  const layerOff = Number.isNaN(noteOff) ? start.when + start.patch.duration - layer.amp.r : noteOff;
  scheduleEnvelope(env.gain, layer.amp, layer.gain, t0, layerOff);

  let chainEnd: AudioNode = env;
  const tremolo = layer.lfos.find((lfo) => lfo.target === 'gain');
  if (tremolo !== undefined) {
    const trem = ctx.createGain();
    trem.gain.value = 1 - tremolo.depth / 2;
    env.connect(trem);
    nodes.push(trem);
    connectLfo(ctx, tremolo.rate, tremolo.depth / 2, trem.gain, t0, end, nodes, sources);
    chainEnd = trem;
  }
  chainEnd.connect(destination);

  let input: AudioNode = env;
  const baseHz = layer.source.kind === 'noise' ? 0 : pitchHz(layer.source.pitch, start);
  if (layer.filter !== null) {
    // Key tracking follows the note (or 440 Hz for one-shots), also for noise layers.
    const keyHz = (start.frequency > 0 ? start.frequency : 440) * start.pitch;
    const filter = buildFilter(ctx, layer.filter, keyHz, t0);
    filter.connect(env);
    nodes.push(filter);
    input = filter;
    for (const lfo of layer.lfos) {
      if (lfo.target === 'filter') {
        connectLfo(ctx, lfo.rate, lfo.depth, filter.frequency, t0, end, nodes, sources);
      }
    }
  }

  const source = layer.source;
  const pitchTargets: AudioParam[] = [];
  if (source.kind === 'noise') {
    const node = ctx.createBufferSource();
    node.buffer = resources.noise(source.color);
    node.loop = true;
    node.playbackRate.value = source.rate * start.pitch;
    node.connect(input);
    noiseCursor = (noiseCursor + 0.618034) % 1;
    node.start(t0, noiseCursor * Math.max(0, node.buffer.duration - 0.1));
    stopAt(node, end);
    nodes.push(node);
    sources.push(node);
    pitchTargets.push(node.detune);
  } else {
    const osc = ctx.createOscillator();
    if (source.kind === 'osc') {
      osc.type = source.wave;
    } else if (source.kind === 'periodic') {
      osc.setPeriodicWave(resources.periodicWave(source.harmonics));
    }
    schedulePitch(osc.frequency, source.pitch, baseHz, t0);
    osc.detune.value = source.pitch.detune;
    osc.connect(input);
    osc.start(t0);
    stopAt(osc, end);
    nodes.push(osc);
    sources.push(osc);
    pitchTargets.push(osc.detune);
    if (source.kind === 'fm') {
      const modulator = ctx.createOscillator();
      const modHz = baseHz * source.modRatio;
      schedulePitch(modulator.frequency, source.pitch, modHz, t0);
      const depth = ctx.createGain();
      const peakDepth = source.index * modHz;
      depth.gain.setValueAtTime(peakDepth, t0);
      if (source.indexDecay > 0) {
        depth.gain.exponentialRampToValueAtTime(Math.max(EPSILON, peakDepth * source.indexEnd), t0 + source.indexDecay);
      }
      modulator.connect(depth);
      depth.connect(osc.frequency);
      modulator.start(t0);
      stopAt(modulator, end);
      nodes.push(modulator, depth);
      sources.push(modulator);
    }
  }
  for (const lfo of layer.lfos) {
    if (lfo.target === 'pitch') {
      for (const target of pitchTargets) {
        connectLfo(ctx, lfo.rate, lfo.depth, target, t0, end, nodes, sources);
      }
    }
  }
}

function pitchHz(pitch: SynthPitch, start: VoiceStart): number {
  const base = pitch.relative ? (start.frequency > 0 ? start.frequency : 440) * pitch.value : pitch.value;
  return base * start.pitch;
}

function schedulePitch(param: AudioParam, pitch: SynthPitch, hz: number, t0: number): void {
  param.setValueAtTime(hz, t0);
  if (pitch.glideFactor !== 1 && pitch.glideTime > 0) {
    param.exponentialRampToValueAtTime(Math.max(EPSILON, hz * pitch.glideFactor), t0 + pitch.glideTime);
  }
}

function buildFilter(ctx: BaseAudioContext, filter: SynthFilter, keyHz: number, t0: number): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  const nyquist = ctx.sampleRate / 2 - 100;
  const scale = filter.keyTrack ? keyHz : 1;
  node.type = filter.type;
  node.Q.value = filter.q;
  node.frequency.setValueAtTime(Math.min(nyquist, filter.freq * scale), t0);
  if (filter.sweepTo > 0) {
    node.frequency.exponentialRampToValueAtTime(Math.min(nyquist, filter.sweepTo * scale), t0 + filter.sweepTime);
  }
  return node;
}

/**
 * ADSR on a gain param: linear attack, exponential decay to sustain, hold
 * until note-off, exponential release to silence (starts and ends at 0).
 */
export function scheduleEnvelope(param: AudioParam, amp: SynthEnvelope, layerGain: number, t0: number, noteOff: number): void {
  const peak = Math.max(EPSILON, amp.peak * layerGain);
  const sustain = Math.max(EPSILON, peak * amp.s);
  const attackEnd = t0 + amp.a;
  param.setValueAtTime(0, t0);
  param.linearRampToValueAtTime(peak, attackEnd);
  if (!Number.isFinite(noteOff)) {
    if (amp.d > 0) {
      param.exponentialRampToValueAtTime(sustain, attackEnd + amp.d);
    }
    return;
  }
  const off = Math.max(noteOff, attackEnd);
  const decayEnd = attackEnd + amp.d;
  if (amp.d > 0) {
    if (off >= decayEnd) {
      param.exponentialRampToValueAtTime(sustain, decayEnd);
      param.setValueAtTime(sustain, off);
    } else {
      const level = peak * Math.pow(sustain / peak, (off - attackEnd) / amp.d);
      param.exponentialRampToValueAtTime(Math.max(EPSILON, level), off);
    }
  } else {
    param.setValueAtTime(sustain, off);
  }
  param.exponentialRampToValueAtTime(EPSILON, off + amp.r);
  param.linearRampToValueAtTime(0, off + amp.r + 0.005);
}

function stopAt(node: AudioScheduledSourceNode, end: number): void {
  if (Number.isFinite(end)) {
    node.stop(end);
  }
}

function connectLfo(
  ctx: BaseAudioContext,
  rate: number,
  depth: number,
  target: AudioParam,
  t0: number,
  end: number,
  nodes: AudioNode[],
  sources: AudioScheduledSourceNode[],
): void {
  const lfo = ctx.createOscillator();
  lfo.frequency.value = rate;
  const gain = ctx.createGain();
  gain.gain.value = depth;
  lfo.connect(gain);
  gain.connect(target);
  lfo.start(t0);
  stopAt(lfo, end);
  nodes.push(lfo, gain);
  sources.push(lfo);
}
