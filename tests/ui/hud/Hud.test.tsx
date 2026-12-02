import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GameToUiEventName, GameToUiEvents, HudSnapshot, PerfStats } from '@/shared/events';
import { Hud } from '@/ui/hud/Hud';
import { uiText } from '@/ui/text/uiText';

/*
 * The bridge hook is replaced by a small fake store so the HUD can be tested
 * without the real bus and without Phaser (TECHNICAL_ARCHITECTURE.md 12.1).
 */
const fakeBridge = vi.hoisted(() => {
  const latest = new Map<string, unknown>();
  const listeners = new Set<() => void>();
  return {
    latest,
    listeners,
    emit(name: string, payload: unknown): void {
      latest.set(name, payload);
      listeners.forEach((listener) => listener());
    },
    reset(): void {
      latest.clear();
      listeners.clear();
    },
  };
});

vi.mock('@/bridge', async () => {
  const { useSyncExternalStore } = await import('react');
  return {
    useLatestGameEvent: (name: string) =>
      useSyncExternalStore(
        (onChange) => {
          fakeBridge.listeners.add(onChange);
          return () => {
            fakeBridge.listeners.delete(onChange);
          };
        },
        () => fakeBridge.latest.get(name),
      ),
  };
});

function emit<K extends GameToUiEventName>(name: K, payload: GameToUiEvents[K]): void {
  act(() => {
    fakeBridge.emit(name, payload);
  });
}

const snapshot: HudSnapshot = {
  health: 141.3,
  maxHealth: 180,
  level: 19,
  xp: 72,
  xpToNextLevel: 100,
  elapsedSeconds: 402.7,
  kills: 1482,
};

const perf: PerfStats = {
  fps: 59.6,
  frameTimeMs: 16.74,
  activeEnemies: 300,
  activeProjectiles: 12,
  activeParticles: 1500,
};

afterEach(() => {
  fakeBridge.reset();
});

describe('Hud', () => {
  it('renders nothing but its region until the first snapshot arrives', () => {
    render(<Hud showPerfStats={false} />);
    expect(screen.getByRole('region', { name: uiText.hud.regionLabel })).toBeTruthy();
    expect(screen.queryByText(uiText.hud.health)).toBeNull();
  });

  it('shows the snapshot with German formatting', () => {
    render(<Hud showPerfStats={false} />);
    emit('hudUpdated', snapshot);

    expect(screen.getByText('142 / 180')).toBeTruthy();
    expect(screen.getByText('6:42')).toBeTruthy();
    expect(screen.getByText('1.482')).toBeTruthy();
    expect(screen.getByText('Lvl 19')).toBeTruthy();
    expect(screen.getByText('72 %')).toBeTruthy();
  });

  it('updates when a new snapshot arrives', () => {
    render(<Hud showPerfStats={false} />);
    emit('hudUpdated', snapshot);
    emit('hudUpdated', { ...snapshot, health: 40, elapsedSeconds: 61 });

    expect(screen.getByText('40 / 180')).toBeTruthy();
    expect(screen.getByText('1:01')).toBeTruthy();
  });

  it('marks low health with text, not only colour', () => {
    render(<Hud showPerfStats={false} />);
    emit('hudUpdated', { ...snapshot, health: 20 });
    expect(screen.getByText(uiText.hud.healthLow)).toBeTruthy();

    emit('hudUpdated', { ...snapshot, health: 170 });
    expect(screen.queryByText(uiText.hud.healthLow)).toBeNull();
  });

  it('shows perf stats only when enabled', () => {
    const { rerender } = render(<Hud showPerfStats={false} />);
    emit('perfStatsUpdated', perf);
    expect(screen.queryByText(uiText.hud.perfFps)).toBeNull();

    rerender(<Hud showPerfStats />);
    expect(screen.getByText(uiText.hud.perfFps)).toBeTruthy();
    expect(screen.getByText('60')).toBeTruthy();
    expect(screen.getByText('16,7 ms')).toBeTruthy();
    expect(screen.getByText('300')).toBeTruthy();
    expect(screen.getByText('1.500')).toBeTruthy();
  });
});
