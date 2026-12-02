import { useState } from 'react';
import type { EventArgs, GameToUiEventName, GameToUiEvents } from '@/shared/events';
import { useGameEvent } from './useGameEvent';

/**
 * Latest payload of a Phaser → React event as React state (for the HUD);
 * `undefined` until the first event. Senders throttle (hudUpdated ≤ 10 Hz),
 * so this re-renders at most at that rate.
 */
export function useLatestGameEvent<K extends GameToUiEventName>(
  eventName: K,
): GameToUiEvents[K] | undefined {
  const [latest, setLatest] = useState<GameToUiEvents[K] | undefined>(undefined);

  useGameEvent(eventName, (...args: EventArgs<GameToUiEvents[K]>) => {
    // Payload events carry exactly one argument; `void` events carry none.
    const payload: GameToUiEvents[K] | undefined = args[0];
    setLatest(() => payload);
  });

  return latest;
}
