import type {
  DamageType,
  EffectKind,
  PathId,
  SchoolId,
  StatusEffectId,
  Tag,
} from '@/shared/canon';
import {
  abilityId,
  effectId,
  type AbilityCost,
  type AbilityDef,
  type AbilityLevelDef,
  type ContentRef,
  type DamageShare,
  type EffectChild,
  type EffectDef,
  type EffectDefOf,
  type EffectStatusApplication,
} from '@/shared/content';

/*
 * Spells, class abilities and ultimates (owner: magic-ability-specialist).
 *
 * - The 8 MVP spells (MAGIC 5.3, 9.3.1, 10.3.1; DECISIONS Q21 c / MAGIC M8).
 * - Class ability and ultimate of the three starter classes (CLASS 4.1, 5.1, 6.1).
 *
 * `abilities` are the registry entries: one entry per level with the complete
 * effect blocks of that level, so every level change is plain data. Fields the
 * shared `AbilityDef` does not have yet (targeting details, chaos and shadow
 * rules, orbit lifetime, player-level scaling …) live in `abilityCastProfiles`,
 * keyed by ability id (wish to the software-architect, like the weapon profiles).
 * Run-wide magic rules (mana, union factor, chaos, shadow, reactions) live in
 * `magicRules`. All numbers are start values (MAGIC 3).
 */

// ------------------------------------------------------------ magic rules

export type ElementalType = 'fire' | 'frost' | 'lightning';
export type ShadowStateId = 'neutral' | 'concealed' | 'exposed';
export type MisfireId = 'scatter' | 'drain' | 'backlash' | 'pent_surge';
export type ReactionId = 'overload' | 'shatter' | 'quench';

/** Status condition on the hit target (after the triggering hit, MAGIC 5.2). */
export interface ReactionStatusCondition {
  readonly status: StatusEffectId;
  readonly minStacks: number;
}

/** One way to trigger a reaction: hit element plus all listed statuses. */
export interface ReactionTriggerDef {
  readonly hitElement: ElementalType;
  readonly allOf: readonly ReactionStatusCondition[];
}

export interface ReactionDef {
  readonly id: ReactionId;
  /** Alternatives; the first matching trigger wins. */
  readonly triggers: readonly ReactionTriggerDef[];
  /** Statuses the reaction removes (consumed: remaining DoT and stacks are lost). */
  readonly consumes: readonly StatusEffectId[];
  /** Multiplier on the triggering hit (1 = none). */
  readonly hitMultiplier: number;
  /** Multiplier on the triggering hit when the target is frozen (shatter). */
  readonly hitMultiplierVsFreeze?: number;
  /** Explosion around the target with a share of the triggering hit (overload). */
  readonly explosion?: { readonly radius: number; readonly share: number; readonly knockback: number };
  /** Status spread to targets around (shatter: 1 `chill`). */
  readonly spread?: { readonly radius: number; readonly status: StatusEffectId; readonly stacks: number };
  /** Reward reactions profit from reaction bonuses (prism_heart, elemental_flow); the price does not. */
  readonly isPrice: boolean;
}

