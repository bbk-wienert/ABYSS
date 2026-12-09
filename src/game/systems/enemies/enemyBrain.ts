import { CANON_FLAG_DEFAULTS } from '@/shared/canon';
import { EnemyHitRequest } from '../combat/playerDefense';
import { ProjectilePool, ProjectileSpawn, type ProjectileHandler } from '../combat/projectilePool';
import { circleIntersectsShape, fillHitShape, isInMarkerHitZone, markerHitShape, rotateInto, ShapeQuery } from './attackGeometry';
import { cappedDamage } from './enemyScaling';
import type { EnemyMovement } from './enemyMovement';
import { ENEMY_STATE } from './enemyPool';
import { TelegraphEvent, type EnemyPlayerDefensePort, type EnemySoundPort, type EnemySystemEvents } from './enemyPorts';
import type { EnemyRuntime } from './enemyRuntime';
import { TARGET_KIND, type EnemyTargeting } from './enemyTargeting';
import { MARKER_SHAPE, MAX_ATTACKS_PER_ENEMY, MAX_MARKERS_PER_ENEMY, type CompiledAttack, type EnemyType } from './enemyTypes';
import { MARKER_STATE } from './telegraphPool';

/*
 * State machine and attacks of normal enemies and elites (ENEMY_BOSS_DESIGN.md
 * 9.2, 9.3): SPAWNING → MOVING → TELEGRAPH → ATTACKING → RECOVERING → MOVING,
 * DISABLED while stunned/frozen/feared (a running telegraph is cancelled, the
 * marker fades, the cooldown is halved), TARGET_LOST while the player is
 * untargetable. Every attack has a ground marker from the marker budget; a
 * marker that does not fit postpones the attack. Hits use the mercy zone of
 * the marker (90 %) and the fairness caps of ENEMY 2.4.
 */

/** Adds of an elite summon (implemented by the spawner). */
export interface EnemySummoner {
  /** Spawns up to `count` adds of `type` around `owner` behind ground markers; returns the number placed. */
  summon(owner: number, type: EnemyType, count: number, radiusMin: number, radiusMax: number, telegraph: number): number;
}

const NO_MARKER = -1;
/** `hitDone` bits: player hit, ally hit (charge). */
const HIT_PLAYER = 1;
const HIT_ALLY = 2;

export interface EnemyBrainOptions {
  readonly rt: EnemyRuntime;
  readonly movement: EnemyMovement;
  readonly targeting: EnemyTargeting;
  readonly summoner: EnemySummoner;
  readonly defense: EnemyPlayerDefensePort | null;
  readonly sound: EnemySoundPort | null;
  readonly events: EnemySystemEvents;
  /** Projectile visual keys (`vfxKey`) in the order of `visual` indices. */
  readonly projectileVisuals: readonly string[];
}

export class EnemyBrain implements ProjectileHandler {
  private readonly rt: EnemyRuntime;
  private readonly movement: EnemyMovement;
  private readonly targeting: EnemyTargeting;
  private readonly summoner: EnemySummoner;
  defense: EnemyPlayerDefensePort | null;
  sound: EnemySoundPort | null;
  private readonly events: EnemySystemEvents;
  readonly projectiles: ProjectilePool;
  private readonly projectileDamage: Float64Array;
  private readonly projectileOwner: Int32Array;
  private readonly projectileOwnerGeneration: Uint32Array;
  /** `typeIndex × MAX_ATTACKS_PER_ENEMY + attackIndex` of the firing attack. */
  private readonly projectileAttack: Int32Array;
  private readonly visualIndex: ReadonlyMap<string, number>;
  private readonly spawnParams = new ProjectileSpawn();
  private readonly request = new EnemyHitRequest();
  private readonly shape = new ShapeQuery();
  private readonly rotated = new Float64Array(2);
  private readonly telegraphEvent = new TelegraphEvent();
  private readonly lastMinorSound: Float64Array;
  private readonly candidates = new Int32Array(MAX_ATTACKS_PER_ENEMY);
  /** Chargers in TELEGRAPH (ENEMY 1.4.8), counted in `beginFrame`. */
  chargersTelegraphing = 0;
  /** Largest player hit queued this frame (hurt cue choice). */
  queuedDamage = -1;

  constructor(options: EnemyBrainOptions) {
    this.rt = options.rt;
    this.movement = options.movement;
    this.targeting = options.targeting;
    this.summoner = options.summoner;
    this.defense = options.defense;
    this.sound = options.sound;
    this.events = options.events;
    const capacity = options.rt.rules.limits.enemyProjectiles;
    this.projectiles = new ProjectilePool(capacity, 'enemy');
    this.projectileDamage = new Float64Array(capacity);
    this.projectileOwner = new Int32Array(capacity).fill(-1);
    this.projectileOwnerGeneration = new Uint32Array(capacity);
    this.projectileAttack = new Int32Array(capacity);
    this.visualIndex = new Map(options.projectileVisuals.map((key, index) => [key, index]));
    this.lastMinorSound = new Float64Array(options.rt.pool.types.types.length).fill(Number.NEGATIVE_INFINITY);
  }

