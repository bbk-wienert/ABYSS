import type { Rng } from '@/shared/utils';

/** Axis-aligned obstacle rectangle in u (top-left corner and size). */
export interface ObstacleRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Index into the `kinds` list, or -1 for a placeholder block of random size. */
  readonly kind: number;
}

/** An obstacle type with a fixed collision footprint in u and a relative frequency. */
export interface ObstacleKind {
  readonly width: number;
  readonly height: number;
  readonly weight: number;
}

export interface ObstacleLayoutParams {
  readonly densityPerMillionU2: number;
  readonly minSize: number;
  readonly maxSize: number;
  readonly startClearRadius: number;
  readonly minGap: number;
  readonly maxAttempts: number;
}

/**
 * Places non-overlapping rectangular obstacles from the run seed (run start
 * only, allocations are fine). With `kinds` every obstacle is one of them
 * (weighted pick, fixed footprint); without kinds placeholder blocks of random
 * size between `minSize` and `maxSize` are used. Positions and random sizes are
 * rounded to `sizeStep` (e.g. two art pixels). Keeps a clear circle around the
 * player start and `minGap` between obstacles and to the world border.
 */
export function generateObstacleLayout(
  rng: Rng,
  worldWidth: number,
  worldHeight: number,
  startX: number,
  startY: number,
  params: ObstacleLayoutParams,
  sizeStep: number,
  kinds: readonly ObstacleKind[] = [],
): ObstacleRect[] {
  let totalWeight = 0;
  for (const kind of kinds) {
    totalWeight += Math.max(0, kind.weight);
  }
  const target = Math.floor(((worldWidth * worldHeight) / 1_000_000) * params.densityPerMillionU2);
  const placed: ObstacleRect[] = [];
  const step = sizeStep > 0 ? sizeStep : 1;
  for (let index = 0; index < target; index += 1) {
    for (let attempt = 0; attempt < params.maxAttempts; attempt += 1) {
      const kind = totalWeight > 0 ? pickKind(kinds, totalWeight, rng.next()) : -1;
      const kindDef = kinds[kind];
      const width =
        kindDef === undefined ? roundTo(params.minSize + rng.next() * (params.maxSize - params.minSize), step) : kindDef.width;
      const height =
        kindDef === undefined ? roundTo(params.minSize + rng.next() * (params.maxSize - params.minSize), step) : kindDef.height;
      const maxX = worldWidth - params.minGap - width;
      const maxY = worldHeight - params.minGap - height;
      if (maxX <= params.minGap || maxY <= params.minGap) {
        break;
      }
      const x = roundTo(params.minGap + rng.next() * (maxX - params.minGap), step);
      const y = roundTo(params.minGap + rng.next() * (maxY - params.minGap), step);
      const candidate: ObstacleRect = { x, y, width, height, kind };
      if (
        distanceToRect(startX, startY, candidate) >= params.startClearRadius &&
        !overlapsAny(candidate, placed, params.minGap)
      ) {
        placed.push(candidate);
        break;
      }
    }
  }
  return placed;
}

/** Distance from a point to a rectangle (0 inside). */
export function distanceToRect(px: number, py: number, rect: ObstacleRect): number {
  const dx = Math.max(rect.x - px, 0, px - (rect.x + rect.width));
  const dy = Math.max(rect.y - py, 0, py - (rect.y + rect.height));
  return Math.sqrt(dx * dx + dy * dy);
}

function overlapsAny(candidate: ObstacleRect, placed: readonly ObstacleRect[], gap: number): boolean {
  for (const other of placed) {
    if (
      candidate.x < other.x + other.width + gap &&
      other.x < candidate.x + candidate.width + gap &&
      candidate.y < other.y + other.height + gap &&
      other.y < candidate.y + candidate.height + gap
    ) {
      return true;
    }
  }
  return false;
}

function pickKind(kinds: readonly ObstacleKind[], totalWeight: number, roll: number): number {
  let remaining = roll * totalWeight;
  for (let index = 0; index < kinds.length; index += 1) {
    remaining -= Math.max(0, kinds[index]?.weight ?? 0);
    if (remaining < 0) {
      return index;
    }
  }
  return kinds.length - 1;
}

function roundTo(value: number, step: number): number {
  return Math.max(step, Math.round(value / step) * step);
}