/** MAGIC 1.3–1.5, 5.2, 9.2, 10.2, 12.2; CLASS 1.3. */
export const magicRules = {
  mana: {
    max: 100,
    start: 100,
    regenPerSecond: 5,
    /** Hits of the magic weapon (MAGIC 1.3, canon 8.4). */
    perMagicWeaponHit: 1,
    magicWeaponHitCapPerSecond: 5,
    /** DECISIONS M3: no reserve for the class ability. */
    classAbilityReserve: 0,
  },
  waiting: {
    /** Rule 4: spells without target (or condition) re-check this often, without cost. */
    conditionRecheckInterval: 0.25,
    /** Rule 5: class ability input buffer when the resource is missing. */
    classAbilityInputBuffer: 0.4,
  },
  union: {
    /** MAGIC 1.4, DECISIONS M2: union factor on automatic spells (class abilities already include it). */
    autoCooldownMultiplier: 1.2,
    /** MAGIC 12.2 – imbue defaults of union spells. */
    imbue: { charges: 3, duration: 3, componentShare: 0.2, statusChance: 0.35 },
  },
  /** Canon 8.3 `cooldown_reduction` cap. */
  cooldownReductionCap: 0.5,
  /** CLASS 1.3 – minimum cooldown of the class ability per path. */
  classAbilityMinCooldown: { steel: 2, arcane: 4, union: 3 } as Readonly<Record<PathId, number>>,
  chaos: {
    rollMin: 0.6,
    rollMax: 1.6,
    /** MAGIC 1.6: ultimates never misfire; roll narrowed. */
    ultimateRollMin: 0.9,
    ultimateRollMax: 1.3,
    misfireChance: 0.12,
    misfires: [
      { id: 'scatter', weight: 40 },
      { id: 'drain', weight: 25 },
      { id: 'backlash', weight: 20 },
      { id: 'pent_surge', weight: 15 },
    ] as readonly { readonly id: MisfireId; readonly weight: number }[],
    drainManaMultiplier: 2,
    drainUnionCooldownMultiplier: 1.5,
    backlashCurseDuration: 3,
    backlashFactor: 1.3,
    pentSurgeNowFactor: 0.5,
    pentSurgeNextFactor: 2,
    /** MAGIC 9.2 – chaos list (random status per hit, with the spell's status chance). */
    statusList: [
      { id: 'burn', weight: 20 },
      { id: 'chill', weight: 20 },
      { id: 'shock', weight: 20 },
      { id: 'curse', weight: 15 },
      { id: 'slow', weight: 10 },
      { id: 'weaken', weight: 10 },
      { id: 'stun', weight: 5 },
    ] as readonly { readonly id: StatusEffectId; readonly weight: number }[],
  },
  shadow: {
    concealRadius: 150,
    concealNoEnemyTime: 1,
    concealNoHitTime: 1.5,
    dashConcealTime: 0.8,
    contactRadius: 50,
    exposedHold: 1.5,
    /** Proximity check at most this often (spatial grid, performance). */
    checkInterval: 0.2,
    concealedBonus: 0.35,
    exposedMalus: 0.25,
  },
  reactions: {
    perTargetCooldown: 0.5,
    list: [
      {
        id: 'overload',
        triggers: [
          { hitElement: 'fire', allOf: [{ status: 'shock', minStacks: 1 }] },
          { hitElement: 'lightning', allOf: [{ status: 'burn', minStacks: 1 }] },
        ],
        consumes: ['burn', 'shock'],
        hitMultiplier: 1,
        explosion: { radius: 70, share: 0.6, knockback: 30 },
        isPrice: false,
      },
      {
        id: 'shatter',
        triggers: [
          { hitElement: 'lightning', allOf: [{ status: 'freeze', minStacks: 1 }] },
          { hitElement: 'lightning', allOf: [{ status: 'chill', minStacks: 3 }] },
          { hitElement: 'frost', allOf: [{ status: 'shock', minStacks: 1 }, { status: 'freeze', minStacks: 1 }] },
          { hitElement: 'frost', allOf: [{ status: 'shock', minStacks: 1 }, { status: 'chill', minStacks: 3 }] },
        ],
        consumes: ['freeze'],
        hitMultiplier: 1.4,
        hitMultiplierVsFreeze: 1.8,
        spread: { radius: 80, status: 'chill', stacks: 1 },
        isPrice: false,
      },
      {
        id: 'quench',
        triggers: [
          { hitElement: 'fire', allOf: [{ status: 'freeze', minStacks: 1 }] },
          { hitElement: 'fire', allOf: [{ status: 'chill', minStacks: 1 }] },
          { hitElement: 'frost', allOf: [{ status: 'burn', minStacks: 1 }] },
        ],
        consumes: ['burn', 'chill', 'freeze'],
        hitMultiplier: 0.75,
        isPrice: true,
      },
    ] as readonly ReactionDef[],
  },
  /** CLASS 5.1 `element_shift`: lead element order and start. */
  leadElement: { cycle: ['fire', 'lightning', 'frost'] as readonly ElementalType[], start: 'fire' as ElementalType },
  /** Blocks cast for reactions and bonus hits never trigger reactions or resonance (hit class `none`). */
  bonusHitRadius: 4,
} as const;

// ---------------------------------------------------------------- profiles

/** How the cast finds its target and origin (MAGIC 17 `targeting`, COMBAT 12.1). */
export type CastOrigin = 'player' | 'target' | 'cursor';

export interface ChaosCastRules {
  /** Bounces per level: inclusive range, rolled per cast. */
  readonly jumpsByLevel: readonly (readonly [number, number])[];
  readonly jumpRange: number;
  /** Level 5: chance per bounce to split off an extra 1-bounce chain. */
  readonly splitChanceByLevel: readonly number[];
  /** Chance per hit to apply the cast's random status (MAGIC 9.2). */
  readonly statusChance: number;
}

export interface OrbitCastRules {
  /** Lifetime of the orbit per level (s); `duration` scales it. */
  readonly durationByLevel: readonly number[];
  /** Level 5 of `storm_orbs`: every orb discharges on an enemy near it. */
  readonly discharge?: {
    readonly fromLevel: number;
    readonly interval: number;
    readonly range: number;
    readonly block: EffectDef;
  };
}

export interface WeaponHitEchoRules {
  /** Ability whose current-level blocks are fired (e.g. `sickle_wave`). */
  readonly abilityId: string;
  readonly factorByLevel: readonly number[];
  readonly maxPerSecond: number;
}

