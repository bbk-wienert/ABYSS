/*
 * Timer abstraction of the director (planning tick 25 ms, mute-suspend delay).
 * Injected so tests drive time by hand (AUDIO 8.6, 12).
 */

export type CancelTimer = () => void;

export interface TickScheduler {
  every(intervalMs: number, callback: () => void): CancelTimer;
  after(delayMs: number, callback: () => void): CancelTimer;
}

export const browserScheduler: TickScheduler = {
  every(intervalMs, callback) {
    const id = setInterval(callback, intervalMs);
    return () => {
      clearInterval(id);
    };
  },
  after(delayMs, callback) {
    const id = setTimeout(callback, delayMs);
    return () => {
      clearTimeout(id);
    };
  },
};
