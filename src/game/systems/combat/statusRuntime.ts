import { ATTRIBUTE_CANON_RULES } from '@/shared/canon';
import { statusRules } from '@/data/statusEffects';
import type { TargetCategory } from './combatRules';
import { maxStacksOf, STATUS_COUNT, statusIndex, type StatusEntry } from './statusTable';

/*
 * Status effects on enemies (COMBAT_SYSTEM.md 6): stacking rules, snapshot
 * potency, ticks with carry, control immunity, role rules, chill → freeze.
 * One central pass per frame over targets with active statuses (7.10), all
 * state in typed arrays indexed by target id (no allocation per frame).
 */

/** Callbacks of the owner (the combat system) for DoT ticks. */
export interface StatusHost {
  /** Final, unrounded tick value of one damage type after vulnerability and resistance. */
  resolveDot(target: number, typeIndex: number, potencySum: number): number;
  /** Applies a rounded DoT amount; may kill the target (and clear its statuses). */
  applyDot(target: number, status: number, amount: number): void;
}

export type StatusApplyOutcome = 'applied' | 'ignored' | 'immune' | 'converted' | 'substituted' | 'stagger';

const EPSILON = 1e-9;
const CHILL = statusIndex('chill');
const FREEZE = statusIndex('freeze');
const STUN = statusIndex('stun');
const FEAR = statusIndex('fear');
const CURSE = statusIndex('curse');
const SHOCK = statusIndex('shock');
const WEAKEN = statusIndex('weaken');
const ARMOR_BREAK = statusIndex('armor_break');
const MARK = statusIndex('mark');
const SLOW = statusIndex('slow');

export class StatusRuntime {
  readonly capacity: number;
  private readonly table: readonly StatusEntry[];
  private readonly stackSlots: number;
  private readonly stacks: Uint8Array;
  private readonly remaining: Float64Array;
  private readonly tickTimer: Float64Array;
  private readonly carry: Float64Array;
  private readonly factor: Float64Array;
  private readonly immunity: Float64Array;
  private readonly potency: Float64Array;
  private readonly potencyType: Uint8Array;
  private readonly substituteSlow: Float64Array;
  private readonly substituteRemaining: Float64Array;
  private readonly activeList: Int32Array;
  private readonly activeFlag: Uint8Array;
  private activeCount = 0;
  private readonly tickByType: Float64Array;

  constructor(table: readonly StatusEntry[], capacity: number) {
    this.table = table;
    this.capacity = capacity;
    this.stackSlots = maxStacksOf(table);
    const cells = capacity * STATUS_COUNT;
    this.stacks = new Uint8Array(cells);
    this.remaining = new Float64Array(cells);
    this.tickTimer = new Float64Array(cells);
    this.carry = new Float64Array(cells);
    this.factor = new Float64Array(cells);
    this.immunity = new Float64Array(cells);
    this.potency = new Float64Array(cells * this.stackSlots);
    this.potencyType = new Uint8Array(cells * this.stackSlots);
    this.substituteSlow = new Float64Array(capacity);
    this.substituteRemaining = new Float64Array(capacity);
    this.activeList = new Int32Array(capacity);
    this.activeFlag = new Uint8Array(capacity);
    this.tickByType = new Float64Array(32);
  }

  entry(index: number): StatusEntry | undefined {
    return this.table[index];
  }

