import type { StatusEffectId } from '@/shared/canon';
import { COMBAT_RULES } from './combatRules';
import { clamp, computePlayerHitDamage, playerHitRaw, roundHalfUp, type PlayerHitInput } from './damageFormula';

/*
 * The player as target (COMBAT_SYSTEM.md 3 steps 2, 5, 6a, 7, 13; 4.11; 6.5;
 * 8.2–8.5; 12.4). Pure logic without Phaser: enemy hits are queued during the
 * frame and `resolveFrame()` applies only the strongest one (simultaneous
 * hits rule, 3). Timers run on game time (`update(dt)`).
 */

const RULES = COMBAT_RULES.player;

type MutablePlayerHitInput = { -readonly [K in keyof PlayerHitInput]: PlayerHitInput[K] };

export type PlayerNegateReason = 'iframes' | 'veil' | 'negate' | 'parry' | 'block' | 'barrier';

/** Statuses enemies can put on the player (6.5); all others are ignored. */
export type PlayerStatusId = Extract<StatusEffectId, 'bleed' | 'burn' | 'chill' | 'slow' | 'rot' | 'curse'>;

const PLAYER_STATUSES: readonly StatusEffectId[] = ['bleed', 'burn', 'chill', 'slow', 'rot', 'curse'];

export function isPlayerStatus(id: StatusEffectId): id is PlayerStatusId {
  return PLAYER_STATUSES.includes(id);
}

/** Player-side status values (6.5). Durations and tick intervals come from the enemy data / status data. */
export interface PlayerStatusRules {
  readonly bleedMaxStacks: number;
  readonly chillMaxStacks: number;
  readonly dotTickInterval: number;
}

export const DEFAULT_PLAYER_STATUS_RULES: PlayerStatusRules = { bleedMaxStacks: 10, chillMaxStacks: 4, dotTickInterval: 0.5 };

/** One enemy hit against the player (reused object; the caller fills it before `queueHit`). */
export class EnemyHitRequest {
  /** E_base incl. region and time scaling. */
  baseDamage = 0;
  /** EP: additive enemy bonuses. */
  enemyPower = 0;
  enemyWeakened = false;
  /** Telegraph level `critical` (12.4 major attack). */
  critical = false;
  isProjectile = false;
  /** Source position (melee/contact) and flight direction (projectiles) for `block_cone`. */
  sourceX = 0;
  sourceY = 0;
  dirX = 0;
  dirY = 0;
  /** Status of the instance (only applied if this hit is the one applied this frame). */
  status: PlayerStatusId | null = null;
  statusChance = 1;
  /** DoT potency per tick (`dot_damage` of the enemy) or strength for others. */
  statusPotency = 0;
  statusDuration = 0;
  /** Caller id (e.g. enemy projectile slot) returned by `resolveFrame` for consumption. */
  token = -1;
  /** Enemy id of the attacker (C3: `RunSummary.killedBy`); null = unknown. */
  sourceEnemyId: string | null = null;

  copyFrom(other: EnemyHitRequest): void {
    this.baseDamage = other.baseDamage;
    this.enemyPower = other.enemyPower;
    this.enemyWeakened = other.enemyWeakened;
    this.critical = other.critical;
    this.isProjectile = other.isProjectile;
    this.sourceX = other.sourceX;
    this.sourceY = other.sourceY;
    this.dirX = other.dirX;
    this.dirY = other.dirY;
    this.status = other.status;
    this.statusChance = other.statusChance;
    this.statusPotency = other.statusPotency;
    this.statusDuration = other.statusDuration;
    this.token = other.token;
    this.sourceEnemyId = other.sourceEnemyId;
  }

  reset(): void {
    this.baseDamage = 0;
    this.enemyPower = 0;
    this.enemyWeakened = false;
    this.critical = false;
    this.isProjectile = false;
    this.sourceX = 0;
    this.sourceY = 0;
    this.dirX = 0;
    this.dirY = 0;
    this.status = null;
    this.statusChance = 1;
    this.statusPotency = 0;
    this.statusDuration = 0;
    this.token = -1;
    this.sourceEnemyId = null;
  }
}

