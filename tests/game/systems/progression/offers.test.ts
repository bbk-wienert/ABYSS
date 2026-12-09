import { describe, expect, it } from 'vitest';
import { progressionRules } from '@/data/progression';
import {
  buildCandidates,
  buildOfferPool,
  drawContentOptions,
  RunBuild,
  type Candidate,
  type CandidateContext,
  type ClassOfferProfile,
  type ContentOption,
  type OfferOption,
  type ProgressionSystem,
} from '@/game/systems/progression';
import { SLOT_COUNTS, type Tag } from '@/shared/canon';
import { toContentRef, weaponId, type ContentRef, type WeaponDef } from '@/shared/content';
import { createRng } from '@/shared/utils';
import {
  createSystem,
  FIXTURE_CLASSES,
  fixtureContent,
  fixtureProfile,
  fixtureWeapons,
  levelUp,
  resolveAll,
} from './fixtures';

const rules = progressionRules;
const content = fixtureContent();

const TAGS_BY_REF = new Map<ContentRef, readonly Tag[]>([
  ...content.weapons.map((w) => [toContentRef('weapon', w.id), w.tags] as const),
  ...content.abilities.map((a) => [toContentRef('ability', a.id), a.tags] as const),
  ...content.passives.map((p) => [toContentRef('passive', p.id), p.tags] as const),
  ...content.relics.map((r) => [toContentRef('relic', r.id), r.tags] as const),
]);

const FORBIDDEN: Readonly<Record<'steel' | 'arcane' | 'union', readonly Tag[]>> = {
  steel: ['spell', 'summon', 'elemental_magic', 'necromancy', 'chaos_magic', 'blood_magic', 'staff', 'wand', 'arcane_focus', 'rune_blade', 'elemental_blade'],
  arcane: ['technique', 'physical', 'physical_weapon', 'hybrid_weapon'],
  union: ['bow', 'crossbow', 'staff', 'summoning_catalyst', 'necromancy', 'corruption_magic', 'summon', 'companion'],
};

function upgradeOffer(system: ProgressionSystem): { offerId: number; level: number; options: readonly OfferOption[] } {
  const choice = system.currentChoice();
  if (choice?.type !== 'upgrade') throw new Error(`expected an upgrade offer, got ${String(choice?.type)}`);
  return choice.offer;
}

function contentOptions(options: readonly OfferOption[]): ContentOption[] {
  return options.filter((option): option is ContentOption => option.type === 'content');
}

function pick(system: ProgressionSystem, index: number): void {
  const offer = upgradeOffer(system);
  const result = system.choose({ offerId: offer.offerId, choice: { action: 'pick', optionIndex: index } });
  if (!result.accepted) throw new Error(String(result.reason));
}

/** Upgradable items besides fallbacks: owned weapon/ability/passive below max, or a due class stage. */
function hasUpgradable(system: ProgressionSystem, level: number): boolean {
  return system.build.items.some((item) => {
    if (item.evolvedFrom !== undefined || item.level >= item.maxLevel) return false;
    if (item.slot === 'class_ability' || item.slot === 'ultimate') {
      const stages = item.slot === 'class_ability' ? rules.classStages.classAbility : rules.classStages.ultimate;
      return stages.some((stage) => stage.stage === item.level + 1 && stage.minLevel <= level);
    }
    return true;
  });
}

