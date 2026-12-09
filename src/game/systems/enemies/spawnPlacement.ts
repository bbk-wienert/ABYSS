import type { SpawnPatternRules } from '@/data/waves/types';
import type { EnemyRuntime } from './enemyRuntime';

/*
 * Spawn positions of the director (ENEMY_BOSS_DESIGN.md 8.4). `edge_ring`
 * places out of sight in a band around the visible area (60 % in the
 * player's movement direction); in-sight patterns (grave burst, encircle,
 * summons) keep ≥ 220 u to the player and get ground markers from the
 * spawner. All positions avoid obstacles and stay inside the world. Results
 * are written into `out` [x, y]; nothing is allocated.
 */

const TWO_PI = Math.PI * 2;
const DEG = Math.PI / 180;
/** Below this speed the player has no movement direction. */
const MOVING_SPEED = 20;

export class SpawnPlacement {
  private readonly rt: EnemyRuntime;
  readonly rules: SpawnPatternRules;

  constructor(rt: EnemyRuntime, rules: SpawnPatternRules) {
    this.rt = rt;
    this.rules = rules;
  }

  /**
   * Out of sight in the band [view edge + marginMin, + marginMax]. While the
   * fog wall is effective, spawns emerge from the fog edge instead.
   * `forwardOnly` forces the movement direction (leash relocation).
   */
  edgeRing(out: Float64Array, radius: number, forwardOnly = false): boolean {
    const rt = this.rt;
    if (rt.fog.isEffective(rt.now)) {
      return this.fogEdge(out, radius);
    }
    const rules = this.rules.edgeRing;
    const player = rt.player;
    const halfWidth = player.viewWidth / 2;
    const halfHeight = player.viewHeight / 2;
    const speed = Math.hypot(player.vx, player.vy);
    const forward = speed > MOVING_SPEED && (forwardOnly || rt.rng.next() < rules.forwardShare);
    for (let attempt = 0; attempt < this.rules.attempts; attempt += 1) {
      const angle = forward
        ? Math.atan2(player.vy, player.vx) + (rt.rng.next() * 2 - 1) * rules.forwardSpread * DEG
        : rt.rng.next() * TWO_PI;
      const margin = rules.marginMin + rt.rng.next() * (rules.marginMax - rules.marginMin) + radius;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const toSide = Math.abs(cos) > 1e-6 ? (halfWidth + margin) / Math.abs(cos) : Number.POSITIVE_INFINITY;
      const toTop = Math.abs(sin) > 1e-6 ? (halfHeight + margin) / Math.abs(sin) : Number.POSITIVE_INFINITY;
      const distance = Math.min(toSide, toTop);
      const x = player.x + cos * distance;
      const y = player.y + sin * distance;
      if (this.isFree(x, y, radius)) {
        out[0] = x;
        out[1] = y;
        return true;
      }
    }
    return false;
  }

  /** Grave burst centre: in sight, `minDistance` … `maxDistance` from the player. */
  graveCenter(out: Float64Array, radius: number): boolean {
    const rules = this.rules.graveBurst;
    return this.aroundPoint(out, this.rt.player.x, this.rt.player.y, rules.minDistance + radius, rules.maxDistance, radius);
  }

  /**
   * Random free point at distance [minDistance, maxDistance] from (cx, cy)
   * that keeps the in-sight minimum distance to the player.
   */
  aroundPoint(out: Float64Array, cx: number, cy: number, minDistance: number, maxDistance: number, radius: number): boolean {
    const rt = this.rt;
    const minToPlayer = rt.rules.fairness.minInSightSpawnDistance;
    for (let attempt = 0; attempt < this.rules.attempts; attempt += 1) {
      const angle = rt.rng.next() * TWO_PI;
      const distance = minDistance + rt.rng.next() * Math.max(0, maxDistance - minDistance);
      const x = cx + Math.cos(angle) * distance;
      const y = cy + Math.sin(angle) * distance;
      if (this.isFree(x, y, radius) && Math.hypot(x - rt.player.x, y - rt.player.y) >= minToPlayer) {
        out[0] = x;
        out[1] = y;
        return true;
      }
    }
    return false;
  }

  /** Member of a group around (cx, cy) within `spread`; falls back to the centre. */
  member(out: Float64Array, cx: number, cy: number, spread: number, radius: number, inSight: boolean): void {
    const rt = this.rt;
    const minToPlayer = inSight ? rt.rules.fairness.minInSightSpawnDistance : 0;
    for (let attempt = 0; attempt < this.rules.attempts; attempt += 1) {
      const angle = rt.rng.next() * TWO_PI;
      const distance = Math.sqrt(rt.rng.next()) * spread;
      const x = cx + Math.cos(angle) * distance;
      const y = cy + Math.sin(angle) * distance;
      if (this.isFree(x, y, radius) && Math.hypot(x - rt.player.x, y - rt.player.y) >= minToPlayer) {
        out[0] = x;
        out[1] = y;
        return;
      }
    }
    out[0] = cx;
    out[1] = cy;
  }

  /** `encircle`: member `index` of `count` on the ring around the player, leaving a gap at `gapAngle`. */
  encircle(out: Float64Array, index: number, count: number, gapAngle: number, radius: number): void {
    const rt = this.rt;
    const rules = this.rules.encircle;
    const gap = rules.gapDegrees * DEG;
    const angle = gapAngle + gap / 2 + ((TWO_PI - gap) * (index + 0.5)) / Math.max(1, count);
    out[0] = rt.clampX(rt.player.x + Math.cos(angle) * rules.radius, radius);
    out[1] = rt.clampY(rt.player.y + Math.sin(angle) * rules.radius, radius);
    if (!rt.obstacles.isEmpty && rt.obstacles.resolve(out[0] ?? 0, out[1] ?? 0, radius, out)) {
      out[0] = rt.clampX(out[0] ?? 0, radius);
      out[1] = rt.clampY(out[1] ?? 0, radius);
    }
  }

  /** Fog wall edge (`spawnInset` inside the ring), never closer than the in-sight minimum. */
  fogEdge(out: Float64Array, radius: number): boolean {
    const rt = this.rt;
    const fog = rt.fog;
    const ring = Math.max(0, fog.radius(rt.now) - fog.spawnInset);
    const minToPlayer = rt.rules.fairness.minInSightSpawnDistance;
    for (let attempt = 0; attempt < this.rules.attempts; attempt += 1) {
      const angle = rt.rng.next() * TWO_PI;
      const x = fog.centerX + Math.cos(angle) * ring;
      const y = fog.centerY + Math.sin(angle) * ring;
      if (this.isFree(x, y, radius) && Math.hypot(x - rt.player.x, y - rt.player.y) >= minToPlayer) {
        out[0] = x;
        out[1] = y;
        return true;
      }
    }
    return false;
  }

  /** Inside the world and not in an obstacle. */
  isFree(x: number, y: number, radius: number): boolean {
    const rt = this.rt;
    if (x < radius || y < radius || x > rt.worldWidth - radius || y > rt.worldHeight - radius) {
      return false;
    }
    return rt.obstacles.isEmpty || !rt.obstacles.overlaps(x, y, radius);
  }
}