export interface AbilityCastProfile {
  readonly abilityId: string;
  readonly origin: CastOrigin;
  /** Range in which targets are acquired (`nearest`, `densest`, misfire `scatter`). */
  readonly acquireRange: number;
  /** Without a target in range the spell holds (no cost, rule 4). */
  readonly requiresTarget: boolean;
  /** Distinct targets / positions per cast (index = level − 1); default 1. */
  readonly castCountByLevel?: readonly number[];
  /** `densest`: random samples and the radius used to count enemies around a sample. */
  readonly densest?: { readonly samples: number; readonly radius: number };
  /** `cursor`: maximum distance of the cast point from the player. */
  readonly cursorMaxRange?: number;
  /** Class formula `a + b × Lv` (CLASS 1.3): `a` is the block base, `b` the value here. */
  readonly perPlayerLevel?: number;
  /** Union imbue of this spell (MAGIC 12.2); missing = the spell does not imbue. */
  readonly imbue?: EffectDefOf<'imbue'>;
  readonly chaos?: ChaosCastRules;
  /** Shadow spell: concealed/exposed factor; per-level blocks used while concealed. */
  readonly shadow?: { readonly concealedEffectsByLevel: readonly (readonly EffectDef[] | null)[] };
  readonly orbit?: OrbitCastRules;
  /** Only blocks whose main damage type is the lead element are cast (`element_shift`). */
  readonly selectByLeadElement?: boolean;
  /** Advances the lead element before casting (`element_shift`). */
  readonly advancesLeadElement?: boolean;
  /** Ultimate level 3: a second field at the nearest elite, else the densest group. */
  readonly secondFieldFromLevel?: number;
  /** Union class ability costs no resonance during attunement (`sickle_wave`). */
  readonly freeDuringAttunement?: boolean;
  /** Projectiles come back from their end point (`sickle_wave` III). */
  readonly returnFromLevel?: number;
  /** Starts attunement for this many seconds (`accord`, per level). */
  readonly attunementByLevel?: readonly number[];
  /** While the ability is active, weapon hits fire another ability (`accord`). */
  readonly weaponHitEcho?: WeaponHitEchoRules;
}

/** MAGIC 15.1 – evolutions in the MVP (data only; offers need `readyEvolutions` for abilities). */
export interface AbilityEvolutionDef {
  readonly abilityId: string;
  /** `passive:<id>` or an attribute id. */
  readonly partner: ContentRef | 'duration';
  readonly resultId: string;
}

// ---------------------------------------------------------------- builders

type DefaultedField = 'kind' | 'effectId' | 'synergyTags' | 'statuses' | 'children' | 'scaling' | 'targeting' | 'tags' | 'hitClass';
type BlockSpec<K extends EffectKind> = Omit<EffectDefOf<K>, DefaultedField> &
  Partial<Pick<EffectDefOf<K>, 'synergyTags' | 'statuses' | 'children' | 'scaling' | 'targeting' | 'hitClass'>> & {
    readonly id: string;
    readonly tags: readonly Tag[];
  };

function block<K extends EffectKind>(kind: K, spec: BlockSpec<K>): EffectDefOf<K> {
  const { id, ...rest } = spec;
  return {
    kind,
    effectId: effectId(id),
    synergyTags: [],
    statuses: [],
    children: [],
    scaling: [],
    targeting: 'nearest',
    hitClass: 'magical',
    ...rest,
  } as unknown as EffectDefOf<K>;
}

const delay = (seconds: number, child: EffectDef): EffectChild => ({ trigger: 'delay', delay: seconds, block: child });
const pure = (base: number, type: DamageType): { base: number; components: readonly DamageShare[] } => ({
  base,
  components: [{ type, share: 1 }],
});
const status = (id: StatusEffectId, chance: number, stacks = 1): EffectStatusApplication[] =>
  Array.from({ length: stacks }, () => ({ id, chance }));

type Level = 1 | 2 | 3 | 4 | 5;
const LEVELS_5: readonly Level[] = [1, 2, 3, 4, 5];
const LEVELS_3: readonly Level[] = [1, 2, 3];
const at = <T>(values: readonly T[], level: number): T => values[Math.min(level, values.length) - 1] as T;

const PROJ: EffectDef['scaling'] = ['projectile_speed', 'area'];
const AREA: EffectDef['scaling'] = ['area'];
const ZONE: EffectDef['scaling'] = ['area', 'duration'];

const defs: AbilityDef[] = [];
const profiles: Record<string, AbilityCastProfile> = {};

interface SpellSpec {
  readonly id: string;
  readonly school: SchoolId;
  readonly activation: AbilityDef['activation'];
  readonly targeting: AbilityDef['targeting'];
  readonly damageTypes: readonly DamageType[];
  readonly tags: readonly Tag[];
  readonly levels: readonly Level[];
  readonly damage: (level: Level) => number;
  readonly cooldown: (level: Level) => number;
  readonly cost?: AbilityCost;
  readonly blocks: (level: Level) => readonly EffectDef[];
  readonly profile: Omit<AbilityCastProfile, 'abilityId'>;
}

function defineSpell(spec: SpellSpec): void {
  defs.push({
    id: abilityId(spec.id),
    category: 'spell',
    school: spec.school,
    nameKey: `ability.${spec.id}.name`,
    descriptionKey: `ability.${spec.id}.description`,
    activation: spec.activation,
    damageTypes: spec.damageTypes,
    targeting: spec.targeting,
    tags: spec.tags,
    synergyTags: [],
    levels: spec.levels.map((level): AbilityLevelDef => ({
      damage: spec.damage(level),
      cooldown: spec.cooldown(level),
      ...(spec.cost === undefined ? {} : { cost: spec.cost }),
      effects: spec.blocks(level),
    })),
  });
  profiles[spec.id] = { abilityId: spec.id, ...spec.profile };
}

interface TechniqueSpec extends Omit<SpellSpec, 'school'> {
  readonly school?: never;
}

