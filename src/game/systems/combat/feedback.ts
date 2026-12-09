import type { DamageType, EnemyRoleId } from '@/shared/canon';
import { COMBAT_RULES } from './combatRules';

/*
 * Combat feedback as data (COMBAT_SYSTEM.md 11). The renderer (scene) reads
 * `DamageNumberFeed` every frame; the logic never touches Phaser.
 */

/** Setting "Schadenszahlen" (11.2). */
export type DamageNumberMode = 'off' | 'crits_and_player' | 'all' | 'merged';

export type DamageNumberKind = 'hit' | 'crit' | 'dot' | 'player';

const KIND_SCALE: Readonly<Record<DamageNumberKind, number>> = { hit: 1, crit: 1.4, dot: 0.75, player: 1 };

/**
 * Pooled damage numbers (max 80). Hits of the same source on the same target
 * within 0.15 s merge into one number (mode `merged`); a full pool replaces the
 * oldest number. Entries are slots `0..capacity-1` with `alive[slot] === 1`.
 */
export class DamageNumberFeed {
  readonly capacity: number;
  readonly alive: Uint8Array;
  readonly amount: Float64Array;
  readonly x: Float64Array;
  readonly y: Float64Array;
  /** Seconds since spawn (game time). */
  readonly age: Float64Array;
  readonly scale: Float64Array;
  readonly kind: DamageNumberKind[];
  readonly type: DamageType[];
  /** Increments when a slot shows a new number (renderer resets its text then). */
  readonly version: Uint32Array;
  private readonly target: Int32Array;
  private readonly source: Int32Array;
  private readonly mergeUntil: Float64Array;
  private readonly order: Float64Array;
  private counter = 0;
  private now = 0;
  mode: DamageNumberMode = 'merged';

  constructor(capacity: number = COMBAT_RULES.feedback.damageNumberPool) {
    this.capacity = capacity;
    this.alive = new Uint8Array(capacity);
    this.amount = new Float64Array(capacity);
    this.x = new Float64Array(capacity);
    this.y = new Float64Array(capacity);
    this.age = new Float64Array(capacity);
    this.scale = new Float64Array(capacity);
    this.kind = new Array<DamageNumberKind>(capacity).fill('hit');
    this.type = new Array<DamageType>(capacity).fill('physical');
    this.version = new Uint32Array(capacity);
    this.target = new Int32Array(capacity);
    this.source = new Int32Array(capacity);
    this.mergeUntil = new Float64Array(capacity);
    this.order = new Float64Array(capacity);
  }

  /** Adds a number; `source` identifies the weapon/effect for merging (−1 = never merge). */
  push(target: number, source: number, amount: number, kind: DamageNumberKind, type: DamageType, x: number, y: number): void {
    if (this.mode === 'off' || amount <= 0) {
      return;
    }
    if (this.mode === 'crits_and_player' && kind !== 'crit' && kind !== 'player') {
      return;
    }
    if (this.mode === 'merged' && source >= 0) {
      for (let slot = 0; slot < this.capacity; slot += 1) {
        if (this.alive[slot] === 1 && this.target[slot] === target && this.source[slot] === source && this.now <= (this.mergeUntil[slot] ?? 0)) {
          this.amount[slot] = (this.amount[slot] ?? 0) + amount;
          if (kind === 'crit') {
            this.kind[slot] = 'crit';
            this.scale[slot] = KIND_SCALE.crit;
          }
          this.version[slot] = ((this.version[slot] ?? 0) + 1) >>> 0;
          return;
        }
      }
    }
    const slot = this.freeOrOldest();
    this.counter += 1;
    this.alive[slot] = 1;
    this.amount[slot] = amount;
    this.x[slot] = x;
    this.y[slot] = y;
    this.age[slot] = 0;
    this.scale[slot] = KIND_SCALE[kind];
    this.kind[slot] = kind;
    this.type[slot] = type;
    this.target[slot] = target;
    this.source[slot] = source;
    this.mergeUntil[slot] = this.now + COMBAT_RULES.feedback.damageNumberMergeWindow;
    this.order[slot] = this.counter;
    this.version[slot] = ((this.version[slot] ?? 0) + 1) >>> 0;
  }

  private freeOrOldest(): number {
    let oldest = 0;
    let oldestOrder = Number.POSITIVE_INFINITY;
    for (let slot = 0; slot < this.capacity; slot += 1) {
      if (this.alive[slot] !== 1) {
        return slot;
      }
      if ((this.order[slot] ?? 0) < oldestOrder) {
        oldestOrder = this.order[slot] ?? 0;
        oldest = slot;
      }
    }
    return oldest;
  }

  update(dt: number): void {
    this.now += dt;
    const lifetime = COMBAT_RULES.feedback.damageNumberLifetime;
    for (let slot = 0; slot < this.capacity; slot += 1) {
      if (this.alive[slot] === 1) {
        this.age[slot] = (this.age[slot] ?? 0) + dt;
        if ((this.age[slot] ?? 0) >= lifetime) {
          this.alive[slot] = 0;
        }
      }
    }
  }

  get activeCount(): number {
    let count = 0;
    for (let slot = 0; slot < this.capacity; slot += 1) {
      count += this.alive[slot] ?? 0;
    }
    return count;
  }

  clear(): void {
    this.alive.fill(0);
  }
}

/**
 * Hit-stop rule (11.1, DECISIONS C5): 40 ms real time on the death of an
 * elite, region guardian or boss, at most once per 0.5 s of game time. The
 * setting `hit_stop` is applied by `GameClock.setHitStopEnabled`.
 */
export class HitStopGate {
  private lastStop = Number.NEGATIVE_INFINITY;

  /** Returns the hit-stop duration for this kill or 0. */
  onKill(role: EnemyRoleId, now: number): number {
    const rules = COMBAT_RULES.feedback;
    if (!rules.hitStopRoles.includes(role) || now - this.lastStop < rules.hitStopMinGap) {
      return 0;
    }
    this.lastStop = now;
    return rules.hitStopSeconds;
  }

  reset(): void {
    this.lastStop = Number.NEGATIVE_INFINITY;
  }
}
