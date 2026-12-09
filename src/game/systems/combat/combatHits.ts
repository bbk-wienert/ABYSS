import type { EnemyRoleId, StatusEffectId } from '@/shared/canon';
import { CANON_FLAG_DEFAULTS, STATUS_EFFECT_IDS } from '@/shared/canon';
import type { EffectDef, EffectDefOf } from '@/shared/content';
import type { WeaponCombatProfile } from '@/data/weapons';
import type { AttackInstance } from './attackInstance';
import { categoryOfRole, COMBAT_RULES, DAMAGE_TYPE_COUNT, damageTypeAt, damageTypeIndex, type TargetCategory } from './combatRules';
import type { CombatSystem } from './combatSystem';
import { DotEventData, HitEventData, KillEventData, type CombatEventSink } from './combatTypes';
import { computeHitDamage, critChance, critMultiplier, DamageResult, dotPotency, dotTickValue, HitInput, rollCrit } from './damageFormula';
import { HitStopGate } from './feedback';
import { KnockbackBudget } from './forces';
import { StaggerMeter, staggerPointsOfHit } from './stagger';
import type { StatusHost } from './statusRuntime';
import { statusIndex } from './statusTable';

/*
 * The hit pipeline of COMBAT_SYSTEM.md 3 (steps 2–13 for hits on enemies),
 * DoT ticks (StatusHost), stagger meters, knockback budget and kills.
 * Step 1 (contact) is done by CombatSystem and the projectile pool; steps 5
 * and 6a (player as target) live in PlayerDefense.
 */

const BLEED = statusIndex('bleed');
const STUN = statusIndex('stun');
const LIGHTNING = damageTypeIndex('lightning');
const BLOOD = damageTypeIndex('blood');
const CHAOS = damageTypeIndex('chaos');

export class CombatHits implements StatusHost {
  private readonly system: CombatSystem;
  private readonly events: CombatEventSink;
  private readonly applyStatuses: boolean;
  private readonly input = new HitInput();
  private readonly result = new DamageResult();
  private readonly hitEvent = new HitEventData();
  private readonly dotEvent = new DotEventData();
  private readonly killEvent = new KillEventData();
  private readonly knockback: KnockbackBudget;
  private readonly meters: (StaggerMeter | null)[];
  private readonly meterChecked: Uint8Array;
  private readonly meterTargets: number[] = [];
  private readonly lastRupture: Float64Array;
  /** Game time of the last player hit per target (kill credit of `hits_enemies` effects). */
  private readonly lastPlayerHit: Float64Array;
  private readonly hitStop = new HitStopGate();
  private triggersThisFrame = 0;
  private readonly impulse = (target: number, vx: number, vy: number, duration: number): void => {
    this.system.targets.applyImpulse(target, vx, vy, duration);
  };

  constructor(system: CombatSystem, events: CombatEventSink, applyStatuses: boolean) {
    this.system = system;
    this.events = events;
    this.applyStatuses = applyStatuses;
    const capacity = system.targets.capacity;
    this.knockback = new KnockbackBudget(capacity);
    this.meters = new Array<StaggerMeter | null>(capacity).fill(null);
    this.meterChecked = new Uint8Array(capacity);
    this.lastRupture = new Float64Array(capacity).fill(Number.NEGATIVE_INFINITY);
    this.lastPlayerHit = new Float64Array(capacity).fill(Number.NEGATIVE_INFINITY);
  }

  beginFrame(): void {
    this.triggersThisFrame = 0;
  }

  endFrame(dt: number): void {
    this.knockback.flush(this.system.now, this.impulse);
    const targets = this.system.targets;
    for (const target of this.meterTargets) {
      const meter = this.meters[target];
      if (meter === null || meter === undefined || !targets.isAlive(target)) {
        continue;
      }
      if (meter.update(dt, targets.canBeStaggered(target))) {
        this.events.onBossStaggered?.(target, meter.staggerTimeLeft);
      }
    }
  }

  /** Trigger depth and per-frame budget (COMBAT 9). Reserves one trigger when allowed. */
  reserveTrigger(depth: number): boolean {
    if (depth >= COMBAT_RULES.triggers.maxDepth || this.triggersThisFrame >= COMBAT_RULES.triggers.maxPerFrame) {
      return false;
    }
    this.triggersThisFrame += 1;
    return true;
  }