describe('upgrade offers – properties over 10 000 seeds (PROGRESSION 13)', () => {
  it('are always valid, distinct, within slots, levels and path rules; G1, G2 and G4 hold', () => {
    let offersChecked = 0;
    const violations: string[] = [];
    for (let seed = 0; seed < 10_000; seed += 1) {
      const classId = FIXTURE_CLASSES[seed % FIXTURE_CLASSES.length] ?? 'warrior';
      const path = fixtureProfile(classId).path;
      const test = createRng(seed * 7919 + 1);
      const system = createSystem({ seed, classId, luck: test.nextInt(0, 100) });
      const targetLevel = test.nextInt(2, 26);
      levelUp(system, targetLevel - 1);
      for (let guard = 0; guard < 200; guard += 1) {
        const choice = system.currentChoice();
        if (choice === undefined) break;
        if (choice.type === 'specialization') {
          const [first] = choice.offer.options;
          if (first === undefined) throw new Error('no specialization');
          system.choose({ offerId: choice.offer.offerId, specializationId: first });
          continue;
        }
        const { offer } = choice;
        offersChecked += 1;
        const fail = (rule: string): void => {
          if (violations.length < 20) violations.push(`seed ${String(seed)} level ${String(offer.level)}: ${rule}`);
        };
        if (offer.options.length < rules.offer.minOptionCount || offer.options.length > rules.offer.maxOptionCount) {
          fail('option count');
        }
        const keys = offer.options.map((o) => (o.type === 'fallback' ? o.fallbackId : o.ref));
        if (new Set(keys).size !== keys.length) fail('duplicate option');
        const options = contentOptions(offer.options);
        for (const option of options) {
          const tags = TAGS_BY_REF.get(option.ref) ?? [];
          if (option.kind === 'new') {
            if (tags.some((tag) => FORBIDDEN[path].includes(tag))) fail(`path rule ${option.ref}`);
            if (system.build.owns(option.ref)) fail(`owned offered as new ${option.ref}`);
            const slot = option.ref.startsWith('weapon:') ? 'weapon' : option.ref.startsWith('ability:') ? 'ability' : 'passive';
            if (system.build.countSlot(slot) >= SLOT_COUNTS[slot]) fail(`full slot ${option.ref}`);
            if (option.ref === 'passive:fx_veteran' && classId !== 'warrior') fail('class passive');
            if (option.ref === 'passive:fx_mana_well' && path === 'steel') fail('paths field');
            if (option.ref === 'passive:fx_breach' && system.build.specializationId !== 'fx_spec_a') fail('specialization passive');
          } else if (option.kind === 'upgrade') {
            const owned = system.build.find(option.ref);
            if (owned === undefined || option.level > owned.maxLevel || option.level !== owned.level + 1) fail(`stage ${option.ref}`);
          }
        }
        if (offer.level <= rules.guarantees.buildUpMaxLevel && !options.some((o) => o.kind === 'new' && !o.ref.startsWith('passive:'))) {
          fail('G1');
        }
        if (hasUpgradable(system, offer.level) && !options.some((o) => o.kind === 'upgrade')) fail('G2');
        // Guarantees come before G4 (2.5.5 order): with an evolution, G2 and G3 may add two more weapons.
        if (offer.level <= 10 && !options.some((o) => o.kind === 'evolution')) {
          const counts = new Map<string, number>();
          for (const o of options) counts.set(o.category, (counts.get(o.category) ?? 0) + 1);
          if (Math.max(0, ...counts.values()) > rules.guarantees.maxSameCategory) fail('G4');
        }
        pick(system, test.nextInt(0, offer.options.length - 1));
        if (
          system.build.countSlot('weapon') > SLOT_COUNTS.weapon ||
          system.build.countSlot('ability') > SLOT_COUNTS.ability ||
          system.build.countSlot('passive') > SLOT_COUNTS.passive
        ) {
          fail('slot limit exceeded');
        }
      }
    }
    expect(violations).toEqual([]);
    expect(offersChecked).toBeGreaterThan(100_000);
  }, 120_000);
});

describe('reproducibility and luck', () => {
  function offerLog(seed: number, luck: number): string[] {
    const system = createSystem({ seed, luck });
    const log: string[] = [];
    levelUp(system, 25);
    resolveAll(system, (count) => (log.length * 7) % count);
    for (let level = 0; level < 25; level += 1) {
      levelUp(system);
      const offer = upgradeOffer(system);
      log.push(offer.options.map((o) => (o.type === 'fallback' ? o.fallbackId : `${o.ref}/${o.type === 'content' ? o.kind : 'relic'}/${o.rarity ?? '-'}`)).join(','));
      pick(system, level % offer.options.length);
    }
    return log;
  }

  it('the same seed gives the same offers; another seed other offers', () => {
    expect(offerLog(42, 0)).toEqual(offerLog(42, 0));
    expect(offerLog(42, 0)).not.toEqual(offerLog(43, 0));
  });

  it('luck never changes which items are offered (only passive rarities)', () => {
    const strip = (log: string[]): string[] => log.map((line) => line.replace(/\/(common|rare|epic|legendary)/g, ''));
    const plain = offerLog(9, 0);
    const lucky = offerLog(9, 100);
    expect(strip(lucky)).toEqual(strip(plain));
    expect(lucky).not.toEqual(plain);
  });
});

