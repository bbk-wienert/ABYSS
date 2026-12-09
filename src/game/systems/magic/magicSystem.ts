import { PATH_SCHOOLS, SCHOOL_DAMAGE_TYPES, SCHOOL_IDS, type DamageType, type PathId, type SchoolId, type StatusEffectId } from '@/shared/canon';
import type { AbilityDef, EffectDef } from '@/shared/content';
import type { Rng } from '@/shared/utils';
import {
  abilityCastProfiles,
  magicEffectBlocks,
  magicRules,
  type AbilityCastProfile,
  type ElementalType,
  type MisfireId,
  type ReactionDef,
} from '@/data/abilities';
import { damageTypeIndex, statusIndex, type HitEventData } from '../combat';
import { AbilitySlotState, FixedAbilityState } from './abilitySlot';
import { CastTargeting } from './castTargeting';
import { ChaosRoller } from './chaos';
import { ChaosVariantCache } from './chaosVariants';
import { elementOf, findReaction, reactionHitMultiplier, ReactionCooldowns, stacksOf } from './elementalReactions';
import { MagicPassiveState, SpellWeaveTracker } from './magicPassiveState';
import {
  CLASS_ABILITY_SLOT,
  MagicStats,
  MutableCastContext,
  ULTIMATE_SLOT,
  type ClassAbilityResult,
  type HostResourceId,
  type MagicCombatPort,
  type MagicEventSink,
  type MagicHostPort,
  type WaitReason,
} from './magicTypes';
import { ManaPool } from './manaPool';
import { OrbitDriver } from './orbitDriver';
import { PendingCastQueue, type PendingCast, type PendingCastHandler } from './pendingCasts';
import { ShadowStateTracker } from './shadowState';

/*
 * Magic system (MAGIC_SYSTEM.md 1–5, 9, 10, 12, 13; CLASS 1.3/1.4): mana and
 * the mana rule, ability slots with cooldowns and the FIFO wait queue, target
 * selection, casts through `combat.castEffect`, the class ability with input
 * buffer, the ultimate, school prices (chaos roll, shadow states), union imbue
 * and cooldown factor, elemental reactions and the magic passives.
 *
 * Pure logic: no Phaser, no own clock (only `update(dt)` with GameClock.dt,
 * so the global time factor applies, DECISIONS Q22), randomness only from the
 * injected rng. No allocation per frame.
 */

export interface MagicSystemOptions {
  readonly combat: MagicCombatPort;
  readonly host: MagicHostPort;
  readonly rng: Rng;
  /** Path of the class (canon 8.2): decides mana, union factor and imbue. */
  readonly path: PathId;
  /** Ability definitions (registry content). */
  readonly abilities: readonly AbilityDef[];
  readonly profiles?: Readonly<Record<string, AbilityCastProfile>>;
  readonly events?: MagicEventSink;
  /** Number of ability slots (canon 8.8: 3). */
  readonly abilitySlots?: number;
}

type CastSource = 'auto' | 'class_ability' | 'ultimate';

const SELF_KINDS: ReadonlySet<EffectDef['kind']> = new Set(['buff', 'barrier', 'heal', 'resource']);
const EPSILON = 1e-9;

export class MagicSystem implements PendingCastHandler {
  readonly combat: MagicCombatPort;
  readonly host: MagicHostPort;
  readonly path: PathId;
  readonly stats = new MagicStats();
  readonly mana = new ManaPool();
  readonly passives = new MagicPassiveState();
  readonly shadow = new ShadowStateTracker();
  readonly slots: readonly AbilitySlotState[];
  readonly classAbility = new FixedAbilityState();
  readonly ultimate = new FixedAbilityState();
  private readonly events: MagicEventSink;
  private readonly defs = new Map<string, AbilityDef>();
  private readonly profiles: Readonly<Record<string, AbilityCastProfile>>;
  private readonly chaos: ChaosRoller;
  private readonly chaosVariants = new ChaosVariantCache();
  private readonly targeting: CastTargeting;
  private readonly orbits: OrbitDriver;
  private readonly pending = new PendingCastQueue();
  private readonly reactionCooldowns: ReactionCooldowns;
  private readonly weave: SpellWeaveTracker;
  private readonly context = new MutableCastContext();
  private lead: ElementalType = magicRules.leadElement.start;
  private readySeq = 0;
  private stamp = 0;
  private shadowCheckLeft = 0;
  private enemyNear = false;
  private enemyContact = false;
  private ownsShadow = false;
  /** `accord`: seconds left, factor and hit budget of the echoes. */
  private echoLeft = 0;
  private echoFactor = 0;
  private echoBudget = 0;
  private echoDef: AbilityDef | null = null;
  private echoMaxPerSecond = 0;
  /** Misfire of the last cast (read by the caller for `drain`). */
  private lastMisfire: MisfireId | null = null;