  staggerMeter(target: number): StaggerMeter | null {
    if (target < 0 || target >= this.meters.length) {
      return null;
    }
    if (this.meterChecked[target] === 0) {
      this.meterChecked[target] = 1;
      const profile = this.system.targets.staggerProfile(target);
      if (profile !== null) {
        this.meters[target] = new StaggerMeter(profile);
        this.meterTargets.push(target);
      }
    }
    return this.meters[target] ?? null;
  }

  isStaggered(target: number): boolean {
    return this.meters[target]?.isStaggered === true;
  }

  releaseTarget(target: number): void {
    if (target < 0 || target >= this.meters.length) {
      return;
    }
    this.system.statuses.clearTarget(target);
    this.knockback.reset(target);
    this.lastRupture[target] = Number.NEGATIVE_INFINITY;
    this.lastPlayerHit[target] = Number.NEGATIVE_INFINITY;
    if (this.meters[target] !== null) {
      this.meters[target] = null;
      const index = this.meterTargets.indexOf(target);
      if (index >= 0) {
        this.meterTargets.splice(index, 1);
      }
    }
    this.meterChecked[target] = 0;
  }

  /** Hit with the instance's own registry. */
  resolveHit(instance: AttackInstance, target: number, dirX: number, dirY: number, isTick: boolean, rehit: number | null): boolean {
    return this.resolve(instance, target, dirX, dirY, instance.registry, isTick, rehit);
  }

  /** Hit of a projectile with its own registry. */
  resolveHitWithRegistry(instance: AttackInstance, target: number, dirX: number, dirY: number, registry: number): boolean {
    return this.resolve(instance, target, dirX, dirY, registry, false, null);
  }

  private resolve(
    instance: AttackInstance,
    target: number,
    dirX: number,
    dirY: number,
    registry: number,
    isTick: boolean,
    rehit: number | null,
  ): boolean {
    const system = this.system;
    const targets = system.targets;
    const block = instance.block;
    // Step 2 – validity; step 3 – hit registry.
    if (block === null || !targets.isAlive(target)) {
      return false;
    }
    if (registry >= 0 && !system.registry.tryHit(registry, target, system.now, rehit)) {
      return false;
    }
    const role = targets.role(target);
    const category = categoryOfRole(role);
    const group = system.groupOf(instance);
    const profile = system.profileOf(instance);
    let imbued = false;
    if (group !== undefined && group.category !== null && instance.weaponSlot >= 0) {
      if (group.imbue === 'undecided') {
        group.imbue = system.imbue.consumeForAttack(group.category) ? 'imbued' : 'plain';
      }
      imbued = group.imbue === 'imbued';
    }
    const element = group?.element ?? null;
    const base = (block.damage?.base ?? 0) * instance.damageFactor * (block.instanceFactor ?? 1) * instance.instanceFactor;
    // Step 6 – damage.
    let damage = 0;
    let isCrit = false;
    const input = this.input;
    input.reset();
    if (base > 0 && block.damage !== undefined) {
      isCrit = this.prepareInput(instance, block, target, category, base, element, imbued, profile);
      damage = computeHitDamage(input, this.result);
    } else {
      this.fillShares(block, element, imbued);
    }
    const healthBefore = targets.health(target);
    const remaining = damage > 0 ? targets.applyDamage(target, damage) : healthBefore;
    this.lastPlayerHit[target] = system.now;
    const killed = remaining <= 0;
    const stats = system.player.stats;
    if (damage > 0 && stats.lifeSteal > 0) {
      system.player.heal(stats.lifeSteal * Math.min(damage, Math.max(0, healthBefore)));
    }
    // Step 7 – stagger points (7.6).
    if (category === 'boss' && !killed) {
      const points = staggerPointsOfHit(block.staggerPower ?? 120, this.stunChance(instance, block));
      if (points > 0) {
        this.staggerMeter(target)?.addPoints(points);
      }
    }
    if (!killed && profile !== null) {
      this.rupture(instance, profile, target, category);
    }
    // Step 8 – statuses; step 9 – knockback.
    if (!killed && this.applyStatuses) {
      this.applyBlockStatuses(instance, block, target, category, base > 0 ? base : instance.statusBase, element, imbued, profile);
    }
    if (!killed && (block.knockback ?? 0) > 0) {
      this.knockback.push(target, (block.knockback ?? 0) * instance.knockbackMul, targets.knockbackResist(target), dirX, dirY);
    }
    // Step 12 – events and feedback.
    this.emitHit(instance, block, target, damage, isCrit, isTick, killed);
    // Step 10 – triggers.
    const x = targets.x(target);
    const y = targets.y(target);
    if (instance.extras.onHitChildren !== 'first_target' || !instance.firstTargetHit) {
      system.spawnChildren(instance, 'on_hit', x, y, target);
    }
    instance.firstTargetHit = true;
    if (isCrit && group !== undefined && !group.critChildFired && block.children.some((child) => child.trigger === 'on_crit')) {
      group.critChildFired = true;
      system.spawnChildren(instance, 'on_crit', system.player.x(), system.player.y(), target);
    }
    // Step 13 – death.
    if (killed) {
      this.handleKill(target, role, instance, null, x, y);
    }
    return true;
  }

