import { describe, expect, it, vi } from 'vitest';
import { createAudioUnlockGate, isActivatingGesture, type UnlockEventTarget } from '@/bridge/audioUnlock';

type Handler = (event: Event) => void;

/** Fake window: records listeners and can deliver trusted events (jsdom cannot forge isTrusted). */
function createFakeTarget() {
  const handlers = new Map<string, Set<Handler>>();
  const target: UnlockEventTarget = {
    addEventListener: (type, listener) => {
      const set = handlers.get(type) ?? new Set<Handler>();
      set.add(listener);
      handlers.set(type, set);
    },
    removeEventListener: (type, listener) => {
      handlers.get(type)?.delete(listener);
    },
  };
  const fire = (init: { type: string; isTrusted?: boolean; pointerType?: string; key?: string }): void => {
    const event = { isTrusted: true, ...init } as unknown as Event;
    for (const handler of [...(handlers.get(init.type) ?? [])]) {
      handler(event);
    }
  };
  const listenerCount = (): number => [...handlers.values()].reduce((sum, set) => sum + set.size, 0);
  return { target, fire, listenerCount };
}

const trusted = (init: Record<string, unknown>) => ({ isTrusted: true, ...init }) as unknown as Event;

describe('isActivatingGesture', () => {
  it('accepts trusted mouse presses, touch releases and normal keys', () => {
    expect(isActivatingGesture(trusted({ type: 'pointerdown', pointerType: 'mouse' }))).toBe(true);
    expect(isActivatingGesture(trusted({ type: 'pointerup', pointerType: 'touch' }))).toBe(true);
    expect(isActivatingGesture(trusted({ type: 'mousedown' }))).toBe(true);
    expect(isActivatingGesture(trusted({ type: 'touchend' }))).toBe(true);
    expect(isActivatingGesture(trusted({ type: 'keydown', key: 'm' }))).toBe(true);
  });

  it('rejects untrusted events, touch presses, Escape and modifier keys', () => {
    expect(isActivatingGesture({ type: 'mousedown', isTrusted: false } as unknown as Event)).toBe(false);
    expect(isActivatingGesture(trusted({ type: 'pointerdown', pointerType: 'touch' }))).toBe(false);
    expect(isActivatingGesture(trusted({ type: 'pointerup', pointerType: 'mouse' }))).toBe(false);
    expect(isActivatingGesture(trusted({ type: 'keydown', key: 'Escape' }))).toBe(false);
    expect(isActivatingGesture(trusted({ type: 'keydown', key: 'Shift' }))).toBe(false);
    expect(isActivatingGesture(trusted({ type: 'mousemove' }))).toBe(false);
  });
});

describe('createAudioUnlockGate', () => {
  it('signals exactly once on the first trusted gesture and then stops listening', () => {
    const { target, fire, listenerCount } = createFakeTarget();
    const gate = createAudioUnlockGate(target);
    const listener = vi.fn();
    gate.onUnlock(listener);
    expect(listenerCount()).toBeGreaterThan(0);

    fire({ type: 'keydown', key: 'Escape' });
    fire({ type: 'mousedown', isTrusted: false });
    expect(gate.isUnlocked()).toBe(false);
    expect(listener).not.toHaveBeenCalled();

    fire({ type: 'keydown', key: 'Enter' });
    fire({ type: 'mousedown' });
    expect(gate.isUnlocked()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listenerCount()).toBe(0);
  });

  it('calls late subscribers immediately once unlocked', () => {
    const { target, fire } = createFakeTarget();
    const gate = createAudioUnlockGate(target);
    fire({ type: 'touchend' });
    const late = vi.fn();
    gate.onUnlock(late);
    expect(late).toHaveBeenCalledTimes(1);
  });

  it('supports unsubscribing before the unlock', () => {
    const { target, fire } = createFakeTarget();
    const gate = createAudioUnlockGate(target);
    const listener = vi.fn();
    const unsubscribe = gate.onUnlock(listener);
    unsubscribe();
    fire({ type: 'pointerup', pointerType: 'touch' });
    expect(listener).not.toHaveBeenCalled();
    expect(gate.isUnlocked()).toBe(true);
  });

  it('keeps notifying other listeners when one throws', () => {
    const { target, fire } = createFakeTarget();
    const gate = createAudioUnlockGate(target);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const second = vi.fn();
    gate.onUnlock(() => {
      throw new Error('boom');
    });
    gate.onUnlock(second);
    fire({ type: 'pointerdown', pointerType: 'mouse' });
    expect(second).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalledTimes(1);
  });

  it('removes its listeners on dispose and never unlocks afterwards', () => {
    const { target, fire, listenerCount } = createFakeTarget();
    const gate = createAudioUnlockGate(target);
    const listener = vi.fn();
    gate.onUnlock(listener);
    gate.dispose();
    expect(listenerCount()).toBe(0);
    fire({ type: 'mousedown' });
    expect(gate.isUnlocked()).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it('ignores synthetic events dispatched on the real window', () => {
    const gate = createAudioUnlockGate();
    const listener = vi.fn();
    gate.onUnlock(listener);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    window.dispatchEvent(new MouseEvent('mousedown'));
    expect(gate.isUnlocked()).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    gate.dispose();
  });
});
