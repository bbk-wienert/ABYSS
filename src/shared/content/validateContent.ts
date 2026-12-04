import { definitionsOf, type ContentBundle, type ContentDef, type ContentKind } from './contentBundle';
import { checkClass, checkRegion } from './validateCrossReferences';
import { checkAbility, checkAttributes, checkEnemy, checkWeapon } from './validateDefinitions';
import type { EffectContext } from './validateEffects';
import {
  checkPassive,
  checkPlayerState,
  checkRelic,
  checkSpecialization,
  checkStatusEffect,
} from './validateExtendedKinds';
import {
  checkAbilityFields,
  checkClassFields,
  checkEnemyFields,
  checkRegionFields,
  checkWeaponFields,
} from './validateExtendedFields';
import { checkIds, hasArrayKinds } from './validateIds';
import { checkBoss, checkMusicPiece, checkSoundPatch } from './validateWorldAudio';
import { createIssueCollector, guardStructure, type ValidationReport } from './validation';

/**
 * Validates the complete content bundle at startup and in tests. Never throws:
 * unknown union values are reported as `invalid_value`, definitions of the
 * wrong shape (e.g. malformed JSON) as `invalid_structure`. A bundle whose
 * core kinds are not arrays is reported as `invalid_structure` as well;
 * optional M2 kinds may be missing (TA 17.6). Runs once, so it favours
 * clarity over speed.
 */
export function validateContent(bundle: ContentBundle): ValidationReport {
  const issues = createIssueCollector();
  if (!hasArrayKinds(issues, bundle)) {
    return issues.report();
  }
  checkIds(issues, bundle);
  guardStructure(issues, 'attribute', () => {
    checkAttributes(issues, bundle.attribute);
  });
  const soundIds = collectIds(bundle, 'sound');
  const player: EffectContext = { side: 'player', soundIds };
  const enemy: EffectContext = { side: 'enemy', requireTelegraph: true, soundIds };
  const each = <K extends ContentKind>(kind: K, check: (definition: ContentDef<K>) => void): void => {
    definitionsOf(bundle, kind).forEach((definition, index) => {
      guardStructure(issues, `${kind}[${String(index)}]`, () => {
        check(definition);
      });
    });
  };
  each('weapon', (weapon) => {
    checkWeapon(issues, weapon);
    checkWeaponFields(issues, bundle, weapon, player);
  });
  each('ability', (ability) => {
    checkAbility(issues, ability);
    checkAbilityFields(issues, ability, player);
  });
  each('enemy', (enemyDef) => {
    checkEnemy(issues, enemyDef);
    checkEnemyFields(issues, enemyDef, enemy);
  });
  each('class', (classDef) => {
    checkClass(issues, bundle, classDef);
    checkClassFields(issues, bundle, classDef, player);
  });
  each('region', (region) => {
    checkRegion(issues, bundle, region);
    checkRegionFields(issues, bundle, region);
  });
  each('status_effect', (status) => {
    checkStatusEffect(issues, status);
  });
  each('player_state', (state) => {
    checkPlayerState(issues, state);
  });
  each('passive', (passive) => {
    checkPassive(issues, bundle, passive);
  });
  each('relic', (relic) => {
    checkRelic(issues, relic, player);
  });
  each('specialization', (spec) => {
    checkSpecialization(issues, spec, player);
  });
  each('boss', (boss) => {
    checkBoss(issues, boss, enemy);
  });
  each('sound', (patch) => {
    checkSoundPatch(issues, patch, soundIds);
  });
  each('music', (piece) => {
    checkMusicPiece(issues, piece, soundIds);
  });
  return issues.report();
}

/** IDs of one kind; malformed entries (reported by their own guard) are skipped. */
function collectIds(bundle: ContentBundle, kind: ContentKind): ReadonlySet<string> {
  const ids = new Set<string>();
  const definitions: readonly unknown[] = definitionsOf(bundle, kind);
  for (const definition of definitions) {
    const id = (definition as { readonly id?: unknown } | null)?.id;
    if (typeof id === 'string') {
      ids.add(id);
    }
  }
  return ids;
}
