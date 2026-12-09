import { describe, expect, it, vi } from 'vitest';
import { soundPatches } from '@/data/audio';
import { abilityId, toSoundRef, weaponId } from '@/shared/content';
import {
  createEventBus,
  createSoundCaptionIndex,
  SOUND_CAPTION_MAX_PER_SECOND,
  SOUND_CAPTION_MIN_INTERVAL,
  type ActionBarSnapshot,
  type GameEventMap,
  type HudSnapshot,
  type LoadoutSnapshot,
} from '@/shared/events';

describe('createSoundCaptionIndex', () => {
  it('maps every captioned patch to its key and leaves the others out', () => {
    const index = createSoundCaptionIndex(soundPatches);
    const captioned = soundPatches.filter((patch) => patch.captionKey !== null);

    expect(captioned.length).toBeGreaterThan(0);
    expect(index.size).toBe(captioned.length);
    for (const patch of soundPatches) {
      expect(index.get(toSoundRef(patch.id))).toBe(patch.captionKey ?? undefined);
    }
  });

  it('is empty without patches', () => {
    expect(createSoundCaptionIndex([]).size).toBe(0);
  });

  it('keeps the caption rate within the HUD budget (TA 9.2)', () => {
    expect(SOUND_CAPTION_MIN_INTERVAL).toBeGreaterThan(0);
    expect(SOUND_CAPTION_MAX_PER_SECOND).toBeLessThanOrEqual(10);
  });
});

describe('HUD events (A5a)', () => {
  it('carry the M2 HUD payloads through the game bus unchanged', () => {
    const bus = createEventBus<GameEventMap>({ onListenerError: vi.fn() });
    const hud: HudSnapshot = {
      health: 100,
      maxHealth: 100,
      level: 2,
      xp: 3,
      xpToNextLevel: 10,
      elapsedSeconds: 12,
      kills: 4,
      pathResourceId: 'mana',
      pathResource: 60,
      pathResourceMax: 100,
      spark: 40,
      sparkMax: 100,
      manaWaitingMask: 0b10,
      lightshards: 0,
    };
    const actions: ActionBarSnapshot = {
      dash: { charges: 0, maxCharges: 1, recharge: { remaining: 2.5, duration: 3 } },
      classAbility: { abilityId: abilityId('element_shift'), level: 1, maxLevel: 3, cost: 20 },
      ultimate: { abilityId: abilityId('triune_cataclysm'), level: 1, maxLevel: 3, cost: 100 },
    };
    const loadout: LoadoutSnapshot = {
      weapons: [{ ref: `weapon:${weaponId('triad_staff')}`, level: 1, maxLevel: 5 }],
      abilities: [],
      passives: [{ ref: 'passive:spell_weave', level: 1, maxLevel: 5, rarity: 'common' }],
      relics: [],
    };
    const received: unknown[] = [];
    bus.on('hudUpdated', (payload) => received.push(payload));
    bus.on('actionsUpdated', (payload) => received.push(payload));
    bus.on('loadoutUpdated', (payload) => received.push(payload));
    bus.on('soundCaptioned', (payload) => received.push(payload));

    bus.emit('hudUpdated', hud);
    bus.emit('actionsUpdated', actions);
    bus.emit('loadoutUpdated', loadout);
    bus.emit('soundCaptioned', { captionKey: 'caption.sfx_telegraph_major', sound: 'sound:telegraph_major', pan: -0.5 });

    expect(received).toEqual([
      hud,
      actions,
      loadout,
      { captionKey: 'caption.sfx_telegraph_major', sound: 'sound:telegraph_major', pan: -0.5 },
    ]);
  });
});
