import type { RegionSpawnProfileDef, SpawnEventDef, WaveSegmentDef } from '@/shared/content';
import type { RegionWaveTuning, SpawnEventTuning, SpawnPatternId, WaveSegmentTuning } from '@/data/waves/types';
import { ENEMY_STATE } from './enemyPool';
import { WaveEventInfo, type EnemySystemEvents } from './enemyPorts';
import type { EnemyRuntime } from './enemyRuntime';
import type { EnemyRegionInfo, EnemySpawner } from './enemySpawner';
import { MARKER_SHAPE, ROLE_INDEX, type EnemyType } from './enemyTypes';

/*
 * Spawn director (ENEMY_BOSS_DESIGN.md 8.2–8.5, 8.8): every 0.25 s it fills a
 * budget at the segment's spawn rate (refill rate below `alive_min`, cap
 * 2 × rate), picks enemies by composition weight within the role caps and
 * `maxAlive`, and places them as single spawns or groups (edge ring, cluster,
 * flock, grave burst). Events (elites, horde, guardian, fog wall, harbinger,
 * boss) fire at their time and scale the spawn rate; reliefs follow them.
 * Between segments (guardian window) the last segment's end values hold.
 */

export const DIRECTOR_MARKER_KIND = { spawn: 0, grave: 1, encircle: 2 } as const;

const TWO_PI = Math.PI * 2;
/** Picks per director tick (guard against endless loops). */
const MAX_PICKS_PER_TICK = 32;

interface SegmentRuntime {
  readonly def: WaveSegmentDef;
  readonly tuning: WaveSegmentTuning | undefined;
  /** Composition weight ÷ expected group size per type index (0 = not in the segment). */
  readonly pickWeights: Float64Array;
  /** Pattern weights without `flock` (flock enemies always come as flocks). */
  readonly patterns: readonly { readonly pattern: SpawnPatternId; readonly weight: number }[];
  readonly patternWeight: number;
}

export interface SpawnDirectorOptions {
  readonly rt: EnemyRuntime;
  readonly spawner: EnemySpawner;
  readonly profile: RegionSpawnProfileDef;
  readonly tuning: RegionWaveTuning;
  readonly region: EnemyRegionInfo;
  readonly events: EnemySystemEvents;
}

export class SpawnDirector {
  private readonly rt: EnemyRuntime;
  private readonly spawner: EnemySpawner;
  private readonly tuning: RegionWaveTuning;
  private readonly region: EnemyRegionInfo;
  private readonly events: EnemySystemEvents;
  private readonly segments: readonly SegmentRuntime[];
  readonly spawnEvents: readonly SpawnEventDef[];
  private readonly eventTunings: readonly (SpawnEventTuning | undefined)[];
  private readonly fired: Uint8Array;
  private readonly ended: Uint8Array;
  private readonly startTime: Float64Array;
  private readonly alive: Int32Array;
  /** Enemies of an elite/miniboss event still to place (placement failed). */
  private readonly toPlace: Int32Array;
  private readonly waveEvent = new WaveEventInfo();
  private readonly position = new Float64Array(2);
  private readonly center = new Float64Array(2);
  private readonly typeWeights: Float64Array;
  private readonly roomByType: Int32Array;
  private tickTimer = 0;
  budget = 0;
  /** Spawn rate multiplier of the last tick (events × relief). */
  multiplier = 1;
  /** Segment of the last tick (null before the first and after the boss). */
  segmentId: string | null = null;
  private reliefUntil = Number.NEGATIVE_INFINITY;
  private reliefMultiplier = 1;
  private guardianDefeated = false;
  /** Normal spawns are stopped for good (boss). */
  stopped = false;

