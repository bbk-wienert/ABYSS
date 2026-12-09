import type { RegionId } from '@/shared/canon';
import { damageScale, healthCurveFactor, referenceMaxHealth } from './enemyScaling';
import type { EnemySummoner } from './enemyBrain';
import { ENEMY_STATE } from './enemyPool';
import { EnemySpawnEvent, type EnemySystemEvents } from './enemyPorts';
import type { EnemyRuntime } from './enemyRuntime';
import { MARKER_SHAPE, MAX_ATTACKS_PER_ENEMY, TELEGRAPH_CLASS_INDEX, type EnemyType, type MarkerShape } from './enemyTypes';
import type { SpawnPlacement } from './spawnPlacement';
import { MARKER_STATE } from './telegraphPool';

/*
 * Creates enemies: caps (300 total, 280 normal, `maxAlive` per type), time
 * and region scaling snapshots (ENEMY 2.1–2.4), in-sight spawns behind a
 * ground marker (ENEMY 1.4.5, state PENDING until the marker is full) and
 * elite summons. Director markers (spawn, grave burst, encircle ring) belong
 * to no enemy (owner −2) and are released here when they are full.
 */

/** Region values the spawner needs (subset of `RegionDef`). */
export interface EnemyRegionInfo {
  readonly id: RegionId;
  readonly order: number;
  readonly healthMultiplier: number;
  readonly damageMultiplier: number;
  readonly densityMultiplier: number;
}

const DIRECTOR_OWNER = -2;
const MAX_DIRECTOR_MARKERS = 32;
const SPAWN_MARKER_CLASS = TELEGRAPH_CLASS_INDEX.minor;

export class EnemySpawner implements EnemySummoner {
  private readonly rt: EnemyRuntime;
  private readonly region: EnemyRegionInfo;
  private readonly events: EnemySystemEvents;
  readonly placement: SpawnPlacement;
  private readonly spawnEvent = new EnemySpawnEvent();
  private readonly position = new Float64Array(2);
  private readonly markerSlots = new Int32Array(MAX_DIRECTOR_MARKERS).fill(-1);
  private readonly markerGenerations = new Uint32Array(MAX_DIRECTOR_MARKERS);
  /** Kind of each director marker: 0 spawn/summon, 1 grave burst, 2 encircle. */
  private readonly markerKinds = new Uint8Array(MAX_DIRECTOR_MARKERS);
  /** Event ids by `eventIndex` (spawn event payload). */
  eventIds: readonly string[] = [];
  /** Enemies that became active (statistics, tests). */
  spawnedTotal = 0;
  spawnedNormal = 0;

  constructor(rt: EnemyRuntime, region: EnemyRegionInfo, events: EnemySystemEvents, placement: SpawnPlacement) {
    this.rt = rt;
    this.region = region;
    this.events = events;
    this.placement = placement;
  }

  /** Room for one more enemy of `type` (global caps and `maxAlive`). */
  hasRoom(type: EnemyType): boolean {
    const pool = this.rt.pool;
    const limits = this.rt.rules.limits;
    if (pool.usedCount >= limits.total || pool.freeSlots === 0) {
      return false;
    }
    if (type.isNormal && pool.normalCount >= limits.normal) {
      return false;
    }
    return (pool.countByType[type.index] ?? 0) < type.maxAlive;
  }

  /**
   * Allocates and initialises one enemy. `pendingTime` > 0: in-sight spawn
   * that waits behind a marker. Returns the slot or −1 (caps).
   */
  spawn(type: EnemyType, x: number, y: number, pendingTime: number, eventIndex: number, healthMultiplier: number): number {
    if (!this.hasRoom(type)) {
      return -1;
    }
    const rt = this.rt;
    const pool = rt.pool;
    const id = pool.allocate(type);
    if (id < 0) {
      return -1;
    }
    const rules = rt.rules;
    const now = rt.now;
    const region = this.region;
    const radius = type.def.radius;
    pool.posX[id] = rt.clampX(x, radius);
    pool.posY[id] = rt.clampY(y, radius);
    const health = type.def.baseHealth * healthCurveFactor(rules.scaling, type.profile.healthCurve, now) * region.healthMultiplier * healthMultiplier;
    pool.hp[id] = health;
    pool.maxHp[id] = health;
    pool.damageScale[id] = damageScale(type.profile.damagePerMinute, now, region.damageMultiplier);
    pool.referenceHealth[id] = referenceMaxHealth(rules.scaling, now, region.order);
    for (let index = 0; index < type.attacks.length; index += 1) {
      pool.cooldowns[id * MAX_ATTACKS_PER_ENEMY + index] = type.attacks[index]?.profile.initialCooldown ?? 0;
    }
    pool.summonTimer[id] = type.profile.summon?.initialDelay ?? 0;
    pool.phase[id] = rt.rng.next() * Math.PI * 2;
    pool.avoidSign[id] = rt.rng.next() < 0.5 ? 1 : -1;
    pool.eventIndex[id] = eventIndex;
    pool.facing[id] = rt.player.x >= x ? 1 : -1;
    if (pendingTime > 0) {
      pool.state[id] = ENEMY_STATE.pending;
      pool.timer[id] = pendingTime;
      pool.spawnedInSight[id] = 1;
    } else {
      this.activate(id);
    }
    return id;
  }

