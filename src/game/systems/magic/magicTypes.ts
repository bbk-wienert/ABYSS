import type { EffectDef } from '@/shared/content';
import type { ElementalType, MisfireId, ReactionId, ShadowStateId } from '@/data/abilities';
import type { CastContext, CombatSystem } from '../combat';

/*
 * Interfaces between the magic system and its hosts. The GameScene (or a test
 * harness) implements `MagicHostPort`; the combat system is used through the
 * narrow `MagicCombatPort` (casts, grid queries, statuses, orbit hits).
 */

/** The parts of the combat system the magic system uses (read + castEffect). */
export type MagicCombatPort = Pick<
  CombatSystem,
  'castEffect' | 'grid' | 'targets' | 'statuses' | 'hits' | 'endInstance' | 'nthNearest' | 'player' | 'now'
>;

/** Path resources owned by other systems (canon 8.4); mana is owned by the magic system. */
export type HostResourceId = 'resolve' | 'resonance' | 'spark';

/** Player side as seen by the magic system. Called in hot paths: no allocation. */
export interface MagicHostPort {
  x(): number;
  y(): number;
  /** Unit vector of the facing direction. */
  facingX(): number;
  facingY(): number;
  /** Cursor position in world units (class abilities, ultimates). */
  cursorX(): number;
  cursorY(): number;
  /** Player level for class formulas `a + b × Lv` (CLASS 1.3). */
  playerLevel(): number;
  resource(id: HostResourceId): number;
  spendResource(id: HostResourceId, amount: number): void;
  /** Union: attunement (`attunement`, canon 8.4) is active. */
  isAttuned(): boolean;
  /** Starts attunement (ultimate `accord`); the host adds `resonant_edge` seconds. */
  startAttunement(duration: number): void;
  /** Blocks that act on the player (`buff`, `barrier`, `heal`, `resource`). */
  applySelfEffect(block: EffectDef, damageFactor: number): void;
  /** Chaos misfire `backlash` (MAGIC 9.2): never direct damage, never loss of control. */
  applyPlayerStatus(id: 'curse', duration: number): void;
}

export type WaitReason = 'none' | 'mana' | 'target';
export type ClassAbilityFailure = 'resource' | 'cooldown';
export type ClassAbilityResult = 'cast' | 'buffered' | 'cooldown' | 'unavailable';

/** Slot id of events for the class ability and the ultimate. */
export const CLASS_ABILITY_SLOT = -1;
export const ULTIMATE_SLOT = -2;

/** Events of the magic system (HUD, audio, VFX). Every method is optional. */
export interface MagicEventSink {
  onCast?(abilityId: string, slot: number): void;
  /** Wait state of an ability slot changed (HUD: darkened icon with reason, MAGIC 16.10). */
  onWaitChanged?(slot: number, reason: WaitReason): void;
  /** Class ability failed after the input buffer (mana bar blinks, short sound, MAGIC 1.3 rule 5). */
  onClassAbilityFailed?(reason: ClassAbilityFailure): void;
  onMisfire?(abilityId: string, misfire: MisfireId): void;
  /** `damageMultiplier` of the triggering hit (applied by the hook or as bonus hit). */
  onReaction?(reaction: ReactionId, target: number, x: number, y: number, damageMultiplier: number): void;
  onLeadElementChanged?(element: ElementalType): void;
  onShadowStateChanged?(state: ShadowStateId): void;
}

/** Stats of other systems that change magic (maintained by class/progression). Mutable, reused. */
export class MagicStats {
  /** Attribute `cooldown_reduction` (capped by `magicRules.cooldownReductionCap`). */
  cooldownReduction = 0;
  /** Attribute `resource_gain` (mana regeneration and mana from hits). */
  resourceGain = 0;
  /** Additional reaction damage of reward reactions (e.g. `elemental_flow` +0.25). */
  reactionBonus = 0;
}

/** Reused cast context passed to `combat.castEffect`. */
export class MutableCastContext implements CastContext {
  originX = 0;
  originY = 0;
  dirX = 1;
  dirY = 0;
  targetId = -1;
  damageFactor = 1;

  set(originX: number, originY: number, dirX: number, dirY: number, targetId: number, damageFactor: number): this {
    this.originX = originX;
    this.originY = originY;
    this.dirX = dirX;
    this.dirY = dirY;
    this.targetId = targetId;
    this.damageFactor = damageFactor;
    return this;
  }
}