  constructor(options: SpawnDirectorOptions) {
    this.rt = options.rt;
    this.spawner = options.spawner;
    this.tuning = options.tuning;
    this.region = options.region;
    this.events = options.events;
    const types = options.rt.pool.types;
    this.segments = [...options.profile.segments]
      .sort((a, b) => a.startTime - b.startTime)
      .map((def) => this.compileSegment(def, options.tuning.segments[def.id]));
    this.spawnEvents = [...options.profile.events].sort((a, b) => a.time - b.time);
    this.eventTunings = this.spawnEvents.map((event) => options.tuning.events[event.id]);
    const count = this.spawnEvents.length;
    this.fired = new Uint8Array(count);
    this.ended = new Uint8Array(count);
    this.startTime = new Float64Array(count);
    this.alive = new Int32Array(count);
    this.toPlace = new Int32Array(count);
    this.typeWeights = new Float64Array(types.types.length);
    this.roomByType = new Int32Array(types.types.length);
    this.spawner.eventIds = this.spawnEvents.map((event) => event.id);
  }

  private compileSegment(def: WaveSegmentDef, tuning: WaveSegmentTuning | undefined): SegmentRuntime {
    const types = this.rt.pool.types;
    const patternRules = this.tuning.patterns;
    const patterns = (tuning?.patterns ?? [{ pattern: 'edge_ring', weight: 1 }]).filter((entry) => entry.pattern !== 'flock' && entry.weight > 0);
    const patternWeight = patterns.reduce((sum, entry) => sum + entry.weight, 0);
    const pickWeights = new Float64Array(types.types.length);
    for (const entry of def.composition) {
      if (!types.has(entry.enemyId)) {
        continue;
      }
      const type = types.get(entry.enemyId);
      const movement = type.profile.movement;
      let expected = 0;
      if (movement.kind === 'flock') {
        expected = (movement.groupMin + movement.groupMax) / 2;
      } else if (patternWeight <= 0) {
        expected = 1;
      } else {
        for (const pattern of patterns) {
          expected += (pattern.weight / patternWeight) * this.patternGroupSize(pattern.pattern, type, patternRules);
        }
      }
      pickWeights[type.index] = entry.weight / Math.max(1, expected);
    }
    return { def, tuning, pickWeights, patterns, patternWeight };
  }

  private patternGroupSize(pattern: SpawnPatternId, type: EnemyType, rules: RegionWaveTuning['patterns']): number {
    switch (pattern) {
      case 'cluster':
        return (rules.cluster.min + rules.cluster.max) / 2;
      case 'grave_burst':
        return type.role === 'swarm' ? (rules.graveBurst.min + rules.graveBurst.max) / 2 : 1;
      default:
        return 1;
    }
  }

  /** The region guardian died (G2): its spawn reduction ends, the relief starts. */
  notifyGuardianDefeated(): void {
    this.guardianDefeated = true;
  }

  update(dt: number): void {
    this.tickTimer -= dt;
    if (this.tickTimer > 0) {
      return;
    }
    const interval = this.tuning.directorInterval;
    this.tickTimer += interval;
    if (this.tickTimer <= 0) {
      this.tickTimer = interval;
    }
    this.countEventEnemies();
    this.fireEvents();
    this.updateEvents();
    this.spawnTick(interval);
  }

  // ------------------------------------------------------------- events

  private countEventEnemies(): void {
    const pool = this.rt.pool;
    this.alive.fill(0);
    for (let index = 0; index < pool.usedCount; index += 1) {
      const id = pool.list[index] ?? -1;
      const event = pool.eventIndex[id] ?? -1;
      const state = pool.state[id] ?? ENEMY_STATE.free;
      if (event >= 0 && state !== ENEMY_STATE.free && state !== ENEMY_STATE.dying && pool.owner[id] === -1) {
        this.alive[event] = (this.alive[event] ?? 0) + 1;
      }
    }
  }

  private fireEvents(): void {
    const now = this.rt.now;
    for (let index = 0; index < this.spawnEvents.length; index += 1) {
      const event = this.spawnEvents[index];
      if (event === undefined || this.fired[index] === 1 || now < event.time) {
        continue;
      }
      this.fired[index] = 1;
      this.startTime[index] = now;
      this.emit(event, 'started');
      switch (event.type) {
        case 'elite':
        case 'elite_pair':
        case 'miniboss':
          this.toPlace[index] = event.enemyIds.length;
          break;
        case 'horde':
          this.spawnHorde(index, event);
          break;
        case 'region_event':
          this.rt.fog.start(now, this.rt.player.x, this.rt.player.y);
          break;
        case 'boss':
          this.stopped = true;
          this.toPlace[index] = event.enemyIds.length;
          break;
        default:
          break;
      }
    }
  }