function defineTechnique(spec: TechniqueSpec): void {
  defs.push({
    id: abilityId(spec.id),
    category: 'technique',
    nameKey: `ability.${spec.id}.name`,
    descriptionKey: `ability.${spec.id}.description`,
    activation: spec.activation,
    damageTypes: spec.damageTypes,
    targeting: spec.targeting,
    tags: spec.tags,
    synergyTags: [],
    levels: spec.levels.map((level): AbilityLevelDef => ({
      damage: spec.damage(level),
      cooldown: spec.cooldown(level),
      ...(spec.cost === undefined ? {} : { cost: spec.cost }),
      effects: spec.blocks(level),
    })),
  });
  profiles[spec.id] = { abilityId: spec.id, ...spec.profile };
}

/** MAGIC 12.2 – union imbue of a spell; chaos spreads the chance over the chaos list. */
function imbueOf(id: string, school: SchoolId, type: DamageType, statuses: readonly StatusEffectId[] | 'chaos_list'): EffectDefOf<'imbue'> {
  const rules = magicRules.union.imbue;
  let applications: EffectStatusApplication[];
  if (statuses === 'chaos_list') {
    const total = magicRules.chaos.statusList.reduce((sum, entry) => sum + entry.weight, 0);
    applications = magicRules.chaos.statusList.map((entry) => ({ id: entry.id, chance: (rules.statusChance * entry.weight) / total }));
  } else {
    applications = statuses.map((statusId) => ({ id: statusId, chance: rules.statusChance }));
  }
  return block('imbue', {
    id: `${id}_imbue`, tags: ['imbue', school, type], school, hitClass: 'none', targeting: 'self', statuses: applications,
    affects: ['physical_weapon', 'hybrid_weapon'], charges: rules.charges, duration: rules.duration,
    addComponent: { type, share: rules.componentShare }, replace: true,
  });
}

const MANA = (amount: number): AbilityCost => ({ resource: 'mana', amount });

// ------------------------------------------------------- elemental magic

{
  const id = 'ember_volley';
  const tags: readonly Tag[] = ['spell', 'elemental_magic', 'fire', 'elemental', 'projectile', 'status_burn', 'timed'];
  const damage = (level: Level): number => (level >= 3 ? 10 : 7);
  defineSpell({
    id, school: 'elemental_magic', activation: 'auto', targeting: 'nearest', damageTypes: ['fire'], tags, levels: LEVELS_5,
    damage, cooldown: (level) => (level >= 4 ? 1.2 : 1.5), cost: MANA(3),
    blocks: (level) => [
      block('projectile', {
        id: `${id}_bolt`, tags, school: 'elemental_magic', damage: pure(damage(level), 'fire'), statuses: status('burn', 1),
        acquireRange: 650, speed: 480, range: 650, radius: 8, count: at([2, 3, 3, 3, 4], level), spreadAngle: 12,
        pierce: level >= 5 ? 1 : 0, blockedByObstacles: false, scaling: PROJ, vfxKey: 'proj_player_bolt_fire',
      }),
    ],
    profile: { origin: 'player', acquireRange: 650, requiresTarget: true, imbue: imbueOf(id, 'elemental_magic', 'fire', ['burn']) },
  });
}

{
  const id = 'flame_pillar';
  const tags: readonly Tag[] = ['spell', 'elemental_magic', 'fire', 'elemental', 'zone', 'aoe', 'dot', 'status_burn', 'timed'];
  const damage = (level: Level): number => (level >= 3 ? 9 : 6);
  defineSpell({
    id, school: 'elemental_magic', activation: 'auto', targeting: 'densest', damageTypes: ['fire'], tags, levels: LEVELS_5,
    damage, cooldown: () => 4, cost: MANA(8),
    blocks: (level) => {
      const lifetime = level >= 5 ? 3.5 : 2.5;
      const pillar = block('zone', {
        id: `${id}_zone`, tags, school: 'elemental_magic', targeting: 'densest', damage: pure(damage(level), 'fire'),
        statuses: status('burn', 1), radius: level >= 2 ? 90 : 70, lifetime, tickInterval: 0.5, scaling: ZONE,
      });
      if (level < 5) {
        return [pillar];
      }
      // Level 5: the pillars burst at the end (fixed delay; `duration` lengthens only the zone).
      const burst = block('aoe', {
        id: `${id}_burst`, tags, school: 'elemental_magic', targeting: 'densest', damage: pure(20, 'fire'),
        statuses: status('burn', 1), shape: 'circle', radius: 110, delay: lifetime, scaling: AREA,
      });
      return [pillar, burst];
    },
    profile: {
      origin: 'target', acquireRange: 450, requiresTarget: true, castCountByLevel: [1, 1, 1, 2, 2],
      densest: { samples: 3, radius: 90 }, imbue: imbueOf(id, 'elemental_magic', 'fire', ['burn']),
    },
  });
}

{
  const id = 'frost_ring';
  const tags: readonly Tag[] = ['spell', 'elemental_magic', 'frost', 'elemental', 'aoe', 'status_chill', 'status_freeze', 'defense', 'timed'];
  const damage = (level: Level): number => (level >= 3 ? 15 : 10);
  defineSpell({
    id, school: 'elemental_magic', activation: 'auto', targeting: 'around', damageTypes: ['frost'], tags, levels: LEVELS_5,
    damage, cooldown: (level) => (level >= 4 ? 2.8 : 3.5), cost: MANA(7),
    blocks: (level) => {
      const ring = (suffix: string, ringDelay: number): EffectDef =>
        block('aoe', {
          id: `${id}_${suffix}`, tags, school: 'elemental_magic', targeting: 'around', damage: pure(damage(level), 'frost'),
          statuses: status('chill', 1, level >= 3 ? 3 : 2), shape: 'circle', radius: level >= 2 ? 200 : 160, delay: ringDelay,
          scaling: AREA,
        });
      return level >= 5 ? [ring('wave', 0), ring('second_wave', 0.6)] : [ring('wave', 0)];
    },
    profile: { origin: 'player', acquireRange: 200, requiresTarget: false, imbue: imbueOf(id, 'elemental_magic', 'frost', ['chill']) },
  });
}