  constructor(options: MagicSystemOptions) {
    this.combat = options.combat;
    this.host = options.host;
    this.path = options.path;
    this.events = options.events ?? {};
    this.profiles = options.profiles ?? abilityCastProfiles;
    for (const def of options.abilities) {
      this.defs.set(def.id, def);
    }
    this.chaos = new ChaosRoller(options.rng);
    this.targeting = new CastTargeting(options.combat, options.rng);
    this.orbits = new OrbitDriver(options.combat);
    const capacity = options.combat.targets.capacity;
    this.reactionCooldowns = new ReactionCooldowns(capacity);
    this.weave = new SpellWeaveTracker(capacity);
    this.slots = Array.from({ length: options.abilitySlots ?? 3 }, (_, index) => new AbilitySlotState(index));
  }

  // ------------------------------------------------------------ queries

  get leadElement(): ElementalType {
    return this.lead;
  }

  get activeOrbits(): number {
    return this.orbits.activeCount;
  }

  get pendingCasts(): number {
    return this.pending.size;
  }

  get classAbilityBuffered(): boolean {
    return this.classAbility.bufferLeft > 0;
  }

  /** Arcane spells, the Arcane class ability: mana per cast (MAGIC 1.3); everything else: 0. */
  manaCostOf(def: AbilityDef, level: number): number {
    if (this.path !== 'arcane' || def.activation === 'ultimate' || def.activation === 'class_passive') {
      return 0;
    }
    const cost = def.levels[level - 1]?.cost;
    return cost?.resource === 'mana' ? cost.amount : 0;
  }

  /** Effective cooldown of an automatic ability: union factor and `cooldown_reduction` (rule 6). */
  autoCooldown(def: AbilityDef, level: number): number {
    const base = def.levels[level - 1]?.cooldown ?? 1;
    const union = this.path === 'union' && def.category === 'spell' ? magicRules.union.autoCooldownMultiplier : 1;
    return base * union * (1 - this.cooldownReduction());
  }

  /** Class ability cooldown: final value of CLASS 1.3, never below the path minimum. */
  classCooldown(def: AbilityDef, level: number): number {
    const base = def.levels[level - 1]?.cooldown ?? 0;
    return Math.max(magicRules.classAbilityMinCooldown[this.path], base * (1 - this.cooldownReduction()));
  }

  private cooldownReduction(): number {
    return Math.min(magicRules.cooldownReductionCap, Math.max(0, this.stats.cooldownReduction));
  }

  // ---------------------------------------------------------- equipping

  /** Equips an automatic ability in a slot (level-up pick; an evolution keeps the slot). */
  equipAbility(slotIndex: number, abilityId: string, level = 1): void {
    const slot = this.slots[slotIndex];
    const def = this.defs.get(abilityId);
    const profile = this.profiles[abilityId];
    if (slot === undefined || def === undefined || profile === undefined || def.activation !== 'auto') {
      throw new RangeError(`Cannot equip ability "${abilityId}" in slot ${String(slotIndex)}`);
    }
    this.checkPath(def);
    const wasSame = slot.def?.id === def.id;
    slot.def = def;
    slot.profile = profile;
    slot.level = clampLevel(level, def);
    if (!wasSame) {
      // A new spell starts ready (it waits for mana or a target like any other).
      slot.cooldownLeft = 0;
      slot.ready = false;
      slot.waitReason = 'none';
    }
    this.refreshShadowOwnership();
  }

  unequipAbility(slotIndex: number): void {
    this.slots[slotIndex]?.clear();
    this.refreshShadowOwnership();
  }

  setClassAbility(abilityId: string, level = 1): void {
    this.setFixed(this.classAbility, abilityId, level, 'active');
  }

  setUltimate(abilityId: string, level = 1): void {
    this.setFixed(this.ultimate, abilityId, level, 'ultimate');
  }

  private setFixed(state: FixedAbilityState, abilityId: string, level: number, activation: 'active' | 'ultimate'): void {
    const def = this.defs.get(abilityId);
    const profile = this.profiles[abilityId];
    if (def === undefined || profile === undefined || def.activation !== activation) {
      throw new RangeError(`Unknown ${activation} ability "${abilityId}"`);
    }
    this.checkPath(def);
    state.def = def;
    state.profile = profile;
    state.level = clampLevel(level, def);
    this.refreshShadowOwnership();
  }

