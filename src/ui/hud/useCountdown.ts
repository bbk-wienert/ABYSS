import { useEffect, useRef, useState } from 'react';
import type { TimerSnapshot } from '@/shared/events';
import { formatInteger, formatOneDecimal } from '../text/format';

/*
 * Timers of the HUD (UI 9.5.4, TA 17.8): the game sends `remaining`/`duration`
 * in real seconds at the moment of the emit. The wipe runs as a CSS animation
 * anchored at receipt; the seconds text is updated by a timeout scheduled to
 * the next visible change (whole seconds, tenths below 1 s), never per frame.
 * Both stop while the run is paused (`gamePaused` … `gameResumed`).
 */

let nextTimerKey = 1;
const timerKeys = new WeakMap<object, number>();

/** Stable React key per received timer object: a new emit restarts its CSS animation. */
export function timerKey(timer: object): number {
  let key = timerKeys.get(timer);
  if (key === undefined) {
    key = nextTimerKey;
    nextTimerKey += 1;
    timerKeys.set(timer, key);
  }
  return key;
}

/** Seconds until the shown value changes: whole seconds above 1 s, tenths below. */
function delayToNextStep(left: number): number {
  if (left <= 0) {
    return 0;
  }
  if (left > 1) {
    const step = left - (Math.ceil(left) - 1);
    return step <= 0 ? 1 : step;
  }
  const tenths = left - Math.ceil(left * 10 - 1) / 10;
  return tenths <= 0 ? 0.1 : tenths;
}

interface TimerClock {
  readonly timer: TimerSnapshot;
  left: number;
  since: number;
}

/**
 * Remaining real seconds of `timer`, updated at most once per shown step and
 * held while `isPaused`. `undefined` without a timer.
 */
export function useCountdown(timer: TimerSnapshot | undefined, isPaused: boolean): number | undefined {
  const [tick, setTick] = useState<{ readonly timer: TimerSnapshot; readonly left: number } | null>(null);
  const clockRef = useRef<TimerClock | null>(null);

  useEffect(() => {
    if (timer === undefined) {
      clockRef.current = null;
      return undefined;
    }
    const previous = clockRef.current;
    const clock: TimerClock =
      previous !== null && previous.timer === timer ? previous : { timer, left: timer.remaining, since: 0 };
    clockRef.current = clock;
    if (isPaused) {
      return undefined;
    }
    clock.since = performance.now();
    let handle = 0;
    const leftNow = (): number => Math.max(0, clock.left - (performance.now() - clock.since) / 1000);
    const schedule = (): void => {
      const left = leftNow();
      if (left <= 0) {
        return;
      }
      handle = window.setTimeout(() => {
        setTick({ timer, left: leftNow() });
        schedule();
      }, delayToNextStep(left) * 1000);
    };
    schedule();
    return () => {
      window.clearTimeout(handle);
      clock.left = leftNow();
    };
  }, [timer, isPaused]);

  if (timer === undefined) {
    return undefined;
  }
  return tick !== null && tick.timer === timer ? tick.left : timer.remaining;
}

/** "3" above one second, "0,4" below (UI 9.5.4: one decimal under 1 s). */
export function formatCountdown(left: number): string {
  return left > 1 ? formatInteger(Math.ceil(left)) : formatOneDecimal(Math.ceil(left * 10) / 10);
}