{
  const id = 'hail_shards';
  const tags: readonly Tag[] = ['spell', 'elemental_magic', 'frost', 'elemental', 'cone', 'status_chill', 'timed'];
  const damage = (level: Level): number => (level >= 3 ? 16 : 11);
  defineSpell({
    id, school: 'elemental_magic', activation: 'auto', targeting: 'facing', damageTypes: ['frost'], tags, levels: LEVELS_5,
    damage, cooldown: () => 2, cost: MANA(4),
    blocks: (level) => {
      const cone = (suffix: string, children: readonly EffectChild[]): EffectDef =>
        block('cone', {
          id: `${id}_${suffix}`, tags, school: 'elemental_magic', targeting: 'facing', damage: pure(damage(level), 'frost'),
          statuses: status('chill', 1, level >= 4 ? 2 : 1), angle: level >= 2 ? 70 : 50, range: level >= 4 ? 340 : 260,
          scaling: AREA, children,
        });
      return [level >= 5 ? cone('cone', [delay(0.3, cone('second_wave', []))]) : cone('cone', [])];
    },
    profile: { origin: 'player', acquireRange: 340, requiresTarget: false, imbue: imbueOf(id, 'elemental_magic', 'frost', ['chill']) },
  });
}

{
  const id = 'arc_lightning';
  const tags: readonly Tag[] = ['spell', 'elemental_magic', 'lightning', 'elemental', 'chain', 'status_shock', 'timed'];
  const damage = (level: Level): number => (level >= 3 ? 17 : 12);
  defineSpell({
    id, school: 'elemental_magic', activation: 'auto', targeting: 'nearest', damageTypes: ['lightning'], tags, levels: LEVELS_5,
    damage, cooldown: (level) => (level >= 4 ? 1.4 : 1.8), cost: MANA(4),
    blocks: (level) => {
      // The chain block only hits the jump targets; the first target is struck by a point blast.
      const chain = block('chain', {
        id: `${id}_chain`, tags, school: 'elemental_magic', damage: pure(damage(level), 'lightning'), statuses: status('shock', 1),
        jumps: level >= 2 ? 5 : 3, jumpRange: 160, falloff: level >= 5 ? 1 : 0.9,
      });
      return [
        block('aoe', {
          id: `${id}_strike`, tags, school: 'elemental_magic', damage: pure(damage(level), 'lightning'), statuses: status('shock', 1),
          shape: 'circle', radius: magicRules.bonusHitRadius, children: [delay(0, chain)], vfxKey: 'fx_player_lightning_arc',
        }),
      ];
    },
    profile: {
      origin: 'target', acquireRange: 400, requiresTarget: true, castCountByLevel: [1, 1, 1, 1, 2],
      imbue: imbueOf(id, 'elemental_magic', 'lightning', ['shock']),
    },
  });
}

{
  const id = 'storm_orbs';
  const tags: readonly Tag[] = ['spell', 'elemental_magic', 'lightning', 'elemental', 'orbit', 'status_shock', 'defense', 'timed'];
  const damage = (level: Level): number => (level >= 3 ? 12 : 8);
  defineSpell({
    id, school: 'elemental_magic', activation: 'auto', targeting: 'around', damageTypes: ['lightning'], tags, levels: LEVELS_5,
    damage, cooldown: () => 6, cost: MANA(10),
    blocks: (level) => [
      block('orbit', {
        id: `${id}_orbit`, tags, school: 'elemental_magic', targeting: 'around', damage: pure(damage(level), 'lightning'),
        statuses: status('shock', 0.5), count: level >= 2 ? 3 : 2, orbitRadius: 110, period: 1.6, objectRadius: 14,
        rehitInterval: 0.5, scaling: ['area', 'duration', 'amount'],
      }),
    ],
    profile: {
      origin: 'player', acquireRange: 260, requiresTarget: false, imbue: imbueOf(id, 'elemental_magic', 'lightning', ['shock']),
      orbit: {
        durationByLevel: [4, 4, 4, 5.5, 5.5],
        discharge: {
          fromLevel: 5, interval: 1, range: 150,
          block: block('aoe', {
            id: `${id}_discharge`, tags, school: 'elemental_magic', damage: pure(8, 'lightning'), statuses: status('shock', 0.5),
            shape: 'circle', radius: magicRules.bonusHitRadius,
          }),
        },
      },
    },
  });
}

// ------------------------------------------------------------ chaos, shadow