export interface PlayerDefenseEvents {
  onDamaged?(amount: number, health: number, isDot: boolean): void;
  onNegated?(reason: PlayerNegateReason): void;
  onHealed?(amount: number): void;
  onBarrierChanged?(value: number, max: number): void;
  /** `parry_window` consumed: the scene spawns the counter child (trigger depth +1). */
  onParry?(): void;
  onRevived?(revivesLeft: number): void;
  onDied?(): void;
}

export interface PlayerDefenseOptions {
  readonly maxHealth: number;
  readonly revives?: number;
  readonly events?: PlayerDefenseEvents;
  readonly rng?: { next(): number };
  readonly statusRules?: PlayerStatusRules;
}

/** Outcome of `resolveFrame`. */
export type PlayerHitOutcome = 'none' | 'negated' | 'absorbed' | 'damaged' | 'revived' | 'died';

export class PlayerDefense {
  maxHealth: number;
  health: number;
  revives: number;
  /** Player armour (4.6 formula, cap 75 %). */
  armor = 0;
  /** `damage_reduction` from auras, stances, relics (without `block_cone`). */
  damageReduction = 0;
  /** DR cap (canon 40 %). */
  damageReductionCap = 0.4;
  /** Extra player vulnerability from data (curse is added automatically). */
  extraVulnerability = 0;
  /** Product of other heal reductions (corruption stages, Shadowheart …); `rot` is added here. */
  healReductionFactor = 1;
  /** A rule disables healing entirely (Bloodlust regen, Black Covenant): bypasses the 25 % floor. */
  healingDisabled = false;
  /** Shadowheart veil charges (step 5; owned by the corruption system). */
  veilCharges = 0;
  facingX = 1;
  facingY = 0;
  isDead = false;

  private invulnerable = 0;
  private untargetable = 0;
  private barrierValue = 0;
  private barrierTime = 0;
  private negateCharges = 0;
  private negateTime = 0;
  private parryCharges = 0;
  private parryTime = 0;
  private blockAngle = 0;
  private blockReduction = 0;
  private blockNegatesProjectiles = false;
  private blockTime = 0;
  private floorHealth = 0;
  private floorTime = 0;
  private readonly pending = new EnemyHitRequest();
  private pendingDamage = -1;
  private readonly events: PlayerDefenseEvents;
  private readonly rng: { next(): number };
  private readonly statusRules: PlayerStatusRules;
  // Status effects on the player (6.5).
  private readonly bleedPotency: Float64Array;
  private readonly bleedTime: Float64Array;
  private bleedTick = 0;
  private burnPotency = 0;
  private burnTime = 0;
  private burnTick = 0;
  private readonly chillTime: Float64Array;
  private slowTime = 0;
  private rotTime = 0;
  private curseTime = 0;
  private dotCarry = 0;
  // Life steal window (8.4): 20 buckets of 0.05 s = 1 s game time.
  private readonly stealBuckets = new Float64Array(20);
  private stealBucket = 0;
  private stealBucketTime = 0;
  private now = 0;

  constructor(options: PlayerDefenseOptions) {
    this.maxHealth = options.maxHealth;
    this.health = options.maxHealth;
    this.revives = options.revives ?? 0;
    this.events = options.events ?? {};
    this.rng = options.rng ?? { next: () => 0 };
    this.statusRules = options.statusRules ?? DEFAULT_PLAYER_STATUS_RULES;
    this.bleedPotency = new Float64Array(this.statusRules.bleedMaxStacks);
    this.bleedTime = new Float64Array(this.statusRules.bleedMaxStacks);
    this.chillTime = new Float64Array(this.statusRules.chillMaxStacks);
  }

  // ------------------------------------------------------------ states

  get invulnerableTime(): number {
    return this.invulnerable;
  }

  get isInvulnerable(): boolean {
    return this.invulnerable > 0;
  }

  get isUntargetable(): boolean {
    return this.untargetable > 0;
  }

  get barrier(): number {
    return this.barrierValue;
  }

  /** I-frames are set to the longer value, never extended (8.2). */
  setInvulnerable(seconds: number): void {
    this.invulnerable = Math.max(this.invulnerable, seconds);
  }

