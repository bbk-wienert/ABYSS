// ESLint flat config. See docs/TECHNICAL_ARCHITECTURE.md, sections 2.1, 4 and 11.
// Type checking is done by `tsc -b`; linting adds hook rules, HMR safety and the
// layer boundaries (table 4.1) via the built-in `no-restricted-imports` rule.
// Relative imports that leave a layer are checked by tests/architecture/importBoundaries.test.ts.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Import pattern (regex) for a package and its subpaths. */
const pkg = (name) => `^${name}(/.*)?$`;
/** Import pattern (regex) for an `@/` alias folder and everything below it. */
const alias = (folder) => `^@/${folder}(/.*)?$`;

const restrict = (regex, message) => ({ regex, message });

const NO_REACT = [
  restrict(pkg('react'), 'React is only allowed in src/app, src/ui and src/bridge.'),
  restrict(pkg('react-dom'), 'React is only allowed in src/app, src/ui and src/bridge.'),
];
const NO_PHASER = restrict(pkg('phaser'), 'Phaser is only allowed in src/game (not in src/game/systems).');
const NO_APP = restrict(alias('app'), 'Nothing imports src/app (no cycles).');
const NO_UI = restrict(alias('ui'), 'Only src/app (and main.tsx for styles) may import src/ui.');
const NO_DATA = restrict(alias('data'), 'This layer must not import src/data.');
const NO_BRIDGE = restrict(alias('bridge'), 'This layer must not import src/bridge.');
const NO_GAME = restrict(
  alias('game'),
  'src/game is only reachable through the bridge via dynamic import() (CreateGame contract).',
);
const NO_AUDIO = restrict(alias('audio'), 'Only src/bridge (audio host) may import src/audio (17.3).');

/** One `no-restricted-imports` config per layer; later entries override earlier ones per file. */
const layer = (files, patterns) => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
});

export default defineConfig([
  globalIgnores(['dist', 'dist-ssr', 'coverage', 'node_modules']),

  // Tooling files (eslint.config.js, vite.config.ts, vitest.config.ts) run in Node.
  {
    files: ['*.{js,ts}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.node },
  },

  // Art build (tools/art, TECHNICAL_ARCHITECTURE.md 17.2): Node script, own tsconfig, no
  // browser, engine or app code. Relative imports with `.ts` are checked by tsc (nodenext).
  {
    files: ['tools/**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.node },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...NO_REACT.map((rule) => ({ ...rule, message: 'tools/art runs in Node without React.' })),
            restrict(pkg('phaser'), 'tools/art runs in Node without Phaser.'),
            restrict('^@/', 'tools/art cannot use the Vite alias; it does not import src/ code.'),
          ],
        },
      ],
    },
  },

  // Application and test code.
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    rules: {
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-empty': 'error',
    },
  },
  {
    files: ['src/**/*.tsx'],
    extends: [reactRefresh.configs.vite],
  },

  // Layer boundaries (docs/TECHNICAL_ARCHITECTURE.md, table 4.1).
  layer(
    ['src/shared/**/*.{ts,tsx}'],
    [
      ...NO_REACT,
      NO_PHASER,
      restrict('^@/', 'src/shared uses relative imports only and depends on no other layer.'),
    ],
  ),
  layer(['src/data/**/*.{ts,tsx}'], [...NO_REACT, NO_PHASER, NO_APP, NO_UI, NO_BRIDGE, NO_GAME, NO_AUDIO]),
  layer(['src/game/**/*.{ts,tsx}'], [...NO_REACT, NO_APP, NO_UI, NO_BRIDGE, NO_AUDIO]),
  layer(
    ['src/game/systems/**/*.{ts,tsx}'],
    [
      ...NO_REACT,
      NO_PHASER,
      NO_APP,
      NO_UI,
      NO_BRIDGE,
      NO_AUDIO,
      restrict(
        '^@/game(?!/systems(/|$))(/.*)?$',
        'src/game/systems is pure logic and may only import other systems.',
      ),
    ],
  ),
  // Audio layer (17.3): plain Web Audio, imports only src/shared and src/data. Applies as
  // soon as src/audio exists.
  layer(['src/audio/**/*.{ts,tsx}'], [...NO_REACT, NO_PHASER, NO_APP, NO_UI, NO_BRIDGE, NO_GAME]),
  layer(
    ['src/bridge/**/*.{ts,tsx}'],
    [
      NO_PHASER,
      NO_APP,
      NO_UI,
      NO_DATA,
      // Static imports only; `import('@/game')` in gameHost.ts is not affected by this rule.
      NO_GAME,
    ],
  ),
  layer(
    ['src/ui/**/*.{ts,tsx}'],
    [
      NO_PHASER,
      NO_APP,
      NO_GAME,
      NO_AUDIO,
      restrict('^@/bridge/', 'src/ui uses the bridge only through its index: import from "@/bridge".'),
    ],
  ),
  layer(
    ['src/app/**/*.{ts,tsx}'],
    [
      NO_PHASER,
      NO_GAME,
      NO_AUDIO,
      restrict(
        '^@/bridge/(?!(GameContainer|debugOptions)$)',
        'src/app uses "@/bridge" (hooks), "@/bridge/GameContainer" and "@/bridge/debugOptions" only.',
      ),
    ],
  ),
  layer(
    ['src/main.tsx'],
    [
      NO_PHASER,
      NO_GAME,
      NO_BRIDGE,
      NO_AUDIO,
      restrict('^@/ui(?!/styles/)', 'main.tsx may only import styles from src/ui.'),
    ],
  ),
]);
