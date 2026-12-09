import { ENEMY_STATE } from './enemyPool';
import type { EnemyRuntime } from './enemyRuntime';
import { TARGET_KIND, type EnemyTargeting } from './enemyTargeting';
import type { EnemyType } from './enemyTypes';

/*
 * Movement of normal enemies and elites (ENEMY_BOSS_DESIGN.md 9.1, 9.4):
 * steering building blocks (seek, weave, flock, keep_range, follow_allies),
 * fear, `target_lost` circling, separation from neighbours, obstacle sliding,
 * knockback impulses, fog wall push and the world border. Pure logic without
 * Arcade bodies; the steering direction is recomputed every 2 (on screen) or
 * 6 (off screen) frames, integration runs every frame.
 */

const TWO_PI = Math.PI * 2;
/** Followers further than this from their slot catch up faster. */
const FLOCK_CATCH_UP = 1.3;
/** Lateral nudge along an obstacle face when walking straight into it. */
const OBSTACLE_SLIDE = 0.7;
/** Circling speed around the last known position (rad/s at 80 u). */
const LOST_ANGULAR_SPEED = 0.8;

export class EnemyMovement {
  private readonly rt: EnemyRuntime;
  private readonly targeting: EnemyTargeting;
  private readonly resolved = new Float64Array(2);

  constructor(rt: EnemyRuntime, targeting: EnemyTargeting) {
    this.rt = rt;
    this.targeting = targeting;
  }

  /** One movement step of enemy `id`. `walking` = state allows own movement. */
  step(id: number, type: EnemyType, dt: number, onScreen: boolean): void {
    const rt = this.rt;
    const pool = rt.pool;
    const ai = rt.rules.ai;
    const state = pool.state[id] ?? ENEMY_STATE.free;
    const feared = rt.combat.isFeared(id);
    const walking = state === ENEMY_STATE.moving || state === ENEMY_STATE.targetLost || (feared && state !== ENEMY_STATE.disabled);
    const frames = onScreen ? ai.directionFramesOnScreen : ai.directionFramesOffScreen;
    if (walking && (rt.frame + id) % frames === 0) {
      this.steer(id, type, feared);
    }
    if ((rt.frame + id) % ai.separationEveryFrames === 0) {
      this.separate(id, type);
    }
    let x = pool.posX[id] ?? 0;
    let y = pool.posY[id] ?? 0;
    let vx = pool.separationX[id] ?? 0;
    let vy = pool.separationY[id] ?? 0;
    let speed = 0;
    if (walking) {
      speed = type.def.moveSpeed * rt.combat.speedMultiplier(id) * (pool.speedFactor[id] ?? 1);
      vx += (pool.dirX[id] ?? 0) * speed;
      vy += (pool.dirY[id] ?? 0) * speed;
    }
    const impulse = pool.impulseTime[id] ?? 0;
    if (impulse > 0) {
      const share = Math.min(1, impulse / dt);
      vx += (pool.impulseX[id] ?? 0) * share;
      vy += (pool.impulseY[id] ?? 0) * share;
      pool.impulseTime[id] = impulse - dt;
    }
    const fog = rt.fog;
    if (fog.isEffective(rt.now)) {
      const dx = x - fog.centerX;
      const dy = y - fog.centerY;
      const distance = Math.hypot(dx, dy);
      if (distance > fog.radius(rt.now) && distance > 0) {
        vx -= (dx / distance) * fog.pushSpeed;
        vy -= (dy / distance) * fog.pushSpeed;
      }
    }
    x += vx * dt;
    y += vy * dt;
    this.place(id, x, y, type.def.radius, speed * dt);
    if (Math.abs(vx) > 1) {
      pool.facing[id] = vx > 0 ? 1 : -1;
    }
  }

