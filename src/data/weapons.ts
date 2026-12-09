import type {
  AttributeId,
  DamageType,
  EffectKind,
  SchoolId,
  StatusEffectId,
  Tag,
  TargetingMode,
  WeaponFamilyId,
} from '@/shared/canon';
import {
  effectId,
  weaponId,
  type DamageShare,
  type EffectChild,
  type EffectDef,
  type EffectDefOf,
  type WeaponDef,
  type WeaponId,
} from '@/shared/content';

/*
 * MVP weapons (WEAPON_SYSTEM.md 11; owner: combat-weapon-specialist).
 *
 * `weapons` are the registry entries (`WeaponDef`): one entry per level with
 * the complete attack blocks of that level, so merit A (level 3) and merit B
 * (level 5) are plain data. Evolutions are their own `WeaponDef` (one level),
 * referenced by `evolution.resultId`, and only exist where the partner
 * attribute is in the MVP passive pool (WEAPON 4.2).
 *
 * Block damage `damage.base` is always W_base; the level factor L and the
 * evolution factor Ev are applied at runtime from `weaponCombatProfiles`
 * (COMBAT 4.2). `levels[i].damage` = W_base × L × Ev (schema field, checked by
 * tests). Fields the shared schema does not have yet live in
 * `weaponCombatProfiles` (wish to the software-architect).
 */

/** WEAPON 4.1 – standard level scheme. */
export const WEAPON_LEVEL_SCHEME = {
  damageFactors: [1, 1.25, 1.25, 1.55, 1.85],
  cooldownFactors: [1, 1, 1, 0.9, 0.9],
  evolutionFactor: 1.3,
} as const;

/** WEAPON 2–3 – timing and balancing frame. */
export const weaponRules = {
  /** Slot 1 attacks 0.5 s after run start, every further weapon 0.2 s later (2.1). */
  firstAttackDelay: 0.5,
  slotStagger: 0.2,
  /** Additional instances from `amount` follow the main attack every 0.1 s (2.3). */
  amountSpacing: 0.1,
  /** Default `acquire_range` = range + 40 u (2.2). */
  acquireRangeBonus: 40,
  /** ST-DPS reference: 5 % base crit at ×1.5 (3.1). */
  dpsReferenceCritFactor: 1.025,
  dpsCorridors: {
    standard: { min: 17, max: 21 },
    single_target: { min: 19, max: 23 },
    area: { min: 15, max: 18 },
    defensive: { min: 11, max: 14 },
  },
} as const;

export type WeaponAmountMode =
  | 'extra_swing'
  | 'extra_target'
  | 'extra_projectile'
  | 'extra_thrust'
  | 'extra_slam'
  | 'extra_hit'
  | 'extra_instance';

export type WeaponDpsProfile = keyof typeof weaponRules.dpsCorridors;

/** Block fields the shared `EffectDef` does not have yet, keyed by `effectId`. */
export interface WeaponBlockExtras {
  /** Width of `thrust` blocks and line zones in u. */
  readonly width?: number;
  readonly maxTargets?: number;
  /** Child instances join the registry of their parent (e.g. splinters never re-hit the exploded target). */
  readonly joinParentRegistry?: boolean;
  /** `on_hit` children fire only for the first target of the instance (runes). */
  readonly onHitChildren?: 'every_hit' | 'first_target';
  /** `count` > 1: every projectile flies at a different target (WEAPON 6.2 merit A). */
  readonly distinctTargets?: boolean;
  /** Homing turn rate in °/s (COMBAT 7.7). */
  readonly homingRate?: number;
  /** Random status from a weighted list (chaos, MAGIC 9.2); rolled with `chance`. */
  readonly randomStatus?: { readonly chance: number; readonly list: readonly { readonly id: StatusEffectId; readonly weight: number }[] };
}

/** Behaviour of merits that are not a plain block change (generic, no per-weapon code). */
export type WeaponTraitDef =
  | {
      readonly kind: 'every_nth';
      readonly n: number;
      readonly instanceFactorMul?: number;
      readonly knockbackMul?: number;
      readonly extraProjectiles?: number;
      readonly extraBlock?: EffectDef;
    }
  | { readonly kind: 'rupture'; readonly statusId: StatusEffectId; readonly minStacks: number; readonly payoutFactor: number; readonly perTargetCooldown: number }
  | { readonly kind: 'conditional_vs_status'; readonly statusId: StatusEffectId; readonly bonus: number }
  | { readonly kind: 'orbit_discharge'; readonly interval: number; readonly block: EffectDef }
  | { readonly kind: 'status_spread_on_death'; readonly statusId: StatusEffectId; readonly range: number }
  | { readonly kind: 'parallel_copies'; readonly offsets: readonly number[]; readonly sideInstanceFactor: number };