function candidateContext(profile: ClassOfferProfile, build: RunBuild, overrides: Partial<CandidateContext> = {}): CandidateContext {
  return {
    level: 10,
    build,
    pool: buildOfferPool(content, rules.offer),
    profile,
    rules,
    tagsByRef: TAGS_BY_REF,
    previousOptions: new Set(),
    rerollPrevious: new Set(),
    specializationFresh: false,
    ...overrides,
  };
}

function weightOf(candidates: readonly Candidate[], ref: string): number | undefined {
  return candidates.find((candidate) => candidate.option.ref === ref)?.weight;
}

function buildWith(...refs: [ContentRef, 'weapon' | 'ability' | 'passive'][]): RunBuild {
  const build = new RunBuild();
  for (const [ref, slot] of refs) build.add(ref, slot, 5, slot === 'passive' ? 'common' : undefined);
  return build;
}

describe('weights (PROGRESSION 2.5.4)', () => {
  it('uses base_weight 100 / 70 / 45 and lead family ×2; synergy ×1.25', () => {
    const candidates = buildCandidates(candidateContext(fixtureProfile('warrior'), buildWith(['weapon:fx_bow', 'weapon'])));
    // Synergy with the owned bow (`physical`, `projectile`/`melee` tags).
    expect(weightOf(candidates, 'weapon:fx_sword')).toBe(100 * 2 * 1.25);
    expect(weightOf(candidates, 'weapon:fx_shield')).toBe(100 * 2 * 1.25);
    expect(weightOf(candidates, 'weapon:fx_hammer')).toBe(100 * 1.25);
    expect(weightOf(candidates, 'weapon:fx_axe')).toBe(70 * 1.25);
    expect(weightOf(candidates, 'weapon:fx_spear')).toBe(45 * 1.25);
  });

  it('owned stage ×1.5, evolution partner ×1.5, repeat brake ×0.7', () => {
    const build = buildWith(['weapon:fx_sword', 'weapon'], ['passive:war_fervor', 'passive']);
    const candidates = buildCandidates(
      candidateContext(fixtureProfile('warrior'), build, { previousOptions: new Set<ContentRef>(['passive:fleetfoot']) }),
    );
    expect(weightOf(candidates, 'weapon:fx_sword')).toBe(100 * 1.5);
    expect(weightOf(candidates, 'passive:war_fervor')).toBe(100 * 1.5);
    // `fx_sword` evolves with any `crit_chance` passive.
    expect(weightOf(candidates, 'passive:keen_eye')).toBe(100 * 1.5);
    expect(weightOf(candidates, 'passive:fleetfoot')).toBeCloseTo(100 * 0.7, 10);
  });

  it('school ×3 / ×2 / ×0.5 for new spells', () => {
    const profile = fixtureProfile('elementalist', { secondarySchool: 'blood_magic' });
    const candidates = buildCandidates(candidateContext(profile, buildWith(['weapon:fx_wand', 'weapon'])));
    expect(weightOf(candidates, 'ability:fx_frost_ring')).toBe(100 * 3);
    expect(weightOf(candidates, 'ability:fx_blood_lance')).toBe(100 * 2 * 1.25);
    expect(weightOf(candidates, 'ability:fx_chaos_orb')).toBe(100 * 0.5);
  });

  it('Weaponmaster: no lead family; new weapon of an unequipped family ×2, equipped ×1', () => {
    const swordB: WeaponDef = { ...(fixtureWeapons[4] as WeaponDef), id: weaponId('fx_sword_b'), family: 'sword', baseWeight: 70, tags: ['weapon', 'sword', 'physical_weapon', 'physical', 'melee'] };
    const extended = fixtureContent({ weapons: [...fixtureWeapons, swordB] });
    const profile = fixtureProfile('warrior', {
      leadWeaponFamilies: ['hammer'],
      classWeightRules: [{ replaces: 'lead_weapon', condition: 'weapon_family_not_equipped', factor: 2 }],
      extraWeaponSlots: 1,
    });
    const context = candidateContext(profile, buildWith(['weapon:fx_sword', 'weapon']), {
      pool: buildOfferPool(extended, rules.offer),
    });
    const candidates = buildCandidates(context);
    expect(weightOf(candidates, 'weapon:fx_hammer')).toBe(100 * 2 * 1.25);
    expect(weightOf(candidates, 'weapon:fx_sword_b')).toBe(70 * 1.25);
  });

  it('synergy_tags never trigger the path filter (syn. `spell` passive is offered to Steel)', () => {
    const candidates = buildCandidates(candidateContext(fixtureProfile('warrior'), buildWith(['weapon:fx_sword', 'weapon'])));
    expect(weightOf(candidates, 'passive:fx_spellbound')).toBeDefined();
    expect(weightOf(candidates, 'passive:fx_mana_well')).toBeUndefined();
    expect(candidates.some((c) => c.option.ref === 'ability:fx_fire_bolt')).toBe(false);
  });

  it('specialization upgrades ×1.5 while fresh, never before the specialization', () => {
    const build = buildWith(['weapon:fx_sword', 'weapon']);
    expect(weightOf(buildCandidates(candidateContext(fixtureProfile('warrior'), build, { level: 15 })), 'passive:fx_breach')).toBeUndefined();
    build.specializationId = fixtureProfile('warrior').specializations[0];
    const fresh = buildCandidates(candidateContext(fixtureProfile('warrior'), build, { level: 15, specializationFresh: true }));
    expect(weightOf(fresh, 'passive:fx_breach')).toBe(100 * 1.5);
  });

  it('never offers a new item when its slot is full', () => {
    const build = buildWith(
      ['passive:war_fervor', 'passive'], ['passive:vital_ember', 'passive'], ['passive:fleetfoot', 'passive'], ['passive:keen_eye', 'passive'],
    );
    const candidates = buildCandidates(candidateContext(fixtureProfile('warrior'), build));
    expect(candidates.filter((c) => c.option.kind === 'new' && c.option.ref.startsWith('passive:'))).toEqual([]);
  });
});