  private updateEvents(): void {
    const now = this.rt.now;
    for (let index = 0; index < this.spawnEvents.length; index += 1) {
      const event = this.spawnEvents[index];
      if (event === undefined || this.fired[index] !== 1 || this.ended[index] === 1) {
        continue;
      }
      if ((this.toPlace[index] ?? 0) > 0) {
        this.placeEventEnemies(index, event);
      }
      if (this.isEventOver(index, event, now)) {
        this.ended[index] = 1;
        const relief = this.eventTunings[index]?.relief;
        if (relief !== undefined) {
          this.reliefUntil = now + relief.duration;
          this.reliefMultiplier = relief.spawnRateMult;
        }
        this.emit(event, 'ended');
      }
    }
  }

  private isEventOver(index: number, event: SpawnEventDef, now: number): boolean {
    const elapsed = now - (this.startTime[index] ?? now);
    switch (event.type) {
      case 'elite':
      case 'elite_pair':
        return (this.toPlace[index] ?? 0) === 0 && (this.alive[index] ?? 0) === 0;
      case 'miniboss':
        // G1 has no guardian enemy: the event lasts until `notifyGuardianDefeated`.
        return this.guardianDefeated || (event.enemyIds.length > 0 && (this.toPlace[index] ?? 0) === 0 && (this.alive[index] ?? 0) === 0);
      case 'region_event':
        return elapsed > 0 && !this.rt.fog.isActive(now);
      case 'boss':
        return false;
      default:
        return elapsed >= (event.duration ?? 0);
    }
  }

  /** Spawn rate factor of one running event. */
  private eventMultiplier(index: number, event: SpawnEventDef, now: number): number {
    const base = event.spawnRateMult ?? 1;
    const elapsed = now - (this.startTime[index] ?? now);
    switch (event.type) {
      case 'elite':
      case 'elite_pair':
        // ENEMY 8.8 "Elite-Unruhe": after 60 s the rate returns to ×1.0.
        return elapsed < this.tuning.eliteUnrestSeconds ? base : 1;
      case 'miniboss': {
        const rage = this.eventTunings[index]?.rageAfter;
        return rage !== undefined && elapsed >= rage ? 1 : base;
      }
      default:
        return base;
    }
  }

  private placeEventEnemies(index: number, event: SpawnEventDef): void {
    const types = this.rt.pool.types;
    const tuning = this.eventTunings[index];
    const left = this.toPlace[index] ?? 0;
    const first = event.enemyIds.length - left;
    for (let offset = 0; offset < left; offset += 1) {
      const enemyId = event.enemyIds[first + offset];
      if (enemyId === undefined || !types.has(enemyId)) {
        this.toPlace[index] = Math.max(0, (this.toPlace[index] ?? 0) - 1);
        continue;
      }
      const type = types.get(enemyId);
      if (!this.spawner.placement.edgeRing(this.position, type.def.radius)) {
        return; // retry next tick
      }
      const id = this.spawner.spawn(type, this.position[0] ?? 0, this.position[1] ?? 0, 0, index, tuning?.healthMultiplier ?? 1);
      if (id < 0) {
        return;
      }
      this.alive[index] = (this.alive[index] ?? 0) + 1;
      this.toPlace[index] = Math.max(0, (this.toPlace[index] ?? 0) - 1);
    }
  }

