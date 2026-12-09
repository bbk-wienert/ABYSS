import { describe, expect, it } from 'vitest';
import {
  AUTO_RENDER_SCALE_CAP,
  DAMAGE_NUMBER_MODES,
  DEFAULT_SETTINGS,
  REDUCED_SCREEN_SHAKE_MIGRATION,
  RENDER_QUALITY_LEVELS,
  SCREEN_SHAKE_LEVELS,
  normalizeSettings,
  renderScaleCap,
  type AudioVolumeKey,
} from '@/shared/state';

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

  it('migrates the removed reduceScreenShake to a screen shake of 0.5 and drops the group', () => {
    const settings = normalizeSettings({ accessibility: { reduceScreenShake: true } });

    expect(REDUCED_SCREEN_SHAKE_MIGRATION).toBe(0.5);
    expect(settings.gameplay.screenShake).toBe(0.5);
    expect(settings).not.toHaveProperty('accessibility');
    expect(normalizeSettings({ accessibility: { reduceScreenShake: false } })).toEqual(DEFAULT_SETTINGS);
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

describe('A3 settings: dashReadyCue and renderQuality', () => {
  it('defaults to no dash ready sound and automatic render quality', () => {
    expect(DEFAULT_SETTINGS.audio.dashReadyCue).toBe(false);
    expect(DEFAULT_SETTINGS.graphics.renderQuality).toBe('auto');
  });

  it('migrates M1 settings without the new fields to the defaults', () => {
    const settings = normalizeSettings({ audio: { muted: true }, display: { showFps: true } });

    expect(settings.audio.dashReadyCue).toBe(false);
    expect(settings.graphics).toEqual(DEFAULT_SETTINGS.graphics);
  });

  it('keeps a stored dashReadyCue flag and drops one of the wrong type', () => {
    expect(normalizeSettings({ audio: { dashReadyCue: true } }).audio.dashReadyCue).toBe(true);
    expect(normalizeSettings({ audio: { dashReadyCue: 'on' } }).audio.dashReadyCue).toBe(false);
  });

  it.each(RENDER_QUALITY_LEVELS)('keeps the render quality %s', (renderQuality) => {
    expect(normalizeSettings({ graphics: { renderQuality } }).graphics.renderQuality).toBe(renderQuality);
  });

  it.each<[string, unknown]>([
    ['0', 0],
    ['5', 5],
    ['2.5', 2.5],
    ['a numeric string', '2'],
    ['an unknown string', 'ultra'],
    ['null', null],
  ])('falls back to auto for %s', (_label, renderQuality) => {
    expect(normalizeSettings({ graphics: { renderQuality } }).graphics.renderQuality).toBe('auto');
  });

  it('caps k at the automatic cap or the chosen level', () => {
    expect(renderScaleCap('auto')).toBe(AUTO_RENDER_SCALE_CAP);
    expect(renderScaleCap(2)).toBe(2);
    expect(AUTO_RENDER_SCALE_CAP).toBe(4);
  });
});

describe('A4 settings: soundCaptions and three-level damageNumbers', () => {
  it('defaults to no sound captions and keeps a stored flag', () => {
    expect(normalizeSettings({}).audio.soundCaptions).toBe(false);
    expect(normalizeSettings({ audio: { soundCaptions: true } }).audio.soundCaptions).toBe(true);
    expect(normalizeSettings({ audio: { soundCaptions: 1 } }).audio.soundCaptions).toBe(false);
  });

  it.each(DAMAGE_NUMBER_MODES)('keeps the damage number mode %s', (damageNumbers) => {
    expect(normalizeSettings({ gameplay: { damageNumbers } }).gameplay.damageNumbers).toBe(damageNumbers);
  });

  it.each<[unknown, string]>([
    [true, 'on'],
    [false, 'off'],
    ['partial', 'on'],
    [2, 'on'],
    [null, 'on'],
  ])('migrates the stored damageNumbers %s to %s', (damageNumbers, expected) => {
    expect(normalizeSettings({ gameplay: { damageNumbers } }).gameplay.damageNumbers).toBe(expected);
  });
});