  /**
   * Applies status `index` (6.1). `potency` only matters for DoTs (snapshot),
   * `typeIndex` is the damage type of this stack, `durationBonus` the
   * attribute `duration` of the source.
   */
  apply(target: number, index: number, category: TargetCategory, potency: number, typeIndex: number, durationBonus: number): StatusApplyOutcome {
    const entry = this.table[index];
    if (entry === undefined || target < 0 || target >= this.capacity) {
      return 'ignored';
    }
    const cell = target * STATUS_COUNT + index;
    const rule = entry.rules[category];
    if (rule.mode === 'stagger') {
      return 'stagger';
    }
    if (rule.mode === 'immune') {
      const substitute = entry.tuning.bossSubstituteSlow;
      if (substitute !== undefined) {
        this.substituteSlow[target] = substitute.magnitude;
        this.substituteRemaining[target] = Math.max(this.substituteRemaining[target] ?? 0, substitute.duration);
        this.markActive(target);
        return 'substituted';
      }
      return 'immune';
    }
    if ((this.immunity[cell] ?? 0) > 0) {
      return 'immune';
    }
    if (index === CHILL && (this.stacks[target * STATUS_COUNT + FREEZE] ?? 0) > 0) {
      return 'ignored';
    }
    const scale = rule.mode === 'reduced' ? (rule.factor ?? 1) : 1;
    let duration = entry.duration;
    if (entry.isControl) {
      duration *= scale;
    } else if (entry.affectedByDuration) {
      duration *= 1 + Math.min(ATTRIBUTE_CANON_RULES.statusDurationBonusCap, Math.max(0, durationBonus));
    }
    const count = this.stacks[cell] ?? 0;
    if (entry.stackRule === 'ignore' && count > 0) {
      return 'ignored';
    }
    this.factor[cell] = entry.isControl ? 1 : scale;
    this.addStack(cell, entry, count, potency, typeIndex);
    this.remaining[cell] = duration;
    if (count === 0) {
      this.tickTimer[cell] = 0;
      this.carry[cell] = 0;
    }
    this.markActive(target);
    const convert = entry.tuning.convertsAtStacks;
    if (convert !== undefined && (this.stacks[cell] ?? 0) >= convert.stacks) {
      const into = statusIndex(convert.into);
      const outcome = this.apply(target, into, category, 0, typeIndex, 0);
      if (outcome === 'applied' || outcome === 'substituted') {
        this.clearCell(target, index);
        return 'converted';
      }
    }
    return 'applied';
  }

  private addStack(cell: number, entry: StatusEntry, count: number, potency: number, typeIndex: number): void {
    const base = cell * this.stackSlots;
    if (entry.stackRule !== 'stack') {
      if (count === 0 || potency > (this.potency[base] ?? 0)) {
        this.potency[base] = potency;
        this.potencyType[base] = typeIndex;
      }
      this.stacks[cell] = 1;
      return;
    }
    if (count < entry.maxStacks) {
      this.potency[base + count] = potency;
      this.potencyType[base + count] = typeIndex;
      this.stacks[cell] = count + 1;
      return;
    }
    let weakest = 0;
    for (let stack = 1; stack < count; stack += 1) {
      if ((this.potency[base + stack] ?? 0) < (this.potency[base + weakest] ?? 0)) {
        weakest = stack;
      }
    }
    if (potency > (this.potency[base + weakest] ?? 0)) {
      this.potency[base + weakest] = potency;
      this.potencyType[base + weakest] = typeIndex;
    }
  }

  private markActive(target: number): void {
    if (this.activeFlag[target] === 1) {
      return;
    }
    this.activeFlag[target] = 1;
    this.activeList[this.activeCount] = target;
    this.activeCount += 1;
  }

  /** Advances all statuses by `dt` game seconds and pays DoT ticks through `host`. */
  update(dt: number, host: StatusHost): void {
    if (dt <= 0) {
      return;
    }
    let index = 0;
    while (index < this.activeCount) {
      const target = this.activeList[index] ?? -1;
      const stillActive = this.updateTarget(target, dt, host);
      if (index >= this.activeCount || this.activeList[index] !== target) {
        // The host cleared this target during a tick (death); the list was already compacted.
        continue;
      }
      if (stillActive) {
        index += 1;
      } else {
        this.activeFlag[target] = 0;
        this.activeCount -= 1;
        this.activeList[index] = this.activeList[this.activeCount] ?? -1;
      }
    }
  }

  private updateTarget(target: number, dt: number, host: StatusHost): boolean {
    let anyActive = false;
    const substitute = this.substituteRemaining[target] ?? 0;
    if (substitute > 0) {
      this.substituteRemaining[target] = Math.max(0, substitute - dt);
      anyActive = anyActive || substitute - dt > 0;
    }
    for (let status = 0; status < STATUS_COUNT; status += 1) {
      const cell = target * STATUS_COUNT + status;
      const immunity = this.immunity[cell] ?? 0;
      if (immunity > 0) {
        this.immunity[cell] = Math.max(0, immunity - dt);
        anyActive = anyActive || immunity - dt > 0;
      }
      if ((this.stacks[cell] ?? 0) === 0) {
        continue;
      }
      const entry = this.table[status];
      if (entry === undefined) {
        continue;
      }
      const remaining = this.remaining[cell] ?? 0;
      if (entry.isDot) {
        this.tickTimer[cell] = (this.tickTimer[cell] ?? 0) + Math.min(dt, remaining);
        while ((this.tickTimer[cell] ?? 0) >= entry.tickInterval - EPSILON && (this.stacks[cell] ?? 0) > 0) {
          this.tickTimer[cell] = (this.tickTimer[cell] ?? 0) - entry.tickInterval;
          this.payTick(target, status, cell, host);
          if (this.activeFlag[target] === 0 || (this.stacks[cell] ?? 0) === 0) {
            return false;
          }
        }
      }
      const left = remaining - dt;
      if (left <= EPSILON) {
        this.expire(target, status, entry);
        anyActive = anyActive || (this.immunity[cell] ?? 0) > 0;
      } else {
        this.remaining[cell] = left;
        anyActive = true;
      }
    }
    return anyActive;
  }

