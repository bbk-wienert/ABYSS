import type { EnemyBehaviorProfile, EnemyRules } from '@/data/enemies';
import type { RegionWaveTuning } from '@/data/waves/types';
import type { EnemyDef, EssenceRules, EssenceSourceId, RegionSpawnProfileDef } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import type { ObstacleRect } from '../obstacleLayout';
import { essenceDropForKill, essenceTimeMultiplier } from '../progression/essence';
import { EnemyBrain } from './enemyBrain';
import { EnemyDeathFeed } from './enemyDeathFeed';
import { EnemyMovement } from './enemyMovement';
import { EnemyObstacleField } from './enemyObstacles';
import { ENEMY_STATE, EnemyPool } from './enemyPool';
import {
  EnemyKillEvent,
  EnemyPlayerState,
  type EnemyAllyPort,
  type EnemyCombatPort,
  type EnemyPlayerDefensePort,
  type EnemySoundPort,
  type EnemySystemEvents,
} from './enemyPorts';
import { EnemyRuntime } from './enemyRuntime';
import { EnemySpawner, type EnemyRegionInfo } from './enemySpawner';
import { EnemyTargeting } from './enemyTargeting';
import { EnemyTypeTable, type EnemyType } from './enemyTypes';
import { SpawnDirector } from './spawnDirector';
import { SpawnPlacement } from './spawnPlacement';

/*
 * Facade of the enemy runtime (G1). The host (GameScene, tests) writes the
 * player snapshot and calls `update(dt, player)` once per frame after the
 * combat system; the order inside one update is:
 *
 *   1. remove enemies that died since the last frame → `onKill` (essence)
 *   2. pending in-sight spawns, spawn director (wave plan, events)
 *   3. markers, grid, per enemy: targeting → state machine/attacks → movement
 *   4. telegraph tick cues, enemy projectiles, leash rule
 *   5. contact hits → `PlayerDefense.resolveFrame()` → consume the applied
 *      projectile, hurt cue
 *
 * Kills by the combat system arrive through `onCombatKill` (credit flag).
 */

export interface EnemySystemOptions {
  readonly defs: readonly EnemyDef[];
  readonly profiles: Readonly<Record<string, EnemyBehaviorProfile>>;
  readonly rules: EnemyRules;
  readonly region: EnemyRegionInfo;
  readonly spawnProfile: RegionSpawnProfileDef;
  readonly waveTuning: RegionWaveTuning;
  readonly essenceRules: EssenceRules;
  readonly rng: Rng;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly obstacles?: readonly ObstacleRect[];
  readonly combat?: EnemyCombatPort;
  readonly playerDefense?: EnemyPlayerDefensePort | null;
  readonly allies?: EnemyAllyPort | null;
  readonly sound?: EnemySoundPort | null;
  readonly events?: EnemySystemEvents;
  /** Run the wave plan (default true; false for tests and sandboxes). */
  readonly director?: boolean;
  /** Call `playerDefense.resolveFrame()` at the end of `update` (default true). */
  readonly resolvePlayerHits?: boolean;
}

/** Minimal kill payload of the combat system (`KillEventData` satisfies it). */
export interface CombatKillInfo {
  readonly target: number;
  readonly creditedToPlayer: boolean;
}

interface EssenceCacheEntry {
  factor: number;
  values: readonly number[];
}

const NO_ESSENCE: readonly number[] = [];

export class EnemySystem {
  readonly types: EnemyTypeTable;
  readonly pool: EnemyPool;
  readonly runtime: EnemyRuntime;
  readonly brain: EnemyBrain;
  readonly spawner: EnemySpawner;
  readonly director: SpawnDirector;
  /** Projectile `visual` index → `vfxKey` (renderer table). */
  readonly projectileVisuals: readonly string[];
  /** Kills (slot, type, position) for the death animation of the view; written in `removeDead`. */
  readonly deaths: EnemyDeathFeed;
  private readonly targeting: EnemyTargeting;
  private readonly movement: EnemyMovement;
  private readonly region: EnemyRegionInfo;
  private readonly essenceRules: EssenceRules;
  private readonly events: EnemySystemEvents;
  private readonly useDirector: boolean;
  private readonly resolvePlayerHits: boolean;
  private readonly killEvent = new EnemyKillEvent();
  private readonly essenceCache = new Map<EssenceSourceId, EssenceCacheEntry>();
  private readonly position = new Float64Array(2);
  private leashTimer = 0;

