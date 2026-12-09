import type { EnemyRoleId, HitClass, PathId } from '@/shared/canon';
import type { ResonanceHitKind } from '@/shared/events';
import type { PathResourceRules } from '@/data/player';

/*
 * Path resources besides mana and the spark (canon 8.4, COMBAT 10):
 * `resolve` (Steel), `resonance` with attunement (Union) and the spark of
 * every class. Mana belongs to the magic system. Pure logic in game time,
 * no allocation. Interim owner: run core (C3) until the class system (I1).
 */

const EPSILON = 1e-9;

/** Per-second gain budget (refills linearly up to `cap`, like the mana hit cap). */
class GainBudget {
  private cap = 0;
  private left = 0;

  setCap(cap: number): void {
    this.cap = cap;
    this.left = cap;
  }

  update(dt: number): void {
    this.left = Math.min(this.cap, this.left + this.cap * dt);
  }

  /** Takes up to `amount`; returns what was granted. */
  take(amount: number): number {
    const granted = Math.max(0, Math.min(this.left, amount));
    this.left -= granted;
    return granted;
  }
}

export class PathResources {
  readonly path: PathId;
  private readonly rules: PathResourceRules;
  private resolveValue = 0;
  private resonanceValue = 0;
  private sparkValue = 0;
  private attunementLeft = 0;
  private attunementTotal = 0;
  private readonly resolveBudget = new GainBudget();
  private readonly switchBudget = new GainBudget();
  private readonly hybridBudget = new GainBudget();
  private sinceDealtHit = Number.POSITIVE_INFINITY;
  private sinceResonanceGain = Number.POSITIVE_INFINITY;
  private lastPhysical = Number.NEGATIVE_INFINITY;
  private lastMagical = Number.NEGATIVE_INFINITY;
  private now = 0;
  private lastKind: ResonanceHitKind | null = null;
  /** `resource_gain` (resolve, resonance) and `spark_gain` attributes. */
  resourceGain = 0;
  sparkGain = 0;
  /** Extra attunement seconds (`resonant_edge`), read when attunement starts. */
  attunementBonusSeconds = 0;
  /** Increments on every change a HUD element may show (attunement start/end). */
  revision = 0;

  constructor(path: PathId, rules: PathResourceRules) {
    this.path = path;
    this.rules = rules;
    this.reset();
  }

  get max(): number {
    return this.rules.max;
  }

  get resolve(): number {
    return this.resolveValue;
  }

  get resonance(): number {
    return this.resonanceValue;
  }

  get spark(): number {
    return this.sparkValue;
  }

  get sparkMax(): number {
    return this.rules.max;
  }

  get isAttuned(): boolean {
    return this.attunementLeft > 0;
  }

  get attunementRemaining(): number {
    return this.attunementLeft;
  }

  get attunementDuration(): number {
    return this.attunementTotal;
  }

  /** Kind of the last physical/magical hit (union seals, UI 9.5.1). */
  get lastHitKind(): ResonanceHitKind | null {
    return this.lastKind;
  }

  /** Resolve/resonance is decaying right now (UI 9.5.1 „Verfall“). */
  get isDecaying(): boolean {
    if (this.path === 'steel') {
      return this.resolveValue > 0 && this.sinceDealtHit >= this.rules.resolve.decayDelay;
    }
    if (this.path === 'union') {
      return this.resonanceValue > 0 && !this.isAttuned && this.sinceResonanceGain >= this.rules.resonance.decayDelay;
    }
    return false;
  }

  /** Value of a host resource for the magic system (`MagicHostPort.resource`). */
  value(id: 'resolve' | 'resonance' | 'spark'): number {
    return id === 'resolve' ? this.resolveValue : id === 'resonance' ? this.resonanceValue : this.sparkValue;
  }

  spend(id: 'resolve' | 'resonance' | 'spark', amount: number): void {
    if (id === 'resolve') {
      this.resolveValue = Math.max(0, this.resolveValue - amount);
    } else if (id === 'resonance') {
      this.resonanceValue = Math.max(0, this.resonanceValue - amount);
    } else {
      this.sparkValue = Math.max(0, this.sparkValue - amount);
    }
  }

  /** Resource effects of abilities and relics (`resource` blocks). */
  add(id: 'resolve' | 'resonance' | 'spark', amount: number): void {
    const max = this.rules.max;
    if (id === 'resolve') {
      this.resolveValue = Math.min(max, this.resolveValue + amount);
    } else if (id === 'resonance') {
      this.addResonance(amount);
    } else {
      this.sparkValue = Math.min(max, this.sparkValue + amount);
    }
  }