export interface WeaponTraitEntry {
  readonly fromLevel: number;
  readonly trait: WeaponTraitDef;
}

export type ElementalType = 'fire' | 'frost' | 'lightning';

/** Elemental blade: the element changes per swing (WEAPON 7.3, `element_mode: cycle`). */
export interface ElementCycleDef {
  readonly elements: readonly ElementalType[];
  readonly statusByElement: Readonly<Record<ElementalType, StatusEffectId>>;
}

export interface WeaponCombatProfile {
  readonly weaponId: WeaponId;
  /** W_base of the main hit (level 1). */
  readonly baseDamage: number;
  readonly baseCooldown: number;
  /** L per level index (evolutions: one entry, the level-5 factor). */
  readonly levelFactors: readonly number[];
  /** Ev: 1 for base weapons, 1.3 for evolutions. */
  readonly evolutionFactor: number;
  readonly evolvesFrom?: WeaponId;
  /** Alias of the real weapon for old placeholder IDs (class data, until I1). */
  readonly aliasOf?: WeaponId;
  readonly critChanceBonus: number;
  readonly critDamageBonus: number;
  readonly amountMode: WeaponAmountMode;
  readonly amountEfficiency: number;
  /** Spread of additional instances in degrees (thrusts, projectiles). */
  readonly amountSpread: number;
  readonly elementCycle?: ElementCycleDef;
  readonly traits: readonly WeaponTraitEntry[];
  readonly blockExtras: Readonly<Record<string, WeaponBlockExtras>>;
  readonly dpsProfile: WeaponDpsProfile;
  /** ST-DPS level 1 from WEAPON 5–7 (balancing reference). */
  readonly referenceStDps: number;
  readonly startPool: boolean;
}

// ---------------------------------------------------------------- builders

type DefaultedField = 'kind' | 'effectId' | 'synergyTags' | 'statuses' | 'children' | 'scaling' | 'targeting';
type BlockSpec<K extends EffectKind> = Omit<EffectDefOf<K>, DefaultedField> &
  Partial<Pick<EffectDefOf<K>, 'synergyTags' | 'statuses' | 'children' | 'scaling' | 'targeting'>> & { readonly id: string };

function block<K extends EffectKind>(kind: K, spec: BlockSpec<K>): EffectDefOf<K> {
  const { id, ...rest } = spec;
  return {
    kind,
    effectId: effectId(id),
    synergyTags: [],
    statuses: [],
    children: [],
    scaling: [],
    targeting: 'facing',
    ...rest,
  } as unknown as EffectDefOf<K>;
}

const delay = (seconds: number, child: EffectDef): EffectChild => ({ trigger: 'delay', delay: seconds, block: child });
const onExpire = (child: EffectDef): EffectChild => ({ trigger: 'on_expire', block: child });
const onHit = (child: EffectDef): EffectChild => ({ trigger: 'on_hit', block: child });
const onCrit = (child: EffectDef): EffectChild => ({ trigger: 'on_crit', block: child });
const onKill = (child: EffectDef): EffectChild => ({ trigger: 'on_kill', block: child });
const physical = (base: number): { base: number; components: readonly DamageShare[] } => ({
  base,
  components: [{ type: 'physical', share: 1 }],
});
const pure = (base: number, type: DamageType): { base: number; components: readonly DamageShare[] } => ({
  base,
  components: [{ type, share: 1 }],
});

type Level = 1 | 2 | 3 | 4 | 5;
const LEVELS: readonly Level[] = [1, 2, 3, 4, 5];

interface WeaponSpec {
  readonly id: string;
  readonly family: WeaponFamilyId;
  readonly targeting: TargetingMode;
  readonly damageSplit: readonly DamageShare[];
  readonly tags: readonly Tag[];
  readonly baseWeight: 100 | 70 | 45;
  readonly baseDamage: number;
  readonly cooldown: number;
  readonly blocks: (level: Level) => readonly EffectDef[];
  readonly profile: Omit<WeaponCombatProfile, 'weaponId' | 'baseDamage' | 'baseCooldown' | 'levelFactors' | 'evolutionFactor' | 'evolvesFrom' | 'aliasOf'>;
  readonly evolution?: {
    readonly id: string;
    readonly partner: AttributeId;
    readonly blocks: readonly EffectDef[];
    readonly profile?: Partial<WeaponSpec['profile']>;
  };
}

const defs: WeaponDef[] = [];
const profiles: Record<string, WeaponCombatProfile> = {};
const round = (value: number): number => Math.round(value * 1e6) / 1e6;

