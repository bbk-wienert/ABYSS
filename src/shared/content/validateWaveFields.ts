import { ENEMY_ROLE_IDS } from '../canon/world';
import type { ContentBundle } from './contentBundle';
import type { RegionDef } from './definitions';
import { checkPositiveFields } from './validateEffectExtras';
import { hasId } from './validationRules';
import { checkNumber, checkOneOf, type IssueCollector } from './validation';
import { SPAWN_EVENT_PATTERN_IDS, SPAWN_PATTERN_IDS, type SpawnPatternRules } from './waveDefinitions';
import type { RegionSpawnProfileDef } from './worldDefinitions';

/** A5b rules for the spawn director fields of the wave plan (template: `RegionWaveTuning` of G1). */

export function checkSpawnProfileExtras(
  issues: IssueCollector,
  bundle: ContentBundle,
  region: RegionDef,
  path: string,
  profile: RegionSpawnProfileDef,
): void {
  profile.segments.forEach((segment, index) => {
    const segmentPath = `${path}.segments[${String(index)}]`;
    segment.patterns?.forEach((entry, entryIndex) => {
      const entryPath = `${segmentPath}.patterns[${String(entryIndex)}]`;
      checkOneOf(issues, `${entryPath}.pattern`, SPAWN_PATTERN_IDS, entry.pattern, 'spawn pattern');
      checkNumber(issues, `${entryPath}.weight`, entry.weight, { greaterThan: 0 });
    });
    for (const [role, share] of Object.entries(segment.roleCapShares ?? {})) {
      checkOneOf(issues, `${segmentPath}.roleCapShares.${role}`, ENEMY_ROLE_IDS, role, 'enemy role');
      checkNumber(issues, `${segmentPath}.roleCapShares.${role}`, share ?? Number.NaN, { min: 0, max: 1 });
    }
  });
  profile.events.forEach((event, index) => {
    const eventPath = `${path}.events[${String(index)}]`;
    if (event.pattern !== undefined) {
      checkOneOf(issues, `${eventPath}.pattern`, SPAWN_EVENT_PATTERN_IDS, event.pattern, 'event spawn pattern');
    }
    checkPositiveFields(issues, eventPath, event, ['healthMultiplier', 'rageAfter']);
    if (event.relief !== undefined) {
      checkNumber(issues, `${eventPath}.relief.duration`, event.relief.duration, { greaterThan: 0 });
      checkNumber(issues, `${eventPath}.relief.spawnRateMult`, event.relief.spawnRateMult, { min: 0, max: 1 });
    }
    if (event.horde !== undefined) {
      let sum = 0;
      event.horde.forEach((entry, entryIndex) => {
        const entryPath = `${eventPath}.horde[${String(entryIndex)}]`;
        if (!hasId(bundle.enemy, entry.enemyId)) {
          issues.error('unknown_reference', `${entryPath}.enemyId`, `unknown enemy "${entry.enemyId}"`);
        }
        checkNumber(issues, `${entryPath}.count`, entry.count, { min: 1, isInteger: true });
        sum += entry.count;
      });
      if (event.count !== sum) {
        issues.error('invalid_value', `${eventPath}.horde`, `counts sum to ${String(sum)}, event count is ${String(event.count)}`);
      }
    }
  });
  if (profile.director !== undefined) {
    checkPositiveFields(issues, `${path}.director`, profile.director, [
      'directorInterval',
      'budgetCapSeconds',
      'refillFactor',
      'eliteUnrestSeconds',
    ]);
  }
  if (profile.patternRules !== undefined) {
    checkPatternRules(issues, `${path}.patternRules`, profile.patternRules);
  }
  const fog = profile.fogWall;
  if (fog !== undefined) {
    const fogPath = `${path}.fogWall`;
    if (region.eventId !== 'fog_wall') {
      issues.error('path_rule', fogPath, `only for regions with eventId "fog_wall"`);
    }
    checkPositiveFields(issues, fogPath, fog, ['telegraph', 'endRadius', 'shrinkTime', 'dissolveTime', 'pushSpeed']);
    checkNumber(issues, `${fogPath}.startRadius`, fog.startRadius, { greaterThan: fog.endRadius });
    checkNumber(issues, `${fogPath}.spawnInset`, fog.spawnInset, { min: 0 });
    checkNumber(issues, `${fogPath}.playerSlow`, fog.playerSlow, { min: 0, max: 1 });
  }
}

function checkPatternRules(issues: IssueCollector, path: string, rules: SpawnPatternRules): void {
  const ring = rules.edgeRing;
  checkNumber(issues, `${path}.edgeRing.marginMin`, ring.marginMin, { min: 0 });
  checkNumber(issues, `${path}.edgeRing.marginMax`, ring.marginMax, { min: ring.marginMin });
  checkNumber(issues, `${path}.edgeRing.forwardShare`, ring.forwardShare, { min: 0, max: 1 });
  checkNumber(issues, `${path}.edgeRing.forwardSpread`, ring.forwardSpread, { min: 0, max: 180 });
  checkNumber(issues, `${path}.cluster.min`, rules.cluster.min, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.cluster.max`, rules.cluster.max, { min: rules.cluster.min, isInteger: true });
  checkNumber(issues, `${path}.cluster.spread`, rules.cluster.spread, { min: 0 });
  const grave = rules.graveBurst;
  checkNumber(issues, `${path}.graveBurst.min`, grave.min, { min: 1, isInteger: true });
  checkNumber(issues, `${path}.graveBurst.max`, grave.max, { min: grave.min, isInteger: true });
  checkNumber(issues, `${path}.graveBurst.minDistance`, grave.minDistance, { min: 0 });
  checkNumber(issues, `${path}.graveBurst.maxDistance`, grave.maxDistance, { min: grave.minDistance });
  checkNumber(issues, `${path}.graveBurst.maxConcurrent`, grave.maxConcurrent, { min: 1, isInteger: true });
  checkPositiveFields(issues, `${path}.graveBurst`, grave, ['telegraph', 'spread']);
  checkPositiveFields(issues, `${path}.encircle`, rules.encircle, ['radius', 'telegraph']);
  checkNumber(issues, `${path}.encircle.gapDegrees`, rules.encircle.gapDegrees, { min: 0, max: 360 });
  checkNumber(issues, `${path}.attempts`, rules.attempts, { min: 1, isInteger: true });
}
