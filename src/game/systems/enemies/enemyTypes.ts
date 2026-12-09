import { DAMAGE_TYPES, ENEMY_ROLE_IDS, TELEGRAPH_MIN_DURATION } from '@/shared/canon';
import type { DamageType, EnemyRoleId, TelegraphClass } from '@/shared/canon';
import type { EffectDef, EnemyDef, SoundRef } from '@/shared/content';
import type { EnemyAttackProfile, EnemyBehaviorProfile, EnemyRules } from '@/data/enemies';
import { isPlayerStatus, type PlayerStatusId } from '../combat/playerDefense';
import { fairnessCapShare } from './enemyScaling';

/*
 * Run-start compilation of the enemy data: one `EnemyType` per enemy id with
 * resolved attacks, resistances per damage type and role flags, so the hot
 * path reads plain fields (no lookups, no allocation).
 */

/** Ground marker shapes (ART 7.5) of the telegraph pool. */
export const MARKER_SHAPE = {
  circle: 0,
  cone: 1,
  line: 2,
  /** Aim line of a shooter (glow + thin line, ART 7.5 "Fernkampf-Aufbau"). */
  aim: 3,
  /** Spawn marker of an in-sight spawn (ENEMY 1.4.5). */
  spawn: 4,
  /** Encircle spawn ring around (x, y): radius `length`, band `width`, gap centred on `dir`. */
  ring: 5,
} as const;
export type MarkerShape = (typeof MARKER_SHAPE)[keyof typeof MARKER_SHAPE];

export const TELEGRAPH_CLASS_INDEX: Readonly<Record<TelegraphClass, number>> = { minor: 0, major: 1, critical: 2 };

/** Attacks per enemy type and markers per enemy (lines of a fan). */
export const MAX_ATTACKS_PER_ENEMY = 4;
export const MAX_MARKERS_PER_ENEMY = 4;

export type AttackKind = 'cone' | 'circle' | 'lines' | 'charge' | 'projectile';

export interface CompiledAttack {
  readonly index: number;
  readonly effect: EffectDef;
  readonly profile: EnemyAttackProfile;
  readonly kind: AttackKind;
  readonly telegraphClass: TelegraphClass;
  readonly telegraphClassIndex: number;
  /** Telegraph duration from the data (canon minimum checked by validateContent). */
  readonly duration: number;
  readonly sound: SoundRef | null;
  readonly damage: number;
  readonly damageType: DamageType;
  /** Fairness cap share (ENEMY 2.4); projectiles without ground marker use the contact cap. */
  readonly capShare: number;
  readonly status: PlayerStatusId | null;
  readonly statusChance: number;
  readonly statusDuration: number;
  /** Cone/line length, circle radius or projectile range. */
  readonly length: number;
  /** Cone angle in degrees, line width, projectile radius. */
  readonly width: number;
  readonly count: number;
  readonly spread: number;
  readonly speed: number;
  readonly markerShape: MarkerShape;
}

export interface EnemyType {
  readonly index: number;
  readonly def: EnemyDef;
  readonly profile: EnemyBehaviorProfile;
  readonly role: EnemyRoleId;
  readonly roleIndex: number;
  readonly isElite: boolean;
  /** Counts against the normal cap (not elite, miniboss, boss). */
  readonly isNormal: boolean;
  readonly attacks: readonly CompiledAttack[];
  /** Resistance by `DAMAGE_TYPES` index. */
  readonly resistances: Float64Array;
  readonly maxAlive: number;
  readonly contactCapShare: number;
  /** An attack needs a free line to the player (keep_range searches a position). */
  readonly needsLineOfSight: boolean;
  /** Projectile attack of this type (counts against the ranged share). */
  readonly isRanged: boolean;
}

export const ROLE_INDEX: Readonly<Record<EnemyRoleId, number>> = Object.fromEntries(
  ENEMY_ROLE_IDS.map((role, index) => [role, index]),
) as Record<EnemyRoleId, number>;

function attackKind(effect: EffectDef, profile: EnemyAttackProfile): AttackKind {
  switch (profile.pattern.kind) {
    case 'lines':
      return 'lines';
    case 'charge':
      return 'charge';
    case 'projectile':
      return 'projectile';
    case 'strike':
      return effect.kind === 'cone' ? 'cone' : 'circle';
  }
}

function geometry(effect: EffectDef, profile: EnemyAttackProfile): { length: number; width: number; count: number; spread: number; speed: number } {
  const pattern = profile.pattern;
  switch (effect.kind) {
    case 'cone':
      return { length: effect.range, width: effect.angle, count: 1, spread: 0, speed: 0 };
    case 'aoe':
      return { length: effect.radius, width: 0, count: 1, spread: 0, speed: 0 };
    case 'beam':
      return {
        length: effect.length,
        width: effect.width,
        count: pattern.kind === 'lines' ? pattern.count : 1,
        spread: pattern.kind === 'lines' ? pattern.spreadAngle : 0,
        speed: 0,
      };
    case 'melee':
      return { length: effect.range, width: pattern.kind === 'charge' ? pattern.width : 30, count: 1, spread: 0, speed: pattern.kind === 'charge' ? pattern.speed : 0 };
    case 'projectile':
      return { length: effect.range, width: effect.radius, count: effect.count ?? 1, spread: effect.spreadAngle ?? 0, speed: effect.speed };
    default:
      throw new RangeError(`Enemy attack "${effect.effectId}" uses unsupported block kind "${effect.kind}"`);
  }
}

