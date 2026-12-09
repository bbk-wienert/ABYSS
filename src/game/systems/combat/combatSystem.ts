import type { EffectOwnerSide, StatusEffectId, WeaponCategory } from '@/shared/canon';
import { WEAPON_FAMILIES } from '@/shared/canon';
import type { EffectDef, StatusEffectDef } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import type { ElementalType, WeaponBlockExtras, WeaponCombatProfile } from '@/data/weapons';
import { weaponRules } from '@/data/weapons';
import type { StatusEffectTuning } from '@/data/statusEffects';
import { SpatialGrid } from '../spatialGrid';
import { AttackGroup, AttackInstance, NO_EXTRAS, WeaponSlotState } from './attackInstance';
import { COMBAT_RULES } from './combatRules';
import { CombatHits } from './combatHits';
import type { CombatEventSink, CombatPlayerPort, CombatTargetAdapter, WeaponSlotParams } from './combatTypes';
import { areaSizeFactor, effectiveCooldown } from './damageFormula';
import { DamageNumberFeed } from './feedback';
import { HitRegistry } from './hitRegistry';
import { ImbueState } from './imbue';
import { NO_OBSTACLES, ProjectilePool, ProjectileSpawn, type ObstacleQuery, type ProjectileEndReason, type ProjectileHandler } from './projectilePool';
import { boundingCenterX, boundingCenterY, boundingRadiusAroundCenter, circleIntersectsShape, ShapeQuery } from './shapes';
import { StatusRuntime } from './statusRuntime';
import { buildStatusTable } from './statusTable';

/*
 * Combat system (COMBAT_SYSTEM.md 3, WEAPON_SYSTEM.md 2): weapon timers and
 * targeting, attack instances of all MVP block kinds (melee, aoe, projectile,
 * zone, trap, orbit, chain, imbue), the hit pipeline (CombatHits), statuses,
 * stagger, knockback and feedback events. Pure logic: no Phaser, no timers of
 * its own, game time only (`update(dt)` with GameClock.dt), randomness only
 * from the injected `combat_rng`.
 */

export interface CombatSystemOptions {
  readonly targets: CombatTargetAdapter;
  readonly player: CombatPlayerPort;
  readonly rng: Rng;
  readonly statusEffects: readonly StatusEffectDef[];
  readonly statusTuning: Readonly<Record<StatusEffectId, StatusEffectTuning>>;
  readonly weaponProfiles: Readonly<Record<string, WeaponCombatProfile>>;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly events?: CombatEventSink;
  readonly obstacles?: ObstacleQuery;
  readonly weaponSlots?: number;
  readonly maxInstances?: number;
  readonly playerProjectiles?: number;
  /** Balancing simulations switch statuses off (ST-DPS is defined without them, WEAPON 3.1). */
  readonly applyStatuses?: boolean;
}

/** Context for effects cast by other systems (spells, class traits; MAGIC/CLASS). */
export interface CastContext {
  readonly originX: number;
  readonly originY: number;
  readonly dirX: number;
  readonly dirY: number;
  readonly targetId?: number;
  /** L × Ev of the ability level (COMBAT 4.2). */
  readonly damageFactor?: number;
}

const CANDIDATE_LIMIT = 256;
const NO_BLOCKS: readonly EffectDef[] = [];

export class CombatSystem implements ProjectileHandler {
  readonly targets: CombatTargetAdapter;
  readonly player: CombatPlayerPort;
  readonly rng: Rng;
  readonly grid: SpatialGrid;
  readonly statuses: StatusRuntime;
  readonly registry: HitRegistry;
  readonly imbue = new ImbueState();
  readonly playerProjectiles: ProjectilePool;
  readonly damageNumbers = new DamageNumberFeed();
  readonly hits: CombatHits;
  readonly slots: readonly WeaponSlotState[];
  readonly instances: readonly AttackInstance[];
  readonly groups: readonly AttackGroup[];
  readonly profiles: Readonly<Record<string, WeaponCombatProfile>>;
  private readonly obstacles: ObstacleQuery;
  private readonly spawn = new ProjectileSpawn();
  private readonly shape = new ShapeQuery();
  private readonly candidates = new Int32Array(CANDIDATE_LIMIT);
  private readonly candidateDistance = new Float64Array(CANDIDATE_LIMIT);
  /** Own buffer of shape and orbit queries: hits may reuse `candidates` (chains, kills, children). */
  private readonly strikeIds = new Int32Array(CANDIDATE_LIMIT);
  private readonly zoneRegistries = new Map<string, number>();
  private nowSeconds = 0;
  private spawnCounter = 0;

  constructor(options: CombatSystemOptions) {
    this.targets = options.targets;
    this.player = options.player;
    this.rng = options.rng;
    this.profiles = options.weaponProfiles;
    this.obstacles = options.obstacles ?? NO_OBSTACLES;
    const capacity = options.targets.capacity;
    this.grid = new SpatialGrid({ worldWidth: options.worldWidth, worldHeight: options.worldHeight, cellSize: 64, capacity });
    this.statuses = new StatusRuntime(buildStatusTable(options.statusEffects, options.statusTuning), capacity);
    const maxInstances = options.maxInstances ?? 256;
    const projectileCapacity = options.playerProjectiles ?? COMBAT_RULES.projectiles.playerCapacity;
    this.registry = new HitRegistry(maxInstances + projectileCapacity + 32, capacity);
    this.playerProjectiles = new ProjectilePool(projectileCapacity, 'player');
    this.instances = Array.from({ length: maxInstances }, (_, index) => new AttackInstance(index));
    this.groups = Array.from({ length: maxInstances }, () => new AttackGroup());
    this.slots = Array.from({ length: options.weaponSlots ?? 5 }, (_, index) => new WeaponSlotState(index));
    this.hits = new CombatHits(this, options.events ?? {}, options.applyStatuses ?? true);
  }