function defineWeapon(spec: WeaponSpec): void {
  const scheme = WEAPON_LEVEL_SCHEME;
  const id = weaponId(spec.id);
  const evolutionId = spec.evolution === undefined ? undefined : weaponId(spec.evolution.id);
  const common = {
    family: spec.family,
    targeting: spec.targeting,
    damageSplit: spec.damageSplit,
    tags: spec.tags,
    baseWeight: spec.baseWeight,
    synergyTags: [] as readonly Tag[],
  };
  defs.push({
    id,
    nameKey: `weapon.${spec.id}.name`,
    descriptionKey: `weapon.${spec.id}.description`,
    ...common,
    levels: LEVELS.map((level) => ({
      damage: round(spec.baseDamage * (scheme.damageFactors[level - 1] ?? 1)),
      attackInterval: round(spec.cooldown * (scheme.cooldownFactors[level - 1] ?? 1)),
      effects: spec.blocks(level),
    })),
    ...(evolutionId === undefined || spec.evolution === undefined
      ? {}
      : { evolution: { partner: spec.evolution.partner, resultId: evolutionId } }),
  });
  profiles[spec.id] = {
    weaponId: id,
    baseDamage: spec.baseDamage,
    baseCooldown: spec.cooldown,
    levelFactors: scheme.damageFactors,
    evolutionFactor: 1,
    ...spec.profile,
  };
  if (spec.evolution === undefined || evolutionId === undefined) {
    return;
  }
  const lastFactor = scheme.damageFactors[4];
  defs.push({
    id: evolutionId,
    nameKey: `weapon.${spec.evolution.id}.name`,
    descriptionKey: `weapon.${spec.evolution.id}.description`,
    ...common,
    levels: [
      {
        damage: round(spec.baseDamage * lastFactor * scheme.evolutionFactor),
        attackInterval: round(spec.cooldown * (scheme.cooldownFactors[4] ?? 1)),
        effects: spec.evolution.blocks,
      },
    ],
  });
  profiles[spec.evolution.id] = {
    weaponId: evolutionId,
    baseDamage: spec.baseDamage,
    baseCooldown: spec.cooldown,
    levelFactors: [lastFactor],
    evolutionFactor: scheme.evolutionFactor,
    evolvesFrom: id,
    ...spec.profile,
    ...spec.evolution.profile,
    startPool: false,
  };
}

const STEEL_MELEE: readonly Tag[] = ['weapon', 'physical_weapon', 'melee', 'physical'];
const AREA: readonly AttributeId[] = ['area', 'amount', 'attack_speed'];
const PROJ: readonly AttributeId[] = ['area', 'amount', 'attack_speed', 'projectile_speed'];
const ELEMENT_STATUS: Readonly<Record<ElementalType, StatusEffectId>> = { fire: 'burn', frost: 'chill', lightning: 'shock' };
const NO_TRAITS: readonly WeaponTraitEntry[] = [];

// ------------------------------------------------------------ way of steel

{
  const tags: readonly Tag[] = [...STEEL_MELEE, 'sword'];
  const swing = (level: Level, extra: Partial<BlockSpec<'melee'>> = {}): EffectDefOf<'melee'> =>
    block('melee', {
      id: 'ashen_longsword_swing', tags, hitClass: 'physical', damage: physical(16), knockback: 30,
      shape: 'arc', range: level >= 3 ? 125 : 110, angle: level >= 3 ? 140 : 120, alternateSides: true, scaling: AREA,
      ...extra,
    });
  const richthieb: WeaponTraitEntry = { fromLevel: 5, trait: { kind: 'every_nth', n: 4, instanceFactorMul: 2, knockbackMul: 2 } };
  defineWeapon({
    id: 'ashen_longsword', family: 'sword', targeting: 'facing', damageSplit: [{ type: 'physical', share: 1 }], tags,
    baseWeight: 100, baseDamage: 16, cooldown: 0.9,
    blocks: (level) => [swing(level)],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_swing', amountEfficiency: 0.6, amountSpread: 0,
      traits: [richthieb], blockExtras: {}, dpsProfile: 'standard', referenceStDps: 18.2, startPool: true,
    },
    evolution: {
      id: 'last_ember_blade', partner: 'crit_chance',
      blocks: [
        swing(5, {
          children: [
            onCrit(block('projectile', {
              id: 'last_ember_wave', tags: [...tags, 'projectile'], hitClass: 'physical', damage: physical(16), instanceFactor: 0.5,
              speed: 700, range: 280, radius: 14, pierce: -1, scaling: PROJ, vfxKey: 'proj_player_bolt_physical',
            })),
          ],
        }),
      ],
    },
  });
}

