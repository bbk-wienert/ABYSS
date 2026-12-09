import { ENEMY_STATE } from './enemyPool';
import type { EnemyRuntime } from './enemyRuntime';
import type { EnemyType } from './enemyTypes';

/*
 * Target model (ENEMY_BOSS_DESIGN.md 9.5): enemies choose between the player
 * and allies of the player (summons, companions) by aggro ÷ distance, at most
 * 6 attackers per ally, a target is kept ≥ 2 s and dropped beyond 600 u.
 * `target_lost`: while the player is untargetable, normal enemies walk to the
 * last known position and circle it; elites ignore it.
 */

export const TARGET_KIND = { player: 0, ally: 1, lost: 2 } as const;
export type TargetKind = (typeof TARGET_KIND)[keyof typeof TARGET_KIND];

export class EnemyTargeting {
  private readonly rt: EnemyRuntime;
  private attackers: Int32Array = new Int32Array(0);

  constructor(rt: EnemyRuntime) {
    this.rt = rt;
  }

  /** Counts the attackers per ally (once per frame, before `update`). */
  beginFrame(): void {
    const allies = this.rt.allies;
    if (allies === null) {
      return;
    }
    if (this.attackers.length !== allies.capacity) {
      this.attackers = new Int32Array(allies.capacity);
    }
    this.attackers.fill(0);
    const pool = this.rt.pool;
    for (let index = 0; index < pool.usedCount; index += 1) {
      const id = pool.list[index] ?? -1;
      const ally = pool.targetAlly[id] ?? -1;
      if (ally >= 0 && ally < this.attackers.length && pool.isAlive(id)) {
        this.attackers[ally] = (this.attackers[ally] ?? 0) + 1;
      }
    }
  }

  /** Retarget check of enemy `id` (every `targeting.interval`). */
  update(id: number, type: EnemyType, dt: number): void {
    const rt = this.rt;
    const pool = rt.pool;
    const rules = rt.rules.targeting;
    pool.targetHold[id] = (pool.targetHold[id] ?? 0) + dt;
    const timer = (pool.retargetTimer[id] ?? 0) - dt;
    if (timer > 0) {
      pool.retargetTimer[id] = timer;
      return;
    }
    pool.retargetTimer[id] = timer + rules.interval;
    const allies = rt.allies;
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    let current = pool.targetAlly[id] ?? -1;
    if (current >= 0) {
      const valid =
        allies !== null &&
        allies.isTargetable(current) &&
        allies.generation(current) === pool.targetAllyGeneration[id] &&
        Math.hypot(allies.x(current) - x, allies.y(current) - y) <= rules.dropDistance;
      if (!valid) {
        this.assign(id, -1);
        current = -1;
      }
    }
    if (allies === null || !type.profile.targetableAllies || allies.activeCount() === 0) {
      return;
    }
    if (current >= 0 && (pool.targetHold[id] ?? 0) < rules.holdTime) {
      return;
    }
    const player = rt.player;
    const playerAvailable = !player.isUntargetable && pool.state[id] !== ENEMY_STATE.targetLost;
    let best = -1;
    let bestScore = playerAvailable ? rules.playerAggro / Math.max(Math.hypot(player.x - x, player.y - y), rules.minDistance) : 0;
    for (let index = 0; index < allies.activeCount(); index += 1) {
      const ally = allies.activeIdAt(index);
      if (ally < 0 || !allies.isTargetable(ally)) {
        continue;
      }
      const distance = Math.hypot(allies.x(ally) - x, allies.y(ally) - y);
      if (distance > rules.radius) {
        continue;
      }
      if (ally !== current && (this.attackers[ally] ?? 0) >= rules.maxAttackersPerAlly) {
        continue;
      }
      const score = allies.aggroWeight(ally) / Math.max(distance, rules.minDistance);
      if (score > bestScore) {
        bestScore = score;
        best = ally;
      }
    }
    if (best !== current) {
      this.assign(id, best);
    }
  }

  /** Writes the current target position into `rt.targetX/Y` and returns its kind. */
  resolve(id: number): TargetKind {
    const rt = this.rt;
    const pool = rt.pool;
    const allies = rt.allies;
    const ally = pool.targetAlly[id] ?? -1;
    if (ally >= 0 && allies !== null && allies.generation(ally) === pool.targetAllyGeneration[id] && allies.isTargetable(ally)) {
      rt.targetX = allies.x(ally);
      rt.targetY = allies.y(ally);
      return TARGET_KIND.ally;
    }
    if (pool.state[id] === ENEMY_STATE.targetLost) {
      rt.targetX = pool.lostX[id] ?? 0;
      rt.targetY = pool.lostY[id] ?? 0;
      return TARGET_KIND.lost;
    }
    rt.targetX = rt.player.x;
    rt.targetY = rt.player.y;
    return TARGET_KIND.player;
  }

  private assign(id: number, ally: number): void {
    const pool = this.rt.pool;
    const previous = pool.targetAlly[id] ?? -1;
    if (previous >= 0 && previous < this.attackers.length) {
      this.attackers[previous] = Math.max(0, (this.attackers[previous] ?? 0) - 1);
    }
    pool.targetAlly[id] = ally;
    pool.targetHold[id] = 0;
    if (ally >= 0) {
      pool.targetAllyGeneration[id] = this.rt.allies?.generation(ally) ?? 0;
      this.attackers[ally] = (this.attackers[ally] ?? 0) + 1;
    }
  }
}
