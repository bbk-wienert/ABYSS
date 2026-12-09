import type { DamageType, EnemyRoleId } from '@/shared/canon';
import { ENEMY_ROLE_IDS } from '@/shared/canon';
import type { CombatTargetAdapter } from '../combat/combatTypes';
import { damageTypeIndex } from '../combat/combatRules';
import type { StaggerProfile } from '../combat/stagger';
import { MAX_ATTACKS_PER_ENEMY, MAX_MARKERS_PER_ENEMY, type EnemyType, type EnemyTypeTable } from './enemyTypes';

/*
 * All enemies of a run in one fixed-size structure-of-arrays pool (ENEMY 9.4:
 * pooled, no allocation in the game loop). Slot indices are the target ids
 * of the combat system (`CombatTargetAdapter`); a generation counter per slot
 * lets references (flock leader, summoner, projectiles) detect reuse.
 */

/** ENEMY 9.2 – states of the enemy state machine. */
export const ENEMY_STATE = {
  free: 0,
  /** In-sight spawn behind a ground marker; not targetable yet. */
  pending: 1,
  /** Appearing; targetable, no contact damage (spawn protection). */
  spawning: 2,
  moving: 3,
  telegraph: 4,
  attacking: 5,
  recovering: 6,
  disabled: 7,
  targetLost: 8,
  /** Health ≤ 0; removed (kill event) at the start of the next enemy update. */
  dying: 9,
} as const;
export type EnemyState = (typeof ENEMY_STATE)[keyof typeof ENEMY_STATE];

const NO_SLOT = -1;

export class EnemyPool implements CombatTargetAdapter {
  readonly capacity: number;
  readonly types: EnemyTypeTable;
  readonly state: Uint8Array;
  readonly type: Int16Array;
  readonly generation: Uint32Array;
  readonly posX: Float64Array;
  readonly posY: Float64Array;
  /** Cached steering direction (unit vector) and speed factor of the last decision. */
  readonly dirX: Float64Array;
  readonly dirY: Float64Array;
  readonly speedFactor: Float64Array;
  /** Facing for rendering (+1 right, −1 left). */
  readonly facing: Int8Array;
  readonly hp: Float64Array;
  readonly maxHp: Float64Array;
  /** ENEMY 2.1 snapshot at spawn: damage factor and reference player health (cap basis). */
  readonly damageScale: Float64Array;
  readonly referenceHealth: Float64Array;
  /** Timer of the current state (telegraph, attack, recovery, spawn). */
  readonly timer: Float64Array;
  readonly protection: Float64Array;
  readonly attack: Int8Array;
  readonly cooldowns: Float64Array;
  readonly markers: Int32Array;
  readonly markerCount: Uint8Array;
  /** Locked attack origin and direction (telegraph → release). */
  readonly aimX: Float64Array;
  readonly aimY: Float64Array;
  readonly originX: Float64Array;
  readonly originY: Float64Array;
  readonly hitDone: Uint8Array;
  readonly chargeLeft: Float64Array;
  readonly impulseX: Float64Array;
  readonly impulseY: Float64Array;
  readonly impulseTime: Float64Array;
  readonly separationX: Float64Array;
  readonly separationY: Float64Array;
  readonly leashTime: Float64Array;
  /** Director event that spawned the enemy (-1 = wave). */
  readonly eventIndex: Int16Array;
  readonly leader: Int32Array;
  readonly leaderGeneration: Uint32Array;
  readonly offsetX: Float64Array;
  readonly offsetY: Float64Array;
  readonly phase: Float64Array;
  readonly avoidSign: Int8Array;
  readonly ownProjectiles: Uint16Array;
  /** Summoner of an add and the number of adds a summoner owns. */
  readonly owner: Int32Array;
  readonly ownerGeneration: Uint32Array;
  readonly ownedCount: Uint16Array;
  readonly summonTimer: Float64Array;
  readonly attackCount: Uint16Array;
  readonly lastAttack: Int8Array;
  readonly targetAlly: Int32Array;
  readonly targetAllyGeneration: Uint32Array;
  readonly targetHold: Float64Array;
  readonly retargetTimer: Float64Array;
  readonly allyContactTimer: Float64Array;
  readonly targetLostTime: Float64Array;
  readonly lostX: Float64Array;
  readonly lostY: Float64Array;
  /** `fog_veil` time left (−25 % damage taken). */
  readonly veil: Float64Array;
  readonly veilReduction: Float64Array;
  /** Game time of the last damage (hit flash). */
  readonly lastHitTime: Float64Array;
  readonly killCredited: Uint8Array;
  /** Spawned by a visible effect (marker); the view plays the appear animation. */
  readonly spawnedInSight: Uint8Array;
  /** Dense list of used slots (pending, alive and dying). */
  readonly list: Int32Array;
  private readonly listIndex: Int32Array;
  private listCount = 0;
  private readonly freeList: Int32Array;
  private freeCount: number;
  readonly countByType: Int32Array;
  readonly countByRole: Int32Array;
  /** Used slots of normal enemies (incl. pending) and of elites. */
  normalCount = 0;
  eliteCount = 0;
  /** Game time for hit flashes (set by the system each frame). */
  now = 0;

