import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react';

/** Marks elements that take part in arrow-key navigation inside a container. */
export const NAV_ITEM_ATTRIBUTE = 'data-nav-item';

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Vertical menu navigation (UI_UX_GUIDELINES.md 6.1): ArrowUp/ArrowDown and the
 * physical W/S keys move the focus between `[data-nav-item]` elements (wrapping),
 * Home/End jump to the ends; with `horizontal` also ←/→ and A/D. ArrowUp/Down are taken away from range inputs on
 * purpose: ←/→ change values, ↑/↓ move the selection.
 */
export function useArrowNavigation(
  horizontal = false,
): (event: ReactKeyboardEvent<HTMLElement>) => void {
  return useCallback((event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const step = getNavigationStep(event.code, event.key) ?? (horizontal ? getHorizontalStep(event.code) : null);
    if (step === null) {
      return;
    }
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(`[${NAV_ITEM_ATTRIBUTE}]`),
    );
    if (items.length === 0) {
      return;
    }
    event.preventDefault();
    const active = document.activeElement;
    const currentIndex = items.findIndex((item) => item === active || item.contains(active));
    const nextIndex = resolveNextIndex(step, currentIndex, items.length);
    items[nextIndex]?.focus();
  }, [horizontal]);
}

type NavigationStep = 'next' | 'previous' | 'first' | 'last';

function getNavigationStep(code: string, key: string): NavigationStep | null {
  if (code === 'ArrowDown' || key === 'ArrowDown' || code === 'KeyS') {
    return 'next';
  }
  if (code === 'ArrowUp' || key === 'ArrowUp' || code === 'KeyW') {
    return 'previous';
  }
  if (key === 'Home') {
    return 'first';
  }
  if (key === 'End') {
    return 'last';
  }
  return null;
}

/** ←/→ and A/D for rows of actions (only where ←/→ do not change values). */
function getHorizontalStep(code: string): NavigationStep | null {
  if (code === 'ArrowRight' || code === 'KeyD') {
    return 'next';
  }
  return code === 'ArrowLeft' || code === 'KeyA' ? 'previous' : null;
}

function resolveNextIndex(step: NavigationStep, currentIndex: number, count: number): number {
  switch (step) {
    case 'first':
      return 0;
    case 'last':
      return count - 1;
    case 'next':
      return currentIndex < 0 ? 0 : (currentIndex + 1) % count;
    case 'previous':
      return currentIndex < 0 ? count - 1 : (currentIndex - 1 + count) % count;
  }
}

/**
 * Global keydown listener on `window` while the component is mounted. Used for
 * Esc/Backspace, which must work even when the focus is outside the screen.
 * The latest handler is always used without re-subscribing.
 */
export function useWindowKeyDown(handler: (event: KeyboardEvent) => void): void {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      handlerRef.current(event);
    };
    window.addEventListener('keydown', listener);
    return () => {
      window.removeEventListener('keydown', listener);
    };
  }, []);
}

/** Focuses the referenced element once after mount (main action, UI_UX 6.2). */
export function useInitialFocus(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [ref]);
}

/** Keeps Tab / Shift+Tab inside the container (dialogs, UI_UX 6.2 "Fokusfallen"). */
export function useFocusTrap(): (event: ReactKeyboardEvent<HTMLElement>) => void {
  return useCallback((event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') {
      return;
    }
    const focusables = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (first === undefined || last === undefined) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !event.currentTarget.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !event.currentTarget.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }, []);
}

/**
 * Dialog input lock (UI_UX_GUIDELINES.md 6.3): `true` for `lockMs` after mount.
 * Remount (React `key`) restarts it, e.g. for the next offer of a chain.
 */
export function useInputLock(lockMs: number): boolean {
  const [isLocked, setIsLocked] = useState(lockMs > 0);
  useEffect(() => {
    if (lockMs <= 0) {
      return undefined;
    }
    const handle = window.setTimeout(() => {
      setIsLocked(false);
    }, lockMs);
    return () => {
      window.clearTimeout(handle);
    };
  }, [lockMs]);
  return isLocked;
}

/** Digit 1–9 of a key event (top row or numpad), else `null`. */
export function digitOf(event: { readonly code: string }): number | null {
  const match = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
  return match?.[1] === undefined ? null : Number(match[1]);
}