{
  const tags: readonly Tag[] = [...STEEL_MELEE, 'axe', 'status_bleed'];
  const cleave = (level: Level, extra: Partial<BlockSpec<'melee'>> = {}): EffectDefOf<'melee'> =>
    block('melee', {
      id: 'woodcutters_grief_cleave', tags, hitClass: 'physical', damage: physical(22), knockback: 40,
      shape: 'arc', range: 120, angle: 90, scaling: AREA,
      statuses: [{ id: 'bleed', chance: level >= 3 ? 0.55 : 0.4 }],
      ...extra,
    });
  defineWeapon({
    id: 'woodcutters_grief', family: 'axe', targeting: 'facing', damageSplit: [{ type: 'physical', share: 1 }], tags,
    baseWeight: 100, baseDamage: 22, cooldown: 1.2,
    blocks: (level) => [cleave(level)],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_swing', amountEfficiency: 0.6, amountSpread: 30,
      traits: [{ fromLevel: 5, trait: { kind: 'rupture', statusId: 'bleed', minStacks: 5, payoutFactor: 1.5, perTargetCooldown: 1 } }],
      blockExtras: { grief_rift: { width: 30 } }, dpsProfile: 'standard', referenceStDps: 18.8, startPool: true,
    },
    evolution: {
      id: 'grief_of_the_wood', partner: 'duration',
      blocks: [
        cleave(5, {
          children: [
            delay(0, block('zone', {
              id: 'grief_rift', tags: [...tags, 'zone'], hitClass: 'physical', length: 140, lifetime: 1.5, tickInterval: 0.5,
              statuses: [{ id: 'bleed', chance: 1 }], scaling: ['area', 'duration'],
            })),
          ],
        }),
      ],
    },
  });
}

{
  const tags: readonly Tag[] = [...STEEL_MELEE, 'spear'];
  const thrust = (level: Level, id = 'veyrwald_pike_thrust', factor?: number): EffectDefOf<'melee'> => {
    const retract: readonly EffectChild[] =
      level >= 5 && factor === undefined ? [delay(0.15, thrust(3, 'veyrwald_pike_retract', 0.25))] : [];
    return block('melee', {
      id, tags, hitClass: 'physical', damage: physical(19), knockback: factor === undefined ? 50 : 0,
      shape: 'thrust', range: level >= 3 ? 220 : 190, scaling: AREA, children: retract,
      ...(factor === undefined ? {} : { instanceFactor: factor }),
    });
  };
  const profile: WeaponSpec['profile'] = {
    critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_thrust', amountEfficiency: 0.6, amountSpread: 12,
    traits: NO_TRAITS, blockExtras: { veyrwald_pike_thrust: { width: 30 }, veyrwald_pike_retract: { width: 30 } },
    dpsProfile: 'standard', referenceStDps: 19.5, startPool: true,
  };
  defineWeapon({
    id: 'veyrwald_pike', family: 'spear', targeting: 'cursor', damageSplit: [{ type: 'physical', share: 1 }], tags,
    baseWeight: 100, baseDamage: 19, cooldown: 1,
    blocks: (level) => [thrust(level)],
    profile,
    evolution: {
      id: 'thornwall', partner: 'attack_speed', blocks: [thrust(5)],
      profile: { traits: [{ fromLevel: 1, trait: { kind: 'parallel_copies', offsets: [-36, 36], sideInstanceFactor: 0.5 } }] },
    },
  });
}

{
  const tags: readonly Tag[] = ['weapon', 'physical_weapon', 'hammer', 'aoe', 'physical', 'status_stun'];
  const slam = (level: Level, extraChildren: readonly EffectChild[] = []): EffectDefOf<'aoe'> => {
    const radius = level >= 3 ? 105 : 90;
    const aftershock: readonly EffectChild[] =
      level >= 5
        ? [delay(0.5, block('aoe', {
            id: 'pyrrhen_aftershock', tags, hitClass: 'physical', damage: physical(36), instanceFactor: 0.25,
            shape: 'circle', radius: radius * 1.2, offset: 70, scaling: AREA,
          }))]
        : [];
    return block('aoe', {
      id: 'pyrrhen_slam', tags, hitClass: 'physical', damage: physical(36), knockback: 90, staggerPower: 200,
      statuses: [{ id: 'stun', chance: 0.25 }], shape: 'circle', radius, offset: 70, scaling: AREA, shakeClass: 'heavy',
      children: [...aftershock, ...extraChildren],
    });
  };
  const ring = (index: number, inner: number, outer: number): EffectChild =>
    delay(0.2 * index, block('aoe', {
      id: `anvil_ring_${String(index)}`, tags, hitClass: 'physical', damage: physical(36), instanceFactor: 0.4,
      shape: 'ring', innerRadius: inner, radius: outer, offset: 70, scaling: AREA,
    }));
  defineWeapon({
    id: 'pyrrhen_forgehammer', family: 'hammer', targeting: 'facing', damageSplit: [{ type: 'physical', share: 1 }], tags,
    baseWeight: 100, baseDamage: 36, cooldown: 1.8,
    blocks: (level) => [slam(level)],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_slam', amountEfficiency: 0.6, amountSpread: 0,
      traits: NO_TRAITS, blockExtras: {}, dpsProfile: 'standard', referenceStDps: 20.5, startPool: true,
    },
    evolution: {
      id: 'anvil_of_pyrrhen', partner: 'max_health',
      blocks: [slam(5, [ring(1, 90, 160), ring(2, 160, 230), ring(3, 230, 300)])],
    },
  });
}

