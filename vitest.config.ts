import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// Inherits plugins and the `@/` alias from vite.config.ts, so dev, build and
// tests resolve imports identically (docs/TECHNICAL_ARCHITECTURE.md, 4.2 / 12.1).
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // No globals: tests import describe/it/expect/vi from 'vitest'.
      globals: false,
      // Two projects by folder (TECHNICAL_ARCHITECTURE.md 12.1): creating a jsdom
      // environment per file dominated the run time, and pure logic needs no DOM.
      projects: [
        {
          extends: true,
          test: {
            name: 'logic',
            environment: 'node',
            include: [
              'tests/shared/**/*.test.{ts,tsx}',
              'tests/game/**/*.test.{ts,tsx}',
              'tests/data/**/*.test.{ts,tsx}',
              'tests/architecture/**/*.test.{ts,tsx}',
              'tests/art/**/*.test.{ts,tsx}',
              'tests/audio/**/*.test.{ts,tsx}',
            ],
          },
        },
        {
          extends: true,
          test: {
            name: 'dom',
            environment: 'jsdom',
            setupFiles: ['./tests/setup.ts'],
            include: [
              'tests/app/**/*.test.{ts,tsx}',
              'tests/bridge/**/*.test.{ts,tsx}',
              'tests/ui/**/*.test.{ts,tsx}',
            ],
          },
        },
      ],
    },
  }),
);
