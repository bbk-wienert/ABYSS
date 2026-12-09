import { ATTRIBUTE_IDS } from '../canon/attributes';
import {
  COMBAT_CANON_LIMITS,
  EFFECT_KINDS,
  HIT_CLASSES,
  STATUS_EFFECT_IDS,
  TELEGRAPH_MIN_DURATION,
  type EffectOwnerSide,
} from '../canon/combat';
import { SCHOOL_IDS } from '../canon/magic';
import { ABILITY_TARGETING_MODES, TARGETING_MODES } from '../canon/weapons';
import {
  EFFECT_CHILD_TRIGGERS,
  PULL_TARGETS,
  SHAKE_CLASSES,
  TARGET_PRIORITY_RULES,
  type EffectDef,
  type EffectTelegraph,
} from './effects';
import { isSnakeCaseId } from './ids';
import { checkEffectExtras } from './validateEffectExtras';
import { checkEffectKind } from './validateEffectKinds';
import { checkTags } from './validateDefinitions';
import { checkDamageShares, checkPlayerTags, checkSoundRef } from './validationRules';
import { checkNumber, checkOneOf, lookupCanon, type IssueCollector } from './validation';

/** Where an effect is used; decides which canon rules apply (COMBAT 12, canon 8.6). */
export interface EffectContext {
  readonly side: EffectOwnerSide;
  /** Weapons may only use the `TargetingMode` subset (canon 2.3). */
  readonly isWeapon?: boolean;
  /** Only corruption drawbacks (M3) may lock the dash (COMBAT 12.4). */
  readonly allowDashLock?: boolean;
  /** Top-level enemy attacks must be telegraphed (ENEMY 1.3). */
  readonly requireTelegraph?: boolean;
  /** Known sound ids; every `sound:` reference must resolve (TA 17.3). */
  readonly soundIds: ReadonlySet<string>;
}

function checkTelegraph(issues: IssueCollector, path: string, telegraph: EffectTelegraph, ctx: EffectContext): void {
  const minDuration = lookupCanon(TELEGRAPH_MIN_DURATION, telegraph.class);
  if (minDuration === undefined) {
    issues.error('invalid_value', `${path}.class`, `unknown telegraph class "${String(telegraph.class)}"`);
  }
  if ((telegraph.duration === undefined) === (telegraph.beats === undefined)) {
    issues.error('invalid_value', path, 'needs exactly one of duration and beats');
  }
  if (telegraph.duration !== undefined) {
    checkNumber(issues, `${path}.duration`, telegraph.duration, { min: minDuration ?? 0 });
  }
  if (telegraph.beats !== undefined) {
    checkNumber(issues, `${path}.beats`, telegraph.beats, { min: 1, isInteger: true });
  }
  if (telegraph.sfxKey !== undefined) {
    checkSoundRef(issues, `${path}.sfxKey`, telegraph.sfxKey, ctx.soundIds);
  }
}

/**
 * Checks one effect block and its nested blocks. `depth` counts nesting
 * (children and nested blocks); the canon allows at most
 * COMBAT_CANON_LIMITS.effectChildMaxDepth levels below the root.
 */
