import type { SoundRef, TextKey } from '@/shared/content';
import { SOUND_CAPTION_MAX_PER_SECOND, SOUND_CAPTION_MIN_INTERVAL, type SoundCaption, type SoundCueBatch } from '@/shared/events';

/*
 * Sound captions (AUDIO 9.2, TA 17.8): turns the captioned cues of a sound
 * batch into `soundCaptioned` events. At most once per `captionKey` within
 * `SOUND_CAPTION_MIN_INTERVAL` real seconds and at most
 * `SOUND_CAPTION_MAX_PER_SECOND` in total (sliding one-second window).
 * The caller checks `settings.audio.soundCaptions` before calling.
 */

export type SoundCaptionEmit = (caption: SoundCaption) => void;

export class SoundCaptionGate {
  private readonly index: ReadonlyMap<SoundRef, TextKey>;
  private readonly lastByKey = new Map<TextKey, number>();
  /** Emit times of the last second (ring buffer). */
  private readonly recent = new Float64Array(SOUND_CAPTION_MAX_PER_SECOND).fill(Number.NEGATIVE_INFINITY);
  private cursor = 0;

  constructor(index: ReadonlyMap<SoundRef, TextKey>) {
    this.index = index;
  }

  /** `nowSeconds`: real time (e.g. `performance.now() / 1000`). */
  process(batch: SoundCueBatch, nowSeconds: number, emit: SoundCaptionEmit): void {
    for (const cue of batch.cues) {
      const captionKey = this.index.get(cue.sound);
      if (captionKey === undefined) {
        continue;
      }
      const last = this.lastByKey.get(captionKey);
      if (last !== undefined && nowSeconds - last < SOUND_CAPTION_MIN_INTERVAL) {
        continue;
      }
      // The oldest of the last N emits must be at least one second old.
      if (nowSeconds - (this.recent[this.cursor] ?? Number.NEGATIVE_INFINITY) < 1) {
        return;
      }
      this.recent[this.cursor] = nowSeconds;
      this.cursor = (this.cursor + 1) % this.recent.length;
      this.lastByKey.set(captionKey, nowSeconds);
      emit(cue.pan === undefined ? { captionKey, sound: cue.sound } : { captionKey, sound: cue.sound, pan: cue.pan });
    }
  }

  reset(): void {
    this.lastByKey.clear();
    this.recent.fill(Number.NEGATIVE_INFINITY);
    this.cursor = 0;
  }
}