  /** Writes a position, pushes it out of obstacles (with sliding) and keeps it in the world. */
  place(id: number, x: number, y: number, radius: number, slide: number): void {
    const rt = this.rt;
    const pool = rt.pool;
    let px = x;
    let py = y;
    if (!rt.obstacles.isEmpty && rt.obstacles.resolve(px, py, radius, this.resolved)) {
      px = this.resolved[0] ?? px;
      py = this.resolved[1] ?? py;
      const nx = rt.obstacles.normalX;
      const ny = rt.obstacles.normalY;
      const length = Math.hypot(nx, ny);
      if (length > 0 && slide > 0) {
        const dirX = pool.dirX[id] ?? 0;
        const dirY = pool.dirY[id] ?? 0;
        // Walking (almost) straight into the face: slide along it to the preferred side.
        if ((dirX * nx + dirY * ny) / length < -0.7) {
          const sign = pool.avoidSign[id] ?? 1;
          px += (-ny / length) * sign * slide * OBSTACLE_SLIDE;
          py += (nx / length) * sign * slide * OBSTACLE_SLIDE;
        }
      }
    }
    pool.posX[id] = rt.clampX(px, radius);
    pool.posY[id] = rt.clampY(py, radius);
  }

  /** Recomputes the steering direction (`dirX/Y`, `speedFactor`). */
  private steer(id: number, type: EnemyType, feared: boolean): void {
    const rt = this.rt;
    const pool = rt.pool;
    const kind = this.targeting.resolve(id);
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    let dx = rt.targetX - x;
    let dy = rt.targetY - y;
    const distance = Math.hypot(dx, dy);
    if (feared) {
      // Flee from the player (fear, COMBAT 12.3).
      this.setDirection(id, x - rt.player.x, y - rt.player.y, 1);
      return;
    }
    if (kind === TARGET_KIND.lost) {
      // Circle the last known position (ENEMY 9.5 `target_lost`).
      const lost = rt.rules.targetLost;
      const angle = (pool.phase[id] ?? 0) + rt.now * LOST_ANGULAR_SPEED * (pool.avoidSign[id] ?? 1);
      dx = rt.targetX + Math.cos(angle) * lost.circleRadius - x;
      dy = rt.targetY + Math.sin(angle) * lost.circleRadius - y;
      this.setDirection(id, dx, dy, lost.speedFactor);
      return;
    }
    if (distance < 1e-6) {
      this.setDirection(id, 0, 0, 0);
      return;
    }
    const forwardX = dx / distance;
    const forwardY = dy / distance;
    const movement = type.profile.movement;
    switch (movement.kind) {
      case 'seek':
        this.setDirection(id, forwardX, forwardY, 1);
        return;
      case 'weave':
        this.weave(id, forwardX, forwardY, movement.amplitude, movement.frequency, type.def.moveSpeed);
        return;
      case 'flock': {
        const leader = pool.leader[id] ?? -1;
        if (leader >= 0 && leader !== id && pool.isSameAlive(leader, pool.leaderGeneration[id] ?? 0)) {
          const slotX = (pool.posX[leader] ?? 0) + (pool.offsetX[id] ?? 0) - x;
          const slotY = (pool.posY[leader] ?? 0) + (pool.offsetY[id] ?? 0) - y;
          const gap = Math.hypot(slotX, slotY);
          if (gap < 4) {
            this.setDirection(id, pool.dirX[leader] ?? forwardX, pool.dirY[leader] ?? forwardY, pool.speedFactor[leader] ?? 1);
          } else {
            this.setDirection(id, slotX, slotY, Math.min(FLOCK_CATCH_UP, 0.6 + gap / Math.max(1, movement.spacing)));
          }
          return;
        }
        this.weave(id, forwardX, forwardY, movement.weaveAmplitude, movement.weaveFrequency, type.def.moveSpeed);
        return;
      }
      case 'keep_range':
        this.keepRange(id, type, forwardX, forwardY, distance, movement.min, movement.max, kind === TARGET_KIND.player);
        return;
      case 'follow_allies':
        this.followAllies(id, movement.minPlayerDistance, forwardX, forwardY, distance);
        return;
    }
  }

  private weave(id: number, forwardX: number, forwardY: number, amplitude: number, frequency: number, speed: number): void {
    const pool = this.rt.pool;
    // Lateral velocity of a sine path with `amplitude` u, relative to the walking speed.
    const lateral = (amplitude * TWO_PI * frequency * Math.cos(TWO_PI * frequency * this.rt.now + (pool.phase[id] ?? 0))) / Math.max(1, speed);
    this.setDirection(id, forwardX - forwardY * lateral, forwardY + forwardX * lateral, 1);
  }