  /** Dash start: 0.25 s i-frames (8.3, Q6). */
  onDash(iframes = 0.25): void {
    this.setInvulnerable(iframes);
  }

  /** Resume after a pausing dialog or pause: 0.5 s protection (8.2). */
  onResume(): void {
    this.setInvulnerable(RULES.hitInvulnerability);
  }

  /** `untargetable` (12.4), at most 1.5 s per trigger. */
  setUntargetable(seconds: number): void {
    this.untargetable = Math.max(this.untargetable, Math.min(1.5, seconds));
  }

  /** `barrier` (12.4): `refresh` = higher value replaces, `add` = values add; pool ≤ 50 % max_health. */
  addBarrier(amount: number, duration: number, stackRule: 'refresh' | 'add', maxAmount = Number.POSITIVE_INFINITY): void {
    const cap = Math.min(maxAmount, RULES.barrierCapShareOfMaxHealth * this.maxHealth);
    const value = stackRule === 'add' ? this.barrierValue + amount : Math.max(this.barrierValue, amount);
    this.barrierValue = Math.min(cap, value);
    this.barrierTime = Math.max(this.barrierTime, duration);
    this.events.onBarrierChanged?.(this.barrierValue, cap);
  }

  addNegateCharges(charges: number, duration: number): void {
    this.negateCharges += charges;
    this.negateTime = Math.max(this.negateTime, duration);
  }

  openParryWindow(window: number, charges = 1): void {
    this.parryCharges = charges;
    this.parryTime = window;
  }

  setBlockCone(angle: number, reduction: number, negatesProjectiles: boolean, duration: number): void {
    this.blockAngle = angle;
    this.blockReduction = reduction;
    this.blockNegatesProjectiles = negatesProjectiles;
    this.blockTime = duration;
  }

  setLifeFloor(minHealth: number, duration: number): void {
    this.floorHealth = Math.max(1, minHealth);
    this.floorTime = Math.max(this.floorTime, duration);
  }

  // -------------------------------------------------------------- hits

  /** Player vulnerability Vp (curse +0.10 plus data), capped at +0.30 in the formula. */
  get vulnerability(): number {
    return this.extraVulnerability + (this.curseTime > 0 ? RULES.curseVulnerability : 0);
  }

  /** Step 2: drops hits while untargetable; otherwise keeps the strongest hit of the frame. Returns its damage or -1. */
  queueHit(request: EnemyHitRequest): number {
    if (this.isDead || this.untargetable > 0) {
      return -1;
    }
    const damage = this.hitDamage(request);
    if (damage > this.pendingDamage) {
      this.pendingDamage = damage;
      this.pending.copyFrom(request);
    }
    return damage;
  }

  /** Token of the hit `resolveFrame` applied last (-1 if none or negated by i-frames). */
  appliedToken = -1;
  /**
   * Attacker of the last hit that reached the player (C3: `killedBy`); DoT
   * deaths keep the source of the hit before them.
   */
  lastHitSource: string | null = null;

  /** Applies the strongest queued hit (call once per frame after enemy contacts). */
  resolveFrame(): PlayerHitOutcome {
    this.appliedToken = -1;
    if (this.pendingDamage < 0) {
      return 'none';
    }
    const hit = this.pending;
    let damage = this.pendingDamage;
    this.pendingDamage = -1;
    // Step 5 – negation.
    if (this.invulnerable > 0) {
      this.events.onNegated?.('iframes');
      return 'negated';
    }
    this.appliedToken = hit.token;
    const major = hit.critical || damage >= RULES.majorAttackHealthShare * this.maxHealth;
    const reason = this.negation(hit);
    if (reason !== null) {
      if (reason === 'parry') {
        this.events.onParry?.();
      }
      if (!major || reason === 'veil') {
        this.setInvulnerable(RULES.hitInvulnerability);
        this.events.onNegated?.(reason);
        return 'negated';
      }
      damage = Math.max(1, roundHalfUp(damage * (1 - RULES.majorReductionDefault)));
    }
    // Step 6a – barrier, then life floor.
    if (this.barrierValue > 0) {
      const absorbed = Math.min(this.barrierValue, damage);
      this.barrierValue -= absorbed;
      damage -= absorbed;
      this.events.onBarrierChanged?.(this.barrierValue, RULES.barrierCapShareOfMaxHealth * this.maxHealth);
      if (damage <= 0) {
        this.setInvulnerable(RULES.hitInvulnerability);
        this.events.onNegated?.('barrier');
        return 'absorbed';
      }
    }
    this.setInvulnerable(RULES.hitInvulnerability);
    this.lastHitSource = hit.sourceEnemyId;
    this.applyHealthLoss(damage, false);
    if (hit.status !== null && !this.isDead && (hit.statusChance >= 1 || this.rng.next() < hit.statusChance)) {
      this.applyStatus(hit.status, hit.statusPotency, hit.statusDuration);
    }
    return this.isDead ? 'died' : this.lastRevived ? 'revived' : 'damaged';
  }