{
  const tags: readonly Tag[] = ['weapon', 'physical_weapon', 'bow', 'projectile', 'physical'];
  defineWeapon({
    id: 'yew_huntbow', family: 'bow', targeting: 'nearest', damageSplit: [{ type: 'physical', share: 1 }], tags,
    baseWeight: 100, baseDamage: 13, cooldown: 0.7,
    blocks: (level) => [
      block('projectile', {
        id: 'yew_arrow', tags, hitClass: 'physical', damage: physical(13), knockback: 10, targeting: 'nearest',
        acquireRange: 560, speed: 900, range: 520, radius: 6, pierce: level >= 3 ? 1 : 0, scaling: PROJ,
        vfxKey: 'proj_player_bolt_physical',
      }),
    ],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_projectile', amountEfficiency: 1, amountSpread: 10,
      traits: [{ fromLevel: 5, trait: { kind: 'every_nth', n: 5, extraProjectiles: 2 } }],
      blockExtras: {}, dpsProfile: 'standard', referenceStDps: 19, startPool: true,
    },
  });
}

// ----------------------------------------------------------- arcane power

interface StaffSpec {
  readonly id: string;
  readonly element: ElementalType;
  readonly baseDamage: number;
  readonly baseWeight: 100 | 70;
  readonly status: { readonly id: StatusEffectId; readonly chance: number };
  readonly reference: number;
  readonly profile: WeaponDpsProfile;
  readonly splinters?: { readonly count: number; readonly chill: boolean };
  readonly evolution: { readonly id: string; readonly radiusFactor: number; readonly splinters?: number; readonly traits: readonly WeaponTraitEntry[] };
}

function defineStaff(spec: StaffSpec): void {
  const school: SchoolId = 'elemental_magic';
  const tags: readonly Tag[] = ['weapon', 'magic_weapon', 'staff', 'projectile', 'aoe', 'elemental', 'elemental_magic', spec.element];
  const damage = pure(spec.baseDamage, spec.element);
  const explosion = (radius: number, afterglow: boolean, splinters: number, splinterChill: boolean): EffectDefOf<'aoe'> => {
    const children: EffectChild[] = [];
    if (splinters > 0) {
      children.push(delay(0, block('projectile', {
        id: `${spec.id}_splinter`, tags, school, hitClass: 'magical', damage, instanceFactor: 0.3, count: splinters,
        spreadAngle: 360, speed: 500, range: 160, radius: 8, scaling: PROJ, vfxKey: `proj_player_bolt_${spec.element}`,
        statuses: splinterChill ? [{ id: 'chill', chance: 1 }] : [],
      })));
    }
    if (afterglow) {
      children.push(delay(0, block('zone', {
        id: `${spec.id}_afterglow`, tags: [...tags, 'zone'], school, hitClass: 'magical', damage, instanceFactor: 0.08,
        radius, lifetime: 2, tickInterval: 0.5, scaling: ['area', 'duration'],
      })));
    }
    return block('aoe', {
      id: `${spec.id}_explosion`, tags, school, hitClass: 'magical', damage, knockback: 30, statuses: [spec.status],
      shape: 'circle', radius, scaling: AREA, children,
    });
  };
  const orb = (radius: number, afterglow: boolean, splinters: number, splinterChill: boolean): EffectDefOf<'projectile'> =>
    block('projectile', {
      id: `${spec.id}_orb`, tags, school, hitClass: 'magical', targeting: 'nearest', acquireRange: 520,
      speed: 450, range: 480, radius: 12, explodeOnHit: true, scaling: PROJ, vfxKey: `proj_player_orb_${spec.element}`,
      children: [onExpire(explosion(radius, afterglow, splinters, splinterChill))],
    });
  const baseSplinters = spec.splinters?.count ?? 0;
  defineWeapon({
    id: spec.id, family: 'staff', targeting: 'nearest', damageSplit: [{ type: spec.element, share: 1 }], tags,
    baseWeight: spec.baseWeight, baseDamage: spec.baseDamage, cooldown: 1.4,
    blocks: (level) => [orb(level >= 3 ? 90 : 70, level >= 5, baseSplinters, false)],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_projectile', amountEfficiency: 1, amountSpread: 0,
      traits: NO_TRAITS, blockExtras: { [`${spec.id}_splinter`]: { joinParentRegistry: true } },
      dpsProfile: spec.profile, referenceStDps: spec.reference, startPool: spec.baseWeight === 100,
    },
    evolution: {
      id: spec.evolution.id, partner: 'area',
      blocks: [orb(90 * spec.evolution.radiusFactor, true, spec.evolution.splinters ?? baseSplinters, spec.evolution.splinters !== undefined)],
      profile: { traits: spec.evolution.traits },
    },
  });
}

