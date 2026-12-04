import {
  COMBAT_CANON_LIMITS,
  DAMAGE_TYPES,
  PLAYER_STATE_IDS,
  STACK_RULES,
  type EffectKind,
} from '../canon/combat';
import {
  AMOUNT_MODES,
  IMBUE_TARGETS,
  ZONE_BLOCK_CATEGORIES,
  type BuffModifierDef,
} from './effectKinds';
import type { EffectDef, EffectDefOf } from './effects';
import type { EffectContext } from './validateEffects';
import { checkModifiers, COST_RESOURCE_IDS } from './validateDefinitions';
import { checkNumber, checkOneOf, type IssueCollector } from './validation';

type CheckNested = (path: string, block: EffectDef) => void;

/** Required numeric fields that must be > 0, per kind (COMBAT 12.2). */
const POSITIVE_FIELDS: Readonly<Partial<Record<EffectKind, readonly string[]>>> = {
  melee: ['range'],
  projectile: ['speed', 'range', 'radius'],
  aoe: ['radius'],
  zone: ['lifetime', 'tickInterval'],
  aura: ['radius', 'tickInterval'],
  chain: ['jumps', 'jumpRange', 'falloff'],
  cone: ['range', 'angle'],
  beam: ['length', 'width', 'duration', 'tickInterval'],
  orbit: ['count', 'orbitRadius', 'period', 'objectRadius'],
  ally: ['maxActive', 'attackInterval'],
  trap: ['triggerRadius', 'lifetime', 'maxActive'],
  barrier: ['amount', 'duration'],
  imbue: ['charges', 'duration'],
  heal: ['amount'],
};

/** Kind-specific rules; nested blocks are checked through `checkNested` (depth + 1). */
export function checkEffectKind(
  issues: IssueCollector,
  path: string,
  effect: EffectDef,
  ctx: EffectContext,
  checkNested: CheckNested,
): void {
  const fields = effect as unknown as Readonly<Record<string, unknown>>;
  for (const field of POSITIVE_FIELDS[effect.kind] ?? []) {
    const value = fields[field];
    checkNumber(issues, `${path}.${field}`, typeof value === 'number' ? value : Number.NaN, { greaterThan: 0 });
  }
  switch (effect.kind) {
    case 'zone':
      if (effect.blocksEnemies !== undefined) {
        const categories = effect.blocksEnemies.categories;
        if (categories.length === 0) {
          issues.error('invalid_value', `${path}.blocksEnemies.categories`, 'needs at least one category');
        }
        categories.forEach((category, index) => {
          checkOneOf(issues, `${path}.blocksEnemies.categories[${String(index)}]`, ZONE_BLOCK_CATEGORIES, category, 'block category');
        });
      }
      break;
    case 'ally':
      checkNested(`${path}.attack`, effect.attack);
      break;
    case 'trap':
      checkNested(`${path}.detonate`, effect.detonate);
      break;
    case 'dash_effect':
      checkNested(`${path}.block`, effect.block);
      break;
    case 'buff':
      checkBuff(issues, path, effect, ctx, checkNested);
      break;
    case 'barrier':
      checkOneOf(issues, `${path}.amountMode`, AMOUNT_MODES, effect.amountMode, 'amount mode');
      checkOneOf(issues, `${path}.stackRule`, ['refresh', 'add'] as const, effect.stackRule, 'barrier stack rule');
      if (effect.onBreak !== undefined) {
        checkNested(`${path}.onBreak`, effect.onBreak);
      }
      break;
    case 'imbue':
      effect.affects.forEach((target, index) => {
        checkOneOf(issues, `${path}.affects[${String(index)}]`, IMBUE_TARGETS, target, 'imbue target');
      });
      checkOneOf(issues, `${path}.addComponent.type`, DAMAGE_TYPES, effect.addComponent.type, 'damage type');
      checkNumber(issues, `${path}.addComponent.share`, effect.addComponent.share, { greaterThan: 0, max: 1 });
      if ((effect.replace as unknown) !== true) {
        issues.error('invalid_value', `${path}.replace`, 'imbues always replace the previous imbue');
      }
      break;
    case 'heal':
      checkOneOf(issues, `${path}.amountMode`, AMOUNT_MODES, effect.amountMode, 'amount mode');
      break;
    case 'resource':
      checkOneOf(issues, `${path}.resource`, COST_RESOURCE_IDS, effect.resource, 'resource');
      checkNumber(issues, `${path}.amount`, effect.amount, {});
      break;
    default:
      break;
  }
}

function checkBuff(
  issues: IssueCollector,
  path: string,
  buff: EffectDefOf<'buff'>,
  ctx: EffectContext,
  checkNested: CheckNested,
): void {
  checkModifiers(issues, `${path}.modifiers`, buff.modifiers);
  checkNumber(issues, `${path}.duration`, buff.duration, { greaterThan: 0 });
  checkOneOf(issues, `${path}.stackRule`, STACK_RULES, buff.stackRule, 'stack rule');
  if (buff.maxStacks !== undefined) {
    checkNumber(issues, `${path}.maxStacks`, buff.maxStacks, { min: 1, isInteger: true });
  }
  if (buff.playerState !== undefined) {
    checkOneOf(issues, `${path}.playerState`, PLAYER_STATE_IDS, buff.playerState, 'player state');
  }
  (buff.buffModifiers ?? []).forEach((modifier, index) => {
    checkBuffModifier(issues, path, index, modifier, buff, ctx, checkNested);
  });
}

function checkBuffModifier(
  issues: IssueCollector,
  buffPath: string,
  index: number,
  modifier: BuffModifierDef,
  buff: EffectDefOf<'buff'>,
  ctx: EffectContext,
  checkNested: CheckNested,
): void {
  const limits = COMBAT_CANON_LIMITS;
  const path = `${buffPath}.buffModifiers[${String(index)}]`;
  switch (modifier.id) {
    case 'negate_charges':
      checkNumber(issues, `${path}.charges`, modifier.charges, { min: 1, isInteger: true });
      return;
    case 'block_cone':
      checkNumber(issues, `${path}.angle`, modifier.angle, { greaterThan: 0, max: 360 });
      checkNumber(issues, `${path}.damageReduction`, modifier.damageReduction, { min: 0, max: limits.damageReductionCap });
      return;
    case 'parry_window':
      checkNumber(issues, `${path}.window`, modifier.window, { greaterThan: 0 });
      checkNested(`${path}.counter`, modifier.counter);
      return;
    case 'life_floor':
      checkNumber(issues, `${path}.minHealth`, modifier.minHealth ?? 1, { min: 1 });
      return;
    case 'untargetable':
      checkNumber(issues, `${buffPath}.duration`, buff.duration, { max: limits.untargetableMaxDuration });
      return;
    case 'dash_lock':
      if (ctx.allowDashLock !== true) {
        issues.error('path_rule', path, 'dash_lock only in corruption drawbacks (COMBAT 12.4)');
      }
      checkNumber(issues, `${path}.duration`, modifier.duration, { greaterThan: 0, max: limits.dashLockMaxDuration });
      checkNumber(issues, `${path}.telegraph`, modifier.telegraph, { min: limits.dashLockMinTelegraph });
      return;
    default:
      issues.error('invalid_value', `${path}.id`, `unknown buff modifier "${String((modifier as { id?: unknown }).id)}"`);
  }
}
