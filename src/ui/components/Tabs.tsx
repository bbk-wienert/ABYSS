import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { KeyHint } from './KeyHint';
import { cycleTab, tabPanelId, type TabItem } from './tabKeys';

export interface TabsProps<T extends string> {
  /** Accessible name of the tab list. */
  readonly label: string;
  readonly items: readonly TabItem<T>[];
  readonly selected: T;
  onSelect(id: T): void;
  /** Prefix for the ids that link tabs and panel (`<prefix>-panel`). */
  readonly idPrefix: string;
}

/**
 * Tabs (UI_UX_GUIDELINES.md 5.3 `Tabs`): WAI-ARIA tab list with roving focus.
 * ←/→ inside the list move and select. Q/E work screen-wide and are bound by
 * the screen (`tabHotkeyDelta`), because the focus usually sits in the panel.
 */
export function Tabs<T extends string>({ label, items, selected, onSelect, idPrefix }: TabsProps<T>) {
  const refs = useRef(new Map<T, HTMLButtonElement>());

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const next = cycleTab(items, selected, event.key === 'ArrowRight' ? 1 : -1);
    onSelect(next);
    refs.current.get(next)?.focus();
  };

  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tabs__list" onKeyDown={handleKeyDown}>
        {items.map((item) => {
          const isSelected = item.id === selected;
          return (
            <button
              key={item.id}
              ref={(element) => {
                if (element === null) {
                  refs.current.delete(item.id);
                } else {
                  refs.current.set(item.id, element);
                }
              }}
              type="button"
              role="tab"
              id={`${idPrefix}-tab-${item.id}`}
              className="tabs__tab"
              aria-selected={isSelected}
              aria-controls={tabPanelId(idPrefix)}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelect(item.id)}
            >
              {item.label}
              {item.badge === undefined ? null : <span className="tabs__badge">{item.badge}</span>}
            </button>
          );
        })}
      </div>
      <span className="tabs__keys">
        <KeyHint label="Q" /> <KeyHint label="E" />
      </span>
    </div>
  );
}