  private fillShares(block: EffectDef, element: string | null, imbued: boolean): void {
    const shares = this.input.shares;
    for (const component of block.damage?.components ?? []) {
      const type = element !== null && isElemental(component.type) ? (element as typeof component.type) : component.type;
      const index = damageTypeIndex(type);
      shares[index] = (shares[index] ?? 0) + component.share;
    }
    if (imbued) {
      const index = damageTypeIndex(this.system.imbue.componentType);
      shares[index] = (shares[index] ?? 0) + this.system.imbue.componentShare;
    }
  }

  private prepareInput(
    instance: AttackInstance,
    block: EffectDef,
    target: number,
    category: TargetCategory,
    base: number,
    element: string | null,
    imbued: boolean,
    profile: WeaponCombatProfile | null,
  ): boolean {
    const system = this.system;
    const stats = system.player.stats;
    const statuses = system.statuses;
    const input = this.input;
    input.baseDamage = base;
    this.fillShares(block, element, imbued);
    input.power = stats.power;
    input.powerByType.set(stats.powerByType);
    input.conditional = stats.conditional + this.traitConditional(instance, profile, target);
    input.corruption = stats.corruption;
    const chance = critChance(stats.critChance, profile?.critChanceBonus ?? 0, statuses.critBonusAgainst(target));
    const isCrit = rollCrit(chance, system.rng.next());
    input.critMultiplier = isCrit ? critMultiplier(stats.critDamage, profile?.critDamageBonus ?? 0) : 1;
    input.vulnerability = statuses.vulnerabilityAll(target) + (this.meters[target]?.vulnerability ?? 0);
    input.vulnerabilityByType[LIGHTNING] = statuses.vulnerabilityForType(target, LIGHTNING, LIGHTNING);
    input.armor = system.targets.armor(target);
    input.armorBreakStacks = statuses.armorBreakStacks(target);
    input.category = category;
    for (let index = 0; index < DAMAGE_TYPE_COUNT; index += 1) {
      if ((input.shares[index] ?? 0) > 0) {
        input.resistances[index] = system.targets.resistance(target, damageTypeAt(index));
      }
    }
    return isCrit;
  }

  private traitConditional(instance: AttackInstance, profile: WeaponCombatProfile | null, target: number): number {
    if (profile === null) {
      return 0;
    }
    const level = this.system.slots[instance.weaponSlot]?.level ?? 1;
    let bonus = 0;
    for (const entry of profile.traits) {
      const trait = entry.trait;
      if (trait.kind === 'conditional_vs_status' && level >= entry.fromLevel && this.system.statuses.stackCount(target, statusIndex(trait.statusId)) > 0) {
        bonus += trait.bonus;
      }
    }
    return bonus;
  }

  private stunChance(instance: AttackInstance, block: EffectDef): number {
    let chance = 0;
    for (const status of block.statuses) {
      if (status.id === 'stun') {
        chance += status.chance;
      }
    }
    const random = instance.extras.randomStatus;
    if (random !== undefined) {
      let total = 0;
      let stun = 0;
      for (const entry of random.list) {
        total += entry.weight;
        stun += entry.id === 'stun' ? entry.weight : 0;
      }
      chance += total > 0 ? (random.chance * stun) / total : 0;
    }
    return chance;
  }

