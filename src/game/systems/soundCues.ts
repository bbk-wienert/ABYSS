import type { SoundCue, SoundCueBatch, SoundLoopCue, SoundLoopId } from '@/shared/events';
import type { SoundRef } from '@/shared/content';

/** Receives the one batch of a frame (the scene wires it to `soundCuesEmitted`). */
export type SoundCueSink = (batch: SoundCueBatch) => void;

/** Live inputs of a looping patch (AUDIO 8.4 `params`). */
export type SoundLoopParams = Readonly<Record<string, number>>;

/**
 * Collects the sound triggers of one frame and sends them as at most one
 * `soundCuesEmitted` batch (TA 17.3). Lives as long as the game instance (loop
 * ids stay unique across runs).
 *
 * - `play`/`playAt` are allocation-free after the first use of a sound id:
 *   each id owns a pre-sized slot with a counter (`count` bundles equal cues
 *   of a frame; pan = mean of the given pans; duration = the longest given).
 * - Loop commands (`startLoop`, `updateLoop`, `stopLoop`, `stopAllLoops`) are
 *   rare events and create their command object when called.
 * - `flush` creates the payload only in frames that have something to send
 *   (payloads are new objects and never mutated after emitting).
 *
 * No Phaser import; the scene calls `setListener` with the camera and `flush`
 * once at the end of each frame.
 */
export class SoundCueCollector {
  private readonly sink: SoundCueSink;
  private readonly slotOf = new Map<SoundRef, number>();
  private readonly sounds: SoundRef[] = [];
  private readonly counts: number[] = [];
  private readonly panSums: number[] = [];
  private readonly panCounts: number[] = [];
  private readonly durations: number[] = [];
  /** Slots with a count > 0 this frame; `pendingCount` entries are valid. */
  private readonly pending: number[] = [];
  private pendingCount = 0;
  private loopCommands: SoundLoopCue[] = [];
  private readonly activeLoops = new Set<SoundLoopId>();
  private nextLoopId = 1;
  private listenerX = 0;
  private listenerHalfWidth = 0;

  constructor(sink: SoundCueSink) {
    this.sink = sink;
  }

  /** Number of loops started and not yet stopped. */
  get activeLoopCount(): number {
    return this.activeLoops.size;
  }

  /**
   * Reference for `playAt`: horizontal camera centre and half the visible
   * width in u (pan −1 at the left screen edge, +1 at the right one).
   */
  setListener(centerX: number, halfWidth: number): void {
    this.listenerX = centerX;
    this.listenerHalfWidth = halfWidth;
  }

  /** Stereo position −1 … 1 of a world x coordinate relative to the listener. */
  panAt(worldX: number): number {
    return screenPan(worldX, this.listenerX, this.listenerHalfWidth);
  }

  /**
   * Triggers `sound` once in this frame. `pan` −1 … 1 (spatial sounds),
   * `duration` in real seconds for patches with a duration input (telegraphs).
   */
  play(sound: SoundRef, pan?: number, duration?: number): void {
    const slot = this.slotFor(sound);
    const count = this.counts[slot] ?? 0;
    if (count === 0) {
      this.pending[this.pendingCount] = slot;
      this.pendingCount += 1;
    }
    this.counts[slot] = count + 1;
    if (pan !== undefined && Number.isFinite(pan)) {
      this.panSums[slot] = (this.panSums[slot] ?? 0) + clampPan(pan);
      this.panCounts[slot] = (this.panCounts[slot] ?? 0) + 1;
    }
    if (duration !== undefined && duration > (this.durations[slot] ?? 0)) {
      this.durations[slot] = duration;
    }
  }

  /** Like `play`, with the pan taken from the world x position (screen position). */
  playAt(sound: SoundRef, worldX: number, duration?: number): void {
    this.play(sound, this.panAt(worldX), duration);
  }

  /** Starts a looping sound and returns its id (unique per game instance, never reused). */
  startLoop(sound: SoundRef, pan?: number, params?: SoundLoopParams): SoundLoopId {
    const loopId = this.nextLoopId;
    this.nextLoopId += 1;
    this.activeLoops.add(loopId);
    this.loopCommands.push({ action: 'start', loopId, sound, ...optionalPan(pan), ...optionalParams(params) });
    return loopId;
  }