  private lastRevived = false;

  /** 4.11 damage of a request incl. `block_cone` DR for hits from the cone. */
  hitDamage(request: EnemyHitRequest): number {
    return computePlayerHitDamage(this.fillInput(request, false), this.damageReductionCap);
  }

  /** Unrounded share of E that reaches the player (armour × DR; never below 15 %). */
  reductionFactor(request: EnemyHitRequest): number {
    return playerHitRaw(this.fillInput(request, true), this.damageReductionCap);
  }

  private readonly input: MutablePlayerHitInput = {
    baseDamage: 0, enemyPower: 0, enemyWeakened: false, playerVulnerability: 0, playerArmor: 0, damageReduction: 0,
  };

  private fillInput(request: EnemyHitRequest, unit: boolean): PlayerHitInput {
    const input = this.input;
    input.baseDamage = unit ? 1 : request.baseDamage;
    input.enemyPower = unit ? 0 : request.enemyPower;
    input.enemyWeakened = unit ? false : request.enemyWeakened;
    input.playerVulnerability = unit ? 0 : this.vulnerability;
    input.playerArmor = this.armor;
    input.damageReduction = this.damageReduction + (this.inBlockCone(request) ? this.blockReduction : 0);
    return input;
  }

  private negation(hit: EnemyHitRequest): PlayerNegateReason | null {
    if (this.veilCharges > 0) {
      this.veilCharges -= 1;
      return 'veil';
    }
    if (this.negateCharges > 0 && this.negateTime > 0) {
      this.negateCharges -= 1;
      return 'negate';
    }
    if (this.parryCharges > 0 && this.parryTime > 0) {
      this.parryCharges -= 1;
      return 'parry';
    }
    if (this.blockNegatesProjectiles && hit.isProjectile && this.inBlockCone(hit)) {
      return 'block';
    }
    return null;
  }

  private inBlockCone(hit: EnemyHitRequest): boolean {
    if (this.blockTime <= 0 || this.blockAngle <= 0) {
      return false;
    }
    // Direction from the player to the source; projectiles: against the flight direction.
    let x = hit.isProjectile ? -hit.dirX : hit.sourceX;
    let y = hit.isProjectile ? -hit.dirY : hit.sourceY;
    if (!hit.isProjectile) {
      x -= this.positionX;
      y -= this.positionY;
    }
    const length = Math.hypot(x, y);
    if (length === 0) {
      return true;
    }
    const cos = (x * this.facingX + y * this.facingY) / length;
    return cos >= Math.cos(((this.blockAngle / 2) * Math.PI) / 180);
  }

  /** Player position for `block_cone` (set by the scene). */
  positionX = 0;
  positionY = 0;

  private applyHealthLoss(amount: number, isDot: boolean): void {
    this.lastRevived = false;
    let next = this.health - amount;
    if (this.floorTime > 0 && next < this.floorHealth) {
      next = Math.min(this.health, this.floorHealth);
    }
    const lost = this.health - next;
    this.health = next;
    this.events.onDamaged?.(lost, this.health, isDot);
    if (this.health <= 0) {
      this.die();
    }
  }