  constructor(options: EnemySystemOptions) {
    const rules = options.rules;
    this.types = new EnemyTypeTable(options.defs, options.profiles, rules);
    this.pool = new EnemyPool(rules.limits.total, this.types);
    this.deaths = new EnemyDeathFeed(rules.limits.total);
    this.region = options.region;
    this.essenceRules = options.essenceRules;
    this.events = options.events ?? {};
    this.useDirector = options.director ?? true;
    this.resolvePlayerHits = options.resolvePlayerHits ?? true;
    this.runtime = new EnemyRuntime({
      pool: this.pool,
      rules,
      rng: options.rng,
      obstacles: new EnemyObstacleField(options.obstacles ?? [], options.worldWidth, options.worldHeight),
      worldWidth: options.worldWidth,
      worldHeight: options.worldHeight,
      fogWall: options.waveTuning.fogWall,
      ...(options.combat === undefined ? {} : { combat: options.combat }),
      allies: options.allies ?? null,
    });
    this.targeting = new EnemyTargeting(this.runtime);
    this.movement = new EnemyMovement(this.runtime, this.targeting);
    const placement = new SpawnPlacement(this.runtime, options.waveTuning.patterns);
    this.spawner = new EnemySpawner(this.runtime, options.region, this.events, placement);
    const visuals = new Set<string>();
    for (const type of this.types.types) {
      for (const attack of type.attacks) {
        if (attack.kind === 'projectile' && attack.effect.vfxKey !== undefined) {
          visuals.add(attack.effect.vfxKey);
        }
      }
    }
    this.projectileVisuals = [...visuals];
    this.brain = new EnemyBrain({
      rt: this.runtime,
      movement: this.movement,
      targeting: this.targeting,
      summoner: this.spawner,
      defense: options.playerDefense ?? null,
      sound: options.sound ?? null,
      events: this.events,
      projectileVisuals: this.projectileVisuals,
    });
    this.director = new SpawnDirector({
      rt: this.runtime,
      spawner: this.spawner,
      profile: options.spawnProfile,
      tuning: options.waveTuning,
      region: options.region,
      events: this.events,
    });
  }

  /** Game time of the enemy runtime (sum of `dt`). */
  get now(): number {
    return this.runtime.now;
  }

  get telegraphs(): EnemyRuntime['telegraphs'] {
    return this.runtime.telegraphs;
  }

  get projectiles(): EnemyBrain['projectiles'] {
    return this.brain.projectiles;
  }

  get fog(): EnemyRuntime['fog'] {
    return this.runtime.fog;
  }

  /** Enemies alive (incl. spawning, excl. pending/dying). */
  get aliveCount(): number {
    let count = 0;
    for (let index = 0; index < this.pool.usedCount; index += 1) {
      count += this.pool.isAlive(this.pool.list[index] ?? -1) ? 1 : 0;
    }
    return count;
  }

  setCombat(combat: EnemyCombatPort): void {
    this.runtime.combat = combat;
  }

  setPlayerDefense(defense: EnemyPlayerDefensePort | null): void {
    this.brain.defense = defense;
  }

  setAllies(allies: EnemyAllyPort | null): void {
    this.runtime.allies = allies;
  }

  setSound(sound: EnemySoundPort | null): void {
    this.brain.sound = sound;
  }