  private payTick(target: number, status: number, cell: number, host: StatusHost): void {
    const count = this.stacks[cell] ?? 0;
    const base = cell * this.stackSlots;
    this.tickByType.fill(0);
    for (let stack = 0; stack < count; stack += 1) {
      const type = this.potencyType[base + stack] ?? 0;
      this.tickByType[type] = (this.tickByType[type] ?? 0) + (this.potency[base + stack] ?? 0);
    }
    let value = 0;
    for (let type = 0; type < this.tickByType.length; type += 1) {
      const sum = this.tickByType[type] ?? 0;
      if (sum > 0) {
        value += host.resolveDot(target, type, sum);
      }
    }
    const total = value + (this.carry[cell] ?? 0);
    const whole = Math.floor(total + EPSILON);
    this.carry[cell] = Math.max(0, total - whole);
    if (whole > 0) {
      host.applyDot(target, status, whole);
    }
  }

  private expire(target: number, status: number, entry: StatusEntry): void {
    const cell = target * STATUS_COUNT + status;
    this.clearCell(target, status);
    if (entry.isControl && entry.tuning.immunityAfter !== undefined) {
      this.immunity[cell] = entry.tuning.immunityAfter;
    }
  }

  private clearCell(target: number, status: number): void {
    const cell = target * STATUS_COUNT + status;
    this.stacks[cell] = 0;
    this.remaining[cell] = 0;
    this.tickTimer[cell] = 0;
    this.carry[cell] = 0;
  }

  /** Removes one status without immunity (e.g. rupture, conversion). */
  clearStatus(target: number, status: number): void {
    if (target >= 0 && target < this.capacity) {
      this.clearCell(target, status);
    }
  }

  /** Removes all statuses and immunities of a target (death, despawn, slot reuse). */
  clearTarget(target: number): void {
    if (target < 0 || target >= this.capacity) {
      return;
    }
    for (let status = 0; status < STATUS_COUNT; status += 1) {
      this.clearCell(target, status);
      this.immunity[target * STATUS_COUNT + status] = 0;
    }
    this.substituteRemaining[target] = 0;
    this.substituteSlow[target] = 0;
    this.activeFlag[target] = 0;
    for (let index = 0; index < this.activeCount; index += 1) {
      if (this.activeList[index] === target) {
        this.activeCount -= 1;
        this.activeList[index] = this.activeList[this.activeCount] ?? -1;
        break;
      }
    }
  }

  stackCount(target: number, status: number): number {
    return this.stacks[target * STATUS_COUNT + status] ?? 0;
  }

  remainingTime(target: number, status: number): number {
    return this.remaining[target * STATUS_COUNT + status] ?? 0;
  }

  immunityTime(target: number, status: number): number {
    return this.immunity[target * STATUS_COUNT + status] ?? 0;
  }

  /** Potency of one stack (tests, rupture, death jumps). */
  stackPotency(target: number, status: number, stack: number): number {
    return this.potency[(target * STATUS_COUNT + status) * this.stackSlots + stack] ?? 0;
  }

  stackType(target: number, status: number, stack: number): number {
    return this.potencyType[(target * STATUS_COUNT + status) * this.stackSlots + stack] ?? 0;
  }