defineStaff({
  id: 'cinder_staff', element: 'fire', baseDamage: 26, baseWeight: 100, status: { id: 'burn', chance: 0.4 },
  reference: 19, profile: 'standard',
  evolution: { id: 'pyre_of_pyrrhen', radiusFactor: 1.4, traits: [{ fromLevel: 1, trait: { kind: 'status_spread_on_death', statusId: 'burn', range: 150 } }] },
});

defineStaff({
  id: 'rimefrost_staff', element: 'frost', baseDamage: 22, baseWeight: 70, status: { id: 'chill', chance: 1 },
  reference: 16.1, profile: 'area', splinters: { count: 4, chill: false },
  evolution: { id: 'winters_heart', radiusFactor: 1, splinters: 8, traits: NO_TRAITS },
});

{
  const tags: readonly Tag[] = ['weapon', 'magic_weapon', 'wand', 'projectile', 'shadow', 'shadow_magic'];
  const school: SchoolId = 'shadow_magic';
  const splinters = block('projectile', {
    id: 'shadow_rod_splinter', tags, school, hitClass: 'magical', damage: pure(8, 'shadow'), instanceFactor: 0.5, count: 2,
    targeting: 'nearest', acquireRange: 200, speed: 800, range: 200, radius: 5, scaling: PROJ, vfxKey: 'proj_player_bolt_shadow',
  });
  const bolt = (level: Level, curse: number, pierce: number): EffectDefOf<'projectile'> =>
    block('projectile', {
      id: 'shadow_rod_bolt', tags, school, hitClass: 'magical', damage: pure(8, 'shadow'), targeting: 'nearest',
      acquireRange: 490, speed: 800, range: 450, radius: 6, pierce, count: level >= 3 ? 2 : 1, scaling: PROJ,
      statuses: [{ id: 'curse', chance: curse }], vfxKey: 'proj_player_bolt_shadow',
      children: level >= 5 ? [onKill(splinters)] : [],
    });
  defineWeapon({
    id: 'shadow_rod', family: 'wand', targeting: 'nearest', damageSplit: [{ type: 'shadow', share: 1 }], tags,
    baseWeight: 100, baseDamage: 8, cooldown: 0.45,
    blocks: (level) => [bolt(level, 0.1, 0)],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_projectile', amountEfficiency: 1, amountSpread: 0,
      traits: NO_TRAITS,
      blockExtras: { shadow_rod_bolt: { distinctTargets: true }, shadow_rod_splinter: { distinctTargets: true } },
      dpsProfile: 'standard', referenceStDps: 18.2, startPool: true,
    },
    evolution: { id: 'nightfall_rod', partner: 'attack_speed', blocks: [bolt(5, 0.25, 1)] },
  });
}

{
  const tags: readonly Tag[] = ['weapon', 'magic_weapon', 'arcane_focus', 'orbit', 'chaos', 'chaos_magic'];
  const school: SchoolId = 'chaos_magic';
  const shards = (level: Level): EffectDefOf<'orbit'> =>
    block('orbit', {
      id: 'chaos_shards', tags, school, hitClass: 'magical', targeting: 'around', damage: pure(12, 'chaos'),
      count: 2, orbitRadius: level >= 3 ? 110 : 95, period: level >= 3 ? 1.44 : 1.6, objectRadius: 12, rehitInterval: 0.5,
      scaling: ['area', 'amount', 'attack_speed'],
    });
  const discharge = block('aoe', {
    id: 'chaos_discharge', tags, school, hitClass: 'magical', damage: pure(12, 'chaos'), shape: 'circle', radius: 70, scaling: AREA,
  });
  defineWeapon({
    id: 'chaos_shard_focus', family: 'arcane_focus', targeting: 'around', damageSplit: [{ type: 'chaos', share: 1 }], tags,
    baseWeight: 100, baseDamage: 12, cooldown: 1.6,
    blocks: (level) => [shards(level)],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_instance', amountEfficiency: 1, amountSpread: 0,
      traits: [{ fromLevel: 5, trait: { kind: 'orbit_discharge', interval: 6, block: discharge } }],
      blockExtras: {
        chaos_shards: {
          randomStatus: {
            chance: 0.1,
            list: [
              { id: 'burn', weight: 20 }, { id: 'chill', weight: 20 }, { id: 'shock', weight: 20 }, { id: 'curse', weight: 15 },
              { id: 'slow', weight: 10 }, { id: 'weaken', weight: 10 }, { id: 'stun', weight: 5 },
            ],
          },
        },
      },
      dpsProfile: 'area', referenceStDps: 15.4, startPool: true,
    },
  });
}