function candidate(ref: ContentRef, kind: 'new' | 'upgrade', category: ContentOption['category'], weight: number): Candidate {
  return {
    option: { type: 'content', ref, kind, level: kind === 'new' ? 1 : 2, category },
    weight,
    isNewWeapon: kind === 'new' && category === 'weapon',
    isNewWeaponOrAbility: kind === 'new' && (category === 'weapon' || category === 'ability'),
    isOwnedStage: kind === 'upgrade',
  };
}

describe('draw guarantees G1–G4 (PROGRESSION 2.5.5)', () => {
  const heavyPassives = [
    candidate('passive:a', 'new', 'passive', 1e6),
    candidate('passive:b', 'new', 'passive', 1e6),
    candidate('passive:c', 'new', 'passive', 1e6),
    candidate('passive:d', 'new', 'passive', 1e6),
  ];
  const base = { evolutions: [], optionCount: 3, maxEvolutions: rules.offer.maxEvolutionsPerOffer, maxSameCategory: 2 };
  const none = { buildUp: false, ownedStage: false, newWeapon: false };

  it.each([
    ['G1 new weapon or ability', { ...none, buildUp: true }, candidate('ability:x', 'new', 'ability', 1e-6)],
    ['G2 owned stage', { ...none, ownedStage: true }, candidate('weapon:own', 'upgrade', 'weapon', 1e-6)],
    ['G3 new weapon', { ...none, newWeapon: true }, candidate('weapon:new', 'new', 'weapon', 1e-6)],
  ] as const)('%s', (_, guarantees, rare) => {
    for (let seed = 0; seed < 200; seed += 1) {
      const options = drawContentOptions({ ...base, guarantees, candidates: [...heavyPassives, rare] }, createRng(seed));
      expect(options.map((o) => o.ref)).toContain(rare.option.ref);
    }
  });

  it('G4: at most two of one category unless nothing else is left', () => {
    const mixed = [...heavyPassives, candidate('weapon:w', 'new', 'weapon', 1e-6)];
    const options = drawContentOptions({ ...base, guarantees: none, candidates: mixed }, createRng(1));
    expect(options.filter((o) => o.category === 'passive')).toHaveLength(2);
    const onlyPassives = drawContentOptions({ ...base, guarantees: none, candidates: heavyPassives }, createRng(1));
    expect(onlyPassives).toHaveLength(3);
  });

  it('evolutions take places first, at most one (PROGRESSION 2.5.5)', () => {
    expect(rules.offer.maxEvolutionsPerOffer).toBe(1);
    const evolutions: ContentOption[] = ['weapon:e1', 'weapon:e2', 'weapon:e3'].map((ref) => ({
      type: 'content', ref: ref as ContentRef, kind: 'evolution', level: 1, category: 'weapon',
    }));
    const options = drawContentOptions({ ...base, evolutions, guarantees: none, candidates: heavyPassives }, createRng(1));
    expect(options.map((o) => o.ref)).toEqual(['weapon:e1', expect.stringMatching(/^passive:/), expect.stringMatching(/^passive:/)]);
  });

  it('G3 in a run: never more than 6 level-up offers in a row without a new weapon below level 15', () => {
    const rareWeapons = fixtureWeapons.map((w) => ({ ...w, baseWeight: 0.001 }));
    for (let seed = 0; seed < 50; seed += 1) {
      const system = createSystem({ seed, content: { weapons: rareWeapons } });
      let streak = 0;
      for (let level = 2; level < 15; level += 1) {
        levelUp(system);
        const offer = upgradeOffer(system);
        const options = contentOptions(offer.options);
        const newWeapon = options.findIndex((o) => o.kind === 'new' && o.ref.startsWith('weapon:'));
        streak = newWeapon >= 0 ? 0 : streak + 1;
        expect(streak).toBeLessThanOrEqual(rules.guarantees.weaponPityOffers);
        // Never take the weapon, so the slot stays free.
        const index = options.findIndex((o) => !o.ref.startsWith('weapon:') || o.kind !== 'new');
        pick(system, index >= 0 ? index : offer.options.length - 1);
      }
    }
  });
});

