import { describe, expect, it } from 'vitest';
import { contentBundle } from '@/data';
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
});
