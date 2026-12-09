import type { VoicePoolBudget } from './mix';

/*
 * VoiceAllocator (AUDIO_DESIGN.md 6.3, 7.3; TA 17.3) – pure logic, no Web Audio.
 * One allocator per voice pool. Slots are allocated once and reused, so a start
 * creates no objects here. Voices end by time (`endTime`), so no `ended`
 * callbacks are needed; loops use `endTime = Infinity` until released.
 */

export type StealRule = 'oldest' | 'quietest' | 'none';

export interface VoiceSlot<H> {
  active: boolean;
  /** Sound id. */
  key: string;
  /** 0 (critical) … 4 (ambient). */
  rank: number;
  live: boolean;
  startTime: number;
  endTime: number;
  gain: number;
  /** Triggers merged into this voice (aggregation). */
  count: number;
  handle: H | null;
  /** Start order; larger = newer. */
  serial: number;
}

export interface VoiceRequest {
  readonly key: string;
  readonly rank: number;
  readonly live: boolean;
  readonly now: number;
  readonly endTime: number;
  readonly gain: number;
  readonly voiceLimit: number;
  readonly steal: StealRule;
  readonly minInterval: number;
}

export type RejectReason = 'frame_budget' | 'min_interval' | 'voice_limit' | 'pool_full';

export interface VoiceAllocatorOptions {
  /** Starts per frame for ranks ≥ 2 (P2–P4); P0/P1 are never dropped for this reason. */
  readonly maxStartsPerFrame?: number;
}

export class VoiceAllocator<H> {
  private readonly slots: VoiceSlot<H>[] = [];
  private readonly lastStart = new Map<string, number>();
  private readonly capacityByRank: readonly number[];
  private readonly maxStartsPerFrame: number;
  private startsThisFrame = 0;
  private serial = 0;
  /** Reason of the last rejected request (for tests and the perf panel). */
  lastReject: RejectReason | null = null;
  /**
   * Since creation: starts refused for budget reasons (`frame_budget`,
   * `voice_limit`, `pool_full`) plus stolen voices. `min_interval` is intended
   * and not counted (AudioVoiceStats.dropped, TA 13.2).
   */
  dropped = 0;

  private readonly budget: VoicePoolBudget;
  private readonly stopVoice: (handle: H, now: number) => void;

  constructor(budget: VoicePoolBudget, stopVoice: (handle: H, now: number) => void, options: VoiceAllocatorOptions = {}) {
    this.budget = budget;
    this.stopVoice = stopVoice;
    for (let index = 0; index < budget.maxVoices; index += 1) {
      this.slots.push({
        active: false,
        key: '',
        rank: 4,
        live: false,
        startTime: 0,
        endTime: 0,
        gain: 0,
        count: 0,
        handle: null,
        serial: 0,
      });
    }
    // Slots reserved for better ranks are not available to worse ranks.
    const capacity: number[] = [];
    let reservedAbove = 0;
    for (let rank = 0; rank < 5; rank += 1) {
      capacity.push(budget.maxVoices - reservedAbove);
      reservedAbove += budget.reserved[rank] ?? 0;
    }
    this.capacityByRank = capacity;
    this.maxStartsPerFrame = options.maxStartsPerFrame ?? Number.POSITIVE_INFINITY;
  }

  /** Called once per frame-like tick; resets the per-frame start budget. */
  beginFrame(): void {
    this.startsThisFrame = 0;
  }

  /**
   * Reserves a slot for a new voice, stopping a stolen voice if needed.
   * Returns null if the voice must not start. The caller sets `slot.handle`.
   * `countDrop = false` for retries of the same start (loops), so one refused
   * start is counted once.
   */
  allocate(request: VoiceRequest, countDrop = true): VoiceSlot<H> | null {
    const { key, rank, live, now } = request;
    this.reap(now);
    if (rank >= 2 && this.startsThisFrame >= this.maxStartsPerFrame) {
      return this.reject('frame_budget', countDrop);
    }
    const last = this.lastStart.get(key);
    if (last !== undefined && now - last < request.minInterval) {
      return this.reject('min_interval', false);
    }
    let slot = this.slotForVoiceLimit(request);
    if (slot === undefined) {
      return this.reject('voice_limit', countDrop);
    }
    if (slot === null) {
      slot = this.slotForPool(rank, live);
      if (slot === null) {
        return this.reject('pool_full', countDrop);
      }
    }
    if (slot.active) {
      this.dropped += 1;
      if (slot.handle !== null) {
        this.stopVoice(slot.handle, now);
      }
    }
    this.serial += 1;
    slot.active = true;
    slot.key = key;
    slot.rank = rank;
    slot.live = live;
    slot.startTime = now;
    slot.endTime = request.endTime;
    slot.gain = request.gain;
    slot.count = 1;
    slot.handle = null;
    slot.serial = this.serial;
    this.startsThisFrame += 1;
    this.lastStart.set(key, now);
    this.lastReject = null;
    return slot;
  }

