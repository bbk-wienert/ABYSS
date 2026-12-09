import type { DamageType, EnemyRoleId, HitClass, StatusEffectId } from '@/shared/canon';
import type { WeaponId } from '@/shared/content';
import { DAMAGE_TYPE_COUNT } from './combatRules';
import type { StaggerProfile } from './stagger';

/*
 * Interfaces between the combat core and its hosts. The GameScene (or a test
 * harness) implements the adapters; enemies (G1) own positions and health,
 * the combat system owns statuses, stagger, registries and weapon timers.
 * Target ids are dense integers in [0, capacity) (e.g. enemy pool indices).
 */

/** Enemy side as seen by the combat system. All getters are called in hot paths: no allocation. */
export interface CombatTargetAdapter {
  /** Upper bound of target ids. */
  readonly capacity: number;
  /** Number of active targets and the id at a dense index (for the per-frame grid rebuild). */
  activeCount(): number;
  activeIdAt(index: number): number;
  /** False for free slots and dying targets (pipeline step 2). */
  isAlive(id: number): boolean;
  x(id: number): number;
  y(id: number): number;
  radius(id: number): number;
  health(id: number): number;
  /** Subtracts `amount` (integer) and returns the remaining health; ≤ 0 means dead. */
  applyDamage(id: number, amount: number): number;
  role(id: number): EnemyRoleId;
  armor(id: number): number;
  resistance(id: number, type: DamageType): number;
  knockbackResist(id: number): number;
  /** Knockback impulse: velocity in u/s for `duration` game seconds (ends at obstacles, 7.5). */
  applyImpulse(id: number, velocityX: number, velocityY: number, duration: number): void;
  /** Boss/region guardian data or null (7.6). Read once per target and cached. */
  staggerProfile(id: number): StaggerProfile | null;
  /** False during attacks with `staggerable: false` and phase changes. */
  canBeStaggered(id: number): boolean;
}

/** Offensive values of the player, maintained by the class/progression systems. Mutable, reused. */
export class CombatOffenseStats {
  /** P: attribute `damage` and tag-bound bonuses (4.3). */
  power = 0;
  readonly powerByType = new Float64Array(DAMAGE_TYPE_COUNT);
  conditional = 0;
  corruption = 0;
  critChance = 0.05;
  critDamage = 1.5;
  attackSpeed = 0;
  area = 0;
  amount = 0;
  duration = 0;
  projectileSpeed = 0;
  lifeSteal = 0;
}

/** Player side: position, aim and stats. */
export interface CombatPlayerPort {
  readonly stats: CombatOffenseStats;
  x(): number;
  y(): number;
  radius(): number;
  /** Unit vector of the facing direction (mouse or movement, WEAPON 2.2). */
  facingX(): number;
  facingY(): number;
  /** Unit vector towards the mouse cursor. */
  aimX(): number;
  aimY(): number;
  /** Option "Auto-Zielen": `cursor` weapons behave like `nearest`. */
  autoAim(): boolean;
  /** Life steal and weapon heals (8.4); the host applies heal multiplier and caps. */
  heal(amount: number): void;
}

/** Reused payload of `onHit`; copy what you keep. */
export class HitEventData {
  target = -1;
  x = 0;
  y = 0;
  amount = 0;
  isCrit = false;
  /** Damage type with the largest share (colour of the number). */
  primaryType: DamageType = 'physical';
  hitClass: HitClass = 'none';
  /** Weapon (or -1 for other sources) and its id. */
  weaponSlot = -1;
  weaponId: WeaponId | null = null;
  /**
   * `effectId` of the block that hit (C3: damage per source for spells,
   * `shakeClass` lookup); null for sources without a block.
   */
  effectId: string | null = null;
  /** Ticks of zones/auras do not count for path resources (COMBAT 10). */
  isTick = false;
  killed = false;
}

export class DotEventData {
  target = -1;
  x = 0;
  y = 0;
  amount = 0;
  status: StatusEffectId = 'bleed';
  killed = false;
}

export class KillEventData {
  target = -1;
  role: EnemyRoleId = 'swarm';
  x = 0;
  y = 0;
  /** Killing weapon slot or -1 (status, other source). */
  weaponSlot = -1;
  byStatus: StatusEffectId | null = null;
  /**
   * False for kills by enemy/environment effects (`hits_enemies`) when the
   * player has not hit the target within the last 2 s (canon 8.7): no essence,
   * no player triggers.
   */
  creditedToPlayer = true;
}

/** Events of the combat core (COMBAT 14). Every method is optional. */
export interface CombatEventSink {
  onHit?(event: HitEventData): void;
  onDotTick?(event: DotEventData): void;
  onKill?(event: KillEventData): void;
  onStatusApplied?(target: number, status: StatusEffectId, stacks: number): void;
  onBossStaggered?(target: number, duration: number): void;
  /** Request for a hit-stop (11.1); wire to `GameClock.hitStop`. */
  onHitStop?(seconds: number): void;
}

/** Per weapon slot: parameters a class trait may set (WEAPON 10.1). */
export interface WeaponSlotParams {
  readonly allowedElements?: readonly ('fire' | 'frost' | 'lightning')[];
}