{
  const id = 'chaos_bolt';
  const tags: readonly Tag[] = ['spell', 'chaos_magic', 'chaos', 'projectile', 'timed'];
  const damage = (level: Level): number => (level >= 3 ? 15 : 11);
  defineSpell({
    id, school: 'chaos_magic', activation: 'auto', targeting: 'nearest', damageTypes: ['chaos'], tags, levels: LEVELS_5,
    damage, cooldown: () => 1.4, cost: MANA(3),
    // Bounces (`on_hit` chain) and the random status are added per cast by the magic system.
    blocks: (level) => [
      block('projectile', {
        id: `${id}_bolt`, tags, school: 'chaos_magic', damage: pure(damage(level), 'chaos'), acquireRange: 600,
        speed: 450, range: 600, radius: 8, count: level >= 4 ? 2 : 1, spreadAngle: 10, blockedByObstacles: false,
        scaling: PROJ, vfxKey: 'proj_player_bolt_chaos',
      }),
    ],
    profile: {
      origin: 'player', acquireRange: 600, requiresTarget: true, imbue: imbueOf(id, 'chaos_magic', 'chaos', 'chaos_list'),
      chaos: {
        jumpsByLevel: [[0, 3], [1, 4], [1, 4], [1, 4], [1, 4]], jumpRange: 200,
        splitChanceByLevel: [0, 0, 0, 0, 0.2], statusChance: 0.3,
      },
    },
  });
}

{
  const id = 'umbral_bolt';
  const tags: readonly Tag[] = ['spell', 'shadow_magic', 'shadow', 'projectile', 'status_curse', 'timed'];
  const damage = (level: Level): number => (level >= 3 ? 14 : 10);
  const bolt = (level: Level, concealed: boolean): EffectDef =>
    block('projectile', {
      id: concealed ? `${id}_veiled_bolt` : `${id}_bolt`, tags, school: 'shadow_magic', damage: pure(damage(level), 'shadow'),
      statuses: status('curse', concealed ? 1 : level >= 4 ? 0.5 : 0.25), acquireRange: 650, speed: 500, range: 650,
      radius: 7, count: level >= 2 ? 2 : 1, spreadAngle: 8, pierce: concealed ? 999 : 0, blockedByObstacles: false,
      scaling: PROJ, vfxKey: 'proj_player_bolt_shadow',
    });
  defineSpell({
    id, school: 'shadow_magic', activation: 'auto', targeting: 'nearest', damageTypes: ['shadow'], tags, levels: LEVELS_5,
    damage, cooldown: (level) => (level >= 4 ? 1.25 : 1.5), cost: MANA(3),
    blocks: (level) => [bolt(level, false)],
    profile: {
      origin: 'player', acquireRange: 650, requiresTarget: true, imbue: imbueOf(id, 'shadow_magic', 'shadow', ['curse']),
      shadow: { concealedEffectsByLevel: [null, null, null, null, [bolt(5, true)]] },
    },
  });
}

// ------------------------------------------------- starter class abilities

{
  // Warrior (CLASS 4.1): technique, resolve.
  const id = 'rampart_sweep';
  const tags: readonly Tag[] = ['technique', 'melee', 'aoe', 'defense'];
  const sweep = (suffix: string, radius: number, sweepDelay: number, instanceFactor: number): EffectDef =>
    block('aoe', {
      id: `${id}_${suffix}`, tags, hitClass: 'physical', targeting: 'around', damage: pure(30, 'physical'), instanceFactor,
      knockback: 120, shape: 'circle', radius, delay: sweepDelay, scaling: AREA, shakeClass: 'light',
    });
  const guard = (level: Level): EffectDef =>
    block('buff', {
      id: `${id}_guard`, tags: ['technique', 'buff', 'defense'], hitClass: 'none', targeting: 'self', target: 'self', modifiers: [],
      buffModifiers: [{ id: 'block_cone', angle: 360, direction: 'facing', damageReduction: level >= 3 ? 0.35 : 0.25, negatesProjectiles: false }],
      duration: level >= 2 ? 3 : 2, stackRule: 'refresh',
    });
  defineTechnique({
    id, activation: 'active', targeting: 'around', damageTypes: ['physical'], tags, levels: LEVELS_3,
    damage: () => 30, cooldown: () => 6, cost: { resource: 'resolve', amount: 30 },
    blocks: (level) => {
      const radius = level >= 2 ? 220 : 180;
      const main = [sweep('sweep', radius, 0, 1), guard(level)];
      return level >= 3 ? [...main, sweep('second_sweep', radius, 0.5, 0.6)] : main;
    },
    profile: { origin: 'player', acquireRange: 220, requiresTarget: false, perPlayerLevel: 6 },
  });
}

