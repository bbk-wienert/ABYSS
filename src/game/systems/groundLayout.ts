import type { Rng } from '@/shared/utils';

export interface GroundTiles {
  readonly columns: number;
  readonly rows: number;
  /** Tile type per cell (index into the caller's type list), row-major. */
  readonly types: Uint8Array;
  /** Variant per cell in [0, variantCount). */
  readonly variants: Uint8Array;
}

/**
 * Seeded ground layout from smooth value noise: neighbouring cells tend to
 * share a type, so the ground forms patches instead of salt-and-pepper noise.
 * `thresholds` are ascending upper bounds in (0, 1]; a cell gets the first type
 * whose bound exceeds its noise value. Run start only.
 */
export function generateGroundTiles(
  rng: Rng,
  columns: number,
  rows: number,
  thresholds: readonly number[],
  variantCount: number,
  clusterSize: number,
): GroundTiles {
  const cluster = Math.max(1, Math.floor(clusterSize));
  const coarseColumns = Math.ceil(columns / cluster) + 2;
  const coarseRows = Math.ceil(rows / cluster) + 2;
  const coarse = new Float64Array(coarseColumns * coarseRows);
  for (let index = 0; index < coarse.length; index += 1) {
    coarse[index] = rng.next();
  }
  const types = new Uint8Array(columns * rows);
  const variants = new Uint8Array(columns * rows);
  const lastType = Math.max(0, thresholds.length - 1);
  const variantsPerType = Math.max(1, Math.floor(variantCount));
  for (let row = 0; row < rows; row += 1) {
    const fy = row / cluster;
    const y0 = Math.floor(fy);
    const ty = smooth(fy - y0);
    for (let column = 0; column < columns; column += 1) {
      const fx = column / cluster;
      const x0 = Math.floor(fx);
      const tx = smooth(fx - x0);
      const a = coarse[y0 * coarseColumns + x0] ?? 0;
      const b = coarse[y0 * coarseColumns + x0 + 1] ?? 0;
      const c = coarse[(y0 + 1) * coarseColumns + x0] ?? 0;
      const d = coarse[(y0 + 1) * coarseColumns + x0 + 1] ?? 0;
      const value = lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
      let type = lastType;
      for (let index = 0; index < thresholds.length; index += 1) {
        if (value < (thresholds[index] ?? 1)) {
          type = index;
          break;
        }
      }
      const cell = row * columns + column;
      types[cell] = type;
      variants[cell] = Math.floor(rng.next() * variantsPerType);
    }
  }
  return { columns, rows, types, variants };
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
