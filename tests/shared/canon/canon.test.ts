import { describe, expect, it } from 'vitest';
import {
  ABILITY_TARGETING_MODES,
  ATTRIBUTE_IDS,
  BOSS_IDS,
  BUFF_MODIFIER_IDS,
  CHEST_IDS,
  CLASS_IDS,
  CORRUPTION_BOON_IDS,
  DAMAGE_TYPES,
  EFFECT_KINDS,
  ENEMY_KIND_TAGS,
  ENEMY_ROLE_IDS,
  FORM_TAGS,
  HIT_CLASSES,
  MADNESS_EPISODE_VARIANTS,
  PICKUP_IDS,
  PLAYER_STATE_IDS,
  PLAYER_STATE_KIND_BY_ID,
  PLAYER_STATE_KINDS,
  RARITY_IDS,
  REGION_EVENT,
  REGION_EVENT_IDS,
  REGION_MECHANIC,
  REGION_MECHANIC_IDS,
  STACK_RULES,
  STATUS_EFFECT_IDS,
  TARGETING_MODES,
  TELEGRAPH_CLASSES,
  TELEGRAPH_MIN_DURATION,
  isEnemyKindTag,
  isTag,
  CLASS_IDS_BY_PATH,
  PATH_IDS,
  PATH_SCHOOLS,
  REGION_BOSS,
  REGION_IDS,
  SCHOOL_DAMAGE_TYPES,
  SCHOOL_IDS,
  STARTER_CLASS_IDS,
  WEAPON_FAMILIES,
  WEAPON_FAMILY_IDS,
} from '@/shared/canon';
import {
  AUDIO_PATCH_BUS_IDS,
  CONTENT_KINDS,
  SOUND_PRIORITIES,
  parseSoundRef,
  soundId,
  toSoundRef,
} from '@/shared/content';

