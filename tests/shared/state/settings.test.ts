import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SCREEN_SHAKE_LEVELS, normalizeSettings, type AudioVolumeKey } from '@/shared/state';

const VOLUME_KEYS: readonly AudioVolumeKey[] = ['masterVolume', 'musicVolume', 'sfxVolume', 'ambienceVolume', 'uiVolume'];

describe('normalizeSettings', () => {
  it('round-trips the default settings, also through JSON', () => {
    expect(normalizeSettings(DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(JSON.parse(JSON.stringify(DEFAULT_SETTINGS)))).toEqual(DEFAULT_SETTINGS);
  });

  it.each<[string, unknown]>([
    ['undefined', undefined],
    ['null', null],
    ['an empty object', {}],
    ['a string', 'settings'],
    ['groups of the wrong type', { audio: 'loud', display: null, accessibility: 1, gameplay: [] }],
  ])('falls back to the defaults for %s', (_label, raw) => {
    expect(normalizeSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });

  it('maps reduceScreenShake to a screen shake of 0.5 when no strength is stored', () => {
    const settings = normalizeSettings({ accessibility: { reduceScreenShake: true } });

    expect(settings.gameplay.screenShake).toBe(0.5);
    expect(settings.accessibility.reduceScreenShake).toBe(true);
  });

  it('keeps a stored screen shake strength over the M1 switch', () => {
    const settings = normalizeSettings({ accessibility: { reduceScreenShake: true }, gameplay: { screenShake: 1 } });

    expect(settings.gameplay.screenShake).toBe(1);
  });

  it('offers the default strength and the migration value as screen shake levels', () => {
    expect(SCREEN_SHAKE_LEVELS).toContain(DEFAULT_SETTINGS.gameplay.screenShake);
    expect(SCREEN_SHAKE_LEVELS).toContain(0.5);
  });

  it.each<[string, unknown, number | 'default']>([
    ['a value inside the range', 0.3, 0.3],
    ['0', 0, 0],
    ['1', 1, 1],
    ['a negative value', -0.5, 0],
    ['a value above 1', 1.5, 1],
    ['NaN', Number.NaN, 'default'],
    ['Infinity', Number.POSITIVE_INFINITY, 'default'],
    ['a string', '0.5', 'default'],
  ])('clamps every volume and the screen shake for %s', (_label, value, expected) => {
    const audio = Object.fromEntries(VOLUME_KEYS.map((key) => [key, value]));
    const settings = normalizeSettings({ audio, gameplay: { screenShake: value } });

    for (const key of VOLUME_KEYS) {
      expect(settings.audio[key], key).toBe(expected === 'default' ? DEFAULT_SETTINGS.audio[key] : expected);
    }
    expect(settings.gameplay.screenShake).toBe(expected === 'default' ? DEFAULT_SETTINGS.gameplay.screenShake : expected);
  });

  it('drops unknown fields and replaces flags of the wrong type', () => {
    const settings = normalizeSettings({
      audio: { muted: 'yes', legacyVolume: 0.1 },
      display: { showFps: true },
      gameplay: { hitStop: 0, bloodDisplay: false },
      cheats: true,
    });

    expect(settings).toEqual({
      ...DEFAULT_SETTINGS,
      display: { showFps: true },
      gameplay: { ...DEFAULT_SETTINGS.gameplay, bloodDisplay: false },
    });
  });
});