{
  const tags: readonly Tag[] = ['weapon', 'magic_weapon', 'soul_focus', 'projectile', 'soul', 'soul_magic', 'status_soul_mark'];
  defineWeapon({
    id: 'soulcatcher', family: 'soul_focus', targeting: 'nearest', damageSplit: [{ type: 'soul', share: 1 }], tags,
    baseWeight: 100, baseDamage: 14, cooldown: 0.75,
    blocks: (level) => [
      block('projectile', {
        id: 'soulcatcher_bolt', tags, school: 'soul_magic', hitClass: 'magical', damage: pure(14, 'soul'), targeting: 'nearest',
        acquireRange: 520, speed: 520, range: 480, radius: 8, pierce: level >= 3 ? 2 : 1, homing: true, scaling: PROJ,
        statuses: [{ id: 'soul_mark', chance: 1 }], vfxKey: 'proj_player_orb_soul',
      }),
    ],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_projectile', amountEfficiency: 1, amountSpread: 0,
      traits: [{ fromLevel: 5, trait: { kind: 'conditional_vs_status', statusId: 'soul_mark', bonus: 0.15 } }],
      blockExtras: { soulcatcher_bolt: { homingRate: 180 } }, dpsProfile: 'standard', referenceStDps: 19.1, startPool: true,
    },
  });
}

// ------------------------------------------------------------------ union

{
  const tags: readonly Tag[] = [
    'weapon', 'hybrid_weapon', 'elemental_blade', 'melee', 'physical', 'elemental', 'fire', 'frost', 'lightning', 'elemental_magic',
  ];
  const school: SchoolId = 'elemental_magic';
  const swing = (chance: number, components: readonly DamageShare[], statuses: readonly StatusEffectId[]): EffectDefOf<'melee'> =>
    block('melee', {
      id: 'tristorm_swing', tags, school, hitClass: 'hybrid', damage: { base: 18, components }, knockback: 30,
      shape: 'arc', range: 115, angle: 130, scaling: AREA, statuses: statuses.map((id) => ({ id, chance })),
    });
  const burst = block('aoe', {
    id: 'tristorm_burst', tags, school, hitClass: 'hybrid', damage: pure(18, 'fire'), instanceFactor: 0.6,
    shape: 'circle', radius: 80, scaling: AREA,
  });
  const cycle: ElementCycleDef = { elements: ['fire', 'frost', 'lightning'], statusByElement: ELEMENT_STATUS };
  const half: readonly DamageShare[] = [{ type: 'physical', share: 0.5 }, { type: 'fire', share: 0.5 }];
  const third = 0.5 / 3;
  defineWeapon({
    id: 'tristorm_blade', family: 'elemental_blade', targeting: 'facing', damageSplit: half, tags,
    baseWeight: 100, baseDamage: 18, cooldown: 0.95,
    blocks: (level) => [swing(level >= 3 ? 0.35 : 0.25, half, ['burn'])],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_swing', amountEfficiency: 0.6, amountSpread: 0,
      elementCycle: cycle, traits: [{ fromLevel: 5, trait: { kind: 'every_nth', n: 3, extraBlock: burst } }],
      blockExtras: {}, dpsProfile: 'standard', referenceStDps: 19.4, startPool: true,
    },
    evolution: {
      id: 'turning_of_elements', partner: 'cooldown_reduction',
      blocks: [
        swing(0.25, [
          { type: 'physical', share: 0.5 }, { type: 'fire', share: third }, { type: 'frost', share: third }, { type: 'lightning', share: third },
        ], ['burn', 'chill', 'shock']),
      ],
      profile: { traits: [{ fromLevel: 1, trait: { kind: 'every_nth', n: 3, extraBlock: burst } }] },
    },
  });
}