  /** Canon 8.2: Steel never casts spells; schools per path (union: no necromancy/corruption). */
  private checkPath(def: AbilityDef): void {
    if (def.category === 'spell' && !PATH_SCHOOLS[this.path].includes(def.school)) {
      throw new RangeError(`Path "${this.path}" cannot use the ${def.school} spell "${def.id}"`);
    }
  }

  private refreshShadowOwnership(): void {
    let owns = false;
    for (const def of [this.classAbility.def, this.ultimate.def]) {
      owns = owns || (def?.category === 'spell' && def.school === 'shadow_magic');
    }
    for (const slot of this.slots) {
      owns = owns || (slot.def?.category === 'spell' && slot.def.school === 'shadow_magic');
    }
    this.ownsShadow = owns;
  }

  // --------------------------------------------------------------- frame

  /** One frame of `dt` game seconds (GameClock.dt; 0 while paused). Call after `combat.update`. */
  update(dt: number): void {
    if (dt <= 0) {
      return;
    }
    if (this.path === 'arcane') {
      this.mana.update(dt, this.stats.resourceGain);
    }
    this.updateShadow(dt);
    this.pending.update(dt, this);
    this.orbits.update(dt, this.host.x(), this.host.y());
    this.updateEcho(dt);
    const speed = this.path === 'union' ? this.passives.cooldownSpeed(this.host.isAttuned()) : 1;
    for (const slot of this.slots) {
      if (!slot.isEquipped) {
        continue;
      }
      if (!slot.ready) {
        slot.cooldownLeft -= dt * speed;
        if (slot.cooldownLeft <= EPSILON) {
          slot.cooldownLeft = 0;
          slot.ready = true;
          this.readySeq += 1;
          slot.readySeq = this.readySeq;
          slot.recheckLeft = 0;
        }
      } else if (slot.recheckLeft > 0) {
        slot.recheckLeft -= dt;
      }
    }
    this.processReadySlots();
    this.updateClassAbility(dt, speed);
  }

  /**
   * Casts ready slots in the order they became ready (FIFO, rule 3). A spell
   * without target holds without cost and re-checks every 0.25 s (rule 4); a
   * spell without enough mana waits and keeps every later mana spell waiting
   * (rules 2, 3); its cooldown starts only after the cast.
   */
  private processReadySlots(): void {
    this.stamp += 1;
    let manaBlocked = false;
    const px = this.host.x();
    const py = this.host.y();
    for (;;) {
      let slot: AbilitySlotState | null = null;
      for (const candidate of this.slots) {
        if (candidate.ready && candidate.processedStamp !== this.stamp && (slot === null || candidate.readySeq < slot.readySeq)) {
          slot = candidate;
        }
      }
      if (slot === null) {
        return;
      }
      slot.processedStamp = this.stamp;
      const def = slot.def;
      const profile = slot.profile;
      if (def === null || profile === null || slot.recheckLeft > 0) {
        continue;
      }
      if (profile.requiresTarget && !this.targeting.hasTarget(px, py, profile.acquireRange)) {
        this.holdForTarget(slot);
        continue;
      }
      const cost = this.manaCostOf(def, slot.level);
      if (cost > 0 && (manaBlocked || !this.mana.canPay(cost))) {
        manaBlocked = true;
        this.setWait(slot, 'mana');
        continue;
      }
      if (!this.cast(def, profile, slot.level, 'auto', slot.index)) {
        this.holdForTarget(slot);
        continue;
      }
      const misfire = this.lastMisfire;
      if (cost > 0) {
        this.mana.pay(misfire === 'drain' ? cost * magicRules.chaos.drainManaMultiplier : cost);
      }
      const drainFactor = misfire === 'drain' && this.path !== 'arcane' ? magicRules.chaos.drainUnionCooldownMultiplier : 1;
      slot.cooldownLeft = this.autoCooldown(def, slot.level) * drainFactor;
      slot.ready = false;
      this.setWait(slot, 'none');
    }
  }

  private holdForTarget(slot: AbilitySlotState): void {
    slot.recheckLeft = magicRules.waiting.conditionRecheckInterval;
    this.setWait(slot, 'target');
  }

  private setWait(slot: AbilitySlotState, reason: WaitReason): void {
    if (slot.waitReason !== reason) {
      slot.waitReason = reason;
      this.events.onWaitChanged?.(slot.index, reason);
    }
  }

  // ------------------------------------------------------- class ability

