import type { AttributeId } from '../canon/attributes';
import type { ClassId } from '../canon/classes';
import type { DamageType, PlayerStateId } from '../canon/combat';
import type { SchoolId } from '../canon/magic';
import type { PathId } from '../canon/paths';
import type { AbilityActivation } from '../canon/progression';
import type { CostResourceId } from '../canon/resources';
import type { EnemyKindTag, Tag } from '../canon/tags';
import type { AbilityTargetingMode, TargetingMode, WeaponFamilyId } from '../canon/weapons';
import type {
  BossId,
  EnemyRoleId,
  RegionEventId,
  RegionId,
  RegionMechanicId,
} from '../canon/world';
import type { AbilityCastDef, AbilityEvolutionDef } from './abilityDefinitions';
import type { ContentRef } from './contentBundle';
import type { DamageShare, EffectDef } from './effects';
import type { EnemyBehaviorDef } from './enemyDefinitions';
import type { AbilityId, EnemyId, MusicPieceId, SoundRef, SpecializationId, TextKey, WeaponId } from './ids';
import type { AttributeModifier } from './modifiers';
import type { WeaponCombatDef } from './weaponDefinitions';
import type { BeatDef, RegionMapDef, RegionSpawnProfileDef } from './worldDefinitions';

/*
 * M1 core definitions. Units: time in seconds, distances in px, percentages as
 * decimals (canon 8.1). Fields are camelCase in code; design documents may use
 * snake_case for the same field. Specialists extend these interfaces only via
 * the software architect (docs/TECHNICAL_ARCHITECTURE.md, "Datenarchitektur").
 *
 * M2 extensions (TA 17.6): fields of the M2 core are required (an empty list
 * is allowed); optional fields only apply to some definitions or follow later
 * (M3). The validation checks optional fields whenever they are present.
 */

/** Canon 8.3 – base value and cap of a player attribute. */
export interface AttributeDef {
  readonly id: AttributeId;
  readonly base: number;
  /** `null` = no cap. */
  readonly cap: number | null;
}

export interface ClassDef {
  readonly id: ClassId;
  readonly path: PathId;
  readonly nameKey: TextKey;
  readonly descriptionKey: TextKey;
  readonly isStarter: boolean;
  readonly startWeaponId: WeaponId;
  /** Required from the class milestone on; optional for M1 placeholders. */
  readonly classAbilityId?: AbilityId;
  readonly ultimateId?: AbilityId;
  /** Required for arcane and union classes, forbidden for steel. */
  readonly primarySchool?: SchoolId;
  readonly secondarySchool?: SchoolId;
  readonly attributeModifiers: readonly AttributeModifier[];
  readonly tags: readonly Tag[];
  /** M2: player states this class can show (canon 8.7). */
  readonly playerStates: readonly PlayerStateId[];
  /** M2: specializations of this class (`SpecializationDef.classId` must match). */
  readonly specializations: readonly SpecializationId[];
  /** M2: class traits as effect blocks. */
  readonly traitEffects: readonly EffectDef[];
  /**
   * CLASS_SYSTEM.md 3.3, PROGRESSION 2.5.4: weapon families whose new weapons
   * get the offer weight ×`weights.leadWeapon`. Every family must be allowed
   * for the class path (canon 8.14). May be empty.
   */
  readonly leadWeaponFamilies: readonly WeaponFamilyId[];
}

export interface WeaponLevelDef {
  readonly damage: number;
  /** Seconds between two automatic attacks. */
  readonly attackInterval: number;
  readonly modifiers?: readonly AttributeModifier[];
  /** M2: effect blocks of this level. */
  readonly effects: readonly EffectDef[];
}

/** Without the partner in the run the evolution is never offered. */
export interface WeaponEvolutionDef {
  readonly partner: ContentRef | AttributeId;
  readonly resultId: WeaponId;
}

export interface WeaponDef {
  readonly id: WeaponId;
  readonly family: WeaponFamilyId;
  readonly nameKey: TextKey;
  readonly descriptionKey: TextKey;
  readonly targeting: TargetingMode;
  readonly damageSplit: readonly DamageShare[];
  /** Index 0 = level 1. Length = max level (≤ canon maximum). */
  readonly levels: readonly WeaponLevelDef[];
  readonly tags: readonly Tag[];
  /**
   * M2: offer weight instead of a rarity (Q14); `luck` does not affect it.
   * One of `WEAPON_BASE_WEIGHTS` (100 / 70 / 45), checked by the validation.
   */
  readonly baseWeight: number;
  /** Only weapons that evolve. */
  readonly evolution?: WeaponEvolutionDef;
  readonly synergyTags: readonly Tag[];
  /** A5b: combat runtime fields (weaponDefinitions.ts); required once E1 data migrated. */
  readonly combat?: WeaponCombatDef;
}

export interface AbilityCost {
  readonly resource: CostResourceId;
  readonly amount: number;
}