  /** Per-frame bookkeeping before the enemy loop. */
  beginFrame(): void {
    const pool = this.rt.pool;
    let chargers = 0;
    for (let index = 0; index < pool.usedCount; index += 1) {
      const id = pool.list[index] ?? -1;
      if (pool.state[id] === ENEMY_STATE.telegraph && pool.typeOf(id).role === 'charger') {
        chargers += 1;
      }
    }
    this.chargersTelegraphing = chargers;
    this.queuedDamage = -1;
  }

  /** State machine step of enemy `id`; `decide` = its decision group runs this frame. */
  update(id: number, type: EnemyType, dt: number, decide: boolean): void {
    const rt = this.rt;
    const pool = rt.pool;
    const base = id * MAX_ATTACKS_PER_ENEMY;
    for (let index = 0; index < type.attacks.length; index += 1) {
      pool.cooldowns[base + index] = (pool.cooldowns[base + index] ?? 0) - dt;
    }
    pool.protection[id] = (pool.protection[id] ?? 0) - dt;
    pool.veil[id] = (pool.veil[id] ?? 0) - dt;
    pool.allyContactTimer[id] = (pool.allyContactTimer[id] ?? 0) - dt;
    let state = pool.state[id] ?? ENEMY_STATE.free;
    if (state === ENEMY_STATE.spawning) {
      const timer = (pool.timer[id] ?? 0) - dt;
      pool.timer[id] = timer;
      if (timer > 0) {
        return;
      }
      state = ENEMY_STATE.moving;
      pool.state[id] = state;
    }
    const combat = rt.combat;
    if (combat.isIncapacitated(id) || combat.isFeared(id)) {
      if (state === ENEMY_STATE.telegraph) {
        this.cancelTelegraph(id, type, true);
      } else if (state === ENEMY_STATE.attacking) {
        this.endAttack(id);
      }
      // Fear keeps the enemy walking (away); stun/freeze stops it.
      pool.state[id] = combat.isIncapacitated(id) ? ENEMY_STATE.disabled : ENEMY_STATE.moving;
      return;
    }
    if (state === ENEMY_STATE.disabled) {
      state = ENEMY_STATE.moving;
      pool.state[id] = state;
    }
    this.updateTargetLost(id, type, state);
    state = pool.state[id] ?? state;
    switch (state) {
      case ENEMY_STATE.telegraph: {
        const timer = (pool.timer[id] ?? 0) - dt;
        pool.timer[id] = timer;
        if (timer <= 0) {
          this.release(id, type);
        }
        break;
      }
      case ENEMY_STATE.attacking: {
        const attack = type.attacks[pool.attack[id] ?? -1];
        if (attack?.kind === 'charge') {
          this.chargeStep(id, type, attack, dt);
        }
        const timer = (pool.timer[id] ?? 0) - dt;
        pool.timer[id] = timer;
        if (timer <= 0 && pool.state[id] === ENEMY_STATE.attacking) {
          this.recover(id, type);
        }
        break;
      }
      case ENEMY_STATE.recovering: {
        const timer = (pool.timer[id] ?? 0) - dt;
        pool.timer[id] = timer;
        if (timer <= 0) {
          pool.state[id] = ENEMY_STATE.moving;
          pool.timer[id] = 0;
        }
        break;
      }
      case ENEMY_STATE.moving:
        // Elites use the timer as retry delay while moving.
        pool.timer[id] = (pool.timer[id] ?? 0) - dt;
        if (decide && type.attacks.length > 0) {
          this.tryStartAttack(id, type);
        }
        break;
      default:
        break;
    }
    if (type.profile.summon !== undefined) {
      this.updateSummon(id, type, dt);
    }
    if (decide) {
      this.decideSupport(id, type);
    }
    this.allyContact(id, type);
  }

  // ------------------------------------------------------- target lost

  private updateTargetLost(id: number, type: EnemyType, state: number): void {
    const rt = this.rt;
    const pool = rt.pool;
    if (type.profile.targetLostImmune) {
      return;
    }
    const untargetable = rt.player.isUntargetable;
    if (state === ENEMY_STATE.targetLost && !untargetable) {
      pool.state[id] = ENEMY_STATE.moving;
    } else if (state === ENEMY_STATE.moving && untargetable && (pool.targetAlly[id] ?? -1) < 0) {
      pool.state[id] = ENEMY_STATE.targetLost;
      pool.lostX[id] = rt.player.x;
      pool.lostY[id] = rt.player.y;
      pool.targetLostTime[id] = rt.now;
      pool.phase[id] = Math.atan2((pool.posY[id] ?? 0) - rt.player.y, (pool.posX[id] ?? 0) - rt.player.x);
    }
  }

