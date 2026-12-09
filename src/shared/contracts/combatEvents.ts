import type { DamageType, HitClass, StatusEffectId } from '../canon/combat';
import type { BossId, EnemyRoleId } from '../canon/world';
import type { EnemyId, WeaponId } from '../content/ids';

/*
 * Combat event stream inside src/game (COMBAT_SYSTEM.md 14, E1 wish; A5b).
 * Producers: combat core (hits, kills, statuses, stagger) and player defense
 * (player events). Consumers: progression (essence), magic (resources,
 * reactions), enemies, feedback, sounds, run statistics.
 *
 * Rules:
 * - Game-internal and synchronous: never on the UI bus (hits come many times
 *   per frame). React learns about them only through the throttled HUD
 *   snapshots, `bossBarUpdated` and `runEnded` (TA 9.2).
 * - Allocation-free: payload objects are reused by the producer and only
 *   valid during the call; copy what you keep. Every listener method is
 *   optional; listeners never throw into the combat core.
 * - Target ids are the dense integer ids of `CombatTargetAdapter`.
 * The combat core's classes (`HitEventData`, `KillEventData` …) satisfy these
 * interfaces structurally.
 */

export interface CombatHitEvent {
  readonly target: number;
  readonly x: number;
  readonly y: number;
  /** Final integer damage after all formulas. */
  readonly amount: number;
  readonly isCrit: boolean;
  /** Damage type with the largest share (colour of the number). */
  readonly primaryType: DamageType;
  readonly hitClass: HitClass;
  /** Weapon slot or −1 for other sources (abilities, reactions, relics). */
  readonly weaponSlot: number;
  readonly weaponId: WeaponId | null;
  /** `effectId` (`EffectId`) of the block that hit; null for sources without a block. */
  readonly effectId: string | null;
  /** Ticks of zones and auras (no path resources, COMBAT 10). */
  readonly isTick: boolean;
  readonly killed: boolean;
}

export interface CombatDotTickEvent {
  readonly target: number;
  readonly x: number;
  readonly y: number;
  readonly amount: number;
  readonly status: StatusEffectId;
  readonly killed: boolean;
}

export interface CombatKillEvent {
  readonly target: number;
  readonly role: EnemyRoleId;
  readonly x: number;
  readonly y: number;
  /** Killing weapon slot or −1 (status, other source). */
  readonly weaponSlot: number;
  readonly byStatus: StatusEffectId | null;
  /**
   * False for kills by enemy or environment effects (`hits_enemies`) when the
   * player has not hit the target within `hitsEnemiesKillCreditWindow` (canon
   * 8.7): no essence, no kill count, no player triggers.
   */
  readonly creditedToPlayer: boolean;
}

/** `combat:*` events of the enemy side. */
export interface CombatEventListener {
  onHit?(event: CombatHitEvent): void;
  onDotTick?(event: CombatDotTickEvent): void;
  onKill?(event: CombatKillEvent): void;
  onStatusApplied?(target: number, status: StatusEffectId, stacks: number): void;
  onStatusExpired?(target: number, status: StatusEffectId): void;
  /** `combat:boss_staggered` (boss or region guardian); `duration` in game seconds. */
  onBossStaggered?(target: number, duration: number, bossId?: BossId): void;
  /** Request for a hit-stop (COMBAT 11.1), wired to `GameClock.hitStop`. */
  onHitStop?(seconds: number): void;
}

/** Why a hit on the player did nothing (COMBAT 8). */
export const PLAYER_NEGATE_REASONS = ['iframes', 'veil', 'negate', 'parry', 'block', 'barrier'] as const;
export type PlayerNegateReason = (typeof PLAYER_NEGATE_REASONS)[number];

/** `combat:player_*` events of the player defense. */
export interface PlayerCombatEventListener {
  /**
   * `combat:player_damaged`: `health` = remaining health; `source` = attacking
   * enemy, null for DoT ticks, environment and self costs.
   */
  onDamaged?(amount: number, health: number, isDot: boolean, source?: EnemyId | null): void;
  onNegated?(reason: PlayerNegateReason): void;
  /** `combat:player_healed`: effective amount after caps (0 is not sent). */
  onHealed?(amount: number): void;
  onBarrierChanged?(value: number, max: number): void;
  onParry?(): void;
  onRevived?(revivesLeft: number): void;
  /** `combat:player_died`: no revive left; the run core ends the run (`runEnded` defeat). */
  onDied?(): void;
}