  get now(): number {
    return this.nowSeconds;
  }

  // ------------------------------------------------------------ weapons

  /** Equips `weaponId` at `level` in a slot (run start, level-up, evolution keeps the slot). */
  equipWeapon(slotIndex: number, weaponId: string, level = 1, params: WeaponSlotParams = {}): void {
    const slot = this.slots[slotIndex];
    const profile = this.profiles[weaponId];
    if (slot === undefined || profile === undefined) {
      throw new RangeError(`Unknown weapon slot ${String(slotIndex)} or weapon "${weaponId}"`);
    }
    const def = this.weaponDef(weaponId);
    const wasEquipped = slot.isEquipped;
    this.releaseOrbit(slot);
    slot.def = def;
    slot.profile = profile;
    slot.category = WEAPON_FAMILIES[def.family].category;
    slot.level = Math.max(1, Math.min(def.levels.length, level));
    slot.params = params;
    const cycle = profile.elementCycle?.elements ?? [];
    const allowed = params.allowedElements;
    slot.elements = allowed === undefined ? cycle : cycle.filter((element) => allowed.includes(element));
    if (!wasEquipped) {
      slot.timer = weaponRules.firstAttackDelay + weaponRules.slotStagger * slotIndex;
      slot.attackCount = 0;
      slot.dischargeTimer = 0;
    }
  }

  unequipWeapon(slotIndex: number): void {
    const slot = this.slots[slotIndex];
    if (slot !== undefined) {
      this.releaseOrbit(slot);
      slot.def = null;
      slot.profile = null;
    }
  }

  private weaponDef(weaponId: string): NonNullable<WeaponSlotState['def']> {
    const def = this.weaponDefs.get(weaponId);
    if (def === undefined) {
      throw new RangeError(`Weapon "${weaponId}" is not registered; call registerWeapons first`);
    }
    return def;
  }

  private readonly weaponDefs = new Map<string, NonNullable<WeaponSlotState['def']>>();

  /** Weapon definitions (registry content); call once before `equipWeapon`. */
  registerWeapons(defs: readonly NonNullable<WeaponSlotState['def']>[]): void {
    for (const def of defs) {
      this.weaponDefs.set(def.id, def);
    }
  }

  // --------------------------------------------------------------- frame

  /** One frame of `dt` game seconds (GameClock.dt; 0 during pause and hit-stop). */
  update(dt: number): void {
    if (dt <= 0) {
      return;
    }
    this.nowSeconds += dt;
    this.rebuildGrid();
    this.hits.beginFrame();
    for (const slot of this.slots) {
      if (slot.isEquipped) {
        this.updateWeapon(slot, dt);
      }
    }
    for (const instance of this.instances) {
      if (instance.active) {
        this.updateInstance(instance, dt);
      }
    }
    this.playerProjectiles.step(dt, this.grid, this.obstacles, this, this.player.x(), this.player.y(), this.player.radius());
    this.statuses.update(dt, this.hits);
    this.hits.endFrame(dt);
    this.imbue.update(dt);
    this.damageNumbers.update(dt);
  }

  private rebuildGrid(): void {
    const targets = this.targets;
    this.grid.clear();
    const count = targets.activeCount();
    for (let index = 0; index < count; index += 1) {
      const id = targets.activeIdAt(index);
      if (targets.isAlive(id)) {
        this.grid.insert(id, targets.x(id), targets.y(id), targets.radius(id));
      }
    }
  }

  private updateWeapon(slot: WeaponSlotState, dt: number): void {
    const blocks = slot.levelData()?.effects ?? NO_BLOCKS;
    for (const block of blocks) {
      if (block.kind === 'orbit') {
        this.updateOrbitWeapon(slot, block, dt);
        return;
      }
    }
    slot.timer -= dt;
    if (slot.timer > 0) {
      return;
    }
    if (!this.attack(slot, blocks)) {
      slot.timer = 0;
      return;
    }
    const cooldown = slot.levelData()?.attackInterval ?? 1;
    slot.timer += effectiveCooldown(cooldown, this.player.stats.attackSpeed);
    if (slot.timer < 0) {
      slot.timer = 0;
    }
  }

