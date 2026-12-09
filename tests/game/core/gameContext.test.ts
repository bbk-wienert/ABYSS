import { describe, expect, it } from 'vitest';
import { contentBundle } from '@/data';
import { createRegistry } from '@/shared/content';
import { createGameContext } from '@/game/core/gameContext';
import { computeRenderLayout } from '@/game/systems/renderScale';
import type { ContentRegistry } from '@/shared/content';
import type { CreateGameOptions } from '@/shared/contracts';
import type { GameSideBus, SoundCueBatch } from '@/shared/events';
import { DEFAULT_SETTINGS, type Settings } from '@/shared/state';

function createContext(settings: Settings, timeScale?: number, content: ContentRegistry = {} as ContentRegistry) {
  const emitted: { name: string; payload: unknown }[] = [];
  const bus = {
    emit: (name: string, payload: unknown) => {
      emitted.push({ name, payload });
    },
    on: () => () => undefined,
  } as unknown as GameSideBus;
  const options: CreateGameOptions = {
    parent: {} as HTMLElement,
    bus,
    content,
    settings,
    debug: { isEnabled: true, stressEnemyCount: 0, ...(timeScale === undefined ? {} : { timeScale }) },
  };
  return { context: createGameContext(options, computeRenderLayout(1280, 720, 1, 4)), emitted };
}

describe('createGameContext', () => {
  it('takes the GameClock time scale from the debug options (normalised)', () => {
    expect(createContext(DEFAULT_SETTINGS).context.clock.timeScale).toBe(1);
    expect(createContext(DEFAULT_SETTINGS, 0.5).context.clock.timeScale).toBe(0.5);
    expect(createContext(DEFAULT_SETTINGS, 99).context.clock.timeScale).toBe(4);
  });

  it('feedback.hitStop freezes game time only while the hit_stop setting is on', () => {
    const on = createContext(DEFAULT_SETTINGS).context;
    on.feedback.hitStop(0.04);
    expect(on.clock.advance(16)).toBe(0);

    const offSettings: Settings = { ...DEFAULT_SETTINGS, gameplay: { ...DEFAULT_SETTINGS.gameplay, hitStop: false } };
    const off = createContext(offSettings).context;
    off.feedback.hitStop(0.04);
    expect(off.clock.isHitStopped).toBe(false);
    expect(off.clock.advance(16)).toBeCloseTo(0.016, 10);
  });

  it('sends the sound collector batches as soundCuesEmitted', () => {
    const { context, emitted } = createContext(DEFAULT_SETTINGS);
    context.sound.play('sound:sfx_player_dash');
    context.sound.flush();
    expect(emitted).toEqual([
      { name: 'soundCuesEmitted', payload: { cues: [{ sound: 'sound:sfx_player_dash', count: 1 }] } satisfies SoundCueBatch },
    ]);
  });

  it('sends soundCaptioned only with the soundCaptions setting and throttles per key', () => {
    const registry = createRegistry(contentBundle);
    const captioned: Settings = { ...DEFAULT_SETTINGS, audio: { ...DEFAULT_SETTINGS.audio, soundCaptions: true } };
    const { context, emitted } = createContext(captioned, undefined, registry);
    context.sound.play('sound:sfx_progression_level_up');
    context.sound.flush();
    context.sound.play('sound:sfx_progression_level_up');
    context.sound.flush();
    const captions = emitted.filter((event) => event.name === 'soundCaptioned');
    expect(captions).toEqual([
      { name: 'soundCaptioned', payload: { captionKey: 'caption.sfx_progression_level_up', sound: 'sound:sfx_progression_level_up' } },
    ]);

    const silent = createContext({ ...DEFAULT_SETTINGS, audio: { ...DEFAULT_SETTINGS.audio, soundCaptions: false } }, undefined, registry);
    silent.context.sound.play('sound:sfx_progression_level_up');
    silent.context.sound.flush();
    expect(silent.emitted.some((event) => event.name === 'soundCaptioned')).toBe(false);
  });

  it('feedback.screenShake feeds the shake model scaled by the setting', () => {
    const { context } = createContext({ ...DEFAULT_SETTINGS, gameplay: { ...DEFAULT_SETTINGS.gameplay, screenShake: 0 } });
    context.feedback.screenShake({ source: 'enemy_attack', shakeClass: 'heavy' });
    expect(context.shake.trauma).toBe(0);
    context.shake.setStrength(1);
    context.feedback.screenShake({ source: 'enemy_attack', shakeClass: 'heavy' });
    expect(context.shake.trauma).toBeGreaterThan(0);
  });
});
