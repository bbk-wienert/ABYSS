// Audio unlock gate (docs/TECHNICAL_ARCHITECTURE.md 17.3, PERF P-I6, AUDIO 8.7).
// Browsers only allow audio after a real user gesture. This gate watches the window
// for the first trusted activation event and signals "unlocked" exactly once. It never
// creates an AudioContext itself: the audio host (bridge/audioHost.ts, step 3) does that
// inside the unlock callback, which runs synchronously within the gesture's event dispatch.

export type AudioUnlockListener = () => void;

/** The part of `window` the gate needs; injectable for tests. */
export interface UnlockEventTarget {
  addEventListener(type: string, listener: (event: Event) => void, options?: AddEventListenerOptions): void;
  removeEventListener(type: string, listener: (event: Event) => void, options?: EventListenerOptions): void;
}

export interface AudioUnlockGate {
  /** True once a trusted gesture has been seen. */
  readonly isUnlocked: () => boolean;
  /**
   * Calls `listener` once on unlock (synchronously, inside the gesture's event handler).
   * If the gate is already unlocked, the listener runs immediately. Returns an unsubscribe function.
   */
  readonly onUnlock: (listener: AudioUnlockListener) => () => void;
  /** Removes all window listeners and pending callbacks. The gate stays in its current state. */
  readonly dispose: () => void;
}

/**
 * Activation-triggering events per the HTML spec ("user activation"). Touch activates on
 * release (`pointerup`/`touchend`), not on `pointerdown`; Safari relies on this.
 */
const GESTURE_EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'touchend', 'keydown'] as const;

/** Keys that do not grant user activation (Escape per spec, modifiers in some browsers). */
const NON_ACTIVATING_KEYS: ReadonlySet<string> = new Set([
  'Escape',
  'Shift',
  'Control',
  'Alt',
  'AltGraph',
  'Meta',
  'CapsLock',
]);

const LISTENER_OPTIONS = { capture: true, passive: true } as const;

/** True if `event` is a real user gesture that grants user activation. */
export function isActivatingGesture(event: Event): boolean {
  if (!event.isTrusted) {
    return false;
  }
  switch (event.type) {
    case 'pointerdown':
      return (event as Partial<PointerEvent>).pointerType === 'mouse';
    case 'pointerup':
      return (event as Partial<PointerEvent>).pointerType !== 'mouse';
    case 'mousedown':
    case 'touchend':
      return true;
    case 'keydown': {
      const key = (event as Partial<KeyboardEvent>).key;
      return typeof key === 'string' && !NON_ACTIVATING_KEYS.has(key);
    }
    default:
      return false;
  }
}

/**
 * Starts watching `target` (default: `window`) in the capture phase, so handlers that stop
 * propagation cannot hide the gesture. Listeners are removed after the first unlock.
 */
export function createAudioUnlockGate(target: UnlockEventTarget = window): AudioUnlockGate {
  let unlocked = false;
  let listening = true;
  const listeners = new Set<AudioUnlockListener>();

  const stopListening = (): void => {
    if (!listening) {
      return;
    }
    listening = false;
    for (const type of GESTURE_EVENTS) {
      target.removeEventListener(type, handleGesture, LISTENER_OPTIONS);
    }
  };

  const notify = (listener: AudioUnlockListener): void => {
    try {
      listener();
    } catch (error) {
      // One failing listener must not keep the others from unlocking.
      console.error('[audio] unlock listener failed', error);
    }
  };

  function handleGesture(event: Event): void {
    if (unlocked || !isActivatingGesture(event)) {
      return;
    }
    unlocked = true;
    stopListening();
    const pending = [...listeners];
    listeners.clear();
    for (const listener of pending) {
      notify(listener);
    }
  }

  for (const type of GESTURE_EVENTS) {
    target.addEventListener(type, handleGesture, LISTENER_OPTIONS);
  }

  return {
    isUnlocked: () => unlocked,
    onUnlock: (listener) => {
      if (unlocked) {
        notify(listener);
        return () => undefined;
      }
      if (!listening) {
        return () => undefined;
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose: () => {
      stopListening();
      listeners.clear();
    },
  };
}