const MARKER_BY_KIND: Readonly<Record<AttackKind, MarkerShape>> = {
  cone: MARKER_SHAPE.cone,
  circle: MARKER_SHAPE.circle,
  lines: MARKER_SHAPE.line,
  charge: MARKER_SHAPE.line,
  projectile: MARKER_SHAPE.aim,
};

function compileAttack(index: number, effect: EffectDef, profile: EnemyAttackProfile, rules: EnemyRules): CompiledAttack {
  const telegraph = effect.telegraph;
  if (telegraph === undefined || telegraph.duration === undefined) {
    throw new RangeError(`Enemy attack "${effect.effectId}" needs a telegraph with a duration (ENEMY 1.3)`);
  }
  if (telegraph.duration < TELEGRAPH_MIN_DURATION[telegraph.class]) {
    throw new RangeError(`Telegraph of "${effect.effectId}" is shorter than the ${telegraph.class} minimum`);
  }
  const kind = attackKind(effect, profile);
  const shape = geometry(effect, profile);
  if (kind === 'lines' && shape.count > MAX_MARKERS_PER_ENEMY) {
    throw new RangeError(`"${effect.effectId}": at most ${String(MAX_MARKERS_PER_ENEMY)} lines`);
  }
  const firstStatus = effect.statuses.find((status) => isPlayerStatus(status.id));
  const status: PlayerStatusId | null = firstStatus !== undefined && isPlayerStatus(firstStatus.id) ? firstStatus.id : null;
  const component = effect.damage?.components[0];
  return {
    index,
    effect,
    profile,
    kind,
    telegraphClass: telegraph.class,
    telegraphClassIndex: TELEGRAPH_CLASS_INDEX[telegraph.class],
    duration: telegraph.duration,
    sound: telegraph.sfxKey ?? null,
    damage: effect.damage?.base ?? 0,
    damageType: component?.type ?? 'physical',
    capShare: fairnessCapShare(rules.scaling, kind === 'projectile' ? null : telegraph.class),
    status,
    statusChance: firstStatus?.chance ?? 0,
    statusDuration: profile.statusDuration ?? 0,
    ...shape,
    markerShape: MARKER_BY_KIND[kind],
  };
}

function compileType(index: number, def: EnemyDef, profile: EnemyBehaviorProfile, rules: EnemyRules): EnemyType {
  if (def.attacks.length > MAX_ATTACKS_PER_ENEMY) {
    throw new RangeError(`Enemy "${def.id}" has more than ${String(MAX_ATTACKS_PER_ENEMY)} attacks`);
  }
  const attacks = def.attacks.map((effect, attackIndex) => {
    const attackProfile = profile.attacks.find((entry) => entry.effectId === effect.effectId);
    if (attackProfile === undefined) {
      throw new RangeError(`Enemy "${def.id}": attack "${effect.effectId}" has no profile entry`);
    }
    return compileAttack(attackIndex, effect, attackProfile, rules);
  });
  const resistances = new Float64Array(DAMAGE_TYPES.length);
  DAMAGE_TYPES.forEach((type, typeIndex) => {
    resistances[typeIndex] = def.resistances?.[type] ?? 0;
  });
  const role = def.role;
  return {
    index,
    def,
    profile,
    role,
    roleIndex: ROLE_INDEX[role],
    isElite: role === 'elite',
    isNormal: role !== 'elite' && role !== 'miniboss' && role !== 'boss',
    attacks,
    resistances,
    maxAlive: def.maxAlive ?? Number.POSITIVE_INFINITY,
    contactCapShare: fairnessCapShare(rules.scaling, null),
    needsLineOfSight: attacks.some((attack) => attack.profile.requiresLineOfSight),
    isRanged: role === 'ranged',
  };
}

/** All enemy types of a run, indexed densely. */
export class EnemyTypeTable {
  readonly types: readonly EnemyType[];
  private readonly byId: ReadonlyMap<string, EnemyType>;

  constructor(defs: readonly EnemyDef[], profiles: Readonly<Record<string, EnemyBehaviorProfile>>, rules: EnemyRules) {
    const types: EnemyType[] = [];
    for (const def of defs) {
      const profile = profiles[def.id];
      if (profile === undefined) {
        throw new RangeError(`Enemy "${def.id}" has no behaviour profile`);
      }
      types.push(compileType(types.length, def, profile, rules));
    }
    this.types = types;
    this.byId = new Map(types.map((type) => [type.def.id as string, type]));
  }

  get(id: string): EnemyType {
    const type = this.byId.get(id);
    if (type === undefined) {
      throw new RangeError(`Unknown enemy "${id}"`);
    }
    return type;
  }

  has(id: string): boolean {
    return this.byId.has(id);
  }

  at(index: number): EnemyType {
    const type = this.types[index];
    if (type === undefined) {
      throw new RangeError(`Unknown enemy type index ${String(index)}`);
    }
    return type;
  }
}
