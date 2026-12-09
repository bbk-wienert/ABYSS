import { useEffect, useId, useRef } from 'react';
import { progressionRules } from '@/data';
import type { SpecializationId } from '@/shared/content';
import type { SpecializationOffer } from '@/shared/events';
import { HoldButton } from '../components/HoldButton';
import { digitOf, useFocusTrap, useInputLock, useWindowKeyDown } from '../components/keyboard';
import { useContent } from '../content/contentContext';
import { monogram, textOrKey } from '../content/contentLabels';
import { formatInteger } from '../text/format';
import { formatText, uiText } from '../text/uiText';

export interface SpecializationDialogProps {
  readonly offer: SpecializationOffer;
  /** Input lock after opening (UI 6.3). */
  readonly lockMs: number;
  /** `false` while the pause menu lies over the dialog. */
  readonly isInteractive: boolean;
  onChoose(specializationId: SpecializationId): void;
  /** Esc: open the pause menu over the dialog (8.11 "Pflicht"). */
  onPause(): void;
}

const text = uiText.specialization;

/**
 * Specialization choice (`dialog.specialization`, UI_UX_GUIDELINES.md 8.11):
 * mandatory, before the level-up choice of the same level. One card per
 * offered specialization; a card is chosen by holding Enter/Space or the mouse
 * (6.4). ←/→ or 1–n move the focus, Esc opens the pause. Missing data shows
 * the name and "Werte nicht verfügbar" and stays selectable. Locked
 * specializations (outline with condition) come with the meta unlocks (M3).
 */
export function SpecializationDialog({ offer, lockMs, isInteractive, onChoose, onPause }: SpecializationDialogProps) {
  const registry = useContent();
  const isLocked = useInputLock(lockMs);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const titleId = useId();
  const subtitleId = useId();
  const handleFocusTrap = useFocusTrap();

  useEffect(() => {
    if (isInteractive) {
      cardRefs.current[0]?.focus({ preventScroll: true });
    }
  }, [isInteractive]);

  useWindowKeyDown((event) => {
    if (!isInteractive || event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      onPause();
      return;
    }
    const count = offer.options.length;
    const active = cardRefs.current.findIndex((element) => element === document.activeElement);
    const digit = digitOf(event);
    if (digit !== null && digit <= count) {
      event.preventDefault();
      cardRefs.current[digit - 1]?.focus();
      return;
    }
    const step = event.code === 'ArrowRight' || event.code === 'KeyD' ? 1 : event.code === 'ArrowLeft' || event.code === 'KeyA' ? -1 : 0;
    if (step !== 0 && count > 0) {
      event.preventDefault();
      cardRefs.current[(Math.max(0, active) + step + count) % count]?.focus();
    }
  });

  return (
    <div className="overlay overlay--dialog">
      <div
        className={isLocked ? 'dialog is-locked' : 'dialog'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitleId}
        onKeyDown={handleFocusTrap}
      >
        <header className="dialog__head">
          <h2 id={titleId} className="screen-header__title">
            {formatText(text.title, { level: formatInteger(progressionRules.specialization.level) })}
          </h2>
          <p id={subtitleId}>{text.subtitle}</p>
        </header>
        {offer.options.length === 0 ? (
          <p role="alert">{text.empty}</p>
        ) : (
          <div className="cards">
            {offer.options.map((id, index) => {
              const definition = registry.find('specialization', id);
              const name = textOrKey(definition?.nameKey ?? `specialization.${id}.name`);
              return (
                <HoldButton
                  key={id}
                  ref={(element) => {
                    cardRefs.current[index] = element;
                  }}
                  className="card card--specialization"
                  isDisabled={isLocked}
                  aria-keyshortcuts={String(index + 1)}
                  onMouseEnter={(event) => event.currentTarget.focus({ preventScroll: true })}
                  onConfirm={() => onChoose(id)}
                >
                  <span className="card__head">
                    <kbd className="key-hint" aria-hidden="true">
                      {index + 1}
                    </kbd>
                    <span className="card__kind">{text.confirm}</span>
                  </span>
                  <span className="card__title">
                    <span className="glyph" aria-hidden="true">
                      {monogram(name)}
                    </span>
                    <span className="title">{name}</span>
                  </span>
                  <span className="card__text">
                    {definition === undefined ? text.missing : textOrKey(definition.descriptionKey)}
                  </span>
                </HoldButton>
              );
            })}
          </div>
        )}
        <p className="key-hints">{formatText(text.keyHints, { count: offer.options.length })}</p>
      </div>
    </div>
  );
}