  constructor(capacity: number, types: EnemyTypeTable) {
    this.capacity = capacity;
    this.types = types;
    const f64 = (): Float64Array => new Float64Array(capacity);
    this.state = new Uint8Array(capacity);
    this.type = new Int16Array(capacity);
    this.generation = new Uint32Array(capacity);
    this.posX = f64();
    this.posY = f64();
    this.dirX = f64();
    this.dirY = f64();
    this.speedFactor = f64();
    this.facing = new Int8Array(capacity).fill(1);
    this.hp = f64();
    this.maxHp = f64();
    this.damageScale = f64();
    this.referenceHealth = f64();
    this.timer = f64();
    this.protection = f64();
    this.attack = new Int8Array(capacity).fill(-1);
    this.cooldowns = new Float64Array(capacity * MAX_ATTACKS_PER_ENEMY);
    this.markers = new Int32Array(capacity * MAX_MARKERS_PER_ENEMY).fill(NO_SLOT);
    this.markerCount = new Uint8Array(capacity);
    this.aimX = f64();
    this.aimY = f64();
    this.originX = f64();
    this.originY = f64();
    this.hitDone = new Uint8Array(capacity);
    this.chargeLeft = f64();
    this.impulseX = f64();
    this.impulseY = f64();
    this.impulseTime = f64();
    this.separationX = f64();
    this.separationY = f64();
    this.leashTime = f64();
    this.eventIndex = new Int16Array(capacity).fill(-1);
    this.leader = new Int32Array(capacity).fill(NO_SLOT);
    this.leaderGeneration = new Uint32Array(capacity);
    this.offsetX = f64();
    this.offsetY = f64();
    this.phase = f64();
    this.avoidSign = new Int8Array(capacity).fill(1);
    this.ownProjectiles = new Uint16Array(capacity);
    this.owner = new Int32Array(capacity).fill(NO_SLOT);
    this.ownerGeneration = new Uint32Array(capacity);
    this.ownedCount = new Uint16Array(capacity);
    this.summonTimer = f64();
    this.attackCount = new Uint16Array(capacity);
    this.lastAttack = new Int8Array(capacity).fill(-1);
    this.targetAlly = new Int32Array(capacity).fill(NO_SLOT);
    this.targetAllyGeneration = new Uint32Array(capacity);
    this.targetHold = f64();
    this.retargetTimer = f64();
    this.allyContactTimer = f64();
    this.targetLostTime = f64();
    this.lostX = f64();
    this.lostY = f64();
    this.veil = f64();
    this.veilReduction = f64();
    this.lastHitTime = new Float64Array(capacity).fill(Number.NEGATIVE_INFINITY);
    this.killCredited = new Uint8Array(capacity);
    this.spawnedInSight = new Uint8Array(capacity);
    this.list = new Int32Array(capacity);
    this.listIndex = new Int32Array(capacity).fill(NO_SLOT);
    this.freeList = new Int32Array(capacity);
    for (let index = 0; index < capacity; index += 1) {
      this.freeList[index] = capacity - 1 - index;
    }
    this.freeCount = capacity;
    this.countByType = new Int32Array(types.types.length);
    this.countByRole = new Int32Array(ENEMY_ROLE_IDS.length);
  }

  /** Used slots (pending, alive, dying). */
  get usedCount(): number {
    return this.listCount;
  }

  get freeSlots(): number {
    return this.freeCount;
  }

  typeOf(id: number): EnemyType {
    return this.types.at(this.type[id] ?? 0);
  }

  /** Reserves a slot for `type` and resets every per-enemy field. Returns the slot or -1. */
  allocate(type: EnemyType): number {
    if (this.freeCount === 0) {
      return NO_SLOT;
    }
    this.freeCount -= 1;
    const id = this.freeList[this.freeCount] ?? NO_SLOT;
    this.listIndex[id] = this.listCount;
    this.list[this.listCount] = id;
    this.listCount += 1;
    this.generation[id] = ((this.generation[id] ?? 0) + 1) >>> 0;
    this.type[id] = type.index;
    this.resetSlot(id);
    this.countByType[type.index] = (this.countByType[type.index] ?? 0) + 1;
    this.countByRole[type.roleIndex] = (this.countByRole[type.roleIndex] ?? 0) + 1;
    if (type.isNormal) {
      this.normalCount += 1;
    } else if (type.isElite) {
      this.eliteCount += 1;
    }
    return id;
  }