  private keepRange(
    id: number,
    type: EnemyType,
    forwardX: number,
    forwardY: number,
    distance: number,
    min: number,
    max: number,
    targetsPlayer: boolean,
  ): void {
    const rt = this.rt;
    const pool = rt.pool;
    const sign = pool.avoidSign[id] ?? 1;
    const needsSight = targetsPlayer && type.needsLineOfSight;
    if (needsSight && !rt.obstacles.isEmpty) {
      const x = pool.posX[id] ?? 0;
      const y = pool.posY[id] ?? 0;
      if (!rt.obstacles.hasLineOfSight(x, y, rt.targetX, rt.targetY, 4, rt.rules.ai.lineOfSightStep)) {
        // ENEMY 1.4.6a: no free line – strafe around the obstacle towards the target.
        this.setDirection(id, -forwardY * sign + forwardX * 0.3, forwardX * sign + forwardY * 0.3, 1);
        return;
      }
    }
    if (distance > max) {
      this.setDirection(id, forwardX, forwardY, 1);
    } else if (distance < min) {
      this.setDirection(id, -forwardX, -forwardY, 1);
    } else {
      this.setDirection(id, -forwardY * sign, forwardX * sign, rt.rules.ai.strafeShare);
    }
  }

  private followAllies(id: number, minPlayerDistance: number, forwardX: number, forwardY: number, distance: number): void {
    const rt = this.rt;
    const pool = rt.pool;
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    if (distance < minPlayerDistance) {
      this.setDirection(id, -forwardX, -forwardY, 1);
      return;
    }
    const followed = pool.leader[id] ?? -1;
    if (followed >= 0 && followed !== id && pool.isSameAlive(followed, pool.leaderGeneration[id] ?? 0)) {
      const dx = (pool.posX[followed] ?? 0) - x;
      const dy = (pool.posY[followed] ?? 0) - y;
      const gap = Math.hypot(dx, dy);
      // Stay behind the group: stop near the followed enemy.
      this.setDirection(id, dx, dy, gap > 60 ? 1 : 0);
      return;
    }
    // Nobody to follow: hover at the minimum distance.
    const sign = pool.avoidSign[id] ?? 1;
    if (distance > minPlayerDistance + 100) {
      this.setDirection(id, forwardX, forwardY, 1);
    } else {
      this.setDirection(id, -forwardY * sign, forwardX * sign, rt.rules.ai.strafeShare);
    }
  }

  private setDirection(id: number, dx: number, dy: number, speedFactor: number): void {
    const pool = this.rt.pool;
    const length = Math.hypot(dx, dy);
    if (length < 1e-9) {
      pool.dirX[id] = 0;
      pool.dirY[id] = 0;
      pool.speedFactor[id] = 0;
      return;
    }
    pool.dirX[id] = dx / length;
    pool.dirY[id] = dy / length;
    pool.speedFactor[id] = speedFactor;
  }

  /** Separation from up to `separationNeighbours` overlapping neighbours (ENEMY 9.4). */
  private separate(id: number, type: EnemyType): void {
    const rt = this.rt;
    const pool = rt.pool;
    const ai = rt.rules.ai;
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    const radius = type.def.radius;
    const count = rt.grid.queryCircle(x, y, radius, rt.neighbours);
    let pushX = 0;
    let pushY = 0;
    let used = 0;
    for (let index = 0; index < count && used < ai.separationNeighbours; index += 1) {
      const other = rt.neighbours[index] ?? -1;
      if (other === id || other < 0) {
        continue;
      }
      const reach = radius + pool.radius(other);
      let dx = x - (pool.posX[other] ?? 0);
      let dy = y - (pool.posY[other] ?? 0);
      let distance = Math.hypot(dx, dy);
      if (distance >= reach) {
        continue;
      }
      if (distance < 1e-6) {
        // Exactly on top of each other: split by slot order.
        dx = id < other ? 1 : -1;
        dy = 0;
        distance = 1;
      }
      const overlap = (reach - Math.min(distance, reach)) / reach;
      pushX += (dx / distance) * overlap;
      pushY += (dy / distance) * overlap;
      used += 1;
    }
    pool.separationX[id] = pushX * ai.separationSpeed;
    pool.separationY[id] = pushY * ai.separationSpeed;
  }
}
