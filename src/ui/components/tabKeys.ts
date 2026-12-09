import type { KeyboardEvent } from 'react';

export interface TabItem<T extends string> {
  readonly id: T;
  readonly label: string;
  /** Small trailing text, e.g. a counter. */
  readonly badge?: string;
}

/** Next id in `items` after `selected`, wrapping (Q/E and ←/→). */
export function cycleTab<T extends string>(items: readonly TabItem<T>[], selected: T, delta: number): T {
  const index = items.findIndex((item) => item.id === selected);
  const next = items[(Math.max(0, index) + delta + items.length) % items.length];
  return next === undefined ? selected : next.id;
}

/** Id of the panel element controlled by the tabs. */
export function tabPanelId(idPrefix: string): string {
  return `${idPrefix}-panel`;
}

/** Q = −1, E = +1 (physical keys, UI 6.1 `ui_tab_prev`/`ui_tab_next`); 0 for other keys. */
export function tabHotkeyDelta(event: KeyboardEvent | globalThis.KeyboardEvent): number {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
    return 0;
  }
  if (event.code === 'KeyQ') {
    return -1;
  }
  return event.code === 'KeyE' ? 1 : 0;
}
