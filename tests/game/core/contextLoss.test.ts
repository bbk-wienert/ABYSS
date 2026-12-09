import { describe, expect, it, vi } from 'vitest';
import { WEBGL_CONTEXT_RESTORE_TIMEOUT_MS } from '@/shared/contracts';
import { ContextLossGuard, type ContextLossPort } from '@/game/core/contextLoss';
import type { GameSession } from '@/game/core/gameContext';

function setup() {
  const session: GameSession = { phase: 'running', isReady: true, isContextLost: false };
  let pending: (() => void) | null = null;
  const port = {
    pauseRun: vi.fn<ContextLossPort['pauseRun']>(),
    emitError: vi.fn<ContextLossPort['emitError']>(),
    restoreGraphics: vi.fn<ContextLossPort['restoreGraphics']>(),
    setTimer: vi.fn((callback: () => void) => {
      pending = callback;
      return 7;
    }),
    clearTimer: vi.fn<ContextLossPort['clearTimer']>(),
  };
  const guard = new ContextLossGuard(session, port);
  return { session, port, guard, fire: () => pending?.() };
}

describe('ContextLossGuard (TA 11.2)', () => {
  it('pauses, reports a non-fatal error and starts the 5 s timer on loss', () => {
    const { session, port, guard } = setup();
    guard.handleLost();
    expect(session.isContextLost).toBe(true);
    expect(port.pauseRun).toHaveBeenCalledTimes(1);
    expect(port.emitError).toHaveBeenCalledWith(false);
    expect(port.setTimer).toHaveBeenCalledWith(expect.any(Function), WEBGL_CONTEXT_RESTORE_TIMEOUT_MS);
    guard.handleLost();
    expect(port.pauseRun).toHaveBeenCalledTimes(1);
  });

  it('reports the loss as fatal when the context does not come back', () => {
    const { port, guard, fire } = setup();
    guard.handleLost();
    fire();
    expect(port.emitError).toHaveBeenLastCalledWith(true);
  });

  it('restores graphics, clears the timer and keeps the run paused on restore', () => {
    const { session, port, guard, fire } = setup();
    guard.handleLost();
    guard.handleRestored();
    expect(session.isContextLost).toBe(false);
    expect(port.clearTimer).toHaveBeenCalledWith(7);
    expect(port.restoreGraphics).toHaveBeenCalledTimes(1);
    fire();
    expect(port.emitError).toHaveBeenCalledTimes(1);
    guard.handleRestored();
    expect(port.restoreGraphics).toHaveBeenCalledTimes(1);
  });
});