  /** Horde: the composition appears on a ring around the player (`encircle`, 30° gap) behind one ring marker. */
  private spawnHorde(index: number, event: SpawnEventDef): void {
    const rt = this.rt;
    const types = rt.pool.types;
    const tuning = this.eventTunings[index];
    const entries = tuning?.horde ?? event.enemyIds.map((enemyId) => ({ enemyId, count: Math.floor((event.count ?? 0) / Math.max(1, event.enemyIds.length)) }));
    const total = entries.reduce((sum, entry) => sum + entry.count, 0);
    if (total <= 0) {
      return;
    }
    const rules = this.tuning.patterns.encircle;
    const gapAngle = rt.rng.next() * TWO_PI;
    const useRing = tuning?.pattern !== 'edge_ring';
    const marker = useRing
      ? this.spawner.acquireMarker(
          DIRECTOR_MARKER_KIND.encircle,
          MARKER_SHAPE.ring,
          rt.player.x,
          rt.player.y,
          Math.cos(gapAngle),
          Math.sin(gapAngle),
          rules.radius,
          rt.maxRadius,
          rules.telegraph,
        )
      : -1;
    // Interleave the entries evenly along the ring.
    const credit = entries.map(() => 0);
    for (let slot = 0; slot < total; slot += 1) {
      let best = 0;
      for (let entry = 0; entry < entries.length; entry += 1) {
        credit[entry] = (credit[entry] ?? 0) + (entries[entry]?.count ?? 0) / total;
        if ((credit[entry] ?? 0) > (credit[best] ?? 0)) {
          best = entry;
        }
      }
      credit[best] = (credit[best] ?? 0) - 1;
      const enemyId = entries[best]?.enemyId;
      if (enemyId === undefined || !types.has(enemyId)) {
        continue;
      }
      const type = types.get(enemyId);
      if (marker >= 0) {
        this.spawner.placement.encircle(this.position, slot, total, gapAngle, type.def.radius);
        this.spawner.spawn(type, this.position[0] ?? 0, this.position[1] ?? 0, rules.telegraph, index, tuning?.healthMultiplier ?? 1);
      } else if (this.spawner.placement.edgeRing(this.position, type.def.radius)) {
        this.spawner.spawn(type, this.position[0] ?? 0, this.position[1] ?? 0, 0, index, tuning?.healthMultiplier ?? 1);
      }
    }
  }

  private emit(event: SpawnEventDef, phase: 'started' | 'ended'): void {
    const info = this.waveEvent;
    info.id = event.id;
    info.type = event.type;
    info.phase = phase;
    info.time = this.rt.now;
    this.events.onWaveEvent?.(info);
  }

  // ------------------------------------------------------------ spawning

  /** Segment at `time`; between segments the previous one holds its end values. */
  private segmentAt(time: number): { segment: SegmentRuntime; progress: number } | null {
    let found: SegmentRuntime | null = null;
    for (const segment of this.segments) {
      if (segment.def.startTime <= time) {
        found = segment;
      }
    }
    if (found === null) {
      return null;
    }
    const def = found.def;
    const progress = Math.min(1, Math.max(0, (time - def.startTime) / Math.max(1e-6, def.endTime - def.startTime)));
    return { segment: found, progress };
  }

  private currentMultiplier(now: number): number {
    let multiplier = now < this.reliefUntil ? this.reliefMultiplier : 1;
    for (let index = 0; index < this.spawnEvents.length; index += 1) {
      const event = this.spawnEvents[index];
      if (event !== undefined && this.fired[index] === 1 && this.ended[index] !== 1) {
        // Concurrent reductions do not stack: the strongest one wins.
        multiplier = Math.min(multiplier, this.eventMultiplier(index, event, now));
      }
    }
    return multiplier;
  }

  private spawnTick(interval: number): void {
    const rt = this.rt;
    const now = rt.now;
    const multiplier = this.stopped ? 0 : this.currentMultiplier(now);
    this.multiplier = multiplier;
    const current = this.stopped ? null : this.segmentAt(now);
    const segmentId = current?.segment.def.id ?? null;
    if (segmentId !== this.segmentId) {
      this.segmentId = segmentId;
      this.events.onSegmentChanged?.(segmentId);
    }
    if (current === null || multiplier <= 0) {
      this.budget = 0;
      return;
    }
    const { segment, progress } = current;
    const def = segment.def;
    const density = this.region.densityMultiplier;
    const aliveMin = (def.aliveMinStart + (def.aliveMinEnd - def.aliveMinStart) * progress) * density;
    const aliveMax = (def.aliveMaxStart + (def.aliveMaxEnd - def.aliveMaxStart) * progress) * density;
    const pool = rt.pool;
    let alive = pool.normalCount;
    let rate = def.spawnRate * density * multiplier;
    if (alive < aliveMin) {
      rate = (def.refillRateMax ?? this.tuning.refillFactor * def.spawnRate) * density * multiplier;
    }
    this.budget = Math.min(this.budget + rate * interval, Math.max(1, this.tuning.budgetCapSeconds * rate));
    for (let pick = 0; pick < MAX_PICKS_PER_TICK && this.budget >= 1 && alive < aliveMax; pick += 1) {
      const type = this.pickType(segment, Math.max(alive, aliveMin));
      if (type === null) {
        break;
      }
      const room = Math.min(this.roomByType[type.index] ?? 0, Math.max(1, Math.ceil(aliveMax - alive)));
      const placed = this.spawnGroup(type, segment, room);
      if (placed === 0) {
        break;
      }
      this.budget -= placed;
      alive += placed;
    }
  }