  /** One weapon activation. Returns false while a `nearest`/`random` weapon holds without target. */
  private attack(slot: WeaponSlotState, blocks: readonly EffectDef[]): boolean {
    const def = slot.def;
    const profile = slot.profile;
    if (def === null || profile === null) {
      return false;
    }
    const px = this.player.x();
    const py = this.player.y();
    let dirX = this.player.facingX();
    let dirY = this.player.facingY();
    let target = -1;
    const mode = def.targeting === 'cursor' && this.player.autoAim() ? 'nearest' : def.targeting;
    const acquire = this.acquireRange(blocks);
    if (mode === 'nearest' || mode === 'random') {
      target = mode === 'nearest' ? this.grid.findNearest(px, py, acquire) : this.randomTarget(px, py, acquire);
      if (target < 0) {
        return false;
      }
      const length = Math.hypot(this.targets.x(target) - px, this.targets.y(target) - py);
      if (length > 0) {
        dirX = (this.targets.x(target) - px) / length;
        dirY = (this.targets.y(target) - py) / length;
      }
    } else if (mode === 'cursor') {
      dirX = this.player.aimX();
      dirY = this.player.aimY();
    }
    slot.attackCount += 1;
    const group = this.acquireGroup(slot);
    let factorMul = 1;
    let knockbackMul = 1;
    let extraCount = 0;
    const extraBlocks = this.extraBlockScratch;
    extraBlocks.length = 0;
    let parallel: { readonly offsets: readonly number[]; readonly sideInstanceFactor: number } | null = null;
    for (const entry of profile.traits) {
      if (slot.level < entry.fromLevel) {
        continue;
      }
      const trait = entry.trait;
      if (trait.kind === 'every_nth' && slot.attackCount % trait.n === 0) {
        factorMul *= trait.instanceFactorMul ?? 1;
        knockbackMul *= trait.knockbackMul ?? 1;
        extraCount += trait.extraProjectiles ?? 0;
        if (trait.extraBlock !== undefined) {
          extraBlocks.push(trait.extraBlock);
        }
      } else if (trait.kind === 'parallel_copies') {
        parallel = trait;
      }
    }
    const amount = Math.min(COMBAT_RULES.attack.amountTechnicalCap, Math.max(0, Math.floor(this.player.stats.amount)));
    for (const block of blocks) {
      const main = this.spawnInstance(block, slot.index, group, 0, px, py, dirX, dirY, target, slot.damageFactor(), factorMul, 0);
      if (main !== null) {
        main.knockbackMul = knockbackMul;
        main.extraCount = extraCount;
      }
      if (parallel !== null) {
        for (const offset of parallel.offsets) {
          const copy = this.spawnInstance(block, slot.index, group, 0, px, py, dirX, dirY, target, slot.damageFactor(), factorMul * parallel.sideInstanceFactor, 0);
          if (copy !== null) {
            copy.lateral = offset;
          }
        }
      }
      for (let extra = 1; extra <= amount; extra += 1) {
        this.spawnAmountInstance(slot, profile, block, group, extra, px, py, dirX, dirY, target);
      }
    }
    for (const block of extraBlocks) {
      this.spawnInstance(block, slot.index, group, 0, px, py, dirX, dirY, target, slot.damageFactor(), 1, 0);
    }
    this.releaseGroup(group);
    return true;
  }

  private readonly extraBlockScratch: EffectDef[] = [];

  private spawnAmountInstance(
    slot: WeaponSlotState,
    profile: WeaponCombatProfile,
    block: EffectDef,
    group: number,
    extra: number,
    px: number,
    py: number,
    dirX: number,
    dirY: number,
    target: number,
  ): void {
    let x = px;
    let y = py;
    let dx = dirX;
    let dy = dirY;
    let aim = target;
    const side = extra % 2 === 1 ? 1 : -1;
    const step = Math.ceil(extra / 2);
    switch (profile.amountMode) {
      case 'extra_swing':
        if (profile.amountSpread > 0) {
          ({ dx, dy } = rotate(dirX, dirY, side * step * profile.amountSpread));
        } else {
          dx = extra % 2 === 1 ? -dirX : dirX;
          dy = extra % 2 === 1 ? -dirY : dirY;
        }
        break;
      case 'extra_thrust':
      case 'extra_projectile':
        if (profile.amountSpread > 0) {
          ({ dx, dy } = rotate(dirX, dirY, side * step * profile.amountSpread));
        } else {
          aim = this.nthNearest(px, py, this.acquireRange([block]), extra, target);
          if (aim >= 0) {
            const length = Math.hypot(this.targets.x(aim) - px, this.targets.y(aim) - py) || 1;
            dx = (this.targets.x(aim) - px) / length;
            dy = (this.targets.y(aim) - py) / length;
          }
        }
        break;
      case 'extra_slam': {
        const other = this.nthNearest(px, py, this.acquireRange([block]) + 200, extra, target);
        if (other >= 0) {
          x = this.targets.x(other);
          y = this.targets.y(other);
        }
        break;
      }
      default:
        break;
    }
    const instance = this.spawnInstance(block, slot.index, group, 0, x, y, dx, dy, aim, slot.damageFactor(), profile.amountEfficiency, extra * weaponRules.amountSpacing);
    if (instance !== null && profile.amountMode === 'extra_slam' && (x !== px || y !== py)) {
      instance.lateral = Number.NaN; // marks "centred on the enemy" (no offset)
    }
  }

  private acquireRange(blocks: readonly EffectDef[]): number {
    let range = 0;
    for (const block of blocks) {
      if (block.acquireRange !== undefined) {
        range = Math.max(range, block.acquireRange);
      } else if (block.kind === 'projectile') {
        range = Math.max(range, block.range + weaponRules.acquireRangeBonus);
      } else if (block.kind === 'melee') {
        range = Math.max(range, block.range + weaponRules.acquireRangeBonus);
      } else if (block.kind === 'aoe') {
        range = Math.max(range, block.radius + (block.offset ?? 0) + weaponRules.acquireRangeBonus);
      }
    }
    return range > 0 ? range : 400;
  }