  /**
   * Right click (MAGIC 1.3 rule 5): casts when ready and affordable; without
   * the resource the input is buffered for 0.4 s and then fails without cost
   * and without cooldown.
   */
  requestClassAbility(): ClassAbilityResult {
    const state = this.classAbility;
    if (state.def === null || state.profile === null) {
      return 'unavailable';
    }
    if (state.cooldownLeft > 0) {
      return 'cooldown';
    }
    if (state.bufferLeft > 0) {
      return 'buffered';
    }
    if (this.tryClassAbility()) {
      return 'cast';
    }
    state.bufferLeft = magicRules.waiting.classAbilityInputBuffer;
    return 'buffered';
  }

  private updateClassAbility(dt: number, speed: number): void {
    const state = this.classAbility;
    if (state.cooldownLeft > 0) {
      state.cooldownLeft = Math.max(0, state.cooldownLeft - dt * speed);
    }
    if (state.bufferLeft <= 0) {
      return;
    }
    if (this.tryClassAbility()) {
      state.bufferLeft = 0;
      return;
    }
    state.bufferLeft -= dt;
    if (state.bufferLeft <= EPSILON) {
      state.bufferLeft = 0;
      this.events.onClassAbilityFailed?.('resource');
    }
  }

  private tryClassAbility(): boolean {
    const state = this.classAbility;
    const def = state.def;
    const profile = state.profile;
    const cost = state.levelData()?.cost;
    if (def === null || profile === null) {
      return false;
    }
    const free = profile.freeDuringAttunement === true && this.host.isAttuned();
    const amount = free || cost === undefined ? 0 : cost.amount;
    const resource = cost?.resource;
    if (amount > 0 && !this.canAfford(resource, amount)) {
      return false;
    }
    if (!this.cast(def, profile, state.level, 'class_ability', CLASS_ABILITY_SLOT)) {
      return false;
    }
    if (amount > 0) {
      this.pay(resource, amount);
    }
    state.cooldownLeft = this.classCooldown(def, state.level);
    return true;
  }

  private canAfford(resource: string | undefined, amount: number): boolean {
    if (resource === 'mana') {
      return this.path === 'arcane' && this.mana.canPay(amount);
    }
    return isHostResource(resource) && this.host.resource(resource) + EPSILON >= amount;
  }

  private pay(resource: string | undefined, amount: number): void {
    if (resource === 'mana') {
      this.mana.pay(amount);
    } else if (isHostResource(resource)) {
      this.host.spendResource(resource, amount);
    }
  }

  // ------------------------------------------------------------- ultimate

  /** Key Q (MAGIC 1.6): at full spark; never costs mana, never misfires. */
  requestUltimate(): boolean {
    const state = this.ultimate;
    const def = state.def;
    const profile = state.profile;
    if (def === null || profile === null) {
      return false;
    }
    const cost = state.levelData()?.cost;
    const amount = cost?.resource === 'spark' ? cost.amount : 0;
    if (this.host.resource('spark') + EPSILON < amount) {
      return false;
    }
    if (!this.cast(def, profile, state.level, 'ultimate', ULTIMATE_SLOT)) {
      return false;
    }
    if (amount > 0) {
      this.host.spendResource('spark', amount);
    }
    return true;
  }

  // ----------------------------------------------------------------- cast