  /** Frees a slot (after the kill event, leash despawn or run end). */
  free(id: number): void {
    if (id < 0 || id >= this.capacity || this.state[id] === ENEMY_STATE.free) {
      return;
    }
    const type = this.typeOf(id);
    this.state[id] = ENEMY_STATE.free;
    this.countByType[type.index] = (this.countByType[type.index] ?? 1) - 1;
    this.countByRole[type.roleIndex] = (this.countByRole[type.roleIndex] ?? 1) - 1;
    if (type.isNormal) {
      this.normalCount -= 1;
    } else if (type.isElite) {
      this.eliteCount -= 1;
    }
    const index = this.listIndex[id] ?? NO_SLOT;
    const last = this.list[this.listCount - 1] ?? NO_SLOT;
    this.list[index] = last;
    this.listIndex[last] = index;
    this.listIndex[id] = NO_SLOT;
    this.listCount -= 1;
    this.freeList[this.freeCount] = id;
    this.freeCount += 1;
  }

  private resetSlot(id: number): void {
    this.state[id] = ENEMY_STATE.pending;
    this.dirX[id] = 0;
    this.dirY[id] = 0;
    this.speedFactor[id] = 1;
    this.facing[id] = 1;
    this.timer[id] = 0;
    this.protection[id] = 0;
    this.attack[id] = -1;
    this.cooldowns.fill(0, id * MAX_ATTACKS_PER_ENEMY, (id + 1) * MAX_ATTACKS_PER_ENEMY);
    this.markers.fill(NO_SLOT, id * MAX_MARKERS_PER_ENEMY, (id + 1) * MAX_MARKERS_PER_ENEMY);
    this.markerCount[id] = 0;
    this.hitDone[id] = 0;
    this.chargeLeft[id] = 0;
    this.impulseX[id] = 0;
    this.impulseY[id] = 0;
    this.impulseTime[id] = 0;
    this.separationX[id] = 0;
    this.separationY[id] = 0;
    this.leashTime[id] = 0;
    this.eventIndex[id] = -1;
    this.leader[id] = NO_SLOT;
    this.offsetX[id] = 0;
    this.offsetY[id] = 0;
    this.phase[id] = 0;
    this.avoidSign[id] = id % 2 === 0 ? 1 : -1;
    this.ownProjectiles[id] = 0;
    this.owner[id] = NO_SLOT;
    this.ownedCount[id] = 0;
    this.summonTimer[id] = 0;
    this.attackCount[id] = 0;
    this.lastAttack[id] = -1;
    this.targetAlly[id] = NO_SLOT;
    this.targetHold[id] = 0;
    this.retargetTimer[id] = (id % 8) / 8;
    this.allyContactTimer[id] = 0;
    this.targetLostTime[id] = 0;
    this.veil[id] = 0;
    this.veilReduction[id] = 0;
    this.lastHitTime[id] = Number.NEGATIVE_INFINITY;
    this.killCredited[id] = 1;
    this.spawnedInSight[id] = 0;
  }

  /** True for a used slot whose reference (slot + generation) is still the same enemy and alive. */
  isSameAlive(id: number, generation: number): boolean {
    return id >= 0 && id < this.capacity && this.generation[id] === generation && this.isAlive(id);
  }

  // ------------------------------------------------- CombatTargetAdapter

  activeCount(): number {
    return this.listCount;
  }

  activeIdAt(index: number): number {
    return this.list[index] ?? NO_SLOT;
  }

  isAlive(id: number): boolean {
    const state = this.state[id] ?? ENEMY_STATE.free;
    return state >= ENEMY_STATE.spawning && state <= ENEMY_STATE.targetLost;
  }

  x(id: number): number {
    return this.posX[id] ?? 0;
  }

  y(id: number): number {
    return this.posY[id] ?? 0;
  }

  radius(id: number): number {
    return this.typeOf(id).def.radius;
  }

  health(id: number): number {
    return this.hp[id] ?? 0;
  }

  applyDamage(id: number, amount: number): number {
    const remaining = (this.hp[id] ?? 0) - amount;
    this.hp[id] = remaining;
    this.lastHitTime[id] = this.now;
    if (remaining <= 0 && this.isAlive(id)) {
      this.state[id] = ENEMY_STATE.dying;
      this.killCredited[id] = 1;
    }
    return remaining;
  }

  role(id: number): EnemyRoleId {
    return this.typeOf(id).role;
  }

  armor(id: number): number {
    return this.typeOf(id).profile.armor;
  }

  resistance(id: number, type: DamageType): number {
    const base = this.typeOf(id).resistances[damageTypeIndex(type)] ?? 0;
    return (this.veil[id] ?? 0) > 0 ? base + (this.veilReduction[id] ?? 0) : base;
  }

  knockbackResist(id: number): number {
    return this.typeOf(id).profile.knockbackResist;
  }

  applyImpulse(id: number, velocityX: number, velocityY: number, duration: number): void {
    this.impulseX[id] = velocityX;
    this.impulseY[id] = velocityY;
    this.impulseTime[id] = duration;
  }

  staggerProfile(): StaggerProfile | null {
    // Normal enemies and elites have no stagger meter (G2: guardian and boss).
    return null;
  }

  canBeStaggered(): boolean {
    return false;
  }
}
