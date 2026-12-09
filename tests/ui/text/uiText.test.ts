import { describe, expect, it } from 'vitest';
import { soundPatches } from '@/data/audio/soundPatches';
import { lookupText, uiText } from '@/ui/text/uiText';

describe('lookupText', () => {
  it('resolves dotted keys to texts', () => {
    expect(lookupText('settings.title')).toBe(uiText.settings.title);
    expect(lookupText('caption.sfx_telegraph_major')).toBe(uiText.caption.sfx_telegraph_major);
  });

  it('returns undefined for unknown keys, groups and inherited properties', () => {
    expect(lookupText('caption.sfx_unknown')).toBeUndefined();
    expect(lookupText('caption')).toBeUndefined();
    expect(lookupText('settings.title.extra')).toBeUndefined();
    expect(lookupText('caption.toString')).toBeUndefined();
    expect(lookupText('')).toBeUndefined();
  });
});

describe('sound captions (AUDIO_DESIGN.md 9.2)', () => {
  const captionKeys = soundPatches.flatMap((patch) =>
    patch.captionKey === null ? [] : [patch.captionKey],
  );

  it('has a German text for every captionKey of the sound patches', () => {
    expect(captionKeys.length).toBeGreaterThan(0);
    for (const key of captionKeys) {
      expect(lookupText(key), key).toBeTruthy();
    }
  });

  it('keeps captions short and in brackets', () => {
    for (const caption of Object.values(uiText.caption)) {
      expect(caption).toMatch(/^\[[^\]]+\]$/);
      expect(caption.split(' ').length).toBeLessThanOrEqual(5);
    }
  });
});