  /** One cast of `def`. Returns false when a required target is missing (nothing happened). */
  private cast(def: AbilityDef, profile: AbilityCastProfile, level: number, source: CastSource, slotIndex: number): boolean {
    this.lastMisfire = null;
    const levelData = def.levels[level - 1];
    if (levelData === undefined) {
      return false;
    }
    const host = this.host;
    const px = host.x();
    const py = host.y();
    if (profile.requiresTarget && !this.targeting.hasTarget(px, py, profile.acquireRange)) {
      return false;
    }
    const isUltimate = source === 'ultimate';
    const school: SchoolId | null = def.category === 'spell' ? def.school : null;
    // `mana_overflow` (MAGIC 13): read before the cost is paid.
    let factor = this.path === 'arcane' && school !== null ? 1 + this.passives.manaOverflowBonus(this.mana.current) : 1;
    if (profile.perPlayerLevel !== undefined && levelData.damage > 0) {
      factor *= (levelData.damage + profile.perPlayerLevel * host.playerLevel()) / levelData.damage;
    }
    let scatter = false;
    if (school === 'chaos_magic') {
      factor *= this.chaos.rollDamage(isUltimate);
      if (!isUltimate) {
        factor *= this.chaos.takeSurge();
      }
      const misfire = this.chaos.rollMisfire(isUltimate);
      factor *= this.applyMisfire(misfire, def);
      scatter = misfire === 'scatter';
      this.lastMisfire = misfire;
    }
    let blocks = levelData.effects;
    if (school === 'shadow_magic') {
      factor *= this.shadow.damageFactor;
      const veiled = profile.shadow?.concealedEffectsByLevel[level - 1];
      if (this.shadow.state === 'concealed' && veiled !== null && veiled !== undefined) {
        blocks = veiled;
      }
    }
    if (profile.advancesLeadElement === true) {
      this.advanceLeadElement();
    }
    this.prepareChaosRoll(profile, level);
    const fields = this.castCount(profile, level);
    for (let index = 0; index < fields; index += 1) {
      if (!this.resolveOrigin(def, profile, index, scatter, px, py)) {
        if (index === 0 && profile.requiresTarget) {
          return false;
        }
        break;
      }
      for (const block of blocks) {
        if (profile.selectByLeadElement === true && block.damage?.components[0]?.type !== this.lead) {
          continue;
        }
        this.fireBlock(block, profile, level, factor);
      }
    }
    this.afterCast(def, profile, level, blocks, factor);
    this.events.onCast?.(def.id, slotIndex);
    return true;
  }

  private castCount(profile: AbilityCastProfile, level: number): number {
    if (profile.origin === 'cursor') {
      return profile.secondFieldFromLevel !== undefined && level >= profile.secondFieldFromLevel ? 2 : 1;
    }
    const counts = profile.castCountByLevel;
    return counts === undefined ? 1 : Math.max(1, counts[Math.min(level, counts.length) - 1] ?? 1);
  }

  /** Writes origin, direction and target of field `index` into the cast context. */
  private resolveOrigin(def: AbilityDef, profile: AbilityCastProfile, index: number, scatter: boolean, px: number, py: number): boolean {
    const host = this.host;
    const targets = this.combat.targets;
    const range = profile.acquireRange;
    const ctx = this.context;
    let dirX = host.facingX();
    let dirY = host.facingY();
    if (profile.origin === 'cursor') {
      let x: number;
      let y: number;
      if (index === 0) {
        const max = profile.cursorMaxRange ?? Number.POSITIVE_INFINITY;
        const dx = host.cursorX() - px;
        const dy = host.cursorY() - py;
        const length = Math.hypot(dx, dy);
        const scale = length > max ? max / length : 1;
        x = px + dx * scale;
        y = py + dy * scale;
      } else {
        // Second field (ultimate level 3): nearest elite, else the densest group.
        let target = this.targeting.nearestElite(px, py, range);
        if (target < 0 && profile.densest !== undefined && this.targeting.densest(px, py, range, profile.densest.samples, profile.densest.radius) > 0) {
          target = this.targeting.densestAt(0);
        }
        if (target < 0) {
          return false;
        }
        x = targets.x(target);
        y = targets.y(target);
      }
      ctx.set(x, y, dirX, dirY, -1, 1);
      return true;
    }
    if (def.targeting === 'cursor') {
      const length = Math.hypot(host.cursorX() - px, host.cursorY() - py);
      if (length > 0) {
        dirX = (host.cursorX() - px) / length;
        dirY = (host.cursorY() - py) / length;
      }
    }
    let target = -1;
    const needsTarget = profile.origin === 'target' || def.targeting === 'nearest' || def.targeting === 'densest' || def.targeting === 'random';
    if (needsTarget) {
      target = this.pickTarget(def, profile, index, scatter, px, py);
      if (target < 0) {
        return false;
      }
      const dx = targets.x(target) - px;
      const dy = targets.y(target) - py;
      const length = Math.hypot(dx, dy);
      if (length > 0) {
        dirX = dx / length;
        dirY = dy / length;
      }
    } else if (index > 0) {
      return false;
    }
    if (profile.origin === 'target' && target >= 0) {
      ctx.set(targets.x(target), targets.y(target), dirX, dirY, target, 1);
    } else {
      ctx.set(px, py, dirX, dirY, target, 1);
    }
    return true;
  }

  private pickTarget(def: AbilityDef, profile: AbilityCastProfile, index: number, scatter: boolean, px: number, py: number): number {
    const range = profile.acquireRange;
    if (scatter || def.targeting === 'random') {
      return this.targeting.random(px, py, range);
    }
    if (def.targeting === 'densest' && profile.densest !== undefined) {
      if (index === 0) {
        this.targeting.densest(px, py, range, profile.densest.samples, profile.densest.radius);
      }
      return this.targeting.densestAt(index);
    }
    return this.targeting.nearest(px, py, range, index + 1);
  }