  // ------------------------------------------------------------ attacks

  private tryStartAttack(id: number, type: EnemyType): void {
    const rt = this.rt;
    const pool = rt.pool;
    if (type.isElite && (pool.timer[id] ?? 0) > 0) {
      return;
    }
    const kind = this.targeting.resolve(id);
    if (kind === TARGET_KIND.lost) {
      return;
    }
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    const distance = Math.hypot(rt.targetX - x, rt.targetY - y);
    let candidates = 0;
    let totalWeight = 0;
    for (let index = 0; index < type.attacks.length; index += 1) {
      const attack = type.attacks[index];
      if (attack !== undefined && this.canStart(id, type, attack, distance, kind === TARGET_KIND.player)) {
        this.candidates[candidates] = index;
        candidates += 1;
        totalWeight += attack.profile.weight ?? 1;
        if (!type.isElite) {
          break;
        }
      }
    }
    if (candidates === 0) {
      if (type.isElite) {
        pool.timer[id] = rt.rules.timing.eliteRetry;
      }
      return;
    }
    // ENEMY 9.3: elites pick weighted among the ready attacks.
    let chosen = this.candidates[0] ?? 0;
    if (candidates > 1) {
      let roll = rt.rng.next() * totalWeight;
      for (let index = 0; index < candidates; index += 1) {
        const attackIndex = this.candidates[index] ?? 0;
        roll -= type.attacks[attackIndex]?.profile.weight ?? 1;
        if (roll <= 0) {
          chosen = attackIndex;
          break;
        }
      }
    }
    const attack = type.attacks[chosen];
    if (attack !== undefined && !this.startTelegraph(id, type, attack) && type.isElite) {
      pool.timer[id] = rt.rules.timing.eliteRetry;
    }
  }

