import { StrictMode, type ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useGameCommands, useGameEvent, useLatestGameEvent } from '@/bridge';
import { gameBus } from '@/bridge/gameBus';
import type { HudSnapshot } from '@/shared/events';

const snapshot: HudSnapshot = {
  health: 80,
  maxHealth: 100,
  level: 2,
  xp: 5,
  xpToNextLevel: 20,
  elapsedSeconds: 12,
  kills: 3,
};

function strictWrapper({ children }: { children: ReactNode }) {
  return <StrictMode>{children}</StrictMode>;
}

afterEach(() => {
  gameBus.clear();
});

describe('useGameEvent', () => {
  it('subscribes once under StrictMode and receives payloads', () => {
    const handler = vi.fn();
    renderHook(() => {
      useGameEvent('loadProgress', handler);
    }, { wrapper: strictWrapper });

    expect(gameBus.listenerCount('loadProgress')).toBe(1);
    act(() => {
      gameBus.emit('loadProgress', { progress: 0.5 });
    });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ progress: 0.5 });
  });

  it('uses the latest handler without re-subscribing', () => {
    const first = vi.fn();
    const second = vi.fn();
    const onSpy = vi.spyOn(gameBus, 'on');
    const { rerender } = renderHook(({ handler }) => {
      useGameEvent('gameReady', handler);
    }, { initialProps: { handler: first } });
    const subscriptions = onSpy.mock.calls.length;

    rerender({ handler: second });
    act(() => {
      gameBus.emit('gameReady');
    });

    expect(onSpy.mock.calls.length).toBe(subscriptions);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    expect(gameBus.listenerCount('gameReady')).toBe(1);
  });

  it('unsubscribes on unmount', () => {
    const handler = vi.fn();
    const { unmount } = renderHook(() => {
      useGameEvent('runEnded', handler);
    }, { wrapper: strictWrapper });

    unmount();
    gameBus.emit('runEnded', {
      setup: { classId: 'warrior', regionId: 'lost_forest', seed: 1 },
      outcome: 'abandoned',
      elapsedSeconds: 1,
      levelReached: 1,
      kills: 0,
    });

    expect(handler).not.toHaveBeenCalled();
    expect(gameBus.listenerCount()).toBe(0);
  });
});

describe('useLatestGameEvent', () => {
  it('is undefined until the first event and then holds the latest payload', () => {
    const { result } = renderHook(() => useLatestGameEvent('hudUpdated'), { wrapper: strictWrapper });
    expect(result.current).toBeUndefined();

    act(() => {
      gameBus.emit('hudUpdated', snapshot);
    });
    expect(result.current).toEqual(snapshot);

    const next = { ...snapshot, kills: 4 };
    act(() => {
      gameBus.emit('hudUpdated', next);
    });
    expect(result.current).toBe(next);
  });

  it('leaves no handler on the bus after unmount', () => {
    const { unmount } = renderHook(() => useLatestGameEvent('perfStatsUpdated'));

    unmount();

    expect(gameBus.listenerCount()).toBe(0);
  });
});

describe('useGameCommands', () => {
  it('returns a stable emitter that sends commands over the bus', () => {
    const { result, rerender } = renderHook(() => useGameCommands());
    const first = result.current;
    rerender();
    const handler = vi.fn();
    gameBus.on('resumeGame', handler);

    result.current.emit('resumeGame');

    expect(result.current).toBe(first);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does not expose subscription or teardown methods of the bus', () => {
    const { result } = renderHook(() => useGameCommands());

    expect(Object.keys(result.current)).toEqual(['emit']);
  });
});
