import type { Rng } from '@/shared/utils';
import type { MagicCombatPort } from './magicTypes';

/*
 * Target selection of abilities (MAGIC 17 `targeting`, canon 2.3): nearest,
 * random, densest (best of n random samples), nearest elite. Uses the combat
 * spatial grid (rebuilt every combat frame). Own buffers, no allocation.
 */

const LIMIT = 256;
const MAX_SAMPLES = 8;

export class CastTargeting {
  private readonly combat: MagicCombatPort;
  private readonly rng: Rng;
  private readonly ids = new Int32Array(LIMIT);
  private readonly countIds = new Int32Array(LIMIT);
  /** Best samples of the last `densest` query, best first. */
  private readonly bestIds = new Int32Array(MAX_SAMPLES);
  private readonly bestCounts = new Int32Array(MAX_SAMPLES);
  private bestSize = 0;

  constructor(combat: MagicCombatPort, rng: Rng) {
    this.combat = combat;
    this.rng = rng;
  }

  hasTarget(x: number, y: number, range: number): boolean {
    return this.combat.grid.findNearest(x, y, range) >= 0;
  }

  /** The n-th nearest target (n ≥ 1) or -1. */
  nearest(x: number, y: number, range: number, n: number): number {
    return n === 1 ? this.combat.grid.findNearest(x, y, range) : this.combat.nthNearest(x, y, range, n, -1);
  }

  random(x: number, y: number, range: number): number {
    const count = this.combat.grid.queryCircle(x, y, range, this.ids);
    return count === 0 ? -1 : (this.ids[this.rng.nextInt(0, count - 1)] ?? -1);
  }

  /** Nearest alive elite in range or -1. */
  nearestElite(x: number, y: number, range: number): number {
    const combat = this.combat;
    const count = combat.grid.queryCircle(x, y, range, this.ids);
    let best = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < count; index += 1) {
      const id = this.ids[index] ?? -1;
      if (!combat.targets.isAlive(id) || combat.targets.role(id) !== 'elite') {
        continue;
      }
      const distance = Math.hypot(combat.targets.x(id) - x, combat.targets.y(id) - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = id;
      }
    }
    return best;
  }

  /**
   * `densest` (MAGIC 5.3.2): draws `samples` random targets in range and ranks
   * them by the number of targets within `radius`. Returns the number of
   * ranked samples; read them with `densestAt` (best first, distinct).
   */
  densest(x: number, y: number, range: number, samples: number, radius: number): number {
    const combat = this.combat;
    const count = combat.grid.queryCircle(x, y, range, this.ids);
    this.bestSize = 0;
    const draws = Math.min(MAX_SAMPLES, Math.max(1, samples), count);
    for (let draw = 0; draw < draws; draw += 1) {
      const id = this.ids[this.rng.nextInt(0, count - 1)] ?? -1;
      if (id < 0 || this.isRanked(id)) {
        continue;
      }
      const around = combat.grid.queryCircle(combat.targets.x(id), combat.targets.y(id), radius, this.countIds);
      this.insertRanked(id, around);
    }
    return this.bestSize;
  }

  densestAt(index: number): number {
    return index < this.bestSize ? (this.bestIds[index] ?? -1) : -1;
  }

  private isRanked(id: number): boolean {
    for (let index = 0; index < this.bestSize; index += 1) {
      if (this.bestIds[index] === id) {
        return true;
      }
    }
    return false;
  }

  private insertRanked(id: number, count: number): void {
    let position = this.bestSize;
    while (position > 0 && (this.bestCounts[position - 1] ?? 0) < count) {
      this.bestIds[position] = this.bestIds[position - 1] ?? -1;
      this.bestCounts[position] = this.bestCounts[position - 1] ?? 0;
      position -= 1;
    }
    this.bestIds[position] = id;
    this.bestCounts[position] = count;
    this.bestSize += 1;
  }
}