  /** One frame (game seconds). `player` is copied; reuse one object. */
  update(dt: number, player: EnemyPlayerState): void {
    if (dt <= 0) {
      return;
    }
    const rt = this.runtime;
    const pool = this.pool;
    rt.now += dt;
    rt.frame += 1;
    pool.now = rt.now;
    copyPlayer(player, rt.player);
    this.removeDead();
    this.spawner.updatePending(dt);
    if (this.useDirector) {
      this.director.update(dt);
    }
    rt.telegraphs.update(dt);
    rt.rebuildGrid();
    this.targeting.beginFrame();
    this.brain.beginFrame();
    const ai = rt.rules.ai;
    const count = pool.usedCount;
    for (let index = 0; index < count; index += 1) {
      const id = pool.list[index] ?? -1;
      if (id < 0 || !EnemyRuntime.isActiveState(pool.state[id] ?? ENEMY_STATE.free)) {
        continue;
      }
      const type = pool.typeOf(id);
      const onScreen = rt.isOnScreen(pool.posX[id] ?? 0, pool.posY[id] ?? 0, 0);
      const groups = onScreen ? ai.decisionGroupsOnScreen : ai.decisionGroupsOffScreen;
      const decide = (rt.frame + id) % groups === 0;
      this.targeting.update(id, type, dt);
      this.brain.update(id, type, dt, decide);
      if (EnemyRuntime.isActiveState(pool.state[id] ?? ENEMY_STATE.free)) {
        this.movement.step(id, type, dt, onScreen);
      }
    }
    this.brain.tickPass();
    this.brain.projectiles.step(dt, null, rt.obstacles, this.brain, rt.player.x, rt.player.y, rt.rules.fairness.playerHurtRadius);
    this.updateLeash(dt);
    this.brain.contactPass();
    if (this.resolvePlayerHits) {
      this.resolveHits();
    }
  }

  /** Applies the strongest queued player hit, consumes its projectile and plays the hurt cue. */
  resolveHits(): void {
    const defense = this.brain.defense;
    if (defense === null) {
      return;
    }
    const queued = this.brain.queuedDamage;
    const outcome = defense.resolveFrame();
    this.brain.consumeApplied(defense.appliedToken);
    const sound = this.brain.sound;
    if (sound !== null && (outcome === 'damaged' || outcome === 'revived' || outcome === 'died')) {
      const rules = this.runtime.rules.sounds;
      const large = queued >= rules.playerHurtLargeShare * defense.maxHealth;
      sound.play(large ? rules.playerHurtLarge : rules.playerHurtSmall, sound.panAt(this.runtime.player.x));
    }
    this.brain.queuedDamage = -1;
  }

  /** Forward of the combat `onKill` event: stores the credit flag (canon 8.7). */
  onCombatKill(event: CombatKillInfo): void {
    const id = event.target;
    if (id >= 0 && id < this.pool.capacity && this.pool.state[id] === ENEMY_STATE.dying) {
      this.pool.killCredited[id] = event.creditedToPlayer ? 1 : 0;
    }
  }

  /** The region guardian died (G2 hook). */
  notifyGuardianDefeated(): void {
    this.director.notifyGuardianDefeated();
  }

  /** Is (x, y) inside the fog of the region event (player slow by the host)? */
  isInFog(x: number, y: number): boolean {
    return this.runtime.fog.contains(this.runtime.now, x, y);
  }

  /** Spawns one enemy directly (debug, tests). Returns the slot or −1. */
  spawnEnemy(enemyId: string, x: number, y: number, pendingTime = 0): number {
    return this.spawner.spawn(this.types.get(enemyId), x, y, pendingTime, -1, 1);
  }

  /** Removes everything (run end). No kill events. */
  clear(): void {
    const pool = this.pool;
    for (let index = pool.usedCount - 1; index >= 0; index -= 1) {
      const id = pool.list[index] ?? -1;
      this.runtime.combat.releaseTarget(id);
      pool.free(id);
    }
    this.runtime.telegraphs.clear();
    this.brain.projectiles.clear(this.brain);
    this.spawner.clear();
    this.director.clear();
    this.runtime.fog.stop();
    this.essenceCache.clear();
  }

  // ---------------------------------------------------------- internals