  private applyBlockStatuses(
    instance: AttackInstance,
    block: EffectDef,
    target: number,
    category: TargetCategory,
    base: number,
    element: string | null,
    imbued: boolean,
    profile: WeaponCombatProfile | null,
  ): void {
    const byElement = profile?.elementCycle?.statusByElement;
    for (const status of block.statuses) {
      let id = status.id;
      if (element !== null && byElement !== undefined && isElementStatus(id, byElement)) {
        id = byElement[element as 'fire'];
      }
      this.rollStatus(target, id, status.chance, category, base);
    }
    if (imbued) {
      for (const status of this.system.imbue.statuses) {
        this.rollStatus(target, status.id, status.chance, category, base);
      }
    }
    const random = instance.extras.randomStatus;
    if (random !== undefined && this.system.rng.next() < random.chance) {
      let total = 0;
      for (const entry of random.list) {
        total += entry.weight;
      }
      let roll = this.system.rng.next() * total;
      for (const entry of random.list) {
        roll -= entry.weight;
        if (roll < 0) {
          this.rollStatus(target, entry.id, 1, category, base);
          break;
        }
      }
    }
  }

  private rollStatus(target: number, id: StatusEffectId, chance: number, category: TargetCategory, base: number): void {
    if (id === 'stun' && category === 'boss') {
      return; // bosses: stagger points instead of a roll (7.6)
    }
    const roll = this.system.rng.next();
    if (chance < 1 && roll >= chance) {
      return;
    }
    const statuses = this.system.statuses;
    const index = statusIndex(id);
    const entry = statuses.entry(index);
    if (entry === undefined) {
      return;
    }
    const stats = this.system.player.stats;
    const potency = entry.isDot ? dotPotency(entry.tuning.dotRatio ?? 0, base, stats.power, stats.conditional, stats.corruption) : 0;
    const shares = this.input.shares;
    let type = entry.damageTypeIndex;
    if (entry.isDot && (shares[CHAOS] ?? 0) > 0) {
      type = CHAOS;
    } else if (index === BLEED && (shares[BLOOD] ?? 0) > 0) {
      type = BLOOD;
    }
    const outcome = statuses.apply(target, index, category, potency, type, stats.duration);
    if (outcome === 'applied' || outcome === 'converted') {
      this.events.onStatusApplied?.(target, id, statuses.stackCount(target, index));
    }
  }

  /** Axe merit B (WEAPON 5.5): pays out the remaining bleed ×1.5 as DoT damage. */
  private rupture(instance: AttackInstance, profile: WeaponCombatProfile, target: number, category: TargetCategory): void {
    const level = this.system.slots[instance.weaponSlot]?.level ?? 1;
    for (const entry of profile.traits) {
      const trait = entry.trait;
      if (trait.kind !== 'rupture' || level < entry.fromLevel) {
        continue;
      }
      const status = statusIndex(trait.statusId);
      const statuses = this.system.statuses;
      if (statuses.stackCount(target, status) < trait.minStacks || this.system.now - (this.lastRupture[target] ?? 0) < trait.perTargetCooldown) {
        continue;
      }
      this.lastRupture[target] = this.system.now;
      const potency = statuses.remainingDotPotency(target, status) * trait.payoutFactor;
      const value = this.resolveDot(target, statuses.stackType(target, status, 0), potency);
      statuses.clearStatus(target, status);
      void category;
      const amount = Math.floor(value);
      if (amount > 0) {
        this.applyDot(target, status, amount);
      }
    }
  }