  private canStart(id: number, type: EnemyType, attack: CompiledAttack, distance: number, targetsPlayer: boolean): boolean {
    const rt = this.rt;
    const pool = rt.pool;
    const profile = attack.profile;
    if ((pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY + attack.index] ?? 0) > 0 || distance > profile.triggerRange) {
      return false;
    }
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    if (profile.requiresOnScreen && !rt.isOnScreen(x, y, rt.rules.fairness.onScreenMargin)) {
      return false;
    }
    if (profile.requiresLineOfSight && !rt.obstacles.isEmpty && !rt.obstacles.hasLineOfSight(x, y, rt.targetX, rt.targetY, 4, rt.rules.ai.lineOfSightStep)) {
      return false;
    }
    if (attack.kind === 'projectile') {
      if (!targetsPlayer) {
        return false; // projectiles only test the player circle
      }
      const max = profile.maxOwnProjectiles ?? Number.POSITIVE_INFINITY;
      if ((pool.ownProjectiles[id] ?? 0) + attack.count > max) {
        return false;
      }
      if (this.projectiles.activeCount + attack.count > rt.rules.limits.enemyProjectilesSoft) {
        return false;
      }
    }
    if (type.role === 'charger' && this.chargersTelegraphing >= rt.rules.limits.chargersTelegraphing) {
      return false;
    }
    return true;
  }

  /** Starts the telegraph of `attack`; false when the marker budget is full (the attack waits). */
  startTelegraph(id: number, type: EnemyType, attack: CompiledAttack): boolean {
    const rt = this.rt;
    const pool = rt.pool;
    const telegraphs = rt.telegraphs;
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    this.targeting.resolve(id);
    let aimX = rt.targetX - x;
    let aimY = rt.targetY - y;
    const aimLength = Math.hypot(aimX, aimY);
    if (aimLength < 1e-6) {
      aimX = pool.facing[id] ?? 1;
      aimY = 0;
    } else {
      aimX /= aimLength;
      aimY /= aimLength;
    }
    const duration = this.telegraphDuration(attack, x, y);
    const markerBase = id * MAX_MARKERS_PER_ENEMY;
    const count = attack.kind === 'lines' ? attack.count : 1;
    const needed = Math.min(count, MAX_MARKERS_PER_ENEMY);
    if (telegraphs.freeSlots < needed) {
      return false;
    }
    for (let index = 0; index < needed; index += 1) {
      let dirX = aimX;
      let dirY = aimY;
      if (attack.kind === 'lines' && count > 1) {
        rotateInto(aimX, aimY, -attack.spread + (2 * attack.spread * index) / (count - 1), this.rotated);
        dirX = this.rotated[0] ?? aimX;
        dirY = this.rotated[1] ?? aimY;
      }
      // Projectile fans: the aim marker carries the total fan angle as width (degrees).
      const width = attack.kind === 'projectile' ? attack.spread * (attack.count - 1) : attack.width;
      const length = attack.length;
      const slot = telegraphs.acquire(id, attack.markerShape, attack.telegraphClassIndex, x, y, dirX, dirY, length, width, duration);
      pool.markers[markerBase + index] = slot;
    }
    pool.markerCount[id] = needed;
    pool.state[id] = ENEMY_STATE.telegraph;
    pool.timer[id] = duration;
    pool.attack[id] = attack.index;
    pool.aimX[id] = aimX;
    pool.aimY[id] = aimY;
    pool.originX[id] = x;
    pool.originY[id] = y;
    pool.hitDone[id] = 0;
    if (Math.abs(aimX) > 0.1) {
      pool.facing[id] = aimX > 0 ? 1 : -1;
    }
    if (type.role === 'charger') {
      this.chargersTelegraphing += 1;
    }
    const first = pool.markers[markerBase] ?? NO_MARKER;
    this.playTelegraphSound(type, attack, first, x, y, duration);
    const event = this.telegraphEvent;
    event.marker = first;
    event.enemy = id;
    event.telegraphClass = attack.telegraphClass;
    event.duration = duration;
    event.x = x;
    event.y = y;
    this.events.onTelegraphStarted?.(event);
    return true;
  }

  /** Telegraph length; `durationByDistance` lengthens it so the escape at 126 u/s fits (ENEMY 3.2). */
  telegraphDuration(attack: CompiledAttack, x: number, y: number): number {
    const byDistance = attack.profile.durationByDistance;
    if (byDistance === undefined || attack.kind !== 'circle') {
      return attack.duration;
    }
    const rt = this.rt;
    const fairness = rt.rules.fairness;
    const toPlayer = Math.hypot(rt.player.x - x, rt.player.y - y);
    const escape = Math.max(0, attack.length * fairness.mercy + fairness.playerHurtRadius - toPlayer);
    return Math.max(attack.duration, escape / byDistance.speed + byDistance.extra);
  }

  /** Telegraph over: the attack hits (marker zones), charges or fires. */
  private release(id: number, type: EnemyType): void {
    const rt = this.rt;
    const pool = rt.pool;
    const attack = type.attacks[pool.attack[id] ?? -1];
    if (attack === undefined) {
      this.recover(id, type);
      return;
    }
    pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY + attack.index] = attack.profile.cooldown;
    pool.attackCount[id] = (pool.attackCount[id] ?? 0) + 1;
    pool.lastAttack[id] = attack.index;
    const markerBase = id * MAX_MARKERS_PER_ENEMY;
    const count = pool.markerCount[id] ?? 0;
    switch (attack.kind) {
      case 'cone':
      case 'circle':
      case 'lines':
        this.strike(id, attack, markerBase, count);
        break;
      case 'charge': {
        const fairness = rt.rules.fairness;
        // The body stays inside the mercy part of the line.
        pool.chargeLeft[id] = Math.max(0, attack.length * fairness.mercy - type.def.radius);
        pool.hitDone[id] = 0;
        break;
      }
      case 'projectile':
        this.fire(id, type, attack);
        break;
    }
    this.releaseMarkers(id);
    pool.state[id] = ENEMY_STATE.attacking;
    pool.timer[id] = attack.profile.activeTime;
  }

  /** Cone, circle and line strikes: hit test once against the mercy zones of the markers. */
  private strike(id: number, attack: CompiledAttack, markerBase: number, count: number): void {
    const rt = this.rt;
    const telegraphs = rt.telegraphs;
    const mercy = rt.rules.fairness.mercy;
    const player = rt.player;
    let playerHit = false;
    for (let index = 0; index < count; index += 1) {
      const slot = rt.pool.markers[markerBase + index] ?? NO_MARKER;
      if (slot < 0) {
        continue;
      }
      if (!playerHit && isInMarkerHitZone(telegraphs, slot, mercy, player.x, player.y, rt.rules.fairness.playerHurtRadius, this.shape)) {
        playerHit = true;
        this.queuePlayerHit(id, attack, telegraphs.x[slot] ?? 0, telegraphs.y[slot] ?? 0, telegraphs.dirX[slot] ?? 0, telegraphs.dirY[slot] ?? 0, false, -1);
      }
      this.hitAlliesInMarker(id, attack, slot);
    }
  }

  private hitAlliesInMarker(id: number, attack: CompiledAttack, slot: number): void {
    const rt = this.rt;
    const allies = rt.allies;
    if (allies === null || allies.activeCount() === 0) {
      return;
    }
    const telegraphs = rt.telegraphs;
    if (!markerHitShape(telegraphs, slot, rt.rules.fairness.mercy, this.shape)) {
      return;
    }
    const damage = attack.damage * (rt.pool.damageScale[id] ?? 1);
    for (let index = 0; index < allies.activeCount(); index += 1) {
      const ally = allies.activeIdAt(index);
      if (ally >= 0 && allies.isTargetable(ally) && circleIntersectsShape(this.shape, allies.x(ally), allies.y(ally), allies.radius(ally))) {
        allies.applyEnemyHit(ally, damage, telegraphs.x[slot] ?? 0, telegraphs.y[slot] ?? 0);
      }
    }
  }

  private chargeStep(id: number, type: EnemyType, attack: CompiledAttack, dt: number): void {
    const rt = this.rt;
    const pool = rt.pool;
    const left = pool.chargeLeft[id] ?? 0;
    if (left <= 0) {
      this.recover(id, type);
      return;
    }
    const step = Math.min(left, attack.speed * dt);
    const aimX = pool.aimX[id] ?? 0;
    const aimY = pool.aimY[id] ?? 0;
    const startX = pool.posX[id] ?? 0;
    const startY = pool.posY[id] ?? 0;
    this.movement.place(id, startX + aimX * step, startY + aimY * step, type.def.radius, 0);
    const moved = Math.hypot((pool.posX[id] ?? 0) - startX, (pool.posY[id] ?? 0) - startY);
    // An obstacle stops the charge.
    pool.chargeLeft[id] = moved < step * 0.5 ? 0 : left - step;
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    const fairness = rt.rules.fairness;
    fillHitShape(this.shape, MARKER_SHAPE.line, pool.originX[id] ?? 0, pool.originY[id] ?? 0, aimX, aimY, attack.length, attack.width, fairness.mercy);
    const player = rt.player;
    const reach = type.def.radius + fairness.playerHurtRadius;
    const done = pool.hitDone[id] ?? 0;
    if ((done & HIT_PLAYER) === 0) {
      const dx = player.x - x;
      const dy = player.y - y;
      if (dx * dx + dy * dy <= reach * reach && circleIntersectsShape(this.shape, player.x, player.y, fairness.playerHurtRadius)) {
        pool.hitDone[id] = done | HIT_PLAYER;
        this.queuePlayerHit(id, attack, x, y, aimX, aimY, false, -1);
      }
    }
    const allies = rt.allies;
    if (allies !== null && ((pool.hitDone[id] ?? 0) & HIT_ALLY) === 0) {
      for (let index = 0; index < allies.activeCount(); index += 1) {
        const ally = allies.activeIdAt(index);
        if (ally < 0 || !allies.isTargetable(ally)) {
          continue;
        }
        const allyReach = type.def.radius + allies.radius(ally);
        const dx = allies.x(ally) - x;
        const dy = allies.y(ally) - y;
        if (dx * dx + dy * dy <= allyReach * allyReach) {
          pool.hitDone[id] = (pool.hitDone[id] ?? 0) | HIT_ALLY;
          allies.applyEnemyHit(ally, attack.damage * (pool.damageScale[id] ?? 1), x, y);
          break;
        }
      }
    }
    if ((pool.chargeLeft[id] ?? 0) <= 0) {
      this.recover(id, type);
    }
  }

  private fire(id: number, type: EnemyType, attack: CompiledAttack): void {
    const rt = this.rt;
    const pool = rt.pool;
    const effect = attack.effect;
    const params = this.spawnParams;
    const aimX = pool.aimX[id] ?? 1;
    const aimY = pool.aimY[id] ?? 0;
    const damage = cappedDamage(attack.damage, pool.damageScale[id] ?? 1, attack.capShare, pool.referenceHealth[id] ?? 100);
    const visual = effect.vfxKey === undefined ? 0 : (this.visualIndex.get(effect.vfxKey) ?? 0);
    const blocked = effect.kind === 'projectile' ? effect.blockedByObstacles : undefined;
    for (let index = 0; index < attack.count; index += 1) {
      const angle = attack.count > 1 ? (index - (attack.count - 1) / 2) * attack.spread : 0;
      rotateInto(aimX, aimY, angle, this.rotated);
      params.x = (pool.posX[id] ?? 0) + (this.rotated[0] ?? 0) * type.def.radius * 0.5;
      params.y = (pool.posY[id] ?? 0) + (this.rotated[1] ?? 0) * type.def.radius * 0.5;
      params.dirX = this.rotated[0] ?? 1;
      params.dirY = this.rotated[1] ?? 0;
      params.speed = attack.speed;
      params.range = attack.length;
      params.radius = attack.width;
      params.pierce = 0;
      params.homingRate = 0;
      params.targetId = -1;
      params.blockedByObstacles = blocked ?? CANON_FLAG_DEFAULTS.blockedByObstacles.enemy;
      params.owner = id;
      params.registry = -1;
      params.visual = visual;
      const slot = this.projectiles.spawn(params, this);
      if (slot < 0) {
        continue;
      }
      this.projectileDamage[slot] = damage;
      this.projectileOwner[slot] = id;
      this.projectileOwnerGeneration[slot] = pool.generation[id] ?? 0;
      this.projectileAttack[slot] = type.index * MAX_ATTACKS_PER_ENEMY + attack.index;
      pool.ownProjectiles[id] = (pool.ownProjectiles[id] ?? 0) + 1;
    }
  }

  private recover(id: number, type: EnemyType): void {
    const rt = this.rt;
    const pool = rt.pool;
    const attack = type.attacks[pool.attack[id] ?? -1];
    let recovery = attack?.profile.recovery ?? 0;
    const timing = rt.rules.timing;
    if (type.isElite && (pool.attackCount[id] ?? 0) % timing.eliteBreatherEvery === 0) {
      recovery += timing.eliteBreather;
    }
    pool.state[id] = ENEMY_STATE.recovering;
    pool.timer[id] = recovery;
    pool.attack[id] = -1;
    pool.chargeLeft[id] = 0;
  }

  /** Ends a running attack early (stun during a charge). */
  private endAttack(id: number): void {
    const pool = this.rt.pool;
    pool.attack[id] = -1;
    pool.chargeLeft[id] = 0;
    pool.timer[id] = 0;
  }

  /** Stun/freeze/death during a telegraph: the marker fades (ENEMY 1.3.5), cooldown × 0.5 (9.2). */
  cancelTelegraph(id: number, type: EnemyType, applyCooldown: boolean): void {
    const rt = this.rt;
    const pool = rt.pool;
    const attack = type.attacks[pool.attack[id] ?? -1];
    const markerBase = id * MAX_MARKERS_PER_ENEMY;
    for (let index = 0; index < (pool.markerCount[id] ?? 0); index += 1) {
      rt.telegraphs.cancel(pool.markers[markerBase + index] ?? NO_MARKER);
      pool.markers[markerBase + index] = NO_MARKER;
    }
    pool.markerCount[id] = 0;
    if (attack !== undefined && applyCooldown) {
      pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY + attack.index] = attack.profile.cooldown * rt.rules.timing.cancelledCooldownFactor;
    }
    if (type.role === 'charger' && pool.state[id] === ENEMY_STATE.telegraph) {
      this.chargersTelegraphing = Math.max(0, this.chargersTelegraphing - 1);
    }
    pool.attack[id] = -1;
    pool.timer[id] = 0;
  }

  private releaseMarkers(id: number): void {
    const rt = this.rt;
    const pool = rt.pool;
    const markerBase = id * MAX_MARKERS_PER_ENEMY;
    for (let index = 0; index < (pool.markerCount[id] ?? 0); index += 1) {
      const slot = pool.markers[markerBase + index] ?? NO_MARKER;
      if (slot >= 0 && rt.telegraphs.owner[slot] === id) {
        rt.telegraphs.release(slot);
      }
      pool.markers[markerBase + index] = NO_MARKER;
    }
    pool.markerCount[id] = 0;
  }

  // ---------------------------------------------------- hits on the player

  /** Queues a hit of `attack` (capped, ENEMY 2.4) at the player defense. */
  private queuePlayerHit(id: number, attack: CompiledAttack, sourceX: number, sourceY: number, dirX: number, dirY: number, isProjectile: boolean, token: number): void {
    const defense = this.defense;
    if (defense === null) {
      return;
    }
    const pool = this.rt.pool;
    const request = this.request;
    request.reset();
    request.baseDamage = cappedDamage(attack.damage, pool.damageScale[id] ?? 1, attack.capShare, pool.referenceHealth[id] ?? 100);
    request.enemyWeakened = this.rt.combat.weakenAmount(id) > 0;
    request.critical = attack.telegraphClass === 'critical';
    request.isProjectile = isProjectile;
    request.sourceX = sourceX;
    request.sourceY = sourceY;
    request.dirX = dirX;
    request.dirY = dirY;
    request.status = attack.status;
    request.statusChance = attack.statusChance;
    request.statusDuration = attack.statusDuration;
    request.token = token;
    request.sourceEnemyId = pool.typeOf(id).def.id;
    this.queuedDamage = Math.max(this.queuedDamage, defense.queueHit(request));
  }

  /** Body contact with the player (ENEMY 2.4 contact cap); not while spawning, disabled or the player dashes. */
  contactPass(): void {
    const rt = this.rt;
    const defense = this.defense;
    const player = rt.player;
    if (defense === null || player.isIntangible) {
      return;
    }
    const pool = rt.pool;
    const hurt = rt.rules.fairness.playerHurtRadius;
    const request = this.request;
    for (let index = 0; index < pool.usedCount; index += 1) {
      const id = pool.list[index] ?? -1;
      const state = pool.state[id] ?? ENEMY_STATE.free;
      if (state < ENEMY_STATE.moving || state === ENEMY_STATE.disabled || state > ENEMY_STATE.targetLost || (pool.protection[id] ?? 0) > 0) {
        continue;
      }
      const type = pool.typeOf(id);
      const reach = type.def.radius + hurt;
      const dx = (pool.posX[id] ?? 0) - player.x;
      const dy = (pool.posY[id] ?? 0) - player.y;
      if (dx * dx + dy * dy > reach * reach) {
        continue;
      }
      request.reset();
      request.baseDamage = cappedDamage(type.def.contactDamage, pool.damageScale[id] ?? 1, type.contactCapShare, pool.referenceHealth[id] ?? 100);
      request.enemyWeakened = rt.combat.weakenAmount(id) > 0;
      request.sourceX = pool.posX[id] ?? 0;
      request.sourceY = pool.posY[id] ?? 0;
      request.sourceEnemyId = type.def.id;
      this.queuedDamage = Math.max(this.queuedDamage, defense.queueHit(request));
    }
  }

  /** Contact damage against the targeted ally every `allyContactInterval` (no caps, ENEMY 9.5). */
  private allyContact(id: number, type: EnemyType): void {
    const rt = this.rt;
    const allies = rt.allies;
    const pool = rt.pool;
    const ally = pool.targetAlly[id] ?? -1;
    if (allies === null || ally < 0 || (pool.allyContactTimer[id] ?? 0) > 0 || !allies.isTargetable(ally)) {
      return;
    }
    const state = pool.state[id] ?? ENEMY_STATE.free;
    if (state < ENEMY_STATE.moving || state > ENEMY_STATE.targetLost || state === ENEMY_STATE.disabled) {
      return;
    }
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    const reach = type.def.radius + allies.radius(ally);
    const dx = allies.x(ally) - x;
    const dy = allies.y(ally) - y;
    if (dx * dx + dy * dy <= reach * reach) {
      allies.applyEnemyHit(ally, type.def.contactDamage * (pool.damageScale[id] ?? 1), x, y);
      pool.allyContactTimer[id] = rt.rules.targeting.allyContactInterval;
    }
  }

  // -------------------------------------------------- ProjectileHandler

  onEnemyContact(): boolean {
    return false;
  }

  onPlayerContact(projectile: number): boolean {
    const defense = this.defense;
    if (defense === null) {
      return false;
    }
    const code = this.projectileAttack[projectile] ?? 0;
    const type = this.rt.pool.types.at(Math.floor(code / MAX_ATTACKS_PER_ENEMY));
    const attack = type.attacks[code % MAX_ATTACKS_PER_ENEMY];
    const projectiles = this.projectiles;
    const request = this.request;
    request.reset();
    request.baseDamage = this.projectileDamage[projectile] ?? 0;
    request.isProjectile = true;
    request.sourceX = projectiles.x[projectile] ?? 0;
    request.sourceY = projectiles.y[projectile] ?? 0;
    request.dirX = projectiles.dirX[projectile] ?? 0;
    request.dirY = projectiles.dirY[projectile] ?? 0;
    request.status = attack?.status ?? null;
    request.statusChance = attack?.statusChance ?? 0;
    request.statusDuration = attack?.statusDuration ?? 0;
    request.token = projectile;
    request.sourceEnemyId = type.def.id;
    this.queuedDamage = Math.max(this.queuedDamage, defense.queueHit(request));
    // Consumed only if this hit is the one applied this frame (`appliedToken`).
    return false;
  }

  onEnd(projectile: number): void {
    const pool = this.rt.pool;
    const owner = this.projectileOwner[projectile] ?? -1;
    if (owner >= 0 && pool.generation[owner] === this.projectileOwnerGeneration[projectile] && pool.state[owner] !== ENEMY_STATE.free) {
      pool.ownProjectiles[owner] = Math.max(0, (pool.ownProjectiles[owner] ?? 0) - 1);
    }
    this.projectileOwner[projectile] = -1;
  }

  targetPosition(): boolean {
    return false;
  }

  /** Ends the projectile the player defense applied this frame (`appliedToken`). */
  consumeApplied(token: number): void {
    if (token >= 0 && token < this.projectiles.capacity && this.projectiles.active[token] === 1) {
      this.projectiles.end(token, 'consumed', this);
    }
  }

  // ------------------------------------------------- summons and support

  private updateSummon(id: number, type: EnemyType, dt: number): void {
    const summon = type.profile.summon;
    if (summon === undefined) {
      return;
    }
    const pool = this.rt.pool;
    const timer = (pool.summonTimer[id] ?? 0) - dt;
    if (timer > 0) {
      pool.summonTimer[id] = timer;
      return;
    }
    pool.summonTimer[id] = summon.interval;
    const count = Math.min(summon.count, summon.maxOwned - (pool.ownedCount[id] ?? 0));
    if (count <= 0 || !this.rt.pool.types.has(summon.enemyId)) {
      return;
    }
    this.summoner.summon(id, pool.types.get(summon.enemyId), count, summon.radiusMin, summon.radiusMax, summon.telegraph);
  }

  /** Supporters: choose whom to follow and refresh the aura buff on neighbours. */
  private decideSupport(id: number, type: EnemyType): void {
    const rt = this.rt;
    const pool = rt.pool;
    const movement = type.profile.movement;
    if (movement.kind === 'follow_allies') {
      const followed = pool.leader[id] ?? -1;
      if (followed < 0 || !pool.isSameAlive(followed, pool.leaderGeneration[id] ?? 0)) {
        pool.leader[id] = this.nearestNonSupport(id, movement.searchRadius);
        const leader = pool.leader[id] ?? -1;
        pool.leaderGeneration[id] = leader >= 0 ? (pool.generation[leader] ?? 0) : 0;
      }
    }
    const aura = type.profile.aura;
    if (aura === undefined || (pool.state[id] ?? 0) < ENEMY_STATE.moving) {
      return;
    }
    const count = rt.grid.queryCircle(pool.posX[id] ?? 0, pool.posY[id] ?? 0, aura.radius, rt.neighbours);
    for (let index = 0; index < count; index += 1) {
      const other = rt.neighbours[index] ?? -1;
      if (other !== id && other >= 0) {
        pool.veil[other] = aura.linger;
        pool.veilReduction[other] = aura.damageTakenReduction;
      }
    }
  }

  private nearestNonSupport(id: number, radius: number): number {
    const rt = this.rt;
    const pool = rt.pool;
    const x = pool.posX[id] ?? 0;
    const y = pool.posY[id] ?? 0;
    const count = rt.grid.queryCircle(x, y, radius, rt.neighbours);
    let best = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < count; index += 1) {
      const other = rt.neighbours[index] ?? -1;
      if (other === id || other < 0 || pool.typeOf(other).role === 'support') {
        continue;
      }
      const distance = Math.hypot((pool.posX[other] ?? 0) - x, (pool.posY[other] ?? 0) - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = other;
      }
    }
    return best;
  }

  // --------------------------------------------------------------- sound

  private playTelegraphSound(type: EnemyType, attack: CompiledAttack, marker: number, x: number, y: number, duration: number): void {
    const sound = this.sound;
    if (sound === null || attack.sound === null || marker < 0) {
      return;
    }
    const rt = this.rt;
    const rules = rt.rules.sounds;
    const telegraphs = rt.telegraphs;
    if (attack.telegraphClass === 'minor') {
      // AUDIO 6.12.2: one minor cue per type and 0.25 s; at most 3 voices (the nearest win).
      if (rt.now - (this.lastMinorSound[type.index] ?? Number.NEGATIVE_INFINITY) < rules.minorTypeGap) {
        return;
      }
      const distance = Math.hypot(x - rt.player.x, y - rt.player.y);
      let voices = 0;
      let farthest = -1;
      let farthestDistance = -1;
      for (let slot = 0; slot < telegraphs.capacity; slot += 1) {
        if (telegraphs.state[slot] !== MARKER_STATE.active || telegraphs.sounding[slot] !== 1 || telegraphs.telegraphClass[slot] !== 0) {
          continue;
        }
        voices += 1;
        const other = Math.hypot((telegraphs.x[slot] ?? 0) - rt.player.x, (telegraphs.y[slot] ?? 0) - rt.player.y);
        if (other > farthestDistance) {
          farthestDistance = other;
          farthest = slot;
        }
      }
      if (voices >= rules.minorVoices) {
        if (farthest < 0 || farthestDistance <= distance) {
          return;
        }
        telegraphs.sounding[farthest] = 0;
      }
      this.lastMinorSound[type.index] = rt.now;
    }
    telegraphs.sounding[marker] = 1;
    sound.play(attack.sound, sound.panAt(x), duration);
  }

  /** Tick cue 0.2 s before the release of sounding markers (AUDIO 6.12). */
  tickPass(): void {
    const sound = this.sound;
    if (sound === null) {
      return;
    }
    const rt = this.rt;
    const telegraphs = rt.telegraphs;
    const lead = rt.rules.sounds.tickLead;
    for (let slot = 0; slot < telegraphs.capacity; slot += 1) {
      if (telegraphs.state[slot] === MARKER_STATE.active && telegraphs.sounding[slot] === 1 && telegraphs.ticked[slot] !== 1 && telegraphs.remaining(slot) <= lead) {
        telegraphs.ticked[slot] = 1;
        sound.play(rt.rules.sounds.telegraphTick, sound.panAt(telegraphs.x[slot] ?? 0));
      }
    }
  }

  /** Is `id` telegraphing (view: red tint)? */
  isTelegraphing(id: number): boolean {
    return this.rt.pool.state[id] === ENEMY_STATE.telegraph;
  }
}
