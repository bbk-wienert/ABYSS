import type { AttributeId } from '../canon/attributes';
import type { ContentRef } from './contentBundle';
import type { EffectDef, EffectDefOf } from './effects';
import type { AbilityId } from './ids';

/*
 * Cast rules and evolutions of abilities (MAGIC_SYSTEM.md 4–17, CLASS 4–6;
 * A5b). Template: `abilityCastProfiles` of H1. Grouped in `AbilityDef.cast`,
 * so required fields stay required; optional until the ability data migrate.
 * Per-level lists: index = level − 1 (shorter lists repeat their last entry).
 */

/** Where the cast originates (MAGIC 17 `targeting`, COMBAT 12.1). */
export const CAST_ORIGINS = ['player', 'target', 'cursor'] as const;
export type CastOrigin = (typeof CAST_ORIGINS)[number];

/** Chaos spells (MAGIC 9.2). */
export interface ChaosCastRules {
  /** Bounces per level: inclusive range [min, max], rolled per cast. */
  readonly jumpsByLevel: readonly (readonly [number, number])[];
  readonly jumpRange: number;
  /** Chance per bounce to split off an extra 1-bounce chain (0–1). */
  readonly splitChanceByLevel: readonly number[];
  /** Chance per hit to apply the cast's random status (0–1). */
  readonly statusChance: number;
}

export interface OrbitCastRules {
  /** Lifetime of the orbit per level (s); `duration` scales it. */
  readonly durationByLevel: readonly number[];
  /** Every orb discharges on an enemy near it (e.g. `storm_orbs` level 5). */
  readonly discharge?: {
    readonly fromLevel: number;
    readonly interval: number;
    readonly range: number;
    readonly block: EffectDef;
  };
}

/** While the ability is active, weapon hits fire another ability (`accord`). */
export interface WeaponHitEchoRules {
  /** Ability whose current-level blocks are fired (e.g. `sickle_wave`). */
  readonly abilityId: AbilityId;
  readonly factorByLevel: readonly number[];
  readonly maxPerSecond: number;
}

/** `AbilityDef.cast`: how the magic system casts the ability. */
export interface AbilityCastDef {
  readonly origin: CastOrigin;
  /** Range in which targets are acquired (`nearest`, `densest`, misfire `scatter`). */
  readonly acquireRange: number;
  /** Without a target in range the spell holds (no cost, MAGIC rule 4). */
  readonly requiresTarget: boolean;
  /** Distinct targets / positions per cast per level; default 1. */
  readonly castCountByLevel?: readonly number[];
  /** `densest`: random samples and the radius used to count enemies around a sample. */
  readonly densest?: { readonly samples: number; readonly radius: number };
  /** `cursor`: maximum distance of the cast point from the player. */
  readonly cursorMaxRange?: number;
  /** Class formula `a + b × Lv` (CLASS 1.3): `a` is the block base, `b` this value. */
  readonly perPlayerLevel?: number;
  /** Union imbue of this spell (MAGIC 12.2); missing = the spell does not imbue. */
  readonly imbue?: EffectDefOf<'imbue'>;
  readonly chaos?: ChaosCastRules;
  /** Shadow spell: per-level blocks used while concealed (`null` = same as normal). */
  readonly shadow?: { readonly concealedEffectsByLevel: readonly (readonly EffectDef[] | null)[] };
  readonly orbit?: OrbitCastRules;
  /** Only blocks whose main damage type is the lead element are cast (`element_shift`). */
  readonly selectByLeadElement?: boolean;
  /** Advances the lead element before casting (`element_shift`). */
  readonly advancesLeadElement?: boolean;
  /** Ultimate: a second field at the nearest elite, else the densest group, from this level. */
  readonly secondFieldFromLevel?: number;
  /** Union class ability costs no resonance during attunement (`sickle_wave`). */
  readonly freeDuringAttunement?: boolean;
  /** Projectiles come back from their end point from this level on. */
  readonly returnFromLevel?: number;
  /** Starts attunement for this many seconds per level (`accord`). */
  readonly attunementByLevel?: readonly number[];
  readonly weaponHitEcho?: WeaponHitEchoRules;
}

/**
 * MAGIC 15.1 – ability evolution, like `WeaponEvolutionDef`. Without the
 * partner in the run it is never offered. Offers need `readyEvolutions` for
 * abilities (roguelite-progression-specialist).
 */
export interface AbilityEvolutionDef {
  /** `passive:<id>` (or another `kind:id`) or an attribute id. */
  readonly partner: ContentRef | AttributeId;
  readonly resultId: AbilityId;
}