  private emitHit(instance: AttackInstance, block: EffectDef, target: number, damage: number, isCrit: boolean, isTick: boolean, killed: boolean): void {
    const system = this.system;
    const event = this.hitEvent;
    const shares = this.input.shares;
    let primary = 0;
    for (let index = 1; index < DAMAGE_TYPE_COUNT; index += 1) {
      if ((shares[index] ?? 0) > (shares[primary] ?? 0)) {
        primary = index;
      }
    }
    event.target = target;
    event.x = system.targets.x(target);
    event.y = system.targets.y(target);
    event.amount = damage;
    event.isCrit = isCrit;
    event.primaryType = damageTypeAt(primary);
    event.hitClass = block.hitClass;
    event.weaponSlot = instance.weaponSlot;
    event.weaponId = system.slots[instance.weaponSlot]?.def?.id ?? null;
    event.effectId = block.effectId;
    event.isTick = isTick;
    event.killed = killed;
    this.events.onHit?.(event);
    if (damage > 0) {
      system.damageNumbers.push(target, instance.weaponSlot, damage, isCrit ? 'crit' : 'hit', event.primaryType, event.x, event.y);
    }
  }

  // ---------------------------------------------------- hits_enemies

  /**
   * Enemy or environment effect with `hits_enemies: true` hitting an enemy
   * (COMBAT 3 step 2): `E_base × (1 + EP)` × armour × resistance, no crit, no
   * vulnerability, no stagger points, no statuses and no player triggers
   * (`on_hit`, life steal, resources). The kill counts for the player only if
   * the player hit the target within the last 2 s (canon 8.7). Returns the
   * damage dealt (0 when the block does not hit enemies).
   */
  resolveEnemySourceHit(block: EffectDef, target: number, baseDamage: number, enemyPower: number, dirX: number, dirY: number): number {
    const system = this.system;
    const targets = system.targets;
    if (!(block.hitsEnemies ?? CANON_FLAG_DEFAULTS.hitsEnemies) || !targets.isAlive(target)) {
      return 0;
    }
    const role = targets.role(target);
    const input = this.input;
    input.reset();
    this.fillShares(block, null, false);
    input.baseDamage = baseDamage * (1 + enemyPower);
    input.armor = targets.armor(target);
    input.armorBreakStacks = system.statuses.armorBreakStacks(target);
    input.category = categoryOfRole(role);
    for (let index = 0; index < DAMAGE_TYPE_COUNT; index += 1) {
      if ((input.shares[index] ?? 0) > 0) {
        input.resistances[index] = targets.resistance(target, damageTypeAt(index));
      }
    }
    const damage = computeHitDamage(input, this.result);
    if (damage <= 0) {
      return 0;
    }
    const remaining = targets.applyDamage(target, damage);
    const x = targets.x(target);
    const y = targets.y(target);
    if (remaining <= 0) {
      const credited = system.now - (this.lastPlayerHit[target] ?? Number.NEGATIVE_INFINITY) <= COMBAT_RULES.hitsEnemiesKillCreditWindow;
      this.handleKill(target, role, null, null, x, y, credited);
    } else if ((block.knockback ?? 0) > 0) {
      this.knockback.push(target, block.knockback ?? 0, targets.knockbackResist(target), dirX, dirY);
    }
    return damage;
  }

  // ------------------------------------------------------------- chain

  /** `chain` block (12.2): jumps from the instance's target to the nearest unhit targets. */
  runChain(instance: AttackInstance, block: EffectDefOf<'chain'>): void {
    const system = this.system;
    const targets = system.targets;
    instance.registry = system.registry.acquire();
    let current = instance.targetId;
    if (current < 0 || !targets.isAlive(current)) {
      return;
    }
    system.registry.record(instance.registry, current, system.now, null);
    const factor = instance.instanceFactor;
    for (let jump = 1; jump <= block.jumps; jump += 1) {
      const x = targets.x(current);
      const y = targets.y(current);
      const count = system.sortedCandidates(x, y, block.jumpRange);
      let next = -1;
      for (let index = 0; index < count; index += 1) {
        const id = system.candidateAt(index);
        if (system.registry.canHit(instance.registry, id, system.now)) {
          next = id;
          break;
        }
      }
      if (next < 0) {
        break;
      }
      instance.instanceFactor = factor * Math.pow(block.falloff, jump);
      this.resolveHit(instance, next, targets.x(next) - x, targets.y(next) - y, false, null);
      current = next;
    }
    instance.instanceFactor = factor;
  }

  // ------------------------------------------------------- DoT (host)

