import { WEBGL_CONTEXT_RESTORE_TIMEOUT_MS } from '@/shared/contracts';
import type { GameSession } from './gameContext';

/** What the guard needs from Phaser and the bus; faked in tests. */
export interface ContextLossPort {
  /** Pauses a running run with reason `focus_lost` (no-op outside a run). */
  pauseRun(): void;
  /** `gameError { kind: 'webgl_context_lost', isFatal }`. */
  emitError(isFatal: boolean): void;
  /** Regenerates runtime textures and draws the frozen frame once. */
  restoreGraphics(): void;
  setTimer(callback: () => void, delayMs: number): number;
  clearTimer(handle: number): void;
}

/**
 * WebGL context loss (TA 11.2, decision A4): the loss pauses the run and is
 * reported as non-fatal; `resumeGame` is ignored while `session.isContextLost`
 * is set. Without `contextrestored` within WEBGL_CONTEXT_RESTORE_TIMEOUT_MS
 * (real time) the same error goes out as fatal. On restore the runtime
 * textures are rebuilt and the run stays paused.
 */
export class ContextLossGuard {
  private readonly session: GameSession;
  private readonly port: ContextLossPort;
  private readonly timeoutMs: number;
  private timer: number | null = null;

  constructor(session: GameSession, port: ContextLossPort, timeoutMs: number = WEBGL_CONTEXT_RESTORE_TIMEOUT_MS) {
    this.session = session;
    this.port = port;
    this.timeoutMs = timeoutMs;
  }

  handleLost(): void {
    if (this.session.isContextLost) {
      return;
    }
    this.session.isContextLost = true;
    this.port.pauseRun();
    this.port.emitError(false);
    this.timer = this.port.setTimer(() => {
      this.timer = null;
      if (this.session.isContextLost) {
        this.port.emitError(true);
      }
    }, this.timeoutMs);
  }

  handleRestored(): void {
    if (!this.session.isContextLost) {
      return;
    }
    this.session.isContextLost = false;
    this.cancelTimer();
    this.port.restoreGraphics();
  }

  dispose(): void {
    this.cancelTimer();
  }

  private cancelTimer(): void {
    if (this.timer !== null) {
      this.port.clearTimer(this.timer);
      this.timer = null;
    }
  }
}