  private randomTarget(x: number, y: number, range: number): number {
    const count = this.grid.queryCircle(x, y, range, this.candidates);
    if (count === 0) {
      return -1;
    }
    return this.candidates[this.rng.nextInt(0, count - 1)] ?? -1;
  }

  /** The `n`-th nearest alive target (n ≥ 1 skips `exclude`), or -1. */
  nthNearest(x: number, y: number, range: number, n: number, exclude: number): number {
    const count = this.sortedCandidates(x, y, range);
    let seen = 0;
    for (let index = 0; index < count; index += 1) {
      const id = this.candidates[index] ?? -1;
      if (id === exclude) {
        continue;
      }
      seen += 1;
      if (seen === n) {
        return id;
      }
    }
    return -1;
  }

  /** Fills `candidates` with targets in range sorted by distance; returns the count. */
  sortedCandidates(x: number, y: number, range: number): number {
    const count = this.grid.queryCircle(x, y, range, this.candidates);
    for (let index = 0; index < count; index += 1) {
      const id = this.candidates[index] ?? -1;
      const distance = Math.hypot(this.targets.x(id) - x, this.targets.y(id) - y);
      let position = index;
      while (position > 0 && (this.candidateDistance[position - 1] ?? 0) > distance) {
        this.candidateDistance[position] = this.candidateDistance[position - 1] ?? 0;
        this.candidates[position] = this.candidates[position - 1] ?? -1;
        position -= 1;
      }
      this.candidateDistance[position] = distance;
      this.candidates[position] = id;
    }
    return count;
  }

  candidateAt(index: number): number {
    return this.candidates[index] ?? -1;
  }

  // -------------------------------------------------- groups & instances

  private acquireGroup(slot: WeaponSlotState): number {
    for (let index = 0; index < this.groups.length; index += 1) {
      const group = this.groups[index];
      if (group !== undefined && group.refs === 0) {
        group.refs = 1;
        group.imbue = 'undecided';
        group.critChildFired = false;
        group.weaponSlot = slot.index;
        group.category = slot.category;
        group.element = this.pickElement(slot);
        return index;
      }
    }
    return -1;
  }

  private pickElement(slot: WeaponSlotState): ElementalType | null {
    if (slot.elements.length === 0) {
      return null;
    }
    return slot.elements[(slot.attackCount - 1) % slot.elements.length] ?? null;
  }

  private releaseGroup(index: number): void {
    const group = this.groups[index];
    if (group !== undefined && group.refs > 0) {
      group.refs -= 1;
    }
  }

  groupOf(instance: AttackInstance): AttackGroup | undefined {
    return this.groups[instance.group];
  }

  profileOf(instance: AttackInstance): WeaponCombatProfile | null {
    return this.slots[instance.weaponSlot]?.profile ?? null;
  }

  categoryOf(instance: AttackInstance): WeaponCategory | null {
    return this.groups[instance.group]?.category ?? null;
  }

  /** Starts a block. Returns the instance or null when the pool is exhausted or the kind is not supported. */
  spawnInstance(
    block: EffectDef,
    weaponSlot: number,
    group: number,
    depth: number,
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    target: number,
    damageFactor: number,
    instanceFactor: number,
    delay: number,
    parentRegistry = -1,
  ): AttackInstance | null {
    if (block.kind === 'imbue') {
      this.imbue.apply(block, this.player.stats.duration);
      return null;
    }
    const instance = this.freeInstance();
    if (instance === null) {
      return null;
    }
    instance.reset();
    instance.active = true;
    instance.block = block;
    instance.extras = this.extrasOf(weaponSlot, block);
    instance.weaponSlot = weaponSlot;
    instance.group = group;
    const groupState = this.groups[group];
    if (groupState !== undefined) {
      groupState.refs += 1;
    }
    instance.depth = depth;
    instance.originX = x;
    instance.originY = y;
    const length = Math.hypot(dirX, dirY);
    instance.dirX = length > 0 ? dirX / length : 1;
    instance.dirY = length > 0 ? dirY / length : 0;
    instance.targetId = target;
    instance.damageFactor = damageFactor;
    instance.instanceFactor = instanceFactor;
    instance.delay = delay;
    instance.sizeFactor = areaSizeFactor(this.player.stats.area);
    instance.statusBase = (block.damage?.base ?? 0) * damageFactor * (block.instanceFactor ?? 1) * instanceFactor;
    if (parentRegistry >= 0 && instance.extras.joinParentRegistry === true) {
      instance.parentRegistry = parentRegistry;
      this.registry.retain(parentRegistry);
    }
    this.spawnCounter += 1;
    instance.spawnOrder = this.spawnCounter;
    if (delay <= 0) {
      this.startInstance(instance);
    }
    return instance;
  }

  private freeInstance(): AttackInstance | null {
    for (const candidate of this.instances) {
      if (!candidate.active) {
        return candidate;
      }
    }
    return null;
  }

