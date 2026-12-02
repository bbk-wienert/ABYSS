import {
  createRegistry,
  formatValidationReport,
  validateContent,
  type ContentBundle,
  type ContentRegistry,
} from '@/shared/content';
import { toErrorReport, type ErrorReport } from '@/shared/errors';
import { err, ok, type Result } from '@/shared/utils';

export type ContentBootstrapResult = Result<ContentRegistry, ErrorReport>;

/**
 * Validates the content bundle and builds the registry once at startup
 * (docs/TECHNICAL_ARCHITECTURE.md, 10.5). Never throws: invalid content becomes a
 * fatal ErrorReport for the error screen. Warnings are logged in development.
 */
export function bootstrapContent(
  bundle: ContentBundle,
  isDev: boolean = import.meta.env.DEV,
): ContentBootstrapResult {
  const report = validateContent(bundle);
  const lines = formatValidationReport(report);

  if (!report.isValid) {
    const message = `Content validation failed with ${String(report.errorCount)} error(s).`;
    console.error(message, isDev ? lines : '');
    return err({
      source: 'content',
      message,
      isFatal: true,
      details: isDev ? lines : ['Run the content tests (npm run test) for the full list.'],
    });
  }

  if (isDev && report.warningCount > 0) {
    console.warn(`Content validation: ${String(report.warningCount)} warning(s)`, lines);
  }

  try {
    return ok(createRegistry(bundle));
  } catch (error) {
    console.error('Building the content registry failed:', error);
    return err(toErrorReport(error, 'content', true));
  }
}
