import { describe, expect, it } from 'vitest';
import { contentBundle, playerConstants } from '@/data';
import { STARTER_CLASS_IDS } from '@/shared/canon';
import { createRegistry, formatValidationReport, validateContent } from '@/shared/content';

describe('M1 placeholder data', () => {
  it('passes validateContent without errors or warnings', () => {
    const report = validateContent(contentBundle);
    expect(formatValidationReport(report)).toEqual([]);
    expect(report.isValid).toBe(true);
  });

  it('builds a registry', () => {
    expect(() => createRegistry(contentBundle)).not.toThrow();
  });

  it('contains the three canon starter classes', () => {
    const ids = contentBundle.class.map((classDef) => classDef.id);
    expect([...ids].sort()).toEqual([...STARTER_CLASS_IDS].sort());
    expect(contentBundle.class.every((classDef) => classDef.isStarter)).toBe(true);
  });

  it('provides what the GameScene needs for the default run', () => {
    const registry = createRegistry(contentBundle);
    const region = registry.get('region', 'lost_forest');
    expect(region.worldWidth).toBeGreaterThan(0);
    expect(region.enemyIds.length).toBeGreaterThan(0);
    expect(registry.has('attribute', 'move_speed')).toBe(true);
    expect(registry.has('attribute', 'max_health')).toBe(true);
  });

  it('has positive technical player constants', () => {
    expect(playerConstants.baseMoveSpeed).toBeGreaterThan(0);
    expect(playerConstants.radius).toBeGreaterThan(0);
    expect(playerConstants.placeholderXpToNextLevel).toBeGreaterThan(0);
  });
});