export function checkEffect(
  issues: IssueCollector,
  path: string,
  effect: EffectDef,
  ctx: EffectContext,
  depth = 0,
): void {
  if (depth > COMBAT_CANON_LIMITS.effectChildMaxDepth) {
    issues.error('out_of_range', path, `child depth ${String(depth)} exceeds ${String(COMBAT_CANON_LIMITS.effectChildMaxDepth)}`);
    return;
  }
  if (!checkOneOf(issues, `${path}.kind`, EFFECT_KINDS, effect.kind, 'effect kind')) {
    return;
  }
  if (typeof effect.effectId !== 'string' || !isSnakeCaseId(effect.effectId)) {
    issues.error('invalid_id', `${path}.effectId`, `"${String(effect.effectId)}" is not a snake_case id`);
  }
  checkTags(issues, path, effect.tags);
  checkTags(issues, path, effect.synergyTags, 'synergyTags');
  if (ctx.side === 'player') {
    checkPlayerTags(issues, path, effect.tags);
  }
  if (effect.school !== undefined) {
    checkOneOf(issues, `${path}.school`, SCHOOL_IDS, effect.school, 'school');
  }
  checkOneOf(issues, `${path}.hitClass`, HIT_CLASSES, effect.hitClass, 'hit class');
  if (effect.damage !== undefined) {
    checkNumber(issues, `${path}.damage.base`, effect.damage.base, { min: 0 });
    checkDamageShares(issues, `${path}.damage.components`, effect.damage.components);
  }
  if (effect.instanceFactor !== undefined) {
    checkNumber(issues, `${path}.instanceFactor`, effect.instanceFactor, { greaterThan: 0 });
  }
  if (effect.staggerPower !== undefined) {
    checkNumber(issues, `${path}.staggerPower`, effect.staggerPower, { min: 0 });
  }
  effect.statuses.forEach((status, index) => {
    const statusPath = `${path}.statuses[${String(index)}]`;
    checkOneOf(issues, `${statusPath}.id`, STATUS_EFFECT_IDS, status.id, 'status effect');
    checkNumber(issues, `${statusPath}.chance`, status.chance, { greaterThan: 0, max: 1 });
  });
  checkForces(issues, path, effect, ctx, depth);
  const modes = ctx.isWeapon === true ? TARGETING_MODES : ABILITY_TARGETING_MODES;
  checkOneOf(issues, `${path}.targeting`, modes, effect.targeting, 'targeting mode');
  if (effect.targetPriority !== undefined) {
    const priority = effect.targetPriority;
    checkOneOf(issues, `${path}.targetPriority.rule`, TARGET_PRIORITY_RULES, priority.rule, 'target priority');
    if (priority.rule === 'status' || priority.statusId !== undefined) {
      checkOneOf(issues, `${path}.targetPriority.statusId`, STATUS_EFFECT_IDS, priority.statusId, 'status effect');
    }
  }
  if (effect.acquireRange !== undefined) {
    checkNumber(issues, `${path}.acquireRange`, effect.acquireRange, { greaterThan: 0 });
  }
  effect.scaling.forEach((attribute, index) => {
    checkOneOf(issues, `${path}.scaling[${String(index)}]`, ATTRIBUTE_IDS, attribute, 'attribute');
  });
  checkSideRules(issues, path, effect, ctx);
  if (effect.shakeClass !== undefined) {
    checkOneOf(issues, `${path}.shakeClass`, SHAKE_CLASSES, effect.shakeClass, 'shake class');
  }
  if (effect.sfxKey !== undefined) {
    checkSoundRef(issues, `${path}.sfxKey`, effect.sfxKey, ctx.soundIds);
  }
  const nestedCtx: EffectContext = { ...ctx, requireTelegraph: false };
  const checkNested = (nestedPath: string, block: EffectDef): void => {
    checkEffect(issues, nestedPath, block, nestedCtx, depth + 1);
  };
  effect.children.forEach((child, index) => {
    const childPath = `${path}.children[${String(index)}]`;
    checkOneOf(issues, `${childPath}.trigger`, EFFECT_CHILD_TRIGGERS, child.trigger, 'child trigger');
    if (child.trigger === 'delay' || child.delay !== undefined) {
      checkNumber(issues, `${childPath}.delay`, child.delay ?? Number.NaN, { min: 0 });
    }
    checkNested(`${childPath}.block`, child.block);
  });
  checkEffectExtras(issues, path, effect);
  checkEffectKind(issues, path, effect, ctx, checkNested);
}

/** Knockback and pull (COMBAT 12.1, canon 8.6). */
function checkForces(
  issues: IssueCollector,
  path: string,
  effect: EffectDef,
  ctx: EffectContext,
  depth: number,
): void {
  if (effect.knockback !== undefined) {
    checkNumber(issues, `${path}.knockback`, effect.knockback, { min: 0 });
    if (ctx.side === 'enemy' && effect.hitsEnemies !== true && effect.knockback > 0) {
      issues.error('path_rule', `${path}.knockback`, 'enemies never knock the player back (COMBAT 7.5)');
    }
  }
  const pull = effect.pull;
  if (pull === undefined) {
    return;
  }
  checkOneOf(issues, `${path}.pull.to`, PULL_TARGETS, pull.to, 'pull target');
  checkNumber(issues, `${path}.pull.duration`, pull.duration, { greaterThan: 0 });
  const maxStrength = ctx.side === 'enemy' ? COMBAT_CANON_LIMITS.playerPullMaxSpeed : Number.POSITIVE_INFINITY;
  checkNumber(issues, `${path}.pull.strength`, pull.strength, { greaterThan: 0, max: maxStrength });
  if (ctx.side === 'enemy' && depth === 0 && ctx.requireTelegraph !== true && effect.telegraph === undefined) {
    issues.error('path_rule', `${path}.pull`, 'pulls on the player must be telegraphed (canon 8.6)');
  }
}

/** Telegraph and `hitsEnemies` belong to enemy effects only. */
function checkSideRules(issues: IssueCollector, path: string, effect: EffectDef, ctx: EffectContext): void {
  if (ctx.side === 'player') {
    if (effect.telegraph !== undefined) {
      issues.error('path_rule', `${path}.telegraph`, 'telegraphs are for enemy effects only');
    }
    if (effect.hitsEnemies !== undefined) {
      issues.error('path_rule', `${path}.hitsEnemies`, 'hitsEnemies is for enemy effects only');
    }
    return;
  }
  if (effect.telegraph !== undefined) {
    checkTelegraph(issues, `${path}.telegraph`, effect.telegraph, ctx);
  } else if (ctx.requireTelegraph === true) {
    issues.error('path_rule', `${path}.telegraph`, 'enemy attacks need a telegraph (ENEMY 1.3)');
  }
}
