import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// See docs/TECHNICAL_ARCHITECTURE.md, section 14.3. Keep this file minimal.
export default defineConfig({
  // Relative asset URLs: the build runs from any subfolder or static host.
  base: './',
  plugins: [react()],
  resolve: {
    // The only alias: `@/` → `src/` (identical to `paths` in tsconfig.app.json).
    // Root-relative replacement, so no Node path helpers (and no @types/node) are needed.
    // Vitest inherits this via vitest.config.ts (mergeConfig).
    alias: [{ find: /^@\//, replacement: '/src/' }],
  },
  build: {
    // Phaser 3 alone is ~1.2 MB minified. It lives in its own chunk (dynamic
    // `import('@/game')` in src/bridge/gameHost.ts) and loads after the main menu
    // is visible, so the default 500 kB warning would only flag that known chunk.
    chunkSizeWarningLimit: 1600,
  },
});