  /** A hit the player dealt (COMBAT 10 hit classes; ticks and class `none` never count). */
  onHitDealt(hitClass: HitClass, isWeaponHit: boolean, isTick: boolean): void {
    if (isTick || hitClass === 'none') {
      return;
    }
    this.sinceDealtHit = 0;
    if (this.path === 'steel') {
      if (isWeaponHit && hitClass === 'physical') {
        const gain = this.budgeted(this.resolveBudget, this.rules.resolve.perWeaponHit);
        this.resolveValue = Math.min(this.rules.max, this.resolveValue + gain);
      }
      return;
    }
    if (this.path !== 'union') {
      return;
    }
    const rules = this.rules.resonance;
    if (hitClass === 'hybrid') {
      this.addResonance(this.budgeted(this.hybridBudget, rules.hybridGain));
      return;
    }
    const isPhysical = hitClass === 'physical';
    const other = isPhysical ? this.lastMagical : this.lastPhysical;
    if (isPhysical) {
      this.lastPhysical = this.now;
    } else {
      this.lastMagical = this.now;
    }
    this.lastKind = isPhysical ? 'physical' : 'magical';
    if (this.now - other <= rules.switchWindow) {
      // The switch is used up: the next gain needs a new opposite hit.
      if (isPhysical) {
        this.lastMagical = Number.NEGATIVE_INFINITY;
      } else {
        this.lastPhysical = Number.NEGATIVE_INFINITY;
      }
      this.addResonance(this.budgeted(this.switchBudget, rules.switchGain));
    }
  }

  /** The player took a hit (resolve +3). */
  onHitTaken(): void {
    if (this.path === 'steel') {
      this.resolveValue = Math.min(this.rules.max, this.resolveValue + this.rules.resolve.perHitTaken * this.resourceFactor());
    }
  }

  /** An enemy died with credit for the player (resolve +1, spark by role). */
  onKill(role: EnemyRoleId): void {
    if (this.path === 'steel') {
      this.resolveValue = Math.min(this.rules.max, this.resolveValue + this.rules.resolve.perKill * this.resourceFactor());
    }
    const spark = this.rules.spark;
    const base = role === 'elite' ? spark.perElite : role === 'miniboss' ? spark.perMiniboss : role === 'boss' ? 0 : spark.perNormalKill;
    if (base > 0) {
      this.sparkValue = Math.min(this.rules.max, this.sparkValue + base * (1 + Math.max(0, this.sparkGain)));
    }
  }

  /** Starts attunement (`accord` ultimate or full resonance) for `duration` + bonus seconds. */
  startAttunement(duration: number): void {
    const total = duration + Math.max(0, this.attunementBonusSeconds);
    this.attunementLeft = Math.max(this.attunementLeft, total);
    this.attunementTotal = this.attunementLeft;
    this.revision += 1;
  }

  update(dt: number): void {
    if (dt <= 0) {
      return;
    }
    this.now += dt;
    this.sinceDealtHit += dt;
    this.sinceResonanceGain += dt;
    this.resolveBudget.update(dt);
    this.switchBudget.update(dt);
    this.hybridBudget.update(dt);
    if (this.attunementLeft > 0) {
      this.attunementLeft = Math.max(0, this.attunementLeft - dt);
      if (this.attunementLeft <= EPSILON) {
        this.attunementLeft = 0;
        this.attunementTotal = 0;
        this.revision += 1;
      }
    }
    if (this.path === 'steel') {
      const decaying = decayTime(this.sinceDealtHit, this.rules.resolve.decayDelay, dt);
      this.resolveValue = Math.max(0, this.resolveValue - this.rules.resolve.decayPerSecond * decaying);
    }
    if (this.path === 'union' && !this.isAttuned) {
      const decaying = decayTime(this.sinceResonanceGain, this.rules.resonance.decayDelay, dt);
      this.resonanceValue = Math.max(0, this.resonanceValue - this.rules.resonance.decayPerSecond * decaying);
    }
  }

  reset(): void {
    this.resolveValue = 0;
    this.resonanceValue = 0;
    this.sparkValue = 0;
    this.attunementLeft = 0;
    this.attunementTotal = 0;
    this.resolveBudget.setCap(this.rules.resolve.hitGainCapPerSecond);
    this.switchBudget.setCap(this.rules.resonance.switchGainCapPerSecond);
    this.hybridBudget.setCap(this.rules.resonance.hybridGainCapPerSecond);
    this.sinceDealtHit = Number.POSITIVE_INFINITY;
    this.sinceResonanceGain = Number.POSITIVE_INFINITY;
    this.lastPhysical = Number.NEGATIVE_INFINITY;
    this.lastMagical = Number.NEGATIVE_INFINITY;
    this.lastKind = null;
    this.now = 0;
  }

  private resourceFactor(): number {
    return 1 + Math.max(0, this.resourceGain);
  }

  /** Gain × resource factor, limited by the per-second budget (the cap counts final gains). */
  private budgeted(budget: GainBudget, base: number): number {
    return budget.take(base * this.resourceFactor());
  }

  private addResonance(amount: number): void {
    if (amount <= 0 || this.isAttuned) {
      return;
    }
    this.sinceResonanceGain = 0;
    this.resonanceValue = Math.min(this.rules.max, this.resonanceValue + amount);
    if (this.resonanceValue >= this.rules.max - EPSILON) {
      this.resonanceValue = 0;
      this.startAttunement(this.rules.attunement.duration);
    }
  }
}

/** Seconds of this frame (`dt`) that lie after the decay delay. */
function decayTime(sinceGain: number, delay: number, dt: number): number {
  return Math.max(0, Math.min(dt, sinceGain - delay));
}