  /** Weighted pick among the segment's enemies that still have room (role caps, shares, `maxAlive`). */
  private pickType(segment: SegmentRuntime, activeBasis: number): EnemyType | null {
    const rt = this.rt;
    const pool = rt.pool;
    const types = pool.types.types;
    const limits = rt.rules.limits;
    const roleCaps = segment.def.roleCaps;
    const shares = segment.tuning?.roleCapShares;
    const normalRoom = limits.normal - pool.normalCount;
    let total = 0;
    for (const type of types) {
      const weight = segment.pickWeights[type.index] ?? 0;
      let room = weight > 0 && type.isNormal ? Math.min(normalRoom, type.maxAlive - (pool.countByType[type.index] ?? 0)) : 0;
      if (room > 0) {
        const roleCount = pool.countByRole[ROLE_INDEX[type.role]] ?? 0;
        room = Math.min(room, roleRoom(roleCaps?.[type.role], roleCount));
        room = Math.min(room, roleRoom(shareCap(shares?.[type.role], activeBasis), roleCount));
        if (type.isRanged) {
          room = Math.min(room, roleRoom(shareCap(limits.rangedShare, activeBasis), roleCount));
        }
      }
      this.roomByType[type.index] = Math.max(0, room);
      const effective = room > 0 ? weight : 0;
      this.typeWeights[type.index] = effective;
      total += effective;
    }
    if (total <= 0) {
      return null;
    }
    let roll = rt.rng.next() * total;
    for (const type of types) {
      roll -= this.typeWeights[type.index] ?? 0;
      if (roll <= 0 && (this.typeWeights[type.index] ?? 0) > 0) {
        return type;
      }
    }
    return types.find((type) => (this.typeWeights[type.index] ?? 0) > 0) ?? null;
  }

  private pickPattern(segment: SegmentRuntime, type: EnemyType): SpawnPatternId {
    if (type.profile.movement.kind === 'flock') {
      return 'flock';
    }
    if (segment.patternWeight <= 0) {
      return 'edge_ring';
    }
    let roll = this.rt.rng.next() * segment.patternWeight;
    let pattern: SpawnPatternId = 'edge_ring';
    for (const entry of segment.patterns) {
      roll -= entry.weight;
      if (roll <= 0) {
        pattern = entry.pattern;
        break;
      }
    }
    if (pattern === 'grave_burst') {
      const rules = this.tuning.patterns.graveBurst;
      const allowed = type.role === 'swarm' && this.spawner.activeMarkers(DIRECTOR_MARKER_KIND.grave) < rules.maxConcurrent;
      return allowed ? 'grave_burst' : 'edge_ring';
    }
    return pattern === 'encircle' ? 'edge_ring' : pattern;
  }