  private die(): void {
    if (this.revives > 0) {
      this.revives -= 1;
      this.health = RULES.reviveHealthShare * this.maxHealth;
      this.invulnerable = Math.max(this.invulnerable, RULES.reviveInvulnerability);
      this.clearStatuses();
      this.lastRevived = true;
      this.events.onRevived?.(this.revives);
      return;
    }
    this.health = 0;
    this.isDead = true;
    this.pendingDamage = -1;
    this.events.onDied?.();
  }

  // ------------------------------------------------------- healing, costs

  /** Heal multiplier (8.4): Π(1 − r) incl. `rot`, floor 25 % unless healing is disabled. */
  get healMultiplier(): number {
    if (this.healingDisabled) {
      return 0;
    }
    const rot = this.rotTime > 0 ? 1 - RULES.rotHealReduction : 1;
    return Math.max(RULES.healMultiplierFloor, this.healReductionFactor * rot);
  }

  /** Heals; returns the applied amount (no overheal). */
  heal(amount: number): number {
    if (this.isDead || amount <= 0) {
      return 0;
    }
    const applied = Math.min(this.maxHealth - this.health, amount * this.healMultiplier);
    if (applied > 0) {
      this.health += applied;
      this.events.onHealed?.(applied);
    }
    return Math.max(0, applied);
  }

  /** Life steal (8.4): limited to 4 % max_health per sliding second (game time). */
  lifeSteal(amount: number, perSecondShare = 0.04): number {
    let window = 0;
    for (const value of this.stealBuckets) {
      window += value;
    }
    const room = Math.max(0, perSecondShare * this.maxHealth - window);
    const granted = Math.min(room, amount);
    if (granted <= 0) {
      return 0;
    }
    this.stealBuckets[this.stealBucket] = (this.stealBuckets[this.stealBucket] ?? 0) + granted;
    return this.heal(granted);
  }

  /** Life costs and corruption drain never kill (8.5): health stays ≥ `floor` (default 1). */
  payLifeCost(amount: number, floor = 1): number {
    const next = Math.max(Math.min(this.health, floor), this.health - amount);
    const paid = this.health - next;
    this.health = next;
    return paid;
  }

  // ------------------------------------------------------------ statuses

  /** Applies an enemy status (6.5). `freeze`, `stun`, `fear` and all others are never applied. */
  applyStatus(id: StatusEffectId, potency: number, duration: number): boolean {
    if (this.isDead || !isPlayerStatus(id)) {
      return false;
    }
    switch (id) {
      case 'bleed': {
        let slot = 0;
        for (let index = 0; index < this.bleedTime.length; index += 1) {
          if ((this.bleedTime[index] ?? 0) <= 0) {
            slot = index;
            break;
          }
          if ((this.bleedPotency[index] ?? 0) < (this.bleedPotency[slot] ?? 0)) {
            slot = index;
          }
        }
        if (!this.hasBleed()) {
          this.bleedTick = this.statusRules.dotTickInterval;
        }
        this.bleedPotency[slot] = potency;
        this.bleedTime[slot] = duration;
        return true;
      }
      case 'burn':
        if (this.burnTime <= 0) {
          this.burnTick = this.statusRules.dotTickInterval;
        }
        this.burnPotency = Math.max(this.burnTime > 0 ? this.burnPotency : 0, potency);
        this.burnTime = duration;
        return true;
      case 'chill': {
        let slot = 0;
        for (let index = 1; index < this.chillTime.length; index += 1) {
          if ((this.chillTime[index] ?? 0) < (this.chillTime[slot] ?? 0)) {
            slot = index;
          }
        }
        this.chillTime[slot] = duration;
        return true;
      }
      case 'slow':
        this.slowTime = Math.max(this.slowTime, duration);
        return true;
      case 'rot':
        this.rotTime = Math.max(this.rotTime, duration);
        return true;
      case 'curse':
        this.curseTime = Math.max(this.curseTime, duration);
        return true;
    }
  }

  private hasBleed(): boolean {
    for (const time of this.bleedTime) {
      if (time > 0) {
        return true;
      }
    }
    return false;
  }

  chillStacks(): number {
    let count = 0;
    for (const time of this.chillTime) {
      count += time > 0 ? 1 : 0;
    }
    return count;
  }

