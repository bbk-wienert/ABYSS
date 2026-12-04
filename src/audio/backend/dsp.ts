import { createRng } from '@/shared/utils';
import type { NoiseColor } from '../synth/synthTypes';

/*
 * Shared, precomputed DSP data (AUDIO_DESIGN.md 8.3, 2.2): one noise buffer
 * per colour (2 s, looped), two saturation curves and a procedural reverb
 * impulse response. Created once per AudioContext, never per voice.
 */

export const NOISE_SECONDS = 2;

export function fillNoise(data: Float32Array, color: NoiseColor, seed: number): void {
  const rng = createRng(seed);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let brown = 0;
  for (let index = 0; index < data.length; index += 1) {
    const white = rng.next() * 2 - 1;
    if (color === 'white') {
      data[index] = white * 0.9;
    } else if (color === 'pink') {
      // Paul Kellet's economy pink filter.
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[index] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
    } else {
      brown = (brown + 0.02 * white) / 1.02;
      data[index] = brown * 3.5;
    }
  }
}

/** Saturation curve; `hard` clips earlier (AUDIO 2.2 "Verfall"). */
export function saturationCurve(kind: 'soft' | 'hard', size = 1024): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(size);
  const drive = kind === 'soft' ? 2 : 6;
  const norm = Math.tanh(drive);
  for (let index = 0; index < size; index += 1) {
    const x = (index / (size - 1)) * 2 - 1;
    curve[index] = Math.tanh(drive * x) / norm;
  }
  return curve;
}

/**
 * Procedural reverb impulse response: decaying noise that darkens over time
 * (AUDIO 2.2: no recorded IRs). `seconds` ≤ 3 (AUDIO 8.9).
 */
export function fillImpulseResponse(left: Float32Array, right: Float32Array, sampleRate: number, seed: number): void {
  const rng = createRng(seed);
  const length = left.length;
  let lowL = 0;
  let lowR = 0;
  for (let index = 0; index < length; index += 1) {
    const t = index / sampleRate;
    const progress = index / length;
    // −60 dB at the end; the low-pass closes from bright to dark.
    const decay = Math.pow(10, (-60 * progress) / 20);
    const smoothing = 0.15 + 0.8 * progress;
    lowL += (1 - smoothing) * (rng.next() * 2 - 1 - lowL);
    lowR += (1 - smoothing) * (rng.next() * 2 - 1 - lowR);
    const fadeIn = Math.min(1, t / 0.01);
    left[index] = lowL * decay * fadeIn;
    right[index] = lowR * decay * fadeIn;
  }
}
