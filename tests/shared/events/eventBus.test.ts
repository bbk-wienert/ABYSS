import { describe, expect, it, vi } from 'vitest';
import { createEventBus, type EventHandler } from '@/shared/events';

interface TestEvents {
  ping: { readonly value: number };
  tick: void;
  label: string;
}

function createTestBus(onListenerError = vi.fn()) {
  return { bus: createEventBus<TestEvents>({ onListenerError }), onListenerError };
}

describe('createEventBus', () => {
  describe('on / emit', () => {
    it('calls handlers synchronously in registration order with the payload', () => {
      const { bus } = createTestBus();
      const calls: string[] = [];
      bus.on('ping', (payload) => calls.push(`first:${String(payload.value)}`));
      bus.on('ping', (payload) => calls.push(`second:${String(payload.value)}`));

      bus.emit('ping', { value: 7 });

      expect(calls).toEqual(['first:7', 'second:7']);
    });

    it('emits void events without an argument', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      bus.on('tick', handler);

      bus.emit('tick');

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(undefined);
    });

    it('only calls handlers of the emitted event', () => {
      const { bus } = createTestBus();
      const pingHandler = vi.fn();
      const labelHandler = vi.fn();
      bus.on('ping', pingHandler);
      bus.on('label', labelHandler);

      bus.emit('label', 'hello');

      expect(pingHandler).not.toHaveBeenCalled();
      expect(labelHandler).toHaveBeenCalledWith('hello');
    });

    it('does nothing when an event has no handlers', () => {
      const { bus, onListenerError } = createTestBus();

      expect(() => {
        bus.emit('tick');
      }).not.toThrow();
      expect(onListenerError).not.toHaveBeenCalled();
    });

    it('calls a handler once per registration when registered twice', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      bus.on('tick', handler);
      bus.on('tick', handler);

      bus.emit('tick');

      expect(handler).toHaveBeenCalledTimes(2);
    });
  });

  describe('unsubscribe', () => {
    it('stops calling the handler after the returned unsubscribe is called', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      const unsubscribe = bus.on('tick', handler);

      unsubscribe();
      bus.emit('tick');

      expect(handler).not.toHaveBeenCalled();
      expect(bus.listenerCount('tick')).toBe(0);
    });

    it('is idempotent and removes only its own registration', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      const unsubscribeFirst = bus.on('tick', handler);
      bus.on('tick', handler);

      unsubscribeFirst();
      unsubscribeFirst();
      bus.emit('tick');

      expect(handler).toHaveBeenCalledTimes(1);
      expect(bus.listenerCount('tick')).toBe(1);
    });
  });

  describe('off', () => {
    it('removes every registration of the handler for that event only', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      const other = vi.fn();
      bus.on('label', handler);
      bus.on('label', handler);
      bus.on('label', other);

      bus.off('label', handler);
      bus.emit('label', 'x');

      expect(handler).not.toHaveBeenCalled();
      expect(other).toHaveBeenCalledTimes(1);
      expect(bus.listenerCount('label')).toBe(1);
    });

    it('ignores unknown handlers and events without handlers', () => {
      const { bus } = createTestBus();
      bus.on('tick', vi.fn());

      expect(() => {
        bus.off('tick', vi.fn());
        bus.off('label', vi.fn());
      }).not.toThrow();
      expect(bus.listenerCount('tick')).toBe(1);
    });
  });

  describe('once', () => {
    it('calls the handler only for the first emit', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      bus.once('ping', handler);

      bus.emit('ping', { value: 1 });
      bus.emit('ping', { value: 2 });

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith({ value: 1 });
      expect(bus.listenerCount('ping')).toBe(0);
    });

    it('is not called when unsubscribed before the first emit', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      const unsubscribe = bus.once('tick', handler);

      unsubscribe();
      bus.emit('tick');

      expect(handler).not.toHaveBeenCalled();
    });

    it('is called only once when it emits the same event re-entrantly', () => {
      const { bus } = createTestBus();
      let calls = 0;
      bus.once('tick', () => {
        calls += 1;
        bus.emit('tick');
      });

      bus.emit('tick');

      expect(calls).toBe(1);
    });
  });

  describe('changes during emit', () => {
    it('does not call a handler that an earlier handler removed during the same emit', () => {
      const { bus } = createTestBus();
      const second = vi.fn();
      let unsubscribeSecond = (): void => undefined;
      bus.on('tick', () => {
        unsubscribeSecond();
      });
      unsubscribeSecond = bus.on('tick', second);

      bus.emit('tick');

      expect(second).not.toHaveBeenCalled();
    });

    it('does not call a handler removed with off during the same emit', () => {
      const { bus } = createTestBus();
      const second: EventHandler<void> = vi.fn();
      bus.on('tick', () => {
        bus.off('tick', second);
      });
      bus.on('tick', second);

      bus.emit('tick');

      expect(second).not.toHaveBeenCalled();
    });

    it('calls handlers added during an emit only from the next emit on', () => {
      const { bus } = createTestBus();
      const added = vi.fn();
      let hasAdded = false;
      bus.on('tick', () => {
        if (!hasAdded) {
          hasAdded = true;
          bus.on('tick', added);
        }
      });

      bus.emit('tick');
      expect(added).not.toHaveBeenCalled();

      bus.emit('tick');
      expect(added).toHaveBeenCalledTimes(1);
    });

    it('keeps calling later handlers when a handler unsubscribes itself', () => {
      const { bus } = createTestBus();
      const later = vi.fn();
      const unsubscribe = bus.on('tick', () => {
        unsubscribe();
      });
      bus.on('tick', later);

      bus.emit('tick');

      expect(later).toHaveBeenCalledTimes(1);
      expect(bus.listenerCount('tick')).toBe(1);
    });
  });

  describe('listener errors', () => {
    it('keeps calling the other handlers and reports the error with the event name', () => {
      const { bus, onListenerError } = createTestBus();
      const failure = new Error('boom');
      const after = vi.fn();
      bus.on('label', () => {
        throw failure;
      });
      bus.on('label', after);

      bus.emit('label', 'x');

      expect(after).toHaveBeenCalledWith('x');
      expect(onListenerError).toHaveBeenCalledTimes(1);
      expect(onListenerError).toHaveBeenCalledWith(failure, 'label');
    });

    it('re-throws asynchronously via queueMicrotask by default instead of swallowing', () => {
      const scheduled: (() => void)[] = [];
      vi.stubGlobal('queueMicrotask', (callback: () => void) => {
        scheduled.push(callback);
      });
      const bus = createEventBus<TestEvents>();
      const failure = new Error('async boom');
      const after = vi.fn();
      bus.on('tick', () => {
        throw failure;
      });
      bus.on('tick', after);

      expect(() => {
        bus.emit('tick');
      }).not.toThrow();
      expect(after).toHaveBeenCalledTimes(1);
      expect(scheduled).toHaveLength(1);
      expect(() => {
        scheduled[0]?.();
      }).toThrow(failure);
    });
  });

  describe('listenerCount', () => {
    it('counts handlers per event and in total', () => {
      const { bus } = createTestBus();
      bus.on('tick', vi.fn());
      bus.on('tick', vi.fn());
      bus.once('label', vi.fn());

      expect(bus.listenerCount('tick')).toBe(2);
      expect(bus.listenerCount('label')).toBe(1);
      expect(bus.listenerCount('ping')).toBe(0);
      expect(bus.listenerCount()).toBe(3);
    });
  });

  describe('clear', () => {
    it('removes all handlers', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      const unsubscribe = bus.on('tick', handler);
      bus.on('label', vi.fn());

      bus.clear();
      bus.emit('tick');

      expect(handler).not.toHaveBeenCalled();
      expect(bus.listenerCount()).toBe(0);
      expect(() => {
        unsubscribe();
      }).not.toThrow();
    });

    it('stops pending handlers when called during an emit', () => {
      const { bus } = createTestBus();
      const later = vi.fn();
      bus.on('tick', () => {
        bus.clear();
      });
      bus.on('tick', later);

      bus.emit('tick');

      expect(later).not.toHaveBeenCalled();
    });

    it('does not let an old unsubscribe remove a handler registered after clear', () => {
      const { bus } = createTestBus();
      const handler = vi.fn();
      const staleUnsubscribe = bus.on('tick', handler);
      bus.clear();
      bus.on('tick', handler);

      staleUnsubscribe();
      bus.emit('tick');

      expect(handler).toHaveBeenCalledTimes(1);
    });
  });

  it('rejects wrong payloads at compile time', () => {
    const { bus } = createTestBus();
    // Never executed: only the type checker evaluates these lines.
    const typeChecks = (): void => {
      // @ts-expect-error - `ping` requires a payload.
      bus.emit('ping');
      // @ts-expect-error - `tick` is a void event and takes no payload.
      bus.emit('tick', 1);
      // @ts-expect-error - wrong payload type for `label`.
      bus.emit('label', 42);
      // @ts-expect-error - unknown event name.
      bus.emit('unknown');
    };
    expect(typeof typeChecks).toBe('function');
  });
});