describe('evolutions (PROGRESSION 2.5.6)', () => {
  function readySystem(): ProgressionSystem {
    const system = createSystem({ seed: 5 });
    const sword = system.build.find('weapon:fx_sword');
    if (sword === undefined) throw new Error('start weapon missing');
    sword.level = 5;
    system.build.add('passive:keen_eye', 'passive', 5, 'common');
    return system;
  }

  it('is a guaranteed option and stays guaranteed until chosen', () => {
    const system = readySystem();
    for (let round = 0; round < 3; round += 1) {
      levelUp(system);
      const offer = upgradeOffer(system);
      expect(offer.options[0]).toMatchObject({ type: 'content', ref: 'weapon:fx_sword_evo', kind: 'evolution' });
      pick(system, 1);
    }
    levelUp(system);
    pick(system, 0);
    expect(system.build.find('weapon:fx_sword')?.ref).toBe('weapon:fx_sword_evo');
    levelUp(system, 3);
    for (let round = 0; round < 3; round += 1) {
      expect(upgradeOffer(system).options.some((o) => o.type === 'content' && o.ref.startsWith('weapon:fx_sword'))).toBe(false);
      pick(system, 0);
    }
  });

  it('two ready evolutions: one per offer, oldest weapon first, the other follows in the next offer', () => {
    const system = readySystem();
    system.build.add('weapon:fx_axe', 'weapon', 5);
    const axe = system.build.find('weapon:fx_axe');
    if (axe !== undefined) axe.level = 5;
    system.build.add('passive:lingering', 'passive', 5, 'common');
    levelUp(system, 2);
    const first = upgradeOffer(system);
    expect(contentOptions(first.options).filter((o) => o.kind === 'evolution').map((o) => o.ref)).toEqual(['weapon:fx_sword_evo']);
    pick(system, 0);
    const second = upgradeOffer(system);
    expect(contentOptions(second.options).filter((o) => o.kind === 'evolution').map((o) => o.ref)).toEqual(['weapon:fx_axe_evo']);
  });

  it('also has priority in the next elite chest', () => {
    const system = readySystem();
    expect(system.openEliteChest().type).toBe('queued');
    const choice = system.currentChoice();
    expect(choice?.type === 'upgrade' ? choice.offer.options[0] : undefined).toMatchObject({ kind: 'evolution' });
  });

  it('is not offered without a partner passive in the build', () => {
    const system = createSystem({ seed: 5 });
    const sword = system.build.find('weapon:fx_sword');
    if (sword !== undefined) sword.level = 5;
    system.build.add('passive:war_fervor', 'passive', 5, 'common');
    levelUp(system);
    expect(upgradeOffer(system).options.some((o) => o.type === 'content' && o.kind === 'evolution')).toBe(false);
  });

  it('cannot be banished', () => {
    const system = createSystem({ seed: 5, selectionAids: { reroll: 0, banish: 1, skip: 0 } });
    const sword = system.build.find('weapon:fx_sword');
    if (sword !== undefined) sword.level = 5;
    system.build.add('passive:keen_eye', 'passive', 5, 'common');
    levelUp(system);
    const result = system.choose({ offerId: upgradeOffer(system).offerId, choice: { action: 'banish', optionIndex: 0 } });
    expect(result).toMatchObject({ accepted: false, reason: 'not_banishable' });
    expect(system.selectionAids.banish).toBe(1);
  });
});