  private chaosJumps = 0;
  private chaosSplits = 0;
  private chaosStatus: StatusEffectId | null = null;

  /** Rolls bounces, splits and the random status once per cast (MAGIC 9.2, 9.3.1). */
  private prepareChaosRoll(profile: AbilityCastProfile, level: number): void {
    const rules = profile.chaos;
    this.chaosJumps = 0;
    this.chaosSplits = 0;
    this.chaosStatus = null;
    if (rules === undefined) {
      return;
    }
    const range = rules.jumpsByLevel[Math.min(level, rules.jumpsByLevel.length) - 1] ?? [0, 0];
    this.chaosJumps = this.chaos.rollInt(range[0], range[1]);
    const split = rules.splitChanceByLevel[level - 1] ?? 0;
    for (let jump = 0; jump < this.chaosJumps; jump += 1) {
      if (this.chaos.rollChance(split)) {
        this.chaosSplits += 1;
      }
    }
    this.chaosStatus = this.chaos.rollStatus();
  }

  private fireBlock(block: EffectDef, profile: AbilityCastProfile, level: number, factor: number): void {
    const ctx = this.context;
    ctx.damageFactor = factor;
    if (SELF_KINDS.has(block.kind)) {
      this.host.applySelfEffect(block, factor);
      return;
    }
    let cast = block;
    const chaos = profile.chaos;
    if (chaos !== undefined && block.kind === 'projectile') {
      cast = this.chaosVariants.variant(block, this.chaosJumps, this.chaosSplits, chaos.jumpRange, this.chaosStatus, chaos.statusChance);
    }
    const instance = this.combat.castEffect(cast, ctx);
    if (instance !== null && block.kind === 'orbit' && profile.orbit !== undefined) {
      const rules = profile.orbit;
      const lifetime = rules.durationByLevel[Math.min(level, rules.durationByLevel.length) - 1] ?? 1;
      const discharge = rules.discharge !== undefined && level >= rules.discharge.fromLevel ? rules.discharge : null;
      this.orbits.start(instance, block, lifetime, discharge, factor);
    }
  }

  /** Union imbue, returning waves, attunement and `accord` echoes. */
  private afterCast(def: AbilityDef, profile: AbilityCastProfile, level: number, blocks: readonly EffectDef[], factor: number): void {
    const host = this.host;
    const px = host.x();
    const py = host.y();
    if (this.path === 'union' && def.category === 'spell' && profile.imbue !== undefined) {
      this.combat.castEffect(profile.imbue, this.context.set(px, py, 1, 0, -1, 1));
    }
    if (profile.returnFromLevel !== undefined && level >= profile.returnFromLevel) {
      this.queueReturns(blocks, factor);
    }
    const attunement = profile.attunementByLevel;
    if (attunement !== undefined) {
      const duration = attunement[Math.min(level, attunement.length) - 1] ?? 0;
      host.startAttunement(duration);
      const echo = profile.weaponHitEcho;
      if (echo !== undefined) {
        this.echoDef = this.defs.get(echo.abilityId) ?? null;
        this.echoLeft = duration + this.passives.attunementBonusSeconds;
        this.echoFactor = echo.factorByLevel[Math.min(level, echo.factorByLevel.length) - 1] ?? 0;
        this.echoMaxPerSecond = echo.maxPerSecond;
        this.echoBudget = echo.maxPerSecond;
      }
    }
  }

  /** `sickle_wave` III: every wave flies back from its end point. */
  private queueReturns(blocks: readonly EffectDef[], factor: number): void {
    const ctx = this.context;
    for (const block of blocks) {
      if (block.kind !== 'projectile') {
        continue;
      }
      const endX = ctx.originX + ctx.dirX * block.range;
      const endY = ctx.originY + ctx.dirY * block.range;
      const speed = block.speed * (1 + Math.max(0, this.combat.player.stats.projectileSpeed));
      this.pending.push(block, block.range / speed, endX, endY, -ctx.dirX, -ctx.dirY, -1, factor);
    }
  }

  private applyMisfire(misfire: MisfireId | null, def: AbilityDef): number {
    if (misfire === null) {
      return 1;
    }
    const rules = magicRules.chaos;
    this.events.onMisfire?.(def.id, misfire);
    switch (misfire) {
      case 'backlash':
        this.host.applyPlayerStatus('curse', rules.backlashCurseDuration);
        return rules.backlashFactor;
      case 'pent_surge':
        this.chaos.storeSurge(rules.pentSurgeNextFactor);
        return rules.pentSurgeNowFactor;
      case 'scatter':
      case 'drain':
        return 1;
    }
  }