  /** Newest active voice of `key` started within `window` s (aggregation, AUDIO 7.3). */
  findRecent(key: string, now: number, window: number): VoiceSlot<H> | null {
    let best: VoiceSlot<H> | null = null;
    for (const slot of this.slots) {
      if (slot.active && slot.key === key && slot.endTime > now && now - slot.startTime < window) {
        if (best === null || slot.serial > best.serial) {
          best = slot;
        }
      }
    }
    return best;
  }

  /** Stops a voice early (loops, music stop). */
  release(slot: VoiceSlot<H>, now: number): void {
    if (slot.active && slot.handle !== null) {
      this.stopVoice(slot.handle, now);
    }
    slot.active = false;
    slot.handle = null;
  }

  releaseAll(now: number): void {
    for (const slot of this.slots) {
      this.release(slot, now);
    }
  }

  /** Forgets all voices without stopping them (context closed). */
  clear(): void {
    for (const slot of this.slots) {
      slot.active = false;
      slot.handle = null;
    }
    this.lastStart.clear();
  }

  activeCount(now: number): number {
    this.reap(now);
    let count = 0;
    for (const slot of this.slots) {
      if (slot.active) {
        count += 1;
      }
    }
    return count;
  }

  /** Snapshot for tests and diagnostics (allocates; not for hot paths). */
  activeVoices(now: number): readonly VoiceSlot<H>[] {
    this.reap(now);
    return this.slots.filter((slot) => slot.active);
  }

  private reject(reason: RejectReason, count: boolean): null {
    this.lastReject = reason;
    if (count) {
      this.dropped += 1;
    }
    return null;
  }

  private reap(now: number): void {
    for (const slot of this.slots) {
      if (slot.active && slot.endTime <= now) {
        slot.active = false;
        slot.handle = null;
      }
    }
  }

  /**
   * Per-sound limit. Returns null if the limit is not reached, the slot to
   * reuse if a voice of the same sound is stolen, or undefined to reject.
   */
  private slotForVoiceLimit(request: VoiceRequest): VoiceSlot<H> | null | undefined {
    let count = 0;
    let victim: VoiceSlot<H> | null = null;
    for (const slot of this.slots) {
      if (!slot.active || slot.key !== request.key) {
        continue;
      }
      count += 1;
      if (
        victim === null ||
        (request.steal === 'quietest' ? slot.gain < victim.gain : slot.serial < victim.serial)
      ) {
        victim = slot;
      }
    }
    if (count < request.voiceLimit) {
      return null;
    }
    return request.steal === 'none' || victim === null ? undefined : victim;
  }

  private slotForPool(rank: number, live: boolean): VoiceSlot<H> | null {
    let active = 0;
    let liveCount = 0;
    let free: VoiceSlot<H> | null = null;
    for (const slot of this.slots) {
      if (slot.active) {
        active += 1;
        if (slot.live) {
          liveCount += 1;
        }
      } else if (free === null) {
        free = slot;
      }
    }
    const capacity = this.capacityByRank[rank] ?? this.budget.maxVoices;
    const liveFull = live && liveCount >= this.budget.maxLive;
    if (free !== null && active < capacity && !liveFull) {
      return free;
    }
    // Steal the oldest voice of the lowest priority below the request; P0 always steals.
    const victim = this.findVictim(rank, liveFull, false) ?? (rank === 0 ? this.findVictim(rank, liveFull, true) : null);
    return victim;
  }

  private findVictim(rank: number, liveOnly: boolean, includeEqual: boolean): VoiceSlot<H> | null {
    let victim: VoiceSlot<H> | null = null;
    for (const slot of this.slots) {
      if (!slot.active || (liveOnly && !slot.live)) {
        continue;
      }
      if (includeEqual ? slot.rank < rank : slot.rank <= rank) {
        continue;
      }
      if (victim === null || slot.rank > victim.rank || (slot.rank === victim.rank && slot.serial < victim.serial)) {
        victim = slot;
      }
    }
    return victim;
  }
}