  /** Effect of another system (spell, class trait) through the same pipeline. */
  castEffect(block: EffectDef, context: CastContext): AttackInstance | null {
    return this.spawnInstance(
      block, -1, -1, 0, context.originX, context.originY, context.dirX, context.dirY,
      context.targetId ?? -1, context.damageFactor ?? 1, 1, 0,
    );
  }

  private extrasOf(weaponSlot: number, block: EffectDef): WeaponBlockExtras {
    return this.slots[weaponSlot]?.profile?.blockExtras[block.effectId] ?? NO_EXTRAS;
  }

  /** Spawns the children of `parent` with the given trigger at a position. */
  spawnChildren(parent: AttackInstance, trigger: 'on_hit' | 'on_kill' | 'on_crit' | 'on_expire', x: number, y: number, target: number): void {
    const block = parent.block;
    if (block === null) {
      return;
    }
    const triggered = trigger !== 'on_expire';
    for (const child of block.children) {
      if (child.trigger !== trigger) {
        continue;
      }
      if (triggered && !this.hits.reserveTrigger(parent.depth)) {
        return;
      }
      const depth = triggered ? parent.depth + 1 : parent.depth;
      this.spawnChild(parent, child.block, depth, x, y, target, 0);
    }
  }

  private spawnChild(parent: AttackInstance, block: EffectDef, depth: number, x: number, y: number, target: number, delay: number): void {
    const child = this.spawnInstance(
      block, parent.weaponSlot, parent.group, depth, x, y, parent.dirX, parent.dirY, target, parent.damageFactor, parent.instanceFactor, delay,
      parent.registry,
    );
    if (child === null) {
      return;
    }
    child.knockbackMul = 1;
    if (child.statusBase === 0) {
      child.statusBase = parent.statusBase;
    }
  }

  private startInstance(instance: AttackInstance): void {
    const block = instance.block;
    if (block === null) {
      return;
    }
    instance.started = true;
    if (block.kind === 'melee' || block.kind === 'aoe' || block.kind === 'cone' || block.kind === 'orbit') {
      // Before the delay children: children with `joinParentRegistry` share this registry.
      instance.registry = this.registry.acquire();
    }
    for (const child of block.children) {
      if (child.trigger === 'delay') {
        // Started on the next instance update at the earliest, so the parent strikes first
        // (children sharing the parent's registry must not take its targets away).
        this.spawnChild(instance, child.block, instance.depth, instance.originX, instance.originY, instance.targetId, Math.max(child.delay ?? 0, 1e-9));
      }
    }
    switch (block.kind) {
      case 'melee':
        instance.armLeft = block.impactDelay ?? COMBAT_RULES.attack.defaultImpactDelay;
        instance.lifeLeft = block.activeTime ?? 0;
        return;
      case 'aoe':
        instance.armLeft = block.delay ?? 0;
        return;
      case 'cone':
        instance.armLeft = COMBAT_RULES.attack.defaultImpactDelay;
        return;
      case 'projectile':
        this.launchProjectiles(instance, block);
        if (instance.projectiles === 0) {
          this.endInstance(instance);
        }
        return;
      case 'zone':
        // Equal zones do not stack (7.8) unless the data says so.
        instance.registry = block.stacksWithSelf === true ? this.registry.acquire() : this.zoneRegistry(block.effectId);
        instance.lifeLeft = block.lifetime * (1 + Math.max(0, this.player.stats.duration));
        instance.tickLeft = block.tickInterval;
        return;
      case 'trap':
        this.limitTraps(block.effectId, block.maxActive);
        instance.armLeft = block.armTime;
        instance.lifeLeft = block.lifetime * (1 + Math.max(0, this.player.stats.duration));
        return;
      case 'orbit':
        instance.lifeLeft = Number.POSITIVE_INFINITY;
        return;
      case 'chain':
        this.hits.runChain(instance, block);
        this.endInstance(instance);
        return;
      default:
        this.endInstance(instance);
    }
  }

  private zoneRegistry(effectId: string): number {
    const existing = this.zoneRegistries.get(effectId);
    if (existing !== undefined && this.registry.isActive(existing)) {
      this.registry.retain(existing);
      return existing;
    }
    const id = this.registry.acquire();
    this.zoneRegistries.set(effectId, id);
    return id;
  }

  private limitTraps(effectId: string, maxActive: number): void {
    let count = 0;
    let oldest: AttackInstance | null = null;
    for (const instance of this.instances) {
      if (instance.active && instance.block?.kind === 'trap' && instance.block.effectId === effectId) {
        count += 1;
        if (oldest === null || instance.spawnOrder < oldest.spawnOrder) {
          oldest = instance;
        }
      }
    }
    if (count >= maxActive && oldest !== null) {
      this.endInstance(oldest);
    }
  }

  endInstance(instance: AttackInstance): void {
    if (!instance.active) {
      return;
    }
    if (instance.registry >= 0) {
      this.registry.release(instance.registry);
    }
    if (instance.parentRegistry >= 0) {
      this.registry.release(instance.parentRegistry);
    }
    this.releaseGroup(instance.group);
    instance.reset();
  }

