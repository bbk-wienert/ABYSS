import { useEffect, useEffectEvent } from 'react';
import type { EventArgs, EventHandler, GameToUiEventName, GameToUiEvents } from '@/shared/events';
import { uiBus } from './gameBus';

/**
 * Subscribes to a Phaser → React event and unsubscribes in the cleanup.
 * The handler may change between renders without re-subscribing.
 */
export function useGameEvent<K extends GameToUiEventName>(
  eventName: K,
  handler: EventHandler<GameToUiEvents[K]>,
): void {
  const onEvent = useEffectEvent(handler);

  useEffect(() => {
    const listener = (...args: EventArgs<GameToUiEvents[K]>): void => {
      onEvent(...args);
    };
    return uiBus.on(eventName, listener);
  }, [eventName]);
}