  private advanceLeadElement(): void {
    const cycle = magicRules.leadElement.cycle;
    const index = cycle.indexOf(this.lead);
    this.lead = cycle[(index + 1) % cycle.length] ?? this.lead;
    this.events.onLeadElementChanged?.(this.lead);
  }

  firePending(cast: PendingCast): void {
    if (cast.block === null) {
      return;
    }
    if (cast.targetId >= 0 && !this.combat.targets.isAlive(cast.targetId)) {
      return;
    }
    this.combat.castEffect(cast.block, this.context.set(cast.originX, cast.originY, cast.dirX, cast.dirY, cast.targetId, cast.damageFactor));
  }

  // ------------------------------------------------------------ hit events

  /**
   * Combat hit event (wire `CombatEventSink.onHit`). Mana from magic weapon
   * hits, `accord` echoes, `spell_weave` and elemental reactions. Runs inside
   * the combat pipeline, so every cast is queued and fired in `update`.
   */
  onHit(event: HitEventData): void {
    const isWeaponHit = event.weaponSlot >= 0 && !event.isTick;
    if (isWeaponHit && this.path === 'arcane' && event.hitClass === 'magical') {
      this.mana.onMagicWeaponHit(this.stats.resourceGain);
    }
    if (isWeaponHit) {
      this.echoWeaponHit(event);
    }
    const target = event.target;
    if (event.isTick || event.hitClass === 'none' || event.killed || target < 0 || !this.combat.targets.isAlive(target)) {
      return;
    }
    const now = this.combat.now;
    if (event.weaponSlot < 0 && event.hitClass === 'magical' && this.passives.stageCount('spell_weave') > 0) {
      const school = schoolIndexOf(event.primaryType);
      if (school >= 0) {
        if (this.weave.isWoven(target, now)) {
          this.queueBonusHit(target, event.primaryType, event.amount * this.passives.spellWeaveBonus);
        }
        const rules = this.passives.rules.spell_weave;
        this.weave.onSpellHit(target, school, now, rules.window, rules.duration);
      }
    }
    const element = elementOf(event.primaryType);
    if (element === null || !this.reactionCooldowns.canReact(target, now)) {
      return;
    }
    const reaction = findReaction(element, this.combat.statuses, target);
    if (reaction !== null) {
      this.applyReaction(reaction, element, event, now);
    }
  }

  private applyReaction(reaction: ReactionDef, element: ElementalType, event: HitEventData, now: number): void {
    const target = event.target;
    const statuses = this.combat.statuses;
    const frozen = stacksOf(statuses, target, 'freeze') > 0;
    for (const status of reaction.consumes) {
      statuses.clearStatus(target, statusIndex(status));
    }
    this.reactionCooldowns.mark(target, now);
    const bonus = this.passives.reactionBonus + Math.max(0, this.stats.reactionBonus);
    const relief = this.passives.quenchRelief(1 - reaction.hitMultiplier);
    const multiplier = reactionHitMultiplier(reaction, frozen, bonus, relief);
    const x = event.x;
    const y = event.y;
    if (reaction.explosion !== undefined) {
      const amount = reaction.explosion.share * event.amount * (1 + bonus);
      this.pending.push(magicEffectBlocks.overloadExplosion[element], 0, x, y, 1, 0, -1, amount / this.offenseFactor(element));
    }
    if (reaction.spread !== undefined) {
      this.pending.push(magicEffectBlocks.shatterSpread, 0, x, y, 1, 0, -1, 1);
    }
    if (multiplier > 1) {
      this.queueBonusHit(target, event.primaryType, event.amount * (multiplier - 1));
    }
    this.events.onReaction?.(reaction.id, target, x, y, multiplier);
  }

  /**
   * Extra damage for multipliers on a hit that is already resolved (shatter,
   * spell_weave) until combat offers a pre-damage hook (wish). The amount is
   * divided by the offense groups so the player's bonuses do not count twice.
   */
  private queueBonusHit(target: number, type: DamageType, amount: number): void {
    const block = magicEffectBlocks.bonusHit[type];
    if (block === undefined || amount <= 0) {
      return;
    }
    const targets = this.combat.targets;
    this.pending.push(block, 0, targets.x(target), targets.y(target), 1, 0, target, amount / this.offenseFactor(type));
  }

