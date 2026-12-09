import type { TimerSnapshot } from '@/shared/events';

export interface TimerWipeProps {
  readonly timer: TimerSnapshot;
}

/**
 * Cooldown/duration wipe (UI 9.5.4, 9.8): a CSS animation over `duration`,
 * started `duration − remaining` seconds in, so the game sends start and length
 * only. The owner sets `key={timerKey(timer)}` to restart it per emit; `.hud.is-paused`
 * holds it via `animation-play-state`.
 */
export function TimerWipe({ timer }: TimerWipeProps) {
  const duration = Math.max(0.001, timer.duration);
  const elapsed = Math.min(duration, Math.max(0, duration - timer.remaining));
  return (
    <span
      className="wipe"
      aria-hidden="true"
      style={{ animationDuration: `${String(duration)}s`, animationDelay: `-${String(elapsed)}s` }}
    />
  );
}