{
  const id = 'spark_cleave';
  const tags: readonly Tag[] = ['technique', 'ultimate', 'radiant', 'melee', 'aoe'];
  const furrow = block('zone', {
    id: `${id}_furrow`, tags: [...tags, 'zone'], hitClass: 'none', targeting: 'facing', damage: pure(80, 'radiant'),
    instanceFactor: 0.075, radius: 120, lifetime: 3, tickInterval: 0.5, scaling: ZONE,
  });
  const arc = (index: number, level: Level, circle: boolean): EffectDef =>
    block('melee', {
      id: `${id}_${circle ? 'circle' : 'arc'}_${String(index)}`, tags, hitClass: 'none', targeting: 'facing',
      damage: pure(80, 'radiant'), shape: circle ? 'circle' : 'arc', range: 320, angle: circle ? 360 : 180,
      impactDelay: 0.06 + 0.4 * index, scaling: AREA, shakeClass: 'medium',
      children: level >= 3 ? [{ trigger: 'on_expire', block: furrow }] : [],
    });
  defineTechnique({
    id, activation: 'ultimate', targeting: 'facing', damageTypes: ['radiant'], tags, levels: LEVELS_3,
    damage: () => 80, cooldown: () => 0, cost: { resource: 'spark', amount: 100 },
    blocks: (level) => {
      const arcs = [arc(0, level, false), arc(1, level, false), arc(2, level, false)];
      if (level >= 2) {
        arcs.push(arc(3, level, true));
      }
      const invulnerable = block('buff', {
        id: `${id}_invulnerable`, tags: ['technique', 'buff', 'defense'], hitClass: 'none', targeting: 'self', target: 'self',
        modifiers: [], buffModifiers: [{ id: 'negate_charges', charges: 99 }], duration: level >= 2 ? 1.6 : 1.2, stackRule: 'refresh',
      });
      return [...arcs, invulnerable];
    },
    profile: { origin: 'player', acquireRange: 320, requiresTarget: false, perPlayerLevel: 20 },
  });
}

{
  // Elementalist (CLASS 5.1): the nova of the new lead element.
  const id = 'element_shift';
  const tags: readonly Tag[] = ['spell', 'elemental_magic', 'aoe', 'elemental'];
  const elementStatus: Readonly<Record<ElementalType, EffectStatusApplication[]>> = {
    fire: status('burn', 1),
    lightning: status('shock', 1),
    frost: status('chill', 1, 2),
  };
  const nova = (element: ElementalType, level: Level): EffectDef => {
    const radius = level >= 2 ? 260 : 200;
    const zone = block('zone', {
      id: `${id}_${element}_zone`, tags: [...tags, element, 'zone'], school: 'elemental_magic', targeting: 'around',
      damage: pure(30, element), instanceFactor: 0.15, radius, lifetime: 3, tickInterval: 0.5, scaling: ZONE,
    });
    return block('aoe', {
      id: `${id}_${element}_nova`, tags: [...tags, element], school: 'elemental_magic', targeting: 'around',
      damage: pure(30, element), statuses: elementStatus[element], knockback: level >= 2 ? 100 : 60, shape: 'circle', radius,
      scaling: AREA, children: level >= 3 ? [delay(0, zone)] : [],
    });
  };
  defineSpell({
    id, school: 'elemental_magic', activation: 'active', targeting: 'around', damageTypes: ['fire', 'frost', 'lightning'], tags,
    levels: LEVELS_3, damage: () => 30, cooldown: () => 4, cost: MANA(20),
    blocks: (level) => [nova('fire', level), nova('lightning', level), nova('frost', level)],
    profile: {
      origin: 'player', acquireRange: 260, requiresTarget: false, perPlayerLevel: 6, selectByLeadElement: true, advancesLeadElement: true,
    },
  });
}

{
  const id = 'triune_cataclysm';
  const tags: readonly Tag[] = ['spell', 'ultimate', 'elemental_magic', 'aoe', 'elemental'];
  const strike = (element: ElementalType, statuses: EffectStatusApplication[], strikeDelay: number, radius: number): EffectDef =>
    block('aoe', {
      id: `${id}_${element}`, tags: [...tags, element], school: 'elemental_magic', targeting: 'cursor', damage: pure(100, element),
      statuses, shape: 'circle', radius, delay: strikeDelay, scaling: AREA, shakeClass: 'medium',
    });
  defineSpell({
    id, school: 'elemental_magic', activation: 'ultimate', targeting: 'cursor', damageTypes: ['fire', 'frost', 'lightning'], tags,
    levels: LEVELS_3, damage: () => 100, cooldown: () => 0, cost: { resource: 'spark', amount: 100 },
    blocks: (level) => {
      const radius = level >= 2 ? 380 : 300;
      return [
        strike('fire', status('burn', 1), 0, radius),
        strike('lightning', status('shock', 1), 1, radius),
        strike('frost', status('chill', 1, 2), 2, radius),
      ];
    },
    profile: {
      origin: 'cursor', acquireRange: 900, requiresTarget: false, cursorMaxRange: 500, perPlayerLevel: 20, secondFieldFromLevel: 3,
      densest: { samples: 3, radius: 300 },
    },
  });
}

{
  // Magic Swordsman (CLASS 6.1): union spells cost resonance; final cooldowns.
  const id = 'sickle_wave';
  const tags: readonly Tag[] = ['spell', 'elemental_magic', 'fire', 'elemental', 'projectile', 'status_burn'];
  defineSpell({
    id, school: 'elemental_magic', activation: 'active', targeting: 'cursor', damageTypes: ['fire'], tags, levels: LEVELS_3,
    damage: () => 35, cooldown: () => 4, cost: { resource: 'resonance', amount: 25 },
    blocks: (level) => [
      block('projectile', {
        id: `${id}_wave`, tags, school: 'elemental_magic', targeting: 'cursor', damage: pure(35, 'fire'), statuses: status('burn', 1),
        speed: 600, range: 380, radius: 70, pierce: 999, count: level >= 2 ? 2 : 1, spreadAngle: 20, blockedByObstacles: false,
        scaling: PROJ, vfxKey: 'proj_player_sickle_fire',
      }),
    ],
    profile: {
      origin: 'player', acquireRange: 380, requiresTarget: false, perPlayerLevel: 7, freeDuringAttunement: true, returnFromLevel: 3,
      imbue: imbueOf(id, 'elemental_magic', 'fire', ['burn']),
    },
  });
}