{
  const tags: readonly Tag[] = [
    'weapon', 'hybrid_weapon', 'rune_blade', 'melee', 'trap', 'rune', 'physical', 'lightning', 'elemental', 'elemental_magic',
  ];
  const school: SchoolId = 'elemental_magic';
  const chain = block('chain', {
    id: 'thunder_warden_chain', tags: [...tags, 'chain'], school, hitClass: 'hybrid', damage: pure(9, 'lightning'),
    jumps: 2, jumpRange: 150, falloff: 0.7,
  });
  const rune = (level: Level, withChain: boolean): EffectDefOf<'trap'> =>
    block('trap', {
      id: 'warden_rune', tags, school, hitClass: 'hybrid', armTime: 1, triggerRadius: level >= 3 ? 70 : 60, lifetime: 1,
      maxActive: level >= 3 ? 6 : 4, detonateOnTimeout: true, scaling: ['area', 'duration'],
      detonate: block('aoe', {
        id: 'warden_rune_detonation', tags, school, hitClass: 'hybrid', damage: pure(9, 'lightning'),
        instanceFactor: level >= 5 ? 1.4 : 1, statuses: [{ id: 'shock', chance: 0.25 }], shape: 'circle',
        radius: level >= 3 ? 70 : 60, scaling: AREA, children: withChain ? [onHit(chain)] : [],
      }),
    });
  const slash = (level: Level, withChain = false): EffectDefOf<'melee'> =>
    block('melee', {
      id: 'warden_runeblade_slash', tags, school, hitClass: 'hybrid', knockback: 25,
      damage: { base: 13, components: [{ type: 'physical', share: 0.6 }, { type: 'lightning', share: 0.4 }] },
      shape: 'arc', range: 115, angle: 120, scaling: AREA, children: [onHit(rune(level, withChain))],
    });
  defineWeapon({
    id: 'warden_runeblade', family: 'rune_blade', targeting: 'facing',
    damageSplit: [{ type: 'physical', share: 0.6 }, { type: 'lightning', share: 0.4 }], tags,
    baseWeight: 100, baseDamage: 13, cooldown: 1.1,
    blocks: (level) => [slash(level)],
    profile: {
      critChanceBonus: 0, critDamageBonus: 0, amountMode: 'extra_swing', amountEfficiency: 0.6, amountSpread: 0,
      traits: NO_TRAITS,
      blockExtras: { warden_runeblade_slash: { onHitChildren: 'first_target' }, warden_rune_detonation: { onHitChildren: 'first_target' } },
      dpsProfile: 'standard', referenceStDps: 20.5, startPool: false,
    },
    evolution: { id: 'thunder_warden', partner: 'area', blocks: [slash(5, true)] },
  });
}

// ------------------------------------------------- legacy placeholder IDs

/**
 * Working IDs still referenced by `src/data/classes.ts` (class-system-
 * specialist, I1 switches to the real IDs). They mirror the real weapon and
 * are never offered (`LEGACY_WEAPON_ALIASES`); remove them after I1.
 */
export const LEGACY_WEAPON_ALIASES: Readonly<Record<string, string>> = {
  veteran_longsword: 'ashen_longsword',
  triad_staff: 'cinder_staff',
  spellsteel_edge: 'tristorm_blade',
};

for (const [legacy, real] of Object.entries(LEGACY_WEAPON_ALIASES)) {
  const source = defs.find((def) => def.id === real);
  const profile = profiles[real];
  if (source !== undefined && profile !== undefined) {
    defs.push({
      id: weaponId(legacy), family: source.family, nameKey: source.nameKey, descriptionKey: source.descriptionKey,
      targeting: source.targeting, damageSplit: source.damageSplit, levels: source.levels, tags: source.tags,
      baseWeight: source.baseWeight, synergyTags: source.synergyTags,
    });
    profiles[legacy] = { ...profile, weaponId: weaponId(legacy), aliasOf: profile.weaponId, startPool: false };
  }
}

/** All weapon definitions (MVP weapons, their evolutions and the legacy aliases). */
export const weapons: readonly WeaponDef[] = defs;

/** Combat data per weapon id (also for evolutions and aliases). */
export const weaponCombatProfiles: Readonly<Record<string, WeaponCombatProfile>> = profiles;

/** WEAPON 11 – the MVP weapons (Steel, Arcane, Union; shared ones once). */
export const MVP_WEAPON_IDS: readonly string[] = [
  'ashen_longsword', 'woodcutters_grief', 'veyrwald_pike', 'pyrrhen_forgehammer', 'yew_huntbow',
  'cinder_staff', 'rimefrost_staff', 'shadow_rod', 'chaos_shard_focus', 'soulcatcher',
  'tristorm_blade', 'warden_runeblade',
];

/** Evolution results and aliases are never offered as new weapons. */
export function isOfferableWeapon(id: string): boolean {
  const profile = weaponCombatProfiles[id];
  return profile !== undefined && profile.evolvesFrom === undefined && profile.aliasOf === undefined;
}
