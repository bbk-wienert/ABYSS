export interface KeyHintProps {
  /** Visible key label, e.g. "Esc". */
  readonly label: string;
}

/**
 * Visual key hint next to an action (UI_UX_GUIDELINES.md 5.3 `KeyHint`).
 * Hidden from assistive technology; the action itself exposes the shortcut via
 * `aria-keyshortcuts`. M1 shows fixed keys; later it reads the current binding.
 */
export function KeyHint({ label }: KeyHintProps) {
  return (
    <kbd className="key-hint" aria-hidden="true">
      {label}
    </kbd>
  );
}
