import { describe, expect, it } from 'vitest';
import { attributes } from '@/data/attributes';
import { PlayerAttributes } from '@/game/systems/playerAttributes';

describe('PlayerAttributes', () => {
  it('starts at the base values', () => {
    const values = new PlayerAttributes(attributes);
    const maxHealth = attributes.find((def) => def.id === 'max_health');
    expect(values.get('max_health')).toBe(maxHealth?.base);
  });

  it('applies (base + adds) × multiplies and clamps to the cap', () => {
    const values = new PlayerAttributes(attributes);
    const base = values.get('max_health');
    values.recompute([{ attribute: 'max_health', mode: 'add', value: 20 }], [{ attribute: 'max_health', mode: 'multiply', value: 1.5 }]);
    expect(values.get('max_health')).toBeCloseTo((base + 20) * 1.5);
    const capped = attributes.find((def) => typeof def.cap === 'number');
    if (capped !== undefined) {
      values.recompute([{ attribute: capped.id, mode: 'add', value: 1e9 }]);
      expect(values.get(capped.id)).toBe(capped.cap ?? Number.NaN);
    }
    values.recompute();
    expect(values.get('max_health')).toBe(base);
  });
});