  private updateInstance(instance: AttackInstance, dt: number): void {
    const block = instance.block;
    if (block === null) {
      return;
    }
    if (!instance.started) {
      instance.delay -= dt;
      if (instance.delay > 0) {
        return;
      }
      this.startInstance(instance);
      if (!instance.active) {
        return;
      }
    }
    switch (block.kind) {
      case 'melee':
      case 'aoe':
      case 'cone':
        this.updateStrike(instance, block, dt);
        return;
      case 'zone':
        this.updateZone(instance, block, dt);
        return;
      case 'trap':
        this.updateTrap(instance, block, dt);
        return;
      case 'orbit':
        return;
      default:
        return;
    }
  }

  private updateStrike(instance: AttackInstance, block: EffectDef, dt: number): void {
    if (instance.armLeft > 0) {
      instance.armLeft -= dt;
      if (instance.armLeft > 0) {
        return;
      }
    }
    this.configureShape(instance, block);
    this.strikeShape(instance, block, false);
    instance.lifeLeft -= dt;
    if (instance.lifeLeft <= 0) {
      this.spawnChildren(instance, 'on_expire', this.shape.originX, this.shape.originY, -1);
      this.endInstance(instance);
    }
  }

  private updateZone(instance: AttackInstance, block: EffectDef & { kind: 'zone' }, dt: number): void {
    instance.tickLeft -= dt;
    while (instance.tickLeft <= 1e-9 && instance.active) {
      instance.tickLeft += block.tickInterval;
      this.configureShape(instance, block);
      this.strikeShape(instance, block, true);
    }
    instance.lifeLeft -= dt;
    if (instance.lifeLeft <= 1e-9) {
      this.endInstance(instance);
    }
  }

  private updateTrap(instance: AttackInstance, block: EffectDef & { kind: 'trap' }, dt: number): void {
    instance.lifeLeft -= dt;
    if (instance.armLeft > 0) {
      instance.armLeft -= dt;
    }
    const armed = instance.armLeft <= 1e-9;
    const triggered = armed && this.grid.queryCircle(instance.originX, instance.originY, block.triggerRadius * instance.sizeFactor, this.candidates) > 0;
    const timedOut = instance.lifeLeft <= 1e-9;
    if (triggered || (timedOut && block.detonateOnTimeout === true)) {
      this.spawnChild(instance, block.detonate, instance.depth, instance.originX, instance.originY, -1, 0);
      this.endInstance(instance);
    } else if (timedOut) {
      this.endInstance(instance);
    }
  }

  private configureShape(instance: AttackInstance, block: EffectDef): void {
    const shape = this.shape;
    const size = instance.sizeFactor;
    const followsPlayer = block.kind === 'melee' || block.kind === 'cone';
    let x = followsPlayer ? this.player.x() : instance.originX;
    let y = followsPlayer ? this.player.y() : instance.originY;
    if (Number.isFinite(instance.lateral) && instance.lateral !== 0) {
      x += -instance.dirY * instance.lateral;
      y += instance.dirX * instance.lateral;
    }
    shape.dirX = instance.dirX;
    shape.dirY = instance.dirY;
    shape.innerRadius = 0;
    shape.angle = 360;
    shape.width = 0;
    switch (block.kind) {
      case 'melee':
        shape.kind = block.shape;
        shape.radius = block.range * size;
        shape.angle = block.angle ?? 360;
        shape.width = (instance.extras.width ?? 30) * size;
        break;
      case 'cone':
        shape.kind = 'cone';
        shape.radius = block.range * size;
        shape.angle = block.angle;
        break;
      case 'aoe': {
        const offset = Number.isNaN(instance.lateral) ? 0 : (block.offset ?? 0);
        x += instance.dirX * offset;
        y += instance.dirY * offset;
        shape.kind = block.shape;
        shape.radius = block.radius * size;
        shape.innerRadius = (block.innerRadius ?? 0) * size;
        break;
      }
      case 'zone':
        if (block.length !== undefined) {
          shape.kind = 'line';
          shape.radius = block.length * size;
          shape.width = (instance.extras.width ?? 30) * size;
        } else {
          shape.kind = 'circle';
          shape.radius = (block.radius ?? 60) * size;
        }
        break;
      default:
        shape.kind = 'circle';
        shape.radius = 0;
    }
    shape.originX = x;
    shape.originY = y;
  }

  /** Queries the current shape and resolves hits (nearest first, `max_targets`). */
  private strikeShape(instance: AttackInstance, block: EffectDef, isTick: boolean): void {
    const shape = this.shape;
    const count = this.sortedCandidates(boundingCenterX(shape), boundingCenterY(shape), boundingRadiusAroundCenter(shape));
    for (let index = 0; index < count; index += 1) {
      this.strikeIds[index] = this.candidates[index] ?? -1;
    }
    const maxTargets = instance.extras.maxTargets ?? COMBAT_RULES.attack.defaultMaxTargets;
    let hits = 0;
    for (let index = 0; index < count && hits < maxTargets && instance.active; index += 1) {
      const id = this.strikeIds[index] ?? -1;
      if (!circleIntersectsShape(shape, this.targets.x(id), this.targets.y(id), this.targets.radius(id))) {
        continue;
      }
      let dirX = this.targets.x(id) - shape.originX;
      let dirY = this.targets.y(id) - shape.originY;
      if (shape.kind === 'thrust' || shape.kind === 'line' || block.kind === 'zone') {
        dirX = shape.dirX;
        dirY = shape.dirY;
      }
      if (this.hits.resolveHit(instance, id, dirX, dirY, isTick, rehitOf(block))) {
        hits += 1;
      }
    }
  }