  /** Changes pan or live inputs of a running loop (≤ 10 Hz per loop, AUDIO 8.10). Unknown ids are ignored. */
  updateLoop(loopId: SoundLoopId, pan?: number, params?: SoundLoopParams): void {
    if (!this.activeLoops.has(loopId)) {
      return;
    }
    this.loopCommands.push({ action: 'update', loopId, ...optionalPan(pan), ...optionalParams(params) });
  }

  /** Stops a loop (`fadeOut` in s; missing = the patch's release). Unknown ids are ignored. */
  stopLoop(loopId: SoundLoopId, fadeOut?: number): void {
    if (!this.activeLoops.delete(loopId)) {
      return;
    }
    this.loopCommands.push(fadeOut === undefined ? { action: 'stop', loopId } : { action: 'stop', loopId, fadeOut });
  }

  /** Stops every running loop (run end). */
  stopAllLoops(fadeOut?: number): void {
    for (const loopId of this.activeLoops) {
      this.loopCommands.push(fadeOut === undefined ? { action: 'stop', loopId } : { action: 'stop', loopId, fadeOut });
    }
    this.activeLoops.clear();
  }

  /** Sends the frame's cues and loop commands as one batch. Returns false when there was nothing to send. */
  flush(): boolean {
    if (this.pendingCount === 0 && this.loopCommands.length === 0) {
      return false;
    }
    const cues: SoundCue[] = [];
    for (let index = 0; index < this.pendingCount; index += 1) {
      const slot = this.pending[index] ?? 0;
      cues.push(this.takeCue(slot));
    }
    this.pendingCount = 0;
    const loops = this.loopCommands;
    if (loops.length > 0) {
      this.loopCommands = [];
      this.sink({ cues, loops });
    } else {
      this.sink({ cues });
    }
    return true;
  }

  /** Drops pending one-shot cues (not loop commands), e.g. at run start. */
  clearCues(): void {
    for (let index = 0; index < this.pendingCount; index += 1) {
      this.resetSlot(this.pending[index] ?? 0);
    }
    this.pendingCount = 0;
  }

  private slotFor(sound: SoundRef): number {
    let slot = this.slotOf.get(sound);
    if (slot === undefined) {
      slot = this.sounds.length;
      this.slotOf.set(sound, slot);
      this.sounds.push(sound);
      this.counts.push(0);
      this.panSums.push(0);
      this.panCounts.push(0);
      this.durations.push(0);
    }
    return slot;
  }

  private takeCue(slot: number): SoundCue {
    const sound = this.sounds[slot] as SoundRef;
    const count = this.counts[slot] ?? 0;
    const panCount = this.panCounts[slot] ?? 0;
    const duration = this.durations[slot] ?? 0;
    const pan = panCount > 0 ? (this.panSums[slot] ?? 0) / panCount : undefined;
    this.resetSlot(slot);
    return {
      sound,
      count,
      ...(pan === undefined ? {} : { pan }),
      ...(duration > 0 ? { duration } : {}),
    };
  }

  private resetSlot(slot: number): void {
    this.counts[slot] = 0;
    this.panSums[slot] = 0;
    this.panCounts[slot] = 0;
    this.durations[slot] = 0;
  }
}

/** Stereo position of `worldX` relative to a listener at `centerX` with `halfWidth` u to each screen edge. */
export function screenPan(worldX: number, centerX: number, halfWidth: number): number {
  if (!(halfWidth > 0) || !Number.isFinite(worldX)) {
    return 0;
  }
  return clampPan((worldX - centerX) / halfWidth);
}

function clampPan(pan: number): number {
  return pan < -1 ? -1 : pan > 1 ? 1 : pan;
}

function optionalPan(pan: number | undefined): { readonly pan?: number } {
  return pan === undefined || !Number.isFinite(pan) ? {} : { pan: clampPan(pan) };
}

function optionalParams(params: SoundLoopParams | undefined): { readonly params?: SoundLoopParams } {
  return params === undefined ? {} : { params: { ...params } };
}