function hasNoDuplicates(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

describe('canon tables', () => {
  it('lists 20 unique attributes and 28 unique classes', () => {
    expect(ATTRIBUTE_IDS).toHaveLength(20);
    expect(hasNoDuplicates(ATTRIBUTE_IDS)).toBe(true);
    expect(CLASS_IDS).toHaveLength(28);
    expect(hasNoDuplicates(CLASS_IDS)).toBe(true);
  });

  it('assigns every class to exactly one path', () => {
    const assigned = PATH_IDS.flatMap((path) => CLASS_IDS_BY_PATH[path]);

    expect([...assigned].sort()).toEqual([...CLASS_IDS].sort());
  });

  it('has exactly one starter class per path', () => {
    for (const path of PATH_IDS) {
      const starters = STARTER_CLASS_IDS.filter((id) => CLASS_IDS_BY_PATH[path].includes(id));
      expect(starters, path).toHaveLength(1);
    }
  });

  it('gives every region a distinct boss', () => {
    const bosses = REGION_IDS.map((region) => REGION_BOSS[region]);

    expect(hasNoDuplicates(bosses)).toBe(true);
  });

  it('allows every weapon family on at least one path', () => {
    for (const family of WEAPON_FAMILY_IDS) {
      expect(WEAPON_FAMILIES[family].paths.length, family).toBeGreaterThan(0);
    }
  });

  it('gives every school damage types and keeps steel without schools', () => {
    for (const school of SCHOOL_IDS) {
      expect(SCHOOL_DAMAGE_TYPES[school].length, school).toBeGreaterThan(0);
    }
    expect(PATH_SCHOOLS.steel).toEqual([]);
    expect(PATH_SCHOOLS.union.every((school) => PATH_SCHOOLS.arcane.includes(school))).toBe(true);
  });
});

describe('M2 canon tables', () => {
  it.each<[string, readonly string[]]>([
    ['STATUS_EFFECT_IDS', STATUS_EFFECT_IDS],
    ['STACK_RULES', STACK_RULES],
    ['HIT_CLASSES', HIT_CLASSES],
    ['DAMAGE_TYPES', DAMAGE_TYPES],
    ['EFFECT_KINDS', EFFECT_KINDS],
    ['BUFF_MODIFIER_IDS', BUFF_MODIFIER_IDS],
    ['PLAYER_STATE_KINDS', PLAYER_STATE_KINDS],
    ['PLAYER_STATE_IDS', PLAYER_STATE_IDS],
    ['TELEGRAPH_CLASSES', TELEGRAPH_CLASSES],
    ['ABILITY_TARGETING_MODES', ABILITY_TARGETING_MODES],
    ['ENEMY_ROLE_IDS', ENEMY_ROLE_IDS],
    ['BOSS_IDS', BOSS_IDS],
    ['REGION_MECHANIC_IDS', REGION_MECHANIC_IDS],
    ['REGION_EVENT_IDS', REGION_EVENT_IDS],
    ['ENEMY_KIND_TAGS', ENEMY_KIND_TAGS],
    ['FORM_TAGS', FORM_TAGS],
    ['RARITY_IDS', RARITY_IDS],
    ['PICKUP_IDS', PICKUP_IDS],
    ['CORRUPTION_BOON_IDS', CORRUPTION_BOON_IDS],
    ['MADNESS_EPISODE_VARIANTS', MADNESS_EPISODE_VARIANTS],
    ['CONTENT_KINDS', CONTENT_KINDS],
    ['SOUND_PRIORITIES', SOUND_PRIORITIES],
    ['AUDIO_PATCH_BUS_IDS', AUDIO_PATCH_BUS_IDS],
  ])('%s has no duplicates and no empty entries', (_name, values) => {
    expect(values.length).toBeGreaterThan(0);
    expect(hasNoDuplicates(values)).toBe(true);
    expect(values.every((value) => /^[a-z][a-z0-9_]*$/.test(value))).toBe(true);
  });

  it('lists the M1 and M2 content kinds in one list (TA 17.6)', () => {
    expect([...CONTENT_KINDS].sort()).toEqual(
      [
        'ability', 'attribute', 'boss', 'class', 'enemy', 'music', 'passive',
        'player_state', 'region', 'relic', 'sound', 'specialization', 'status_effect', 'weapon',
      ].sort(),
    );
  });

  it.each<[string, Readonly<Record<string, string>>, readonly string[]]>([
    ['REGION_MECHANIC', REGION_MECHANIC, REGION_MECHANIC_IDS],
    ['REGION_EVENT', REGION_EVENT, REGION_EVENT_IDS],
  ])('%s assigns every region its own canon value', (_name, table, ids) => {
    expect(Object.keys(table).sort()).toEqual([...REGION_IDS].sort());
    const values = REGION_IDS.map((region) => table[region] ?? '');
    expect(hasNoDuplicates(values)).toBe(true);
    expect([...values].sort()).toEqual([...ids].sort());
  });

  it('lists the three chests as pickups, but no generic chest', () => {
    expect(CHEST_IDS).toHaveLength(3);
    for (const chest of CHEST_IDS) {
      expect(PICKUP_IDS).toContain(chest);
    }
    expect(PICKUP_IDS).not.toContain('chest');
  });

  it('maps every player state to a known kind', () => {
    for (const id of PLAYER_STATE_IDS) {
      expect(PLAYER_STATE_KINDS, id).toContain(PLAYER_STATE_KIND_BY_ID[id]);
    }
    expect(PLAYER_STATE_KIND_BY_ID.madness_episode).toBe('buff');
  });

  it('orders telegraph minimum durations by class', () => {
    expect(TELEGRAPH_MIN_DURATION.minor).toBeLessThan(TELEGRAPH_MIN_DURATION.major);
    expect(TELEGRAPH_MIN_DURATION.major).toBeLessThan(TELEGRAPH_MIN_DURATION.critical);
  });

  it('keeps weapon targeting a subset of ability targeting', () => {
    expect(TARGETING_MODES.every((mode) => (ABILITY_TARGETING_MODES as readonly string[]).includes(mode))).toBe(true);
    expect(TARGETING_MODES).not.toContain('densest');
  });

  it.each<[string, boolean]>([
    ['imbue', true],
    ['undead', true],
    ['status_burn', true],
    ['elemental', true],
    ['chest', false],
    ['banana', false],
    ['status_banana', false],
  ])('isTag(%s) is %s', (tag, expected) => {
    expect(isTag(tag)).toBe(expected);
  });

  it('marks only enemy kind tags as such', () => {
    expect(ENEMY_KIND_TAGS.every((tag) => isEnemyKindTag(tag) && isTag(tag))).toBe(true);
    expect(isEnemyKindTag('imbue')).toBe(false);
    expect(isEnemyKindTag('melee')).toBe(false);
  });
});

describe('sound references', () => {
  it('builds and parses sound:<id> references', () => {
    const ref = toSoundRef(soundId('hit_flesh'));

    expect(ref).toBe('sound:hit_flesh');
    expect(parseSoundRef(ref)).toBe('hit_flesh');
  });

  it.each<[string, unknown]>([
    ['a bare id', 'hit_flesh'],
    ['an empty id', 'sound:'],
    ['a non-snake_case id', 'sound:Hit-Flesh'],
    ['another prefix', 'music:hit_flesh'],
    ['a number', 42],
  ])('rejects %s', (_label, value) => {
    expect(parseSoundRef(value)).toBeUndefined();
  });
});
