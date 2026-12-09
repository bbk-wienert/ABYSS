import { describe, expect, it } from 'vitest';
import { VoiceAllocator, type VoiceRequest } from '@/audio/voiceAllocator';
import { VOICE_POOL_BUDGETS, aggregateGain, sliderToGain } from '@/audio/mix';

interface Handle {
  readonly name: string;
}

function setup(budget = VOICE_POOL_BUDGETS.sfx, maxStartsPerFrame?: number) {
  const stopped: string[] = [];
  const allocator = new VoiceAllocator<Handle>(
    budget,
    (handle) => {
      stopped.push(handle.name);
    },
    maxStartsPerFrame === undefined ? {} : { maxStartsPerFrame },
  );
  let counter = 0;
  const start = (overrides: Partial<VoiceRequest> & { readonly key: string }): string | null => {
    const request: VoiceRequest = {
      rank: 3,
      live: false,
      now: 0,
      endTime: 10,
      gain: 1,
      voiceLimit: 100,
      steal: 'oldest',
      minInterval: 0,
      ...overrides,
    };
    const slot = allocator.allocate(request);
    if (slot === null) {
      return null;
    }
    counter += 1;
    const name = `${request.key}#${String(counter)}`;
    slot.handle = { name };
    return name;
  };
  return { allocator, stopped, start };
}

describe('VoiceAllocator – per-sound limits (AUDIO 6.3)', () => {
  it('steals the oldest voice of the same sound when the limit is reached', () => {
    const { allocator, stopped, start } = setup();
    start({ key: 'hit', voiceLimit: 2 });
    start({ key: 'hit', voiceLimit: 2 });
    const third = start({ key: 'hit', voiceLimit: 2 });
    expect(third).not.toBeNull();
    expect(stopped).toEqual(['hit#1']);
    expect(allocator.activeCount(0)).toBe(2);
  });

  it('steals the quietest voice with steal: quietest', () => {
    const { stopped, start } = setup();
    start({ key: 'hit', voiceLimit: 2, gain: 0.8 });
    start({ key: 'hit', voiceLimit: 2, gain: 0.2 });
    start({ key: 'hit', voiceLimit: 2, gain: 0.5, steal: 'quietest' });
    expect(stopped).toEqual(['hit#2']);
  });

  it('rejects new voices with steal: none', () => {
    const { allocator, stopped, start } = setup();
    start({ key: 'glow', voiceLimit: 1, steal: 'none' });
    expect(start({ key: 'glow', voiceLimit: 1, steal: 'none' })).toBeNull();
    expect(allocator.lastReject).toBe('voice_limit');
    expect(stopped).toEqual([]);
  });

  it('enforces minInterval per sound id', () => {
    const { allocator, start } = setup();
    expect(start({ key: 'hit', minInterval: 0.04, now: 1 })).not.toBeNull();
    expect(start({ key: 'hit', minInterval: 0.04, now: 1.03 })).toBeNull();
    expect(allocator.lastReject).toBe('min_interval');
    expect(start({ key: 'hit', minInterval: 0.04, now: 1.05 })).not.toBeNull();
    expect(start({ key: 'other', minInterval: 0.04, now: 1.05 })).not.toBeNull();
  });

  it('frees voices when their end time has passed', () => {
    const { allocator, start } = setup();
    start({ key: 'hit', voiceLimit: 1, endTime: 0.2, steal: 'none' });
    expect(start({ key: 'hit', voiceLimit: 1, now: 0.1, steal: 'none' })).toBeNull();
    expect(start({ key: 'hit', voiceLimit: 1, now: 0.2, steal: 'none' })).not.toBeNull();
    expect(allocator.activeCount(0.2)).toBe(1);
  });
});

