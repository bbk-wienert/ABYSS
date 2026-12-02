import { describe, expect, it } from 'vitest';
import { checkFile, formatViolations } from './importRules';

// Vite inlines every source file as text; no Node file system APIs needed.
const sources = import.meta.glob<string>('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** `/src/ui/x.ts` → `src/ui/x.ts` */
const files = Object.entries(sources).map(([path, source]) => ({ file: path.replace(/^\//, ''), source }));

describe('import boundaries (docs/TECHNICAL_ARCHITECTURE.md 4.1)', () => {
  it('scans the source tree', () => {
    const paths = files.map(({ file }) => file);

    expect(paths).toContain('src/shared/events/eventBus.ts');
    expect(paths).toContain('src/shared/content/validateContent.ts');
  });

  it('keeps every source file within its allowed imports', () => {
    const violations = files.flatMap(({ file, source }) => checkFile(file, source));

    expect(violations, formatViolations(violations)).toEqual([]);
  });
});
