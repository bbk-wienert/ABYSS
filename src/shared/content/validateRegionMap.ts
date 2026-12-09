import { ART_PIXEL_SIZE } from '../canon/world';
import { isSnakeCaseId } from './ids';
import { checkNumber, type IssueCollector } from './validation';
import type { RegionMapDef } from './worldDefinitions';

/** Rules for `RegionDef.map` (TA 17.6). Prop names are checked against the art atlas by a data test. */
export function checkRegionMap(issues: IssueCollector, path: string, map: RegionMapDef): void {
  const layout = map.obstacles;
  const base = `${path}.obstacles`;
  if (layout.seed !== undefined) {
    checkNumber(issues, `${base}.seed`, layout.seed, { min: 0, max: 0xffff_ffff, isInteger: true });
  }
  checkNumber(issues, `${base}.densityPerMillionU2`, layout.densityPerMillionU2, { min: 0 });
  checkNumber(issues, `${base}.minSize`, layout.minSize, { greaterThan: 0 });
  checkNumber(issues, `${base}.maxSize`, layout.maxSize, { min: layout.minSize });
  checkNumber(issues, `${base}.startClearRadius`, layout.startClearRadius, { min: 0 });
  checkNumber(issues, `${base}.minGap`, layout.minGap, { min: 0 });
  checkNumber(issues, `${base}.maxAttempts`, layout.maxAttempts, { min: 1, isInteger: true });
  checkNumber(issues, `${base}.positionStep`, layout.positionStep, { greaterThan: 0 });
  if (Number.isFinite(layout.positionStep) && layout.positionStep % ART_PIXEL_SIZE !== 0) {
    issues.error('invalid_value', `${base}.positionStep`, `must be whole art pixels (multiple of ${String(ART_PIXEL_SIZE)} u)`);
  }
  const seen = new Set<string>();
  layout.kinds.forEach((kind, index) => {
    const kindPath = `${base}.kinds[${String(index)}]`;
    if (typeof kind.prop !== 'string' || !isSnakeCaseId(kind.prop)) {
      issues.error('invalid_id', `${kindPath}.prop`, `"${String(kind.prop)}" is not a snake_case prop name`);
    } else if (seen.has(kind.prop)) {
      issues.error('duplicate_id', `${kindPath}.prop`, `prop "${kind.prop}" is listed twice`);
    }
    seen.add(kind.prop);
    checkNumber(issues, `${kindPath}.weight`, kind.weight, { greaterThan: 0 });
  });
}