  /** PENDING → SPAWNING (appear animation, spawn protection). */
  private activate(id: number): void {
    const rt = this.rt;
    const pool = rt.pool;
    const type = pool.typeOf(id);
    pool.state[id] = ENEMY_STATE.spawning;
    pool.timer[id] = rt.rules.timing.spawnAppear;
    pool.protection[id] = rt.rules.timing.spawnProtection;
    this.spawnedTotal += 1;
    if (type.isNormal) {
      this.spawnedNormal += 1;
    }
    const event = this.spawnEvent;
    event.id = id;
    event.enemyId = type.def.id;
    event.role = type.role;
    event.x = pool.posX[id] ?? 0;
    event.y = pool.posY[id] ?? 0;
    event.isElite = type.isElite;
    const eventIndex = pool.eventIndex[id] ?? -1;
    event.eventId = eventIndex >= 0 ? (this.eventIds[eventIndex] ?? null) : null;
    this.events.onSpawn?.(event);
  }

  /** Advances PENDING enemies and releases full director markers (every frame). */
  updatePending(dt: number): void {
    const rt = this.rt;
    const pool = rt.pool;
    for (let index = 0; index < pool.usedCount; index += 1) {
      const id = pool.list[index] ?? -1;
      if (pool.state[id] !== ENEMY_STATE.pending) {
        continue;
      }
      const timer = (pool.timer[id] ?? 0) - dt;
      pool.timer[id] = timer;
      if (timer <= 0) {
        this.activate(id);
      }
    }
    const telegraphs = rt.telegraphs;
    for (let index = 0; index < MAX_DIRECTOR_MARKERS; index += 1) {
      const slot = this.markerSlots[index] ?? -1;
      if (slot < 0) {
        continue;
      }
      const same = telegraphs.generation[slot] === this.markerGenerations[index] && telegraphs.state[slot] !== MARKER_STATE.free;
      if (!same) {
        this.markerSlots[index] = -1;
      } else if (telegraphs.remaining(slot) <= 0) {
        telegraphs.release(slot);
        this.markerSlots[index] = -1;
      }
    }
  }

  /** Director marker (owner −2); returns the marker slot or −1 when no budget is left. */
  acquireMarker(kind: number, shape: MarkerShape, x: number, y: number, dirX: number, dirY: number, length: number, width: number, duration: number): number {
    let free = -1;
    for (let index = 0; index < MAX_DIRECTOR_MARKERS; index += 1) {
      if ((this.markerSlots[index] ?? -1) < 0) {
        free = index;
        break;
      }
    }
    if (free < 0) {
      return -1;
    }
    const telegraphs = this.rt.telegraphs;
    const slot = telegraphs.acquire(DIRECTOR_OWNER, shape, SPAWN_MARKER_CLASS, x, y, dirX, dirY, length, width, duration);
    if (slot < 0) {
      return -1;
    }
    this.markerSlots[free] = slot;
    this.markerGenerations[free] = telegraphs.generation[slot] ?? 0;
    this.markerKinds[free] = kind;
    return slot;
  }

  /** Running director markers of `kind` (grave bursts at once). */
  activeMarkers(kind: number): number {
    let count = 0;
    for (let index = 0; index < MAX_DIRECTOR_MARKERS; index += 1) {
      if ((this.markerSlots[index] ?? -1) >= 0 && this.markerKinds[index] === kind) {
        count += 1;
      }
    }
    return count;
  }

  /** Elite summon (`wisp_brood`): adds appear around the owner behind one ring marker. */
  summon(owner: number, type: EnemyType, count: number, radiusMin: number, radiusMax: number, telegraph: number): number {
    const rt = this.rt;
    const pool = rt.pool;
    if (!this.hasRoom(type)) {
      return 0;
    }
    const x = pool.posX[owner] ?? 0;
    const y = pool.posY[owner] ?? 0;
    const marker = this.acquireMarker(0, MARKER_SHAPE.ring, x, y, 1, 0, (radiusMin + radiusMax) / 2, radiusMax - radiusMin, telegraph);
    if (marker < 0) {
      return 0;
    }
    let placed = 0;
    for (let index = 0; index < count; index += 1) {
      if (!this.placement.aroundPoint(this.position, x, y, radiusMin, radiusMax, type.def.radius)) {
        continue;
      }
      const id = this.spawn(type, this.position[0] ?? x, this.position[1] ?? y, telegraph, pool.eventIndex[owner] ?? -1, 1);
      if (id < 0) {
        break;
      }
      pool.owner[id] = owner;
      pool.ownerGeneration[id] = pool.generation[owner] ?? 0;
      pool.ownedCount[owner] = (pool.ownedCount[owner] ?? 0) + 1;
      placed += 1;
    }
    if (placed === 0) {
      rt.telegraphs.release(marker);
    }
    return placed;
  }

  /** A killed add frees room for its summoner. */
  onRemoved(id: number): void {
    const pool = this.rt.pool;
    const owner = pool.owner[id] ?? -1;
    if (owner >= 0 && pool.generation[owner] === pool.ownerGeneration[id] && pool.state[owner] !== ENEMY_STATE.free) {
      pool.ownedCount[owner] = Math.max(0, (pool.ownedCount[owner] ?? 0) - 1);
    }
  }

  clear(): void {
    this.markerSlots.fill(-1);
  }
}