  private removeDead(): void {
    const pool = this.pool;
    const rt = this.runtime;
    for (let index = pool.usedCount - 1; index >= 0; index -= 1) {
      const id = pool.list[index] ?? -1;
      if (id < 0 || pool.state[id] !== ENEMY_STATE.dying) {
        continue;
      }
      const type = pool.typeOf(id);
      this.brain.cancelTelegraph(id, type, false);
      const credited = pool.killCredited[id] === 1;
      const event = this.killEvent;
      event.id = id;
      event.enemyId = type.def.id;
      event.role = type.role;
      event.x = pool.posX[id] ?? 0;
      event.y = pool.posY[id] ?? 0;
      event.isElite = type.isElite;
      event.creditedToPlayer = credited;
      event.essence = credited ? this.essenceFor(type.profile.essenceSource) : NO_ESSENCE;
      this.events.onKill?.(event);
      this.deaths.push(id, pool.generation[id] ?? 0, type.index, event.x, event.y, pool.facing[id] ?? 1, rt.now);
      this.spawner.onRemoved(id);
      rt.combat.releaseTarget(id);
      pool.free(id);
    }
  }

  /** Essence orb values of a kill, cached per source until the time factor changes. */
  private essenceFor(source: EssenceSourceId): readonly number[] {
    const now = this.runtime.now;
    const factor = essenceTimeMultiplier(now, this.essenceRules);
    const cached = this.essenceCache.get(source);
    if (cached !== undefined && cached.factor === factor) {
      return cached.values;
    }
    const values = essenceDropForKill(source, { gameSeconds: now, regionId: this.region.id }, this.essenceRules);
    this.essenceCache.set(source, { factor, values });
    return values;
  }

  /** ENEMY 8.4 leash rule: far enemies move to a new `edge_ring` position in the walking direction. */
  private updateLeash(dt: number): void {
    const rt = this.runtime;
    const leash = rt.rules.leash;
    this.leashTimer -= dt;
    if (this.leashTimer > 0) {
      return;
    }
    this.leashTimer += leash.checkInterval;
    const pool = this.pool;
    const player = rt.player;
    for (let index = 0; index < pool.usedCount; index += 1) {
      const id = pool.list[index] ?? -1;
      if (!pool.isAlive(id)) {
        continue;
      }
      const type = pool.typeOf(id);
      if (!type.isNormal && !type.isElite) {
        continue;
      }
      const distance = Math.hypot((pool.posX[id] ?? 0) - player.x, (pool.posY[id] ?? 0) - player.y);
      if (distance <= leash.distance) {
        pool.leashTime[id] = 0;
        continue;
      }
      const time = (pool.leashTime[id] ?? 0) + leash.checkInterval;
      pool.leashTime[id] = time;
      if (time >= leash.time) {
        this.relocate(id, type);
      }
    }
  }

  private relocate(id: number, type: EnemyType): void {
    const rt = this.runtime;
    const pool = this.pool;
    if (!this.spawner.placement.edgeRing(this.position, type.def.radius, true)) {
      return;
    }
    if (pool.state[id] === ENEMY_STATE.telegraph) {
      this.brain.cancelTelegraph(id, type, false);
    }
    pool.posX[id] = this.position[0] ?? 0;
    pool.posY[id] = this.position[1] ?? 0;
    pool.leashTime[id] = 0;
    pool.attack[id] = -1;
    pool.chargeLeft[id] = 0;
    pool.state[id] = ENEMY_STATE.spawning;
    pool.timer[id] = rt.rules.timing.spawnAppear;
    pool.protection[id] = rt.rules.timing.spawnProtection;
  }
}

function copyPlayer(from: EnemyPlayerState, to: EnemyPlayerState): void {
  to.x = from.x;
  to.y = from.y;
  to.vx = from.vx;
  to.vy = from.vy;
  to.isIntangible = from.isIntangible;
  to.isUntargetable = from.isUntargetable;
  to.viewWidth = from.viewWidth;
  to.viewHeight = from.viewHeight;
}