  // ---------------------------------------------------------------- orbit

  private updateOrbitWeapon(slot: WeaponSlotState, block: EffectDef, dt: number): void {
    if (block.kind !== 'orbit') {
      return;
    }
    let instance = this.instances[slot.orbitInstance];
    if (instance === undefined || !instance.active || instance.block !== block) {
      this.releaseOrbit(slot);
      const group = this.acquireGroup(slot);
      instance = this.spawnInstance(block, slot.index, group, 0, this.player.x(), this.player.y(), 1, 0, -1, slot.damageFactor(), 1, 0) ?? undefined;
      this.releaseGroup(group);
      slot.orbitInstance = instance?.index ?? -1;
      if (instance === undefined) {
        return;
      }
    }
    instance.damageFactor = slot.damageFactor();
    const speed = 1 + Math.min(COMBAT_RULES.attack.attackSpeedCap, Math.max(-0.9, this.player.stats.attackSpeed));
    instance.orbitAngle += ((2 * Math.PI) / block.period) * speed * dt;
    const count = block.count + Math.min(COMBAT_RULES.attack.amountTechnicalCap, Math.floor(this.player.stats.amount));
    const radius = block.orbitRadius * instance.sizeFactor;
    const objectRadius = block.objectRadius * instance.sizeFactor;
    const rehit = (block.rehitInterval ?? 0.5) / speed;
    for (let object = 0; object < count; object += 1) {
      const angle = instance.orbitAngle + (object * 2 * Math.PI) / count;
      const ox = this.player.x() + Math.cos(angle) * radius;
      const oy = this.player.y() + Math.sin(angle) * radius;
      const found = this.grid.queryCircle(ox, oy, objectRadius, this.strikeIds);
      for (let index = 0; index < found && instance.active; index += 1) {
        const id = this.strikeIds[index] ?? -1;
        this.hits.resolveHit(instance, id, Math.cos(angle), Math.sin(angle), false, rehit);
      }
    }
    this.updateOrbitDischarge(slot, instance, count, radius, angleOf(instance), dt);
  }

  private updateOrbitDischarge(slot: WeaponSlotState, instance: AttackInstance, count: number, radius: number, baseAngle: number, dt: number): void {
    const profile = slot.profile;
    if (profile === null) {
      return;
    }
    for (const entry of profile.traits) {
      if (entry.trait.kind !== 'orbit_discharge' || slot.level < entry.fromLevel) {
        continue;
      }
      slot.dischargeTimer += dt;
      if (slot.dischargeTimer < entry.trait.interval) {
        continue;
      }
      slot.dischargeTimer -= entry.trait.interval;
      for (let object = 0; object < count; object += 1) {
        const angle = baseAngle + (object * 2 * Math.PI) / count;
        this.spawnInstance(
          entry.trait.block, slot.index, instance.group, 0, this.player.x() + Math.cos(angle) * radius,
          this.player.y() + Math.sin(angle) * radius, Math.cos(angle), Math.sin(angle), -1, slot.damageFactor(), 1, 0,
        );
      }
    }
  }

  private releaseOrbit(slot: WeaponSlotState): void {
    const instance = this.instances[slot.orbitInstance];
    if (instance !== undefined && instance.active) {
      this.endInstance(instance);
    }
    slot.orbitInstance = -1;
  }

  // ----------------------------------------------------------- projectiles

  private launchProjectiles(instance: AttackInstance, block: EffectDef & { kind: 'projectile' }): void {
    const stats = this.player.stats;
    const count = Math.max(1, (block.count ?? 1) + instance.extraCount);
    const spread = block.spreadAngle ?? (instance.extraCount > 0 ? Math.max(10, this.profileOf(instance)?.amountSpread ?? 10) : 0);
    const range = block.range * (1 + 0.5 * Math.max(0, stats.projectileSpeed));
    const acquire = block.acquireRange ?? block.range + weaponRules.acquireRangeBonus;
    let firstTarget = instance.targetId;
    if (block.targeting === 'nearest' && (firstTarget < 0 || !this.targets.isAlive(firstTarget))) {
      firstTarget = this.nthNearest(instance.originX, instance.originY, acquire, 1, instance.targetId);
    }
    for (let index = 0; index < count; index += 1) {
      let dirX = instance.dirX;
      let dirY = instance.dirY;
      let target = firstTarget;
      if (instance.extras.distinctTargets === true && index > 0) {
        target = this.nthNearest(instance.originX, instance.originY, acquire, index + 1, -2);
        if (target < 0) {
          continue; // "+1 projectile at another target" (WEAPON 6.2): no second target, no projectile
        }
      }
      if (target >= 0 && (index === 0 || instance.extras.distinctTargets === true)) {
        const dx = this.targets.x(target) - instance.originX;
        const dy = this.targets.y(target) - instance.originY;
        const length = Math.hypot(dx, dy);
        if (length > 0) {
          dirX = dx / length;
          dirY = dy / length;
        }
      }
      if (count > 1 && !(instance.extras.distinctTargets === true && target >= 0)) {
        const angle = spread >= 360 ? (index * 360) / count : (index - (count - 1) / 2) * spread;
        ({ dx: dirX, dy: dirY } = rotate(dirX, dirY, angle));
      }
      this.spawnProjectile(instance, block, dirX, dirY, target, range);
    }
  }

