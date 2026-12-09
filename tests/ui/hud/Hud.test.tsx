import type { ReactNode } from 'react';
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AudioVoiceStats } from '@/bridge';
import type {
  ActionBarSnapshot,
  BossBarSnapshot,
  GameToUiEventName,
  GameToUiEvents,
  HudSnapshot,
  LoadoutSnapshot,
  PerfStats,
  SoundCaption,
} from '@/shared/events';
import { abilityId, createRegistry, toContentRef } from '@/shared/content';
import { ContentContext } from '@/ui/content/contentContext';
import { Hud as HudComponent } from '@/ui/hud/Hud';
import { uiText } from '@/ui/text/uiText';
import { boneKing, createValidBundle, HIT_SOUND, ROAR_SOUND, rustedSword } from '../../shared/content/fixtures';

/*
 * The bridge hook is replaced by a small fake store so the HUD can be tested
 * without the real bus and without Phaser (TECHNICAL_ARCHITECTURE.md 12.1).
 */
const fakeBridge = vi.hoisted(() => {
  const latest = new Map<string, unknown>();
  const listeners = new Set<() => void>();
  const handlers = new Map<string, Set<(payload: unknown) => void>>();
  return {
    latest,
    listeners,
    handlers,
    voices: null as unknown,
    emit(name: string, payload: unknown): void {
      latest.set(name, payload);
      listeners.forEach((listener) => listener());
      handlers.get(name)?.forEach((handler) => handler(payload));
    },
    setVoices(voices: unknown): void {
      this.voices = voices;
      listeners.forEach((listener) => listener());
    },
    reset(): void {
      latest.clear();
      listeners.clear();
      handlers.clear();
      this.voices = null;
    },
  };
});

vi.mock('@/bridge', async () => {
  const { useEffect, useRef, useSyncExternalStore } = await import('react');
  const subscribe = (onChange: () => void) => {
    fakeBridge.listeners.add(onChange);
    return () => {
      fakeBridge.listeners.delete(onChange);
    };
  };
  return {
    useAudioVoiceStats: () => useSyncExternalStore(subscribe, () => fakeBridge.voices),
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
    useGameEvent: (name: string, handler: (payload: unknown) => void) => {
      const current = useRef(handler);
      useEffect(() => {
        current.current = handler;
      });
      useEffect(() => {
        const listener = (payload: unknown) => {
          current.current(payload);
        };
        const set = fakeBridge.handlers.get(name) ?? new Set();
        set.add(listener);
        fakeBridge.handlers.set(name, set);
        return () => {
          set.delete(listener);
        };
      }, [name]);
    },
  };
});

const registry = createRegistry(createValidBundle());

function Hud(props: Parameters<typeof HudComponent>[0]): ReactNode {
  return (
    <ContentContext value={registry}>
      <HudComponent {...props} />
    </ContentContext>
  );
}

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

function emitVoid(name: GameToUiEventName): void {
  act(() => {
    fakeBridge.emit(name, undefined);
  });
}

const actions: ActionBarSnapshot = {
  dash: { charges: 1, maxCharges: 2, recharge: { remaining: 2, duration: 3 } },
  classAbility: { abilityId: abilityId('cleave'), level: 1, maxLevel: 3, cost: 30 },
};

const loadout: LoadoutSnapshot = {
  weapons: [{ ref: toContentRef('weapon', rustedSword.id), level: 3, maxLevel: 5, evolutionReady: true }],
  abilities: [],
  passives: [],
  relics: [],
};

const boss: BossBarSnapshot = {
  bossId: boneKing.id,
  nameKey: boneKing.nameKey,
  health: 600,
  maxHealth: 1000,
  phase: 1,
  phaseCount: 3,
  stagger: 0.4,
  isStaggered: false,
};

function setVoices(voices: AudioVoiceStats | null): void {
  act(() => {
    fakeBridge.setVoices(voices);
  });
}

