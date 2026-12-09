import { describe, expect, it } from 'vitest';
import { REGION_IDS, STARTER_CLASS_IDS } from '@/shared/canon';
import {
  CURRENT_SAVE_VERSION,
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  createInitialMetaState,
  type MetaState,
  type PersistentStore,
  type SaveError,
  type SaveGame,
} from '@/shared/state';
import { err, ok, type Result } from '@/shared/utils';

describe('DEFAULT_SETTINGS', () => {
  it('uses volumes in the range 0–1', () => {
    const { masterVolume, musicVolume, sfxVolume } = DEFAULT_SETTINGS.audio;

    for (const volume of [masterVolume, musicVolume, sfxVolume]) {
      expect(volume).toBeGreaterThanOrEqual(0);
      expect(volume).toBeLessThanOrEqual(1);
    }
  });

  it('starts with FPS display and sound captions off, full damage numbers and 70 % screen shake', () => {
    expect(DEFAULT_SETTINGS.display.showFps).toBe(false);
    expect(DEFAULT_SETTINGS.audio.soundCaptions).toBe(false);
    expect(DEFAULT_SETTINGS.gameplay.damageNumbers).toBe('on');
    expect(DEFAULT_SETTINGS.gameplay.screenShake).toBe(0.7);
  });

  it('is JSON round-trippable for the settings store', () => {
    expect(JSON.parse(JSON.stringify(DEFAULT_SETTINGS))).toEqual(DEFAULT_SETTINGS);
  });
});

describe('createInitialMetaState', () => {
  it('starts without currencies, defeated bosses or finished runs', () => {
    const meta = createInitialMetaState();

    expect(meta.lightshards).toBe(0);
    expect(meta.sparkCores).toBe(0);
    expect(meta.defeatedBossIds).toEqual([]);
    expect(meta.isCorruptionUnlocked).toBe(false);
    expect(meta.stats).toEqual({ runsStarted: 0, runsFinished: 0 });
  });

  it('unlocks exactly the starter classes and the first region', () => {
    const meta = createInitialMetaState();

    expect(meta.unlockedClassIds).toEqual([...STARTER_CLASS_IDS]);
    expect(meta.unlockedRegionIds).toEqual([REGION_IDS[0]]);
  });

  it('returns independent objects that do not alias canon lists', () => {
    const first = createInitialMetaState();
    const second = createInitialMetaState();

    expect(first).not.toBe(second);
    expect(first.unlockedClassIds).not.toBe(second.unlockedClassIds);
    expect(first.unlockedClassIds).not.toBe(STARTER_CLASS_IDS);
    expect(first.stats).not.toBe(second.stats);
  });
});

describe('save game interface', () => {
  it('uses version 1 and separate storage keys for progress and settings', () => {
    expect(CURRENT_SAVE_VERSION).toBe(1);
    expect(STORAGE_KEYS.save).toBe('abyss.save');
    expect(STORAGE_KEYS.settings).toBe('abyss.settings');
    expect(STORAGE_KEYS.save).not.toBe(STORAGE_KEYS.settings);
  });

  it('can be implemented as an in-memory store that never throws', () => {
    function createMemoryStore(): PersistentStore<SaveGame> {
      let stored: string | null = null;
      return {
        load(): Result<SaveGame, SaveError> {
          if (stored === null) {
            return err({ code: 'not_found', message: 'nothing saved' });
          }
          return ok(JSON.parse(stored) as SaveGame);
        },
        save(value) {
          stored = JSON.stringify(value);
          return ok(undefined);
        },
        clear() {
          stored = null;
          return ok(undefined);
        },
      };
    }
    const store = createMemoryStore();
    const data: MetaState = createInitialMetaState();
    const envelope: SaveGame = { version: CURRENT_SAVE_VERSION, savedAt: '2026-12-01T00:00:00.000Z', data };

    expect(store.load()).toEqual({ ok: false, error: { code: 'not_found', message: 'nothing saved' } });
    expect(store.save(envelope).ok).toBe(true);
    expect(store.load()).toEqual({ ok: true, value: envelope });
    expect(store.clear().ok).toBe(true);
    expect(store.load().ok).toBe(false);
  });
});
