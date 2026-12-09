import type { ELEMENTAL_DAMAGE_TYPES, StatusEffectId } from '../canon/combat';
import type { EffectDef } from './effects';
import type { WeaponId } from './ids';

/*
 * Combat runtime fields of weapons (WEAPON_SYSTEM.md 2–7, COMBAT 4.2; A5b).
 * Template: `weaponCombatProfiles` of E1. They are grouped in
 * `WeaponDef.combat`, so the combat core reads one object per weapon and the
 * required fields stay required. Block-level extras (`width`, `maxTargets`,
 * `homingRate` …) live on the effect blocks themselves (effects.ts,
 * effectKinds.ts). Times in s, angles in degrees, distances in u.
 */

/** WEAPON 2.3 – what one point of `amount` adds to an attack. */
export const WEAPON_AMOUNT_MODES = [
  'extra_swing',
  'extra_target',
  'extra_projectile',
  'extra_thrust',
  'extra_slam',
  'extra_hit',
  'extra_instance',
] as const;
export type WeaponAmountMode = (typeof WEAPON_AMOUNT_MODES)[number];

/** WEAPON 3 – balancing corridor of the single-target DPS (tests only, never shown). */
export const WEAPON_DPS_PROFILES = ['standard', 'single_target', 'area', 'defensive'] as const;
export type WeaponDpsProfile = (typeof WEAPON_DPS_PROFILES)[number];

export type ElementalDamageType = (typeof ELEMENTAL_DAMAGE_TYPES)[number];

/** Elemental blade: the element changes per swing (WEAPON 7.3, `element_mode: cycle`). */
export interface ElementCycleDef {
  readonly elements: readonly ElementalDamageType[];
  readonly statusByElement: Readonly<Record<ElementalDamageType, StatusEffectId>>;
}

export const WEAPON_TRAIT_KINDS = [
  'every_nth',
  'rupture',
  'conditional_vs_status',
  'orbit_discharge',
  'status_spread_on_death',
  'parallel_copies',
] as const;

/** Merits that are not a plain block change (generic, no per-weapon code). */
export type WeaponTraitDef =
  | {
      /** Every `n`-th attack is stronger or adds projectiles or a block. */
      readonly kind: 'every_nth';
      readonly n: number;
      readonly instanceFactorMul?: number;
      readonly knockbackMul?: number;
      readonly extraProjectiles?: number;
      readonly extraBlock?: EffectDef;
    }
  | {
      /** At `minStacks` of the status the stacks are consumed for `payoutFactor` × hit. */
      readonly kind: 'rupture';
      readonly statusId: StatusEffectId;
      readonly minStacks: number;
      readonly payoutFactor: number;
      readonly perTargetCooldown: number;
    }
  | { readonly kind: 'conditional_vs_status'; readonly statusId: StatusEffectId; readonly bonus: number }
  | { readonly kind: 'orbit_discharge'; readonly interval: number; readonly block: EffectDef }
  | { readonly kind: 'status_spread_on_death'; readonly statusId: StatusEffectId; readonly range: number }
  /** Side copies at these lateral offsets (u) with `sideInstanceFactor`. */
  | { readonly kind: 'parallel_copies'; readonly offsets: readonly number[]; readonly sideInstanceFactor: number };

export type WeaponTraitKind = WeaponTraitDef['kind'];

// Compile-time guard: WEAPON_TRAIT_KINDS lists exactly the trait kinds.
type Expect<T extends true> = T;
export type WeaponTraitKindsAreComplete = Expect<
  [WeaponTraitKind] extends [(typeof WEAPON_TRAIT_KINDS)[number]]
    ? [(typeof WEAPON_TRAIT_KINDS)[number]] extends [WeaponTraitKind]
      ? true
      : false
    : false
>;

export interface WeaponTraitEntry {
  /** Active from this weapon level on (1-based, ≤ `levels.length`). */
  readonly fromLevel: number;
  readonly trait: WeaponTraitDef;
}

/**
 * `WeaponDef.combat`. Block damage `damage.base` is W_base; the combat core
 * multiplies L (`levelFactors[level − 1]`) and Ev (`evolutionFactor`), so
 * `levels[i].damage` = W_base × L × Ev stays a checked display value.
 */
export interface WeaponCombatDef {
  /** L per level index; same length as `levels` (evolutions: one entry, the level-5 factor). */
  readonly levelFactors: readonly number[];
  /** Ev: 1 for base weapons, 1.3 for evolutions (WEAPON 4.1). */
  readonly evolutionFactor: number;
  /** Additive crit chance of this weapon (0–1). */
  readonly critChanceBonus: number;
  /** Additive crit damage of this weapon (≥ 0). */
  readonly critDamageBonus: number;
  readonly amountMode: WeaponAmountMode;
  /** Share of an additional instance relative to the main attack (0–1]. */
  readonly amountEfficiency: number;
  /** Spread of additional instances in degrees (thrusts, projectiles). */
  readonly amountSpread: number;
  readonly elementCycle?: ElementCycleDef;
  readonly traits: readonly WeaponTraitEntry[];
  readonly dpsProfile: WeaponDpsProfile;
  /** ST-DPS at level 1 from WEAPON 5–7 (balancing reference, tests). */
  readonly referenceStDps: number;
  /** Part of the start pool of new weapons (WEAPON 11). */
  readonly startPool: boolean;
  /** Evolution results: the base weapon (never offered as a new weapon). */
  readonly evolvesFrom?: WeaponId;
  /** Old placeholder id that stands for this real weapon (never offered). */
  readonly aliasOf?: WeaponId;
}
