import { describe, expect, it } from 'vitest';
import { EFFECT_KINDS, isTag, SCHOOL_IDS, type Tag } from '@/shared/canon';
import { validateContent, type AbilityDef, type EffectDef } from '@/shared/content';
import { contentBundle } from '@/data';
import { abilities, abilityCastProfiles, abilityEvolutions, magicEffectBlocks, magicRules, MVP_SPELL_IDS, STARTER_CLASS_ABILITIES } from '@/data/abilities';
import { magicPassives } from '@/data/magicPassives';
import { passives } from '@/data/passives';
import { weapons } from '@/data/weapons';

/* MAGIC 18 – paths and pool, data validation (MVP: MAGIC 21 M8). */

function walk(block: EffectDef, visit: (block: EffectDef) => void): void {
  visit(block);
  for (const child of block.children) {
    walk(child.block, visit);
  }
}

function allBlocks(ability: AbilityDef): EffectDef[] {
  const blocks: EffectDef[] = [];
  for (const level of ability.levels) {
    for (const block of level.effects) {
      walk(block, (inner) => blocks.push(inner));
    }
  }
  const profile = abilityCastProfiles[ability.id];
  if (profile?.imbue !== undefined) {
    blocks.push(profile.imbue);
  }
  return blocks;
}

const byId = new Map(abilities.map((ability) => [ability.id as string, ability]));

describe('ability data (MAGIC 17, 18)', () => {
  it('the content bundle with abilities and magic passives validates without errors', () => {
    const report = validateContent({ ...contentBundle, ability: abilities, passive: [...passives, ...magicPassives] });
    const errors = report.issues.filter((issue) => issue.severity === 'error' && (issue.path.startsWith('ability') || issue.path.startsWith('passive')));
    expect(errors).toEqual([]);
  });

  it('the MVP pool holds exactly the 8 spells of M8, all automatic with 5 levels; no fusion is defined', () => {
    const auto = abilities.filter((ability) => ability.activation === 'auto').map((ability) => ability.id as string);
    expect(auto.sort()).toEqual([...MVP_SPELL_IDS].sort());
    for (const id of MVP_SPELL_IDS) {
      expect(byId.get(id)?.levels).toHaveLength(5);
    }
    expect(abilities.some((ability) => ability.tags.includes('fusion' as Tag))).toBe(false);
  });

  it('the 4 magic MVP passives exist with path filters and without magic in `tags` (only in synergyTags)', () => {
    expect(magicPassives.map((passive) => passive.id as string).sort()).toEqual(['mana_overflow', 'prism_heart', 'resonant_edge', 'spell_weave']);
    const magicTags = new Set<string>(['spell', ...SCHOOL_IDS, 'fire', 'frost', 'lightning', 'chaos', 'shadow', 'elemental']);
    for (const passive of magicPassives) {
      expect(passive.paths).not.toContain('steel');
      expect(passive.tags.some((tag) => magicTags.has(tag))).toBe(false);
      expect(passive.levels).toHaveLength(5);
    }
  });

  it('every tag is a canon tag and every block kind is a COMBAT 12.2 kind', () => {
    for (const ability of abilities) {
      for (const tag of ability.tags) {
        expect(isTag(tag), `${ability.id}: ${tag}`).toBe(true);
      }
      for (const block of allBlocks(ability)) {
        expect(EFFECT_KINDS).toContain(block.kind);
      }
    }
  });

  it('no arcane or union spell deals physical damage; spell projectiles fly through obstacles (Q20 a)', () => {
    for (const ability of abilities.filter((entry) => entry.category === 'spell')) {
      expect(ability.damageTypes).not.toContain('physical');
      for (const block of allBlocks(ability)) {
        expect(block.damage?.components.some((component) => component.type === 'physical') ?? false).toBe(false);
        if (block.kind === 'projectile') {
          expect(block.blockedByObstacles ?? false).toBe(false);
        }
      }
    }
  });

  it('mana per second of every MVP spell on level 1 is 1.5–2.5 (MAGIC 1.3, 3)', () => {
    for (const id of MVP_SPELL_IDS) {
      const level = byId.get(id)?.levels[0];
      expect(level?.cost?.resource).toBe('mana');
      const perSecond = (level?.cost?.amount ?? 0) / (level?.cooldown ?? 1);
      expect(perSecond, id).toBeGreaterThanOrEqual(1.5);
      expect(perSecond, id).toBeLessThanOrEqual(2.5);
    }
  });

  it('ultimates and class passives never cost mana; class abilities follow the path costs (CLASS 1.3)', () => {
    for (const ability of abilities) {
      if (ability.activation === 'ultimate') {
        for (const level of ability.levels) {
          expect(level.cost?.resource).toBe('spark');
        }
      }
    }
    expect(byId.get('rampart_sweep')?.levels[0]?.cost).toEqual({ resource: 'resolve', amount: 30 });
    expect(byId.get('element_shift')?.levels[0]?.cost).toEqual({ resource: 'mana', amount: 20 });
    expect(byId.get('sickle_wave')?.levels[0]?.cost).toEqual({ resource: 'resonance', amount: 25 });
    expect(byId.get('rampart_sweep')?.category).toBe('technique');
  });

  it('class abilities and ultimates of the three starter classes exist with 3 levels', () => {
    for (const entry of Object.values(STARTER_CLASS_ABILITIES)) {
      expect(byId.get(entry.classAbilityId)?.activation).toBe('active');
      expect(byId.get(entry.ultimateId)?.activation).toBe('ultimate');
      expect(byId.get(entry.classAbilityId)?.levels).toHaveLength(3);
      expect(byId.get(entry.ultimateId)?.levels).toHaveLength(3);
    }
  });

  it('every ability has a cast profile; union spells carry an imbue with the MAGIC 12.2 defaults', () => {
    for (const ability of abilities) {
      expect(abilityCastProfiles[ability.id], ability.id).toBeDefined();
    }
    for (const id of MVP_SPELL_IDS) {
      const imbue = abilityCastProfiles[id]?.imbue;
      expect(imbue?.charges).toBe(magicRules.union.imbue.charges);
      expect(imbue?.duration).toBe(magicRules.union.imbue.duration);
      expect(imbue?.addComponent.share).toBe(magicRules.union.imbue.componentShare);
      expect(imbue?.tags).not.toContain('spell');
    }
  });

  it('content ids are globally unique (canon 8.1), also against weapons and passives', () => {
    const ids = [...abilities.map((a) => a.id as string), ...weapons.map((w) => w.id as string), ...passives.map((p) => p.id as string), ...magicPassives.map((p) => p.id as string)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('MVP evolutions reference MVP spells and partners from the MVP pool (MAGIC 15.1)', () => {
    const passiveIds = new Set([...passives, ...magicPassives].map((passive) => `passive:${passive.id}`));
    for (const evolution of abilityEvolutions) {
      expect(MVP_SPELL_IDS).toContain(evolution.abilityId);
      if (evolution.partner === 'duration') {
        expect(passives.some((passive) => passive.levels[0]?.modifiers.some((modifier) => modifier.attribute === 'duration'))).toBe(true);
      } else {
        expect(passiveIds.has(evolution.partner)).toBe(true);
      }
    }
  });

  it('reaction and bonus blocks have hit class none (no reactions or resonance of their own)', () => {
    const blocks = [...Object.values(magicEffectBlocks.overloadExplosion), magicEffectBlocks.shatterSpread, ...Object.values(magicEffectBlocks.bonusHit)];
    for (const block of blocks) {
      expect(block?.hitClass).toBe('none');
    }
  });
});