  /** Places one group of `type`; returns the number of enemies spawned. */
  private spawnGroup(type: EnemyType, segment: SegmentRuntime, room: number): number {
    const rt = this.rt;
    const rules = this.tuning.patterns;
    const radius = type.def.radius;
    const placement = this.spawner.placement;
    const pattern = this.pickPattern(segment, type);
    switch (pattern) {
      case 'cluster': {
        const size = Math.min(room, rt.rng.nextInt(rules.cluster.min, rules.cluster.max));
        if (!placement.edgeRing(this.center, radius)) {
          return 0;
        }
        let placed = 0;
        for (let index = 0; index < size; index += 1) {
          placement.member(this.position, this.center[0] ?? 0, this.center[1] ?? 0, rules.cluster.spread, radius, false);
          if (this.spawner.spawn(type, this.position[0] ?? 0, this.position[1] ?? 0, 0, -1, 1) < 0) {
            break;
          }
          placed += 1;
        }
        return placed;
      }
      case 'flock':
        return this.spawnFlock(type, room);
      case 'grave_burst': {
        const burst = rules.graveBurst;
        const size = Math.min(room, rt.rng.nextInt(burst.min, burst.max));
        if (!placement.graveCenter(this.center, radius + burst.spread)) {
          return this.spawnSingle(type);
        }
        const cx = this.center[0] ?? 0;
        const cy = this.center[1] ?? 0;
        const marker = this.spawner.acquireMarker(DIRECTOR_MARKER_KIND.grave, MARKER_SHAPE.spawn, cx, cy, 1, 0, burst.spread + radius, 0, burst.telegraph);
        if (marker < 0) {
          return this.spawnSingle(type);
        }
        let placed = 0;
        for (let index = 0; index < size; index += 1) {
          placement.member(this.position, cx, cy, burst.spread, radius, true);
          if (this.spawner.spawn(type, this.position[0] ?? cx, this.position[1] ?? cy, burst.telegraph, -1, 1) < 0) {
            break;
          }
          placed += 1;
        }
        return placed;
      }
      default:
        return this.spawnSingle(type);
    }
  }

  private spawnSingle(type: EnemyType): number {
    if (!this.spawner.placement.edgeRing(this.position, type.def.radius)) {
      return 0;
    }
    return this.spawner.spawn(type, this.position[0] ?? 0, this.position[1] ?? 0, 0, -1, 1) >= 0 ? 1 : 0;
  }

  private spawnFlock(type: EnemyType, room: number): number {
    const rt = this.rt;
    const movement = type.profile.movement;
    if (movement.kind !== 'flock') {
      return this.spawnSingle(type);
    }
    const size = Math.min(room, rt.rng.nextInt(movement.groupMin, movement.groupMax));
    if (!this.spawner.placement.edgeRing(this.center, type.def.radius + movement.spacing * 2)) {
      return 0;
    }
    const pool = rt.pool;
    const cx = this.center[0] ?? 0;
    const cy = this.center[1] ?? 0;
    const leader = this.spawner.spawn(type, cx, cy, 0, -1, 1);
    if (leader < 0) {
      return 0;
    }
    let placed = 1;
    const followers = size - 1;
    for (let index = 0; index < followers; index += 1) {
      const ring = 1 + Math.floor(index / 6);
      const angle = (TWO_PI * (index % 6)) / Math.min(6, followers) + ring * 0.5;
      const offsetX = Math.cos(angle) * movement.spacing * ring;
      const offsetY = Math.sin(angle) * movement.spacing * ring;
      const id = this.spawner.spawn(type, cx + offsetX, cy + offsetY, 0, -1, 1);
      if (id < 0) {
        break;
      }
      pool.leader[id] = leader;
      pool.leaderGeneration[id] = pool.generation[leader] ?? 0;
      pool.offsetX[id] = offsetX;
      pool.offsetY[id] = offsetY;
      pool.phase[id] = pool.phase[leader] ?? 0;
      placed += 1;
    }
    return placed;
  }

  clear(): void {
    this.fired.fill(0);
    this.ended.fill(0);
    this.toPlace.fill(0);
    this.budget = 0;
    this.tickTimer = 0;
    this.reliefUntil = Number.NEGATIVE_INFINITY;
    this.guardianDefeated = false;
    this.stopped = false;
    this.segmentId = null;
  }
}

function roleRoom(cap: number | undefined, count: number): number {
  return cap === undefined ? Number.POSITIVE_INFINITY : cap - count;
}

function shareCap(share: number | undefined, basis: number): number | undefined {
  return share === undefined ? undefined : Math.max(1, Math.floor(share * basis));
}