  /** Damage still to come of a DoT (all stacks × remaining whole ticks), for rupture effects. */
  remainingDotPotency(target: number, status: number): number {
    const entry = this.table[status];
    const cell = target * STATUS_COUNT + status;
    const count = this.stacks[cell] ?? 0;
    if (entry === undefined || !entry.isDot || count === 0) {
      return 0;
    }
    const elapsedInInterval = this.tickTimer[cell] ?? 0;
    const ticks = Math.floor(((this.remaining[cell] ?? 0) + elapsedInInterval + EPSILON) / entry.tickInterval);
    let sum = 0;
    for (let stack = 0; stack < count; stack += 1) {
      sum += this.stackPotency(target, status, stack);
    }
    return sum * ticks;
  }

  /** Copies a status to another target on death (6.4). */
  transfer(from: number, to: number, status: number, category: TargetCategory): boolean {
    const jump = this.table[status]?.tuning.deathJump;
    return jump !== undefined && this.copyTo(from, to, status, category, jump.keepStacks, jump.minDuration);
  }

  /**
   * Copies status `status` from one target to another that does not carry it:
   * all stacks with full duration (`keepStacks`) or the strongest stack with
   * the remaining duration (at least `minDuration`).
   */
  copyTo(from: number, to: number, status: number, category: TargetCategory, keepStacks: boolean, minDuration: number): boolean {
    const count = this.stackCount(from, status);
    if (this.table[status] === undefined || count === 0 || this.stackCount(to, status) > 0) {
      return false;
    }
    const jump = { keepStacks, minDuration };
    if (jump.keepStacks) {
      let applied = false;
      for (let stack = 0; stack < count; stack += 1) {
        applied = this.apply(to, status, category, this.stackPotency(from, status, stack), this.stackType(from, status, stack), 0) === 'applied' || applied;
      }
      return applied;
    }
    const remaining = Math.max(jump.minDuration, this.remainingTime(from, status));
    if (this.apply(to, status, category, this.stackPotency(from, status, 0), this.stackType(from, status, 0), 0) !== 'applied') {
      return false;
    }
    this.remaining[to * STATUS_COUNT + status] = remaining;
    return true;
  }

  /** Movement factor 0–1 from all slows (6.2: summed, cap −70 %). */
  speedMultiplier(target: number): number {
    const chillEntry = this.table[CHILL];
    const slowEntry = this.table[SLOW];
    const chillCell = target * STATUS_COUNT + CHILL;
    const slowCell = target * STATUS_COUNT + SLOW;
    let slow = 0;
    slow += (this.stacks[chillCell] ?? 0) * (chillEntry?.tuning.magnitude ?? 0) * (this.factor[chillCell] ?? 1);
    if ((this.stacks[slowCell] ?? 0) > 0) {
      slow += (slowEntry?.tuning.magnitude ?? 0) * (this.factor[slowCell] ?? 1);
    }
    if ((this.substituteRemaining[target] ?? 0) > 0) {
      slow += this.substituteSlow[target] ?? 0;
    }
    return 1 - Math.min(statusRules.enemySlowCap, slow);
  }

  /** `stun` or `freeze`: no movement, no attacks, no contact damage (6.3). */
  isIncapacitated(target: number): boolean {
    return this.stackCount(target, STUN) > 0 || this.stackCount(target, FREEZE) > 0;
  }

  isFeared(target: number): boolean {
    return this.stackCount(target, FEAR) > 0;
  }

  /** Vulnerability for all damage types (`curse`). */
  vulnerabilityAll(target: number): number {
    return this.stackCount(target, CURSE) > 0 ? (this.table[CURSE]?.tuning.magnitude ?? 0) : 0;
  }

  /** Vulnerability for one type only (`shock` → lightning). */
  vulnerabilityForType(target: number, typeIndex: number, shockTypeIndex: number): number {
    if (typeIndex !== shockTypeIndex || this.stackCount(target, SHOCK) === 0) {
      return 0;
    }
    return this.table[SHOCK]?.tuning.magnitude ?? 0;
  }

  armorBreakStacks(target: number): number {
    return this.stackCount(target, ARMOR_BREAK);
  }

  critBonusAgainst(target: number): number {
    return this.stackCount(target, MARK) > 0 ? (this.table[MARK]?.tuning.magnitude ?? 0) : 0;
  }

  /** Share by which the target's own damage is reduced (`weaken`, 4.11). */
  weakenAmount(target: number): number {
    return this.stackCount(target, WEAKEN) > 0 ? (this.table[WEAKEN]?.tuning.magnitude ?? 0) : 0;
  }

  get activeTargets(): number {
    return this.activeCount;
  }
}