{
  const id = 'accord';
  defineSpell({
    id, school: 'elemental_magic', activation: 'ultimate', targeting: 'self', damageTypes: ['fire'],
    tags: ['spell', 'ultimate', 'elemental_magic', 'buff'], levels: LEVELS_3, damage: () => 0, cooldown: () => 0,
    cost: { resource: 'spark', amount: 100 }, blocks: () => [],
    profile: {
      origin: 'player', acquireRange: 380, requiresTarget: false, attunementByLevel: [8, 10, 10],
      weaponHitEcho: { abilityId: 'sickle_wave', factorByLevel: [0.4, 0.4, 0.6], maxPerSecond: 3 },
    },
  });
}

// ------------------------------------------------- reaction and bonus blocks

/**
 * Blocks the magic system casts for reactions and bonus hits (MAGIC 5.2). Hit
 * class `none`: they never trigger reactions, resonance or `on_hit` rules of
 * their own. Base damage 1: the system passes the absolute amount as factor.
 */
function reactionBlocks(): {
  readonly overloadExplosion: Readonly<Record<ElementalType, EffectDef>>;
  readonly shatterSpread: EffectDef;
  readonly bonusHit: Readonly<Partial<Record<DamageType, EffectDef>>>;
} {
  const overload = magicRules.reactions.list.find((reaction) => reaction.id === 'overload')?.explosion;
  const spread = magicRules.reactions.list.find((reaction) => reaction.id === 'shatter')?.spread;
  const explosion = (element: ElementalType): EffectDef =>
    block('aoe', {
      id: `overload_${element}`, tags: ['elemental_magic', 'elemental', element, 'aoe'], hitClass: 'none', targeting: 'around',
      damage: pure(1, element), knockback: overload?.knockback ?? 0, shape: 'circle', radius: overload?.radius ?? 70, scaling: AREA,
      vfxKey: 'fx_reaction_overload',
    });
  const bonusTypes: readonly DamageType[] = ['fire', 'frost', 'lightning', 'chaos', 'shadow'];
  const bonusHit: Partial<Record<DamageType, EffectDef>> = {};
  for (const type of bonusTypes) {
    bonusHit[type] = block('aoe', {
      id: `magic_bonus_${type}`, tags: [type], hitClass: 'none', targeting: 'nearest', damage: pure(1, type),
      shape: 'circle', radius: magicRules.bonusHitRadius,
    });
  }
  return {
    overloadExplosion: { fire: explosion('fire'), frost: explosion('frost'), lightning: explosion('lightning') },
    shatterSpread: block('aoe', {
      id: 'shatter_spread', tags: ['elemental_magic', 'elemental', 'frost', 'aoe', 'status_chill'], hitClass: 'none',
      targeting: 'around', statuses: status(spread?.status ?? 'chill', 1, spread?.stacks ?? 1), shape: 'circle',
      radius: spread?.radius ?? 80, scaling: AREA, vfxKey: 'fx_reaction_shatter',
    }),
    bonusHit,
  };
}

/** Prebuilt blocks for reactions (overload, shatter) and bonus hits (shatter, spell_weave). */
export const magicEffectBlocks = reactionBlocks();

// ------------------------------------------------------------------ exports

/** Registry entries (content kind `ability`). */
export const abilities: readonly AbilityDef[] = defs;

/** Cast rules the shared schema does not have yet, keyed by ability id. */
export const abilityCastProfiles: Readonly<Record<string, AbilityCastProfile>> = profiles;

/** MAGIC 21 M8 / DECISIONS Q21 c – the automatic spells of the MVP pool. */
export const MVP_SPELL_IDS: readonly string[] = [
  'ember_volley', 'flame_pillar', 'frost_ring', 'hail_shards', 'arc_lightning', 'storm_orbs', 'chaos_bolt', 'umbral_bolt',
];

/** Class ability and ultimate per starter class (CLASS 4.1, 5.1, 6.1; for classes.ts). */
export const STARTER_CLASS_ABILITIES = {
  warrior: { classAbilityId: 'rampart_sweep', ultimateId: 'spark_cleave' },
  elementalist: { classAbilityId: 'element_shift', ultimateId: 'triune_cataclysm' },
  magic_swordsman: { classAbilityId: 'sickle_wave', ultimateId: 'accord' },
} as const;

/**
 * MAGIC 15.1 – MVP evolutions. `winter_crown` needs a `duration` passive in the
 * MVP pool (`lingering`, PROGRESSION 3.2). The result abilities are defined
 * once `readyEvolutions` handles abilities (wish in the H1 report).
 */
export const abilityEvolutions: readonly AbilityEvolutionDef[] = [
  { abilityId: 'ember_volley', partner: 'passive:prism_heart', resultId: 'ember_swarm' },
  { abilityId: 'arc_lightning', partner: 'passive:spell_weave', resultId: 'storm_lattice' },
  { abilityId: 'frost_ring', partner: 'duration', resultId: 'winter_crown' },
];