  statusActive(id: PlayerStatusId): boolean {
    switch (id) {
      case 'bleed':
        return this.hasBleed();
      case 'burn':
        return this.burnTime > 0;
      case 'chill':
        return this.chillStacks() > 0;
      case 'slow':
        return this.slowTime > 0;
      case 'rot':
        return this.rotTime > 0;
      case 'curse':
        return this.curseTime > 0;
    }
  }

  /** Movement multiplier from statuses: chill ≤ −40 %, total ≤ −50 % (6.5). */
  speedMultiplier(): number {
    const chill = Math.min(RULES.chillMax, this.chillStacks() * RULES.chillPerStack);
    const slow = this.slowTime > 0 ? RULES.slow : 0;
    return 1 - clamp(1 - (1 - chill) * (1 - slow), 0, 0.5);
  }

  clearStatuses(): void {
    this.bleedTime.fill(0);
    this.bleedPotency.fill(0);
    this.burnTime = 0;
    this.burnPotency = 0;
    this.chillTime.fill(0);
    this.slowTime = 0;
    this.rotTime = 0;
    this.curseTime = 0;
    this.dotCarry = 0;
  }

  // ---------------------------------------------------------------- time

  update(dt: number): void {
    if (dt <= 0 || this.isDead) {
      return;
    }
    this.now += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.untargetable = Math.max(0, this.untargetable - dt);
    this.negateTime = Math.max(0, this.negateTime - dt);
    if (this.negateTime <= 0) {
      this.negateCharges = 0;
    }
    this.parryTime = Math.max(0, this.parryTime - dt);
    this.blockTime = Math.max(0, this.blockTime - dt);
    this.floorTime = Math.max(0, this.floorTime - dt);
    if (this.barrierTime > 0) {
      this.barrierTime -= dt;
      if (this.barrierTime <= 0 && this.barrierValue > 0) {
        this.barrierValue = 0;
        this.events.onBarrierChanged?.(0, RULES.barrierCapShareOfMaxHealth * this.maxHealth);
      }
    }
    this.stealBucketTime += dt;
    while (this.stealBucketTime >= 0.05) {
      this.stealBucketTime -= 0.05;
      this.stealBucket = (this.stealBucket + 1) % this.stealBuckets.length;
      this.stealBuckets[this.stealBucket] = 0;
    }
    this.updateDots(dt);
    for (let index = 0; index < this.chillTime.length; index += 1) {
      this.chillTime[index] = Math.max(0, (this.chillTime[index] ?? 0) - dt);
    }
    this.slowTime = Math.max(0, this.slowTime - dt);
    this.rotTime = Math.max(0, this.rotTime - dt);
    this.curseTime = Math.max(0, this.curseTime - dt);
  }

  /** DoT ticks ignore i-frames, armour and DR, not Vp; they can kill (6.5). */
  private updateDots(dt: number): void {
    const vulnerability = 1 + clamp(this.vulnerability, 0, RULES.vulnerabilityCap);
    if (this.hasBleed()) {
      this.bleedTick -= dt;
      while (this.bleedTick <= 1e-9 && !this.isDead) {
        this.bleedTick += this.statusRules.dotTickInterval;
        let sum = 0;
        for (let index = 0; index < this.bleedTime.length; index += 1) {
          if ((this.bleedTime[index] ?? 0) > 0) {
            sum += this.bleedPotency[index] ?? 0;
          }
        }
        this.dotTick(sum * vulnerability);
      }
    }
    if (this.burnTime > 0) {
      this.burnTick -= dt;
      while (this.burnTick <= 1e-9 && !this.isDead) {
        this.burnTick += this.statusRules.dotTickInterval;
        this.dotTick(this.burnPotency * vulnerability);
      }
    }
    for (let index = 0; index < this.bleedTime.length; index += 1) {
      this.bleedTime[index] = Math.max(0, (this.bleedTime[index] ?? 0) - dt);
    }
    this.burnTime = Math.max(0, this.burnTime - dt);
  }

  private dotTick(value: number): void {
    const total = value + this.dotCarry;
    const amount = Math.floor(total);
    this.dotCarry = total - amount;
    if (amount > 0) {
      this.applyHealthLoss(amount, true);
    }
  }
}