describe('option count and fallbacks', () => {
  it.each([
    [0, 3], [1, 4], [-1, 2], [5, 4], [-5, 2],
  ])('modifier %i gives %i options', (modifier, count) => {
    const system = createSystem({ optionCountModifier: modifier });
    levelUp(system);
    expect(upgradeOffer(system).options).toHaveLength(count);
  });

  it('fills missing places with fallbacks; the payload carries them at the same indices', () => {
    const system = createSystem({
      content: { weapons: fixtureWeapons.filter((w) => w.id === 'fx_sword'), abilities: [], passives: [] },
    });
    levelUp(system);
    const choice = system.currentChoice();
    if (choice?.type !== 'upgrade') throw new Error('no offer');
    expect(choice.offer.options.map((o) => (o.type === 'fallback' ? o.fallbackId : o.ref))).toEqual([
      'weapon:fx_sword', 'fallback_heal', 'fallback_shards',
    ]);
    expect(choice.payload.source).toBe('level_up');
    expect(choice.payload.options.map((o) => (o.kind === 'fallback' ? o.fallbackId : o.ref))).toEqual([
      'weapon:fx_sword', 'fallback_heal', 'fallback_shards',
    ]);
    expect(choice.payload.options[1]).toEqual({ kind: 'fallback', fallbackId: 'fallback_heal' });
    expect(choice.payload.relics).toBeUndefined();
  });

  it('an empty pool never crashes: fallback rewards are applied without a dialog', () => {
    const system = createSystem({ content: { weapons: fixtureWeapons.filter((w) => w.id === 'fx_sword'), abilities: [], passives: [] } });
    const sword = system.build.find('weapon:fx_sword');
    if (sword !== undefined) sword.level = 5;
    for (const item of system.build.items) item.level = item.maxLevel;
    levelUp(system, 3);
    expect(system.currentChoice()).toBeUndefined();
    expect(system.takeAutoRewards()).toEqual([
      { type: 'heal', maxHealthShare: 0.25 }, { type: 'heal', maxHealthShare: 0.25 }, { type: 'heal', maxHealthShare: 0.25 },
    ]);
  });
});
