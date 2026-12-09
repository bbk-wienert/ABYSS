import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUDIO_VOICE_STATS_INTERVAL_MS, useAudioVoiceStats } from '@/bridge';
import { acquireAudio, destroyAudioNow, releaseAudio } from '@/bridge/audioHost';
import { gameBus } from '@/bridge/gameBus';
import { createRegistry } from '@/shared/content';
import { DEFAULT_SETTINGS } from '@/shared/state';
import { createValidBundle } from '../shared/content/fixtures';

// No Web Audio in jsdom: a fake port with fixed counters.
vi.mock('@/audio', () => ({
  createAudioModule: () => ({
    createAudio: () => ({
      isUnlocked: false,
      unlock: () => Promise.resolve(),
      applySettings: () => undefined,
      setMuted: () => undefined,
      setBusVolume: () => undefined,
      playSfx: () => undefined,
      startMusic: () => undefined,
      stopMusic: () => undefined,
      onBeat: () => undefined,
      voiceStats: () => ({ sfx: 3, music: 5, ambience: 1, ui: 0, dropped: 2 }),
      startLoop: () => undefined,
      updateLoop: () => undefined,
      stopLoop: () => undefined,
      stopAllLoops: () => undefined,
      setLoopsPaused: () => undefined,
      dispose: () => undefined,
    }),
  }),
}));

const content = createRegistry(createValidBundle());

function setSearch(search: string): void {
  window.history.replaceState(null, '', `/${search}`);
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  destroyAudioNow();
  gameBus.clear();
  setSearch('');
  vi.useRealTimers();
});

describe('useAudioVoiceStats', () => {
  it('returns null without debug and never polls', () => {
    setSearch('');
    acquireAudio({ content, getSettings: () => DEFAULT_SETTINGS.audio });
    const { result } = renderHook(() => useAudioVoiceStats());

    act(() => {
      vi.advanceTimersByTime(AUDIO_VOICE_STATS_INTERVAL_MS * 4);
    });

    expect(result.current).toBeNull();
  });

  it('polls the voice counters at most every 500 ms with ?debug=1', () => {
    setSearch('?debug=1');
    acquireAudio({ content, getSettings: () => DEFAULT_SETTINGS.audio });
    const { result, unmount } = renderHook(() => useAudioVoiceStats());
    expect(result.current).toBeNull();

    act(() => {
      vi.advanceTimersByTime(AUDIO_VOICE_STATS_INTERVAL_MS);
    });
    expect(result.current).toEqual({ sfx: 3, music: 5, ambience: 1, ui: 0, dropped: 2 });

    unmount();
    releaseAudio();
    expect(vi.getTimerCount()).toBe(1);
    act(() => {
      vi.runAllTimers();
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stays null with debug while no audio host exists', () => {
    setSearch('?debug=1');
    const { result } = renderHook(() => useAudioVoiceStats());

    act(() => {
      vi.advanceTimersByTime(AUDIO_VOICE_STATS_INTERVAL_MS * 2);
    });

    expect(result.current).toBeNull();
  });
});