  resolveDot(target: number, typeIndex: number, potencySum: number): number {
    const system = this.system;
    const statuses = system.statuses;
    const vulnerability =
      statuses.vulnerabilityAll(target) + (this.meters[target]?.vulnerability ?? 0) + statuses.vulnerabilityForType(target, typeIndex, LIGHTNING);
    const category = categoryOfRole(system.targets.role(target));
    return dotTickValue(potencySum, vulnerability, system.targets.resistance(target, damageTypeAt(typeIndex)), typeIndex, category);
  }

  applyDot(target: number, status: number, amount: number): void {
    const targets = this.system.targets;
    if (!targets.isAlive(target)) {
      return;
    }
    const remaining = targets.applyDamage(target, amount);
    const killed = remaining <= 0;
    const event = this.dotEvent;
    event.target = target;
    event.x = targets.x(target);
    event.y = targets.y(target);
    event.amount = amount;
    event.status = STATUS_EFFECT_IDS[status] ?? 'bleed';
    event.killed = killed;
    this.events.onDotTick?.(event);
    const entry = this.system.statuses.entry(status);
    this.system.damageNumbers.push(target, -1, amount, 'dot', damageTypeAt(entry?.damageTypeIndex ?? 0), event.x, event.y);
    if (killed) {
      this.handleKill(target, targets.role(target), null, event.status, event.x, event.y);
    }
  }

  // -------------------------------------------------------------- kill

  private handleKill(
    target: number,
    role: EnemyRoleId,
    instance: AttackInstance | null,
    byStatus: StatusEffectId | null,
    x: number,
    y: number,
    creditedToPlayer = true,
  ): void {
    const system = this.system;
    const event = this.killEvent;
    event.target = target;
    event.role = role;
    event.x = x;
    event.y = y;
    event.weaponSlot = instance?.weaponSlot ?? -1;
    event.byStatus = byStatus;
    event.creditedToPlayer = creditedToPlayer;
    this.events.onKill?.(event);
    const stop = this.hitStop.onKill(role, system.now);
    if (stop > 0) {
      this.events.onHitStop?.(stop);
    }
    if (instance !== null) {
      system.spawnChildren(instance, 'on_kill', x, y, target);
    }
    this.spreadStatuses(target, x, y);
    this.releaseTarget(target);
  }

  /** 6.4 death jumps (`shock`, `taint`) and weapon traits that spread a status (pyre). */
  private spreadStatuses(target: number, x: number, y: number): void {
    const statuses = this.system.statuses;
    for (let status = 0; status < STATUS_EFFECT_IDS.length; status += 1) {
      const jump = statuses.entry(status)?.tuning.deathJump;
      if (jump !== undefined && statuses.stackCount(target, status) > 0) {
        const next = this.nearestWithout(x, y, jump.range, target, status);
        if (next >= 0) {
          statuses.transfer(target, next, status, categoryOfRole(this.system.targets.role(next)));
        }
      }
    }
    for (const slot of this.system.slots) {
      for (const entry of slot.profile?.traits ?? []) {
        const trait = entry.trait;
        if (trait.kind !== 'status_spread_on_death' || slot.level < entry.fromLevel) {
          continue;
        }
        const status = statusIndex(trait.statusId);
        if (statuses.stackCount(target, status) === 0) {
          continue;
        }
        const next = this.nearestWithout(x, y, trait.range, target, status);
        if (next >= 0) {
          statuses.copyTo(target, next, status, categoryOfRole(this.system.targets.role(next)), false, 0);
        }
      }
    }
  }

  private nearestWithout(x: number, y: number, range: number, exclude: number, status: number): number {
    const system = this.system;
    const count = system.sortedCandidates(x, y, range);
    for (let index = 0; index < count; index += 1) {
      const id = system.candidateAt(index);
      if (id !== exclude && system.targets.isAlive(id) && system.statuses.stackCount(id, status) === 0) {
        return id;
      }
    }
    return -1;
  }

  /** Points the meter would get from `stun` alone (used by tests and tooling). */
  static readonly STUN_INDEX = STUN;
}

function isElemental(type: string): boolean {
  return type === 'fire' || type === 'frost' || type === 'lightning';
}

function isElementStatus(id: StatusEffectId, byElement: Readonly<Record<'fire' | 'frost' | 'lightning', StatusEffectId>>): boolean {
  return id === byElement.fire || id === byElement.frost || id === byElement.lightning;
}
