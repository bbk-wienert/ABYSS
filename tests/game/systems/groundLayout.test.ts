import { describe, expect, it } from 'vitest';
import { generateGroundTiles } from '@/game/systems/groundLayout';
import { createRng } from '@/shared/utils';

describe('generateGroundTiles', () => {
  const thresholds = [0.5, 0.62, 0.72, 1];

  it('is deterministic and covers every cell with a valid type and variant', () => {
    const a = generateGroundTiles(createRng(3), 40, 30, thresholds, 4, 7);
    const b = generateGroundTiles(createRng(3), 40, 30, thresholds, 4, 7);
    expect(a.types).toEqual(b.types);
    expect(a.types).toHaveLength(1200);
    expect(Math.max(...a.types)).toBeLessThan(thresholds.length);
    expect(Math.max(...a.variants)).toBeLessThan(4);
  });

  it('forms patches: most neighbours share the type', () => {
    const { types, columns } = generateGroundTiles(createRng(8), 60, 60, thresholds, 4, 7);
    let same = 0;
    let pairs = 0;
    for (let index = 0; index < types.length; index += 1) {
      if ((index + 1) % columns !== 0) {
        pairs += 1;
        same += types[index] === types[index + 1] ? 1 : 0;
      }
    }
    expect(same / pairs).toBeGreaterThan(0.75);
    expect(new Set(types).size).toBeGreaterThan(1);
  });
});
