import { describe, expect, it } from 'vitest';
import { contentBundle } from '@/data';
import { STARTER_CLASS_ABILITIES } from '@/data/abilities';
import { magicPassives } from '@/data/magicPassives';
import { createRegistry, formatValidationReport, validateContent } from '@/shared/content';

describe('contentBundle (src/data)', () => {
  it('passes content validation without errors or warnings', () => {
    const report = validateContent(contentBundle);

    expect(formatValidationReport(report)).toEqual([]);
    expect(report.isValid).toBe(true);
  });

  it('builds a registry with the M1 minimum content', () => {
    const registry = createRegistry(contentBundle);

    expect(registry.has('class', 'warrior')).toBe(true);
    expect(registry.has('region', 'lost_forest')).toBe(true);
    expect(registry.all('enemy').length).toBeGreaterThan(0);
    const warrior = registry.get('class', 'warrior');
    expect(registry.has('weapon', warrior.startWeaponId)).toBe(true);
  });

  it('gives every starter class its class ability and ultimate (MAGIC 14, A5a)', () => {
    const registry = createRegistry(contentBundle);

    for (const classDef of contentBundle.class) {
      const expected = STARTER_CLASS_ABILITIES[classDef.id];
      expect(classDef.classAbilityId).toBe(expected.classAbilityId);
      expect(classDef.ultimateId).toBe(expected.ultimateId);
      expect(registry.get('ability', classDef.classAbilityId).activation).toBe('active');
      expect(registry.get('ability', classDef.ultimateId).activation).toBe('ultimate');
    }
  });

  it('contains the magic passives in the passive pool (MAGIC 13, A5a)', () => {
    const passiveIds = new Set<string>(contentBundle.passive.map((passive) => passive.id));

    for (const passive of magicPassives) {
      expect(passiveIds.has(passive.id)).toBe(true);
    }
  });
});