  private spawnProjectile(instance: AttackInstance, block: EffectDef & { kind: 'projectile' }, dirX: number, dirY: number, target: number, range: number): void {
    const params = this.spawn;
    params.x = instance.originX;
    params.y = instance.originY;
    params.dirX = dirX;
    params.dirY = dirY;
    params.speed = block.speed * (1 + Math.max(0, this.player.stats.projectileSpeed));
    params.range = range;
    params.radius = block.radius * areaSizeFactor(this.player.stats.area, true);
    params.pierce = block.pierce ?? 0;
    params.homingRate = instance.extras.homingRate ?? (block.homing === true ? 180 : 0);
    params.targetId = target;
    params.blockedByObstacles = block.blockedByObstacles;
    params.owner = instance.index;
    if (instance.parentRegistry >= 0) {
      this.registry.retain(instance.parentRegistry);
      params.registry = instance.parentRegistry;
    } else {
      params.registry = this.registry.acquire();
    }
    params.visual = 0;
    if (this.playerProjectiles.spawn(params, this) >= 0) {
      instance.projectiles += 1;
    } else {
      this.registry.release(params.registry);
    }
  }

  /** Visual key of a projectile's block (renderer). */
  projectileVfxKey(slot: number): string | undefined {
    return this.instances[this.playerProjectiles.owner[slot] ?? -1]?.block?.vfxKey;
  }

  onEnemyContact(projectile: number, target: number): boolean {
    const instance = this.instances[this.playerProjectiles.owner[projectile] ?? -1];
    const block = instance?.block;
    if (instance === undefined || block?.kind !== 'projectile') {
      return true;
    }
    const pool = this.playerProjectiles;
    if (block.explodeOnHit === true) {
      return this.targets.isAlive(target);
    }
    const hit = this.hits.resolveHitWithRegistry(instance, target, pool.dirX[projectile] ?? 1, pool.dirY[projectile] ?? 0, pool.registry[projectile] ?? -1);
    if (!hit) {
      return false;
    }
    const pierce = pool.pierceLeft[projectile] ?? 0;
    if (pierce < 0) {
      return false;
    }
    if (pierce === 0) {
      return true;
    }
    pool.pierceLeft[projectile] = pierce - 1;
    return false;
  }

  onPlayerContact(): boolean {
    return false;
  }

  onEnd(projectile: number, reason: ProjectileEndReason): void {
    const pool = this.playerProjectiles;
    const instance = this.instances[pool.owner[projectile] ?? -1];
    const registry = pool.registry[projectile] ?? -1;
    if (instance !== undefined && instance.active) {
      if (reason === 'range' || reason === 'consumed' || reason === 'obstacle') {
        const previous = instance.registry;
        instance.registry = registry;
        this.spawnChildren(instance, 'on_expire', pool.x[projectile] ?? 0, pool.y[projectile] ?? 0, -1);
        instance.registry = previous;
      }
      instance.projectiles -= 1;
      if (instance.projectiles <= 0) {
        this.endInstance(instance);
      }
    }
    this.registry.release(registry);
  }

  targetPosition(target: number, out: Float64Array): boolean {
    if (!this.targets.isAlive(target)) {
      return false;
    }
    out[0] = this.targets.x(target);
    out[1] = this.targets.y(target);
    return true;
  }

  // ---------------------------------------------------------------- queries

  /** Movement factor of an enemy from slows (for the enemy AI). */
  speedMultiplier(target: number): number {
    return this.statuses.isIncapacitated(target) ? 0 : this.statuses.speedMultiplier(target);
  }

  /** `stun`/`freeze`: no movement, no attacks, no contact damage; also true while staggered. */
  isIncapacitated(target: number): boolean {
    return this.statuses.isIncapacitated(target) || this.hits.isStaggered(target);
  }

  isFeared(target: number): boolean {
    return this.statuses.isFeared(target);
  }

  /** Share by which the enemy's damage is reduced (`weaken`). */
  weakenAmount(target: number): number {
    return this.statuses.weakenAmount(target);
  }

  /** Clears all per-target state; call when an enemy slot is freed or reused. */
  releaseTarget(target: number): void {
    this.hits.releaseTarget(target);
  }

  /** Ends all instances and projectiles (run end). */
  clear(): void {
    this.playerProjectiles.clear(this);
    for (const instance of this.instances) {
      this.endInstance(instance);
    }
    for (const slot of this.slots) {
      this.unequipWeapon(slot.index);
    }
    this.imbue.clear();
    this.damageNumbers.clear();
  }

  /** Side of effects cast through `castEffect` (enemy effects use their own pipeline). */
  readonly side: EffectOwnerSide = 'player';
}

function rehitOf(block: EffectDef): number | null {
  if (block.kind === 'zone') {
    return block.tickInterval;
  }
  return null;
}

function rotate(x: number, y: number, degrees: number): { dx: number; dy: number } {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { dx: x * cos - y * sin, dy: x * sin + y * cos };
}

function angleOf(instance: AttackInstance): number {
  return instance.orbitAngle;
}