afterEach(() => {
  fakeBridge.reset();
  vi.useRealTimers();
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

  it('shows the longest frame of the window when the game sends it', () => {
    render(<Hud showPerfStats />);
    emit('perfStatsUpdated', perf);
    expect(screen.queryByText(uiText.hud.perfMaxFrameTime)).toBeNull();

    emit('perfStatsUpdated', { ...perf, maxFrameTimeMs: 41.26 });
    const entry = screen.getByText(uiText.hud.perfMaxFrameTime).parentElement;
    expect(entry?.textContent).toBe('Max41,3 ms');
  });

  it('shows the audio voices per pool and dropped starts, nothing for null', () => {
    render(<Hud showPerfStats />);
    emit('perfStatsUpdated', perf);
    expect(screen.queryByText(uiText.hud.perfVoices)).toBeNull();

    setVoices({ sfx: 12, music: 8, ambience: 2, ui: 0, dropped: 0 });
    expect(screen.getByText('12 SFX · 8 Musik · 2 Umgebung · 0 UI')).toBeTruthy();
    expect(screen.getByText(uiText.hud.perfVoicesDropped).parentElement?.textContent).toBe('Verworfen0');

    setVoices({ sfx: 40, music: 24, ambience: 10, ui: 4, dropped: 1203 });
    expect(screen.getByText('40 SFX · 24 Musik · 10 Umgebung · 4 UI')).toBeTruthy();
    expect(screen.getByText(uiText.hud.perfVoicesDropped).parentElement?.textContent).toBe(
      'Verworfen1.203',
    );

    setVoices(null);
    expect(screen.queryByText(uiText.hud.perfVoices)).toBeNull();
    expect(screen.queryByText(uiText.hud.perfVoicesDropped)).toBeNull();
  });

  it('shows the dash with charges and, when locked, a lock with the remaining time', () => {
    render(<Hud showPerfStats={false} />);
    emit('hudUpdated', snapshot);
    emit('actionsUpdated', { ...actions, dash: { charges: 2, maxCharges: 2 } });
    expect(screen.getByText(/Ausweichen, bereit, 2 von 2 Ladungen/)).toBeTruthy();

    emit('actionsUpdated', { ...actions, dash: { ...actions.dash, lock: { remaining: 4.2, duration: 6 } } });
    expect(screen.getByText(/Ausweichen, Gesperrt, noch 5 s/)).toBeTruthy();
    expect(document.querySelector('.hud-skill.is-locked svg.lock')).not.toBeNull();
  });

  it('counts a cooldown down in real time and holds it while paused', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Hud showPerfStats={false} />);
    emit('hudUpdated', snapshot);
    emit('actionsUpdated', { ...actions, dash: { charges: 0, maxCharges: 2, recharge: { remaining: 3, duration: 3 } } });
    expect(screen.getByText(/Abklingzeit 3 s/)).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.getByText(/Abklingzeit 2 s/)).toBeTruthy();

    rerender(<Hud showPerfStats={false} isPaused />);
    expect(document.querySelector('.hud.is-paused')).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText(/Abklingzeit 2 s/)).toBeTruthy();
  });

  it('shows the class ability as starved when the path resource is below its cost', () => {
    render(<Hud showPerfStats={false} />);
    emit('hudUpdated', { ...snapshot, pathResourceId: 'resolve', pathResource: 10, pathResourceMax: 100 });
    emit('actionsUpdated', actions);

    expect(screen.getByText(/zu wenig/)).toBeTruthy();
  });

  it('shows the loadout slots with free slots and the evolution hint', () => {
    render(<Hud showPerfStats={false} />);
    emit('hudUpdated', snapshot);
    emit('loadoutUpdated', loadout);

    const group = screen.getByRole('group', { name: uiText.hud.loadoutLabel });
    expect(group.querySelectorAll('.slot').length).toBe(3 + 3 + 4);
    expect(group.querySelectorAll('.slot.is-empty').length).toBe(2 + 3 + 4);
    expect(screen.getByText(uiText.levelUp.evolutionReadyOne, { exact: false })).toBeTruthy();
    expect(screen.getByText(/Stufe 3 von 5, Evolution bereit/)).toBeTruthy();
  });

  it('shows the boss bar with phase and stagger until it is hidden', () => {
    render(<Hud showPerfStats={false} />);
    emit('bossBarUpdated', boss);

    const bar = screen.getByRole('region', { name: uiText.hud.bossLabel });
    expect(bar.textContent).toContain('Phase II');
    expect(bar.querySelectorAll('.hud-bar__mark.is-broken').length).toBe(1);
    expect(screen.queryByText(uiText.hud.bossStaggered)).toBeNull();

    emit('bossBarUpdated', { ...boss, stagger: 1, isStaggered: true });
    expect(screen.getByText(uiText.hud.bossStaggered)).toBeTruthy();

    emitVoid('bossBarHidden');
    expect(screen.queryByRole('region', { name: uiText.hud.bossLabel })).toBeNull();
  });

  it('shows sound captions with their direction for 3 s', () => {
    vi.useFakeTimers();
    render(<Hud showPerfStats={false} />);
    const captionKey = 'caption.sfx_telegraph_major' as SoundCaption['captionKey'];
    emit('soundCaptioned', { captionKey, sound: ROAR_SOUND, pan: -0.8 });
    emit('soundCaptioned', { captionKey: 'caption.sfx_player_hurt_small' as SoundCaption['captionKey'], sound: HIT_SOUND, pan: 0.6 });

    expect(screen.getByText('◀ [Boss holt zum Großangriff aus]')).toBeTruthy();
    expect(screen.getByText('[Treffer erlitten] ▶')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(3100);
    });
    expect(screen.queryByRole('list', { name: uiText.hud.captionsLabel })).toBeNull();
  });

  it('shows the mute marker and the lightshards counter', () => {
    render(<Hud showPerfStats={false} isMuted />);
    emit('hudUpdated', { ...snapshot, lightshards: 1234 });

    expect(screen.getByText(uiText.hud.muted)).toBeTruthy();
    expect(screen.getByText('1.234')).toBeTruthy();
  });
});
