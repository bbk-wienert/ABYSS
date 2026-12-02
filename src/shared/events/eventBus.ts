/**
 * Small, dependency-free, typed event bus. Knows nothing about React or Phaser.
 *
 * Semantics (see docs/TECHNICAL_ARCHITECTURE.md, "Event-Bus"):
 * - Handlers run synchronously in registration order.
 * - Handlers removed during an emit are not called anymore in that emit.
 * - Handlers added during an emit are first called on the next emit.
 * - A throwing handler does not stop the others; the error goes to
 *   `onListenerError` (default: re-thrown asynchronously, so it is never swallowed).
 * - `emit` does not allocate.
 */

/** Event names of a map. Maps are interfaces of `eventName: payload`. */
export type EventName<TMap extends object> = Extract<keyof TMap, string>;

/** `void` payload means the event is emitted without an argument. */
export type EventArgs<TPayload> = [TPayload] extends [void] ? [] : [payload: TPayload];

export type EventHandler<TPayload> = (...args: EventArgs<TPayload>) => void;

export type Unsubscribe = () => void;

export type ListenerErrorHandler = (error: unknown, eventName: string) => void;

export interface EventSubscriber<TMap extends object> {
  /** Registers a handler; the returned function removes exactly this registration. */
  on<K extends EventName<TMap>>(eventName: K, handler: EventHandler<TMap[K]>): Unsubscribe;
  /** Like `on`, but the handler is removed before its first call. */
  once<K extends EventName<TMap>>(eventName: K, handler: EventHandler<TMap[K]>): Unsubscribe;
  /** Removes every registration of `handler` for `eventName`. */
  off<K extends EventName<TMap>>(eventName: K, handler: EventHandler<TMap[K]>): void;
}

export interface EventEmitter<TMap extends object> {
  emit<K extends EventName<TMap>>(eventName: K, ...args: EventArgs<TMap[K]>): void;
}

export interface TypedEventBus<TMap extends object>
  extends EventSubscriber<TMap>,
    EventEmitter<TMap> {
  /** Number of handlers for one event, or for all events. Used by leak tests. */
  listenerCount(eventName?: EventName<TMap>): number;
  /** Removes all handlers. Only for tests and full teardown. */
  clear(): void;
}

export interface EventBusOptions {
  readonly onListenerError?: ListenerErrorHandler;
}

type AnyHandler = (payload?: unknown) => void;

interface ListenerEntry {
  readonly handler: AnyHandler;
  readonly isOnce: boolean;
  isActive: boolean;
}

/**
 * Handlers are stored untyped; the per-event typing lives in the public
 * interface. Calling a stored handler with the payload of its own event is safe.
 */
function toAnyHandler(handler: unknown): AnyHandler {
  return handler as AnyHandler;
}

function rethrowAsync(error: unknown): void {
  queueMicrotask(() => {
    throw error;
  });
}

export function createEventBus<TMap extends object>(
  options: EventBusOptions = {},
): TypedEventBus<TMap> {
  // Arrays are replaced on change (copy-on-write), never mutated, so emit can
  // iterate the current array without copying it.
  const listeners = new Map<string, readonly ListenerEntry[]>();
  const onListenerError = options.onListenerError ?? rethrowAsync;

  function removeEntry(eventName: string, entry: ListenerEntry): void {
    entry.isActive = false;
    const current = listeners.get(eventName);
    if (current === undefined) {
      return;
    }
    const next = current.filter((candidate) => candidate !== entry);
    if (next.length === 0) {
      listeners.delete(eventName);
    } else {
      listeners.set(eventName, next);
    }
  }

  function add(eventName: string, handler: AnyHandler, isOnce: boolean): Unsubscribe {
    const entry: ListenerEntry = { handler, isOnce, isActive: true };
    listeners.set(eventName, [...(listeners.get(eventName) ?? []), entry]);
    return () => {
      if (entry.isActive) {
        removeEntry(eventName, entry);
      }
    };
  }

  function on<K extends EventName<TMap>>(eventName: K, handler: EventHandler<TMap[K]>): Unsubscribe {
    return add(eventName, toAnyHandler(handler), false);
  }

  function once<K extends EventName<TMap>>(
    eventName: K,
    handler: EventHandler<TMap[K]>,
  ): Unsubscribe {
    return add(eventName, toAnyHandler(handler), true);
  }

  function off<K extends EventName<TMap>>(eventName: K, handler: EventHandler<TMap[K]>): void {
    const current = listeners.get(eventName);
    if (current === undefined) {
      return;
    }
    const target = toAnyHandler(handler);
    for (const entry of current) {
      if (entry.handler === target) {
        removeEntry(eventName, entry);
      }
    }
  }

  // Non-generic on purpose: a fixed optional parameter instead of a rest
  // parameter means no array allocation per emit. It is assignable to the
  // generic interface signature.
  function emit(eventName: string, payload?: unknown): void {
    const current = listeners.get(eventName);
    if (current === undefined) {
      return;
    }
    for (let index = 0; index < current.length; index += 1) {
      const entry = current[index];
      if (entry === undefined || !entry.isActive) {
        continue;
      }
      if (entry.isOnce) {
        removeEntry(eventName, entry);
      }
      try {
        entry.handler(payload);
      } catch (error) {
        onListenerError(error, eventName);
      }
    }
  }

  function listenerCount(eventName?: EventName<TMap>): number {
    if (eventName !== undefined) {
      return listeners.get(eventName)?.length ?? 0;
    }
    let total = 0;
    for (const entries of listeners.values()) {
      total += entries.length;
    }
    return total;
  }

  function clear(): void {
    for (const entries of listeners.values()) {
      for (const entry of entries) {
        entry.isActive = false;
      }
    }
    listeners.clear();
  }

  return { on, once, off, emit, listenerCount, clear };
}
