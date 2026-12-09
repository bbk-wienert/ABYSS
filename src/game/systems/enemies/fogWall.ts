import type { FogWallDef } from '@/data/waves/types';

/*
 * Region event `fog_wall` of the Lost Forest (ENEMY_BOSS_DESIGN.md 5.1): a
 * world-fixed ring around the player position at the start. After the
 * telegraph it shrinks from `startRadius` to `endRadius`, then dissolves.
 * Enemies outside are pushed inwards, new spawns appear at the edge; the
 * player is slowed inside the fog (host: `contains`), never damaged.
 */
export class FogWall {
  private readonly def: FogWallDef;
  private startTime = Number.NEGATIVE_INFINITY;
  centerX = 0;
  centerY = 0;

  constructor(def: FogWallDef) {
    this.def = def;
  }

  /** Total length of the event (telegraph, shrink, dissolve). */
  get totalDuration(): number {
    return this.def.telegraph + this.def.shrinkTime + this.def.dissolveTime;
  }

  start(now: number, x: number, y: number): void {
    this.startTime = now;
    this.centerX = x;
    this.centerY = y;
  }

  stop(): void {
    this.startTime = Number.NEGATIVE_INFINITY;
  }

  /** Visible (telegraph included). */
  isActive(now: number): boolean {
    const elapsed = now - this.startTime;
    return elapsed >= 0 && elapsed < this.totalDuration;
  }

  /** Pushing, slowing and spawning at the edge (after the telegraph). */
  isEffective(now: number): boolean {
    const elapsed = now - this.startTime;
    return elapsed >= this.def.telegraph && elapsed < this.totalDuration;
  }

  /** Current ring radius in u. */
  radius(now: number): number {
    const def = this.def;
    const elapsed = now - this.startTime - def.telegraph;
    if (elapsed <= 0) {
      return def.startRadius;
    }
    const share = Math.min(1, elapsed / def.shrinkTime);
    return def.startRadius + (def.endRadius - def.startRadius) * share;
  }

  /** Opacity 0 … 1 for rendering (fades out while dissolving). */
  opacity(now: number): number {
    if (!this.isActive(now)) {
      return 0;
    }
    const def = this.def;
    const dissolveStart = def.telegraph + def.shrinkTime;
    const elapsed = now - this.startTime;
    return elapsed <= dissolveStart ? 1 : Math.max(0, 1 - (elapsed - dissolveStart) / def.dissolveTime);
  }

  /** True when (x, y) lies in the fog (outside the ring) while the wall is effective. */
  contains(now: number, x: number, y: number): boolean {
    if (!this.isEffective(now)) {
      return false;
    }
    const radius = this.radius(now);
    const dx = x - this.centerX;
    const dy = y - this.centerY;
    return dx * dx + dy * dy > radius * radius;
  }

  get pushSpeed(): number {
    return this.def.pushSpeed;
  }

  get spawnInset(): number {
    return this.def.spawnInset;
  }

  get playerSlow(): number {
    return this.def.playerSlow;
  }
}
