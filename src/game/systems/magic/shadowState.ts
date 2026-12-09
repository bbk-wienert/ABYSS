import { magicRules, type ShadowStateId } from '@/data/abilities';

/*
 * Shadow states of the player (MAGIC 10.2, player_state `concealed` /
 * `exposed`): concealed after 1.0 s without an enemy within 150 u and 1.5 s
 * without a hit taken, or for 0.8 s after a dash; exposed for 1.5 s after a
 * hit taken or an enemy within 50 u. The proximity flags come from the host
 * (spatial grid, at most every 0.2 s). Shadow spells read the state at cast
 * time (snapshot).
 */

export type ShadowRules = typeof magicRules.shadow;

export class ShadowStateTracker {
  readonly rules: ShadowRules;
  private sinceNear: number;
  private sinceHit: number;
  private dashLeft = 0;
  private exposedLeft = 0;
  private current: ShadowStateId = 'neutral';

  constructor(rules: ShadowRules = magicRules.shadow) {
    this.rules = rules;
    this.sinceNear = rules.concealNoEnemyTime;
    this.sinceHit = rules.concealNoHitTime;
  }

  get state(): ShadowStateId {
    return this.current;
  }

  /** Damage factor of shadow spells in the current state. */
  get damageFactor(): number {
    if (this.current === 'concealed') {
      return 1 + this.rules.concealedBonus;
    }
    return this.current === 'exposed' ? 1 - this.rules.exposedMalus : 1;
  }

  /** The player took a hit: concealment ends at once, exposed for the hold time. */
  onPlayerHit(): void {
    this.sinceHit = 0;
    this.dashLeft = 0;
    this.exposedLeft = this.rules.exposedHold;
    this.current = 'exposed';
  }

  onDash(): void {
    this.dashLeft = this.rules.dashConcealTime;
    this.current = 'concealed';
  }

  /**
   * Advances the timers. `enemyNear` (within `concealRadius`) and
   * `enemyContact` (within `contactRadius`) are the result of the last
   * proximity check. Returns true when the state changed.
   */
  update(dt: number, enemyNear: boolean, enemyContact: boolean): boolean {
    const rules = this.rules;
    this.sinceNear = enemyNear ? 0 : this.sinceNear + dt;
    this.sinceHit += dt;
    this.dashLeft = Math.max(0, this.dashLeft - dt);
    this.exposedLeft = enemyContact ? rules.exposedHold : Math.max(0, this.exposedLeft - dt);
    let next: ShadowStateId = 'neutral';
    if (this.dashLeft > 0) {
      next = 'concealed';
    } else if (this.exposedLeft > 0) {
      next = 'exposed';
    } else if (this.sinceNear >= rules.concealNoEnemyTime - 1e-9 && this.sinceHit >= rules.concealNoHitTime - 1e-9) {
      next = 'concealed';
    }
    const changed = next !== this.current;
    this.current = next;
    return changed;
  }

  reset(): void {
    this.sinceNear = this.rules.concealNoEnemyTime;
    this.sinceHit = this.rules.concealNoHitTime;
    this.dashLeft = 0;
    this.exposedLeft = 0;
    this.current = 'neutral';
  }
}
