/** Result types and helpers for content (and later save data) validation. */

export type ValidationSeverity = 'error' | 'warning';

export type ValidationCode =
  | 'invalid_id'
  | 'duplicate_id'
  | 'unknown_reference'
  | 'missing_definition'
  | 'canon_mismatch'
  | 'path_rule'
  | 'out_of_range'
  | 'invalid_value'
  /** The definition does not have the shape of its type (e.g. malformed JSON). */
  | 'invalid_structure';

export interface ValidationIssue {
  readonly severity: ValidationSeverity;
  readonly code: ValidationCode;
  /** Location in the bundle, e.g. `weapon[rusted_sword].levels[2].damage`. */
  readonly path: string;
  readonly message: string;
}

export interface ValidationReport {
  readonly issues: readonly ValidationIssue[];
  readonly errorCount: number;
  readonly warningCount: number;
  /** True when there are no errors (warnings are allowed). */
  readonly isValid: boolean;
}

export interface IssueCollector {
  error(code: ValidationCode, path: string, message: string): void;
  warning(code: ValidationCode, path: string, message: string): void;
  report(): ValidationReport;
}

export function createIssueCollector(): IssueCollector {
  const issues: ValidationIssue[] = [];
  return {
    error(code, path, message) {
      issues.push({ severity: 'error', code, path, message });
    },
    warning(code, path, message) {
      issues.push({ severity: 'warning', code, path, message });
    },
    report() {
      const errorCount = issues.filter((issue) => issue.severity === 'error').length;
      return {
        issues: [...issues],
        errorCount,
        warningCount: issues.length - errorCount,
        isValid: errorCount === 0,
      };
    },
  };
}

export interface NumberRule {
  readonly min?: number;
  readonly max?: number;
  /** Exclusive lower bound, e.g. intervals that must be > 0. */
  readonly greaterThan?: number;
  readonly isInteger?: boolean;
}

/** Records an `out_of_range` error if `value` violates `rule`. */
export function checkNumber(
  issues: IssueCollector,
  path: string,
  value: number,
  rule: NumberRule,
): void {
  if (!Number.isFinite(value)) {
    issues.error('out_of_range', path, `must be a finite number, got ${String(value)}`);
    return;
  }
  if (rule.isInteger === true && !Number.isInteger(value)) {
    issues.error('out_of_range', path, `must be an integer, got ${String(value)}`);
  }
  if (rule.min !== undefined && value < rule.min) {
    issues.error('out_of_range', path, `must be >= ${String(rule.min)}, got ${String(value)}`);
  }
  if (rule.max !== undefined && value > rule.max) {
    issues.error('out_of_range', path, `must be <= ${String(rule.max)}, got ${String(value)}`);
  }
  if (rule.greaterThan !== undefined && value <= rule.greaterThan) {
    issues.error(
      'out_of_range',
      path,
      `must be > ${String(rule.greaterThan)}, got ${String(value)}`,
    );
  }
}

/**
 * Runtime membership check. Content may come from untyped sources (JSON), so a
 * value typed as a union is not trusted to actually be one of its members.
 */
export function isOneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (values as readonly string[]).includes(value);
}

/** Safe lookup in a canon table: unknown keys (incl. "constructor") yield undefined. */
export function lookupCanon<TKey extends string, TValue>(
  table: Readonly<Record<TKey, TValue>>,
  key: unknown,
): TValue | undefined {
  if (typeof key !== 'string' || !Object.hasOwn(table, key)) {
    return undefined;
  }
  return table[key as TKey];
}

/** Records `invalid_value` unless `value` is one of `values`. Returns the check result. */
export function checkOneOf<T extends string>(
  issues: IssueCollector,
  path: string,
  values: readonly T[],
  value: unknown,
  what: string,
): value is T {
  if (isOneOf(values, value)) {
    return true;
  }
  issues.error('invalid_value', path, `unknown ${what} "${String(value)}"`);
  return false;
}

/**
 * Runs one definition's checks; a structural error (wrong shape from untyped
 * data) becomes an `invalid_structure` issue instead of an exception, so
 * validation never throws and the remaining definitions are still checked.
 */
export function guardStructure(issues: IssueCollector, path: string, check: () => void): void {
  try {
    check();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    issues.error('invalid_structure', path, `malformed definition: ${message}`);
  }
}

export function formatValidationReport(report: ValidationReport): string[] {
  return report.issues.map(
    (issue) => `[${issue.severity}] ${issue.code} at ${issue.path}: ${issue.message}`,
  );
}