describe('VoiceAllocator – global budget and priorities (AUDIO 7.3)', () => {
  it('keeps 4 slots for P0 and 6 for P1: P2–P4 get at most 30 of 40', () => {
    const { allocator, start } = setup();
    for (let index = 0; index < 30; index += 1) {
      expect(start({ key: `p3_${String(index)}`, rank: 3 })).not.toBeNull();
    }
    // No lower priority to steal from: a further P3 is rejected.
    expect(start({ key: 'p3_extra', rank: 3 })).toBeNull();
    expect(allocator.lastReject).toBe('pool_full');
    // P1 still finds reserved slots.
    for (let index = 0; index < 6; index += 1) {
      expect(start({ key: `p1_${String(index)}`, rank: 1 })).not.toBeNull();
    }
    expect(allocator.activeCount(0)).toBe(36);
    for (let index = 0; index < 4; index += 1) {
      expect(start({ key: `p0_${String(index)}`, rank: 0 })).not.toBeNull();
    }
    expect(allocator.activeCount(0)).toBe(40);
  });

  it('lets a higher priority steal the oldest voice of the lowest priority', () => {
    const { stopped, start } = setup();
    start({ key: 'ambient_old', rank: 4 });
    for (let index = 0; index < 28; index += 1) {
      start({ key: `feedback_${String(index)}`, rank: 3 });
    }
    start({ key: 'ambient_new', rank: 4 });
    // 30 voices for P2–P4 are taken; a P2 sound steals the oldest P4 voice.
    expect(start({ key: 'dash', rank: 2 })).not.toBeNull();
    expect(stopped).toEqual(['ambient_old#1']);
    expect(start({ key: 'dash2', rank: 2 })).not.toBeNull();
    expect(stopped).toEqual(['ambient_old#1', 'ambient_new#30']);
  });

  it('never drops P0: it steals even from P0 when everything is P0', () => {
    const { stopped, start } = setup();
    for (let index = 0; index < 40; index += 1) {
      start({ key: `boss_${String(index)}`, rank: 0 });
    }
    expect(start({ key: 'death', rank: 0 })).not.toBeNull();
    expect(stopped).toEqual(['boss_0#1']);
  });

  it('limits live voices to 12 and steals only live voices of lower priority for them', () => {
    const { allocator, stopped, start } = setup();
    for (let index = 0; index < 12; index += 1) {
      start({ key: `tele_${String(index)}`, rank: 1, live: true });
    }
    start({ key: 'baked_hit', rank: 3, live: false });
    expect(start({ key: 'tele_extra', rank: 1, live: true })).toBeNull();
    expect(allocator.lastReject).toBe('pool_full');
    expect(start({ key: 'major', rank: 0, live: true })).not.toBeNull();
    expect(stopped).toEqual(['tele_0#1']);
    // Baked voices are not affected by the live limit.
    expect(start({ key: 'baked_hit_2', rank: 3, live: false })).not.toBeNull();
  });

  it('allows at most 12 new P2–P4 voices per frame, never dropping P0/P1 for it', () => {
    const { allocator, start } = setup(VOICE_POOL_BUDGETS.sfx, 12);
    for (let index = 0; index < 12; index += 1) {
      expect(start({ key: `hit_${String(index)}`, rank: 3 })).not.toBeNull();
    }
    expect(start({ key: 'hit_13', rank: 3 })).toBeNull();
    expect(allocator.lastReject).toBe('frame_budget');
    expect(start({ key: 'hurt', rank: 1 })).not.toBeNull();
    allocator.beginFrame();
    expect(start({ key: 'hit_14', rank: 3 })).not.toBeNull();
  });

  it('finds the newest voice of a sound inside the aggregation window', () => {
    const { allocator, start } = setup();
    start({ key: 'hit', now: 1 });
    start({ key: 'hit', now: 1.02 });
    expect(allocator.findRecent('hit', 1.04, 0.05)?.startTime).toBe(1.02);
    expect(allocator.findRecent('hit', 1.08, 0.05)).toBeNull();
  });
});

describe('mix helpers (AUDIO 7.1, 7.3)', () => {
  it('maps sliders logarithmically: 0 is silent, 1 is unity, 0.5 is −20 dB', () => {
    expect(sliderToGain(0)).toBe(0);
    expect(sliderToGain(1)).toBeCloseTo(1);
    expect(sliderToGain(0.5)).toBeCloseTo(0.1);
  });

  it('grows bundled gain with log2(n) up to the base gain', () => {
    expect(aggregateGain(1)).toBeCloseTo(0.55);
    expect(aggregateGain(4)).toBeCloseTo(0.85);
    expect(aggregateGain(8)).toBeCloseTo(1);
    expect(aggregateGain(64)).toBe(1);
  });
});

describe('VoiceAllocator – dropped counter (AudioVoiceStats.dropped, TA 13.2)', () => {
  it('counts budget refusals and stolen voices, not minInterval', () => {
    const { allocator, start } = setup(VOICE_POOL_BUDGETS.sfx, 2);
    start({ key: 'a', minInterval: 1 });
    expect(start({ key: 'a', minInterval: 1 })).toBeNull();
    expect(allocator.lastReject).toBe('min_interval');
    expect(allocator.dropped).toBe(0);
    start({ key: 'b' });
    expect(start({ key: 'c' })).toBeNull();
    expect(allocator.lastReject).toBe('frame_budget');
    expect(allocator.dropped).toBe(1);
    allocator.beginFrame();
    start({ key: 'd', voiceLimit: 1, steal: 'none' });
    expect(start({ key: 'd', voiceLimit: 1, steal: 'none' })).toBeNull();
    expect(allocator.lastReject).toBe('voice_limit');
    expect(allocator.dropped).toBe(2);
    allocator.beginFrame();
    // Same-sound steal: the stolen voice counts.
    start({ key: 'b', voiceLimit: 1 });
    expect(allocator.dropped).toBe(3);
  });

  it('counts a full pool and skips counting for retries', () => {
    const { allocator, start } = setup(VOICE_POOL_BUDGETS.ui);
    for (let index = 0; index < 4; index += 1) {
      start({ key: `ui${String(index)}`, rank: 4 });
    }
    expect(start({ key: 'late', rank: 4 })).toBeNull();
    expect(allocator.lastReject).toBe('pool_full');
    expect(allocator.dropped).toBe(1);
    const retry = allocator.allocate(
      { key: 'late', rank: 4, live: false, now: 0, endTime: 1, gain: 1, voiceLimit: 1, steal: 'oldest', minInterval: 0 },
      false,
    );
    expect(retry).toBeNull();
    expect(allocator.dropped).toBe(1);
  });
});