export interface AbilityLevelDef {
  readonly damage: number;
  readonly cooldown: number;
  readonly cost?: AbilityCost;
  /** M2: effect blocks of this level. */
  readonly effects: readonly EffectDef[];
}

interface AbilityDefBase {
  readonly id: AbilityId;
  readonly nameKey: TextKey;
  readonly descriptionKey: TextKey;
  readonly activation: AbilityActivation;
  readonly damageTypes: readonly DamageType[];
  /** Index 0 = level 1. */
  readonly levels: readonly AbilityLevelDef[];
  readonly tags: readonly Tag[];
  /** M2 */
  readonly targeting: AbilityTargetingMode;
  readonly synergyTags: readonly Tag[];
  /** M2, blood spells only: health share below which they pause (start 0.35). */
  readonly bloodThreshold?: number;
  /** A5b: cast rules (abilityDefinitions.ts); required once H1 data migrated. */
  readonly cast?: AbilityCastDef;
  /** A5b: MAGIC 15.1 evolution (like `WeaponDef.evolution`). */
  readonly evolution?: AbilityEvolutionDef;
  /**
   * A5b, CLASS 1.5 `class_only`: offered/usable only by this class (class
   * abilities, ultimates, exclusive upgrades). A field, not a tag: canon 8.11
   * tags describe the object itself. Same rule as `PassiveDef.classOnly`.
   */
  readonly classOnly?: ClassId;
  /** A5b, CLASS 1.5 `specialization_only` (implies the class of the specialization). */
  readonly specializationOnly?: SpecializationId;
}

/** Canon 8.7 – a spell always has a school and the `spell` tag (active magic). */
export interface SpellDef extends AbilityDefBase {
  readonly category: 'spell';
  readonly school: SchoolId;
}

/** Canon 8.7 – a technique has no school; physical or radiant damage only. */
export interface TechniqueDef extends AbilityDefBase {
  readonly category: 'technique';
}

/** Canon 8.7 – only class passives may be neither spell nor technique. */
export interface NeutralPassiveDef extends AbilityDefBase {
  readonly category: 'neutral';
  readonly activation: 'class_passive';
}

export type AbilityDef = SpellDef | TechniqueDef | NeutralPassiveDef;

export interface EnemyDef {
  readonly id: EnemyId;
  readonly role: EnemyRoleId;
  readonly nameKey: TextKey;
  readonly baseHealth: number;
  readonly contactDamage: number;
  /** px per second */
  readonly moveSpeed: number;
  /** Collision radius in px. */
  readonly radius: number;
  /** Essence (XP) dropped on death. */
  readonly essenceValue: number;
  /** Damage taken reduction per type (formula: COMBAT_SYSTEM.md). Never immune to radiant. */
  readonly resistances?: Readonly<Partial<Record<DamageType, number>>>;
  readonly tags: readonly Tag[];
  /** M2: canon 8.11 enemy kind tags (only here, never on player content). */
  readonly kindTags: readonly EnemyKindTag[];
  /** M2, miniboss/boss only: default `CANON_FLAG_DEFAULTS.staggerable`. */
  readonly staggerable?: boolean;
  readonly staggerThreshold?: number;
  readonly staggerEscalation?: number;
  /** M2: every attack carries a telegraph; contact-only enemies have none. */
  readonly attacks: readonly EffectDef[];
  readonly beatSync?: boolean;
  readonly maxAlive?: number;
  /** Optional until the audio data (TA 17.6 stage 4); missing = default sounds. */
  readonly sfxKeys?: Readonly<Record<string, SoundRef>>;
  /** A5b: movement, armour, attack timing … (enemyDefinitions.ts); required once G1 data migrated. */
  readonly behavior?: EnemyBehaviorDef;
}

export interface RegionDef {
  readonly id: RegionId;
  /** 1-based unlock order (canon 8.16). */
  readonly order: number;
  readonly nameKey: TextKey;
  readonly descriptionKey: TextKey;
  readonly bossId: BossId;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly healthMultiplier: number;
  readonly damageMultiplier: number;
  readonly densityMultiplier: number;
  readonly enemyIds: readonly EnemyId[];
  /** M2: must match the canon (REGION_MECHANIC / REGION_EVENT). */
  readonly mechanicId: RegionMechanicId;
  readonly eventId: RegionEventId;
  /** Only regions with a beat (TA 17.5); drives `regionBeat` and beat-coupled music. */
  readonly beat?: BeatDef;
  /** M2: map description (obstacle layout). */
  readonly map: RegionMapDef;
  /**
   * Region music (AUDIO 3.3). Missing = naming convention `music_<regionId>`
   * (bridge `regionMusicId`); if set, it must exist in the music data.
   */
  readonly musicId?: MusicPieceId;
  /** Wave plan from src/data/waves; required once every region has one (enemy-boss-designer). */
  readonly spawnProfile?: RegionSpawnProfileDef;
}
