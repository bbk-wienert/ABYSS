import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Without Vitest globals, React Testing Library cannot register its automatic
// cleanup, so unmount rendered trees here. Timers, spies and stubbed globals are
// reset so no test leaks state into the next one.
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