  private offenseFactor(type: DamageType): number {
    const stats = this.combat.player.stats;
    const power = stats.power + (stats.powerByType[damageTypeIndex(type)] ?? 0);
    return Math.max(0.1, (1 + power) * (1 + stats.conditional) * (1 + stats.corruption));
  }

  private echoWeaponHit(event: HitEventData): void {
    const def = this.echoDef;
    if (this.echoLeft <= 0 || def === null || this.echoBudget < 1 - EPSILON) {
      return;
    }
    const levelData = def.levels[this.classAbility.def?.id === def.id ? this.classAbility.level - 1 : 0];
    const profile = this.profiles[def.id];
    if (levelData === undefined || profile === undefined) {
      return;
    }
    this.echoBudget -= 1;
    const px = this.host.x();
    const py = this.host.y();
    const length = Math.hypot(event.x - px, event.y - py);
    const dirX = length > 0 ? (event.x - px) / length : this.host.facingX();
    const dirY = length > 0 ? (event.y - py) / length : this.host.facingY();
    let factor = this.echoFactor;
    if (profile.perPlayerLevel !== undefined && levelData.damage > 0) {
      factor *= (levelData.damage + profile.perPlayerLevel * this.host.playerLevel()) / levelData.damage;
    }
    for (const block of levelData.effects) {
      this.pending.push(block, 0, px, py, dirX, dirY, -1, factor);
    }
  }

  private updateEcho(dt: number): void {
    if (this.echoLeft <= 0) {
      return;
    }
    this.echoLeft = Math.max(0, this.echoLeft - dt);
    this.echoBudget = Math.min(this.echoMaxPerSecond, this.echoBudget + this.echoMaxPerSecond * dt);
  }

  // --------------------------------------------------------- player events

  /** The player took a hit (wire `PlayerDefenseEvents`). */
  onPlayerHit(): void {
    this.shadow.onPlayerHit();
    if (this.ownsShadow) {
      this.events.onShadowStateChanged?.(this.shadow.state);
    }
  }

  onDash(): void {
    this.shadow.onDash();
    if (this.ownsShadow) {
      this.events.onShadowStateChanged?.(this.shadow.state);
    }
  }

  private updateShadow(dt: number): void {
    if (!this.ownsShadow) {
      return;
    }
    const rules = this.shadow.rules;
    this.shadowCheckLeft -= dt;
    if (this.shadowCheckLeft <= EPSILON) {
      this.shadowCheckLeft += rules.checkInterval;
      if (this.shadowCheckLeft <= 0) {
        this.shadowCheckLeft = rules.checkInterval;
      }
      const px = this.host.x();
      const py = this.host.y();
      this.enemyNear = this.targeting.hasTarget(px, py, rules.concealRadius);
      this.enemyContact = this.enemyNear && this.targeting.hasTarget(px, py, rules.contactRadius);
    }
    if (this.shadow.update(dt, this.enemyNear, this.enemyContact)) {
      this.events.onShadowStateChanged?.(this.shadow.state);
    }
  }

  // ------------------------------------------------------------ lifecycle

  /** Clears per-target state (call together with `combat.releaseTarget`). */
  releaseTarget(target: number): void {
    this.reactionCooldowns.release(target);
    this.weave.release(target);
  }

  /** Run end: stops orbits and pending casts, resets resources and passives. */
  clear(): void {
    this.orbits.clear();
    this.pending.clear();
    for (const slot of this.slots) {
      slot.clear();
    }
    this.classAbility.cooldownLeft = 0;
    this.classAbility.bufferLeft = 0;
    this.mana.reset();
    this.passives.reset();
    this.shadow.reset();
    this.chaos.reset();
    this.reactionCooldowns.clear();
    this.weave.clear();
    this.lead = magicRules.leadElement.start;
    this.echoLeft = 0;
    this.refreshShadowOwnership();
  }
}

function clampLevel(level: number, def: AbilityDef): number {
  return Math.max(1, Math.min(def.levels.length, Math.floor(level)));
}

function isHostResource(resource: string | undefined): resource is HostResourceId {
  return resource === 'resolve' || resource === 'resonance' || resource === 'spark';
}

/** School of a spell hit by its damage type (spell hits carry no school; MVP: one school per type). */
function schoolIndexOf(type: DamageType): number {
  for (let index = 0; index < SCHOOL_IDS.length; index += 1) {
    const school = SCHOOL_IDS[index];
    if (school !== undefined && SCHOOL_DAMAGE_TYPES[school].includes(type)) {
      return index;
    }
  }
  return -1;
}

