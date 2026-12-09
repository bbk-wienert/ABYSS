import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../components/Button';
import { KeyHint } from '../components/KeyHint';
import { useArrowNavigation, useFocusTrap, useWindowKeyDown } from '../components/keyboard';
import { uiText } from '../text/uiText';

export interface PauseMenuProps {
  /** Opened over a mandatory dialog (level-up, specialization): hint "Eine Auswahl wartet" (8.14). */
  readonly isOverDialog?: boolean;
  onResume(): void;
  onAbandonRun(): void;
}

type PauseView = 'menu' | 'confirmAbandon';

const text = uiText.pause;

/**
 * Pause menu (`screen.pause`, UI_UX_GUIDELINES.md 8.14), M1: resume and abandon.
 * - Opens with focus on "Fortsetzen"; Esc resumes (key repeat is ignored so a held
 *   Esc from the game does not close the menu right away).
 * - "Aufgeben" is irreversible and asks for confirmation first (P7, 8.15); the safe
 *   option "Abbrechen" has the initial focus, Esc cancels the confirmation.
 * - Modal dialog with a focus trap. The game stays visible behind a scrim.
 */
export function PauseMenu({ isOverDialog = false, onResume, onAbandonRun }: PauseMenuProps) {
  const [view, setView] = useState<PauseView>('menu');
  const resumeRef = useRef<HTMLButtonElement>(null);
  const abandonRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const confirmTitleId = useId();
  const confirmBodyId = useId();
  const handleNavigation = useArrowNavigation();
  const handleFocusTrap = useFocusTrap();
  const returnFocusToAbandon = useRef(false);

  useEffect(() => {
    if (view === 'confirmAbandon') {
      cancelRef.current?.focus({ preventScroll: true });
    } else if (returnFocusToAbandon.current) {
      returnFocusToAbandon.current = false;
      abandonRef.current?.focus({ preventScroll: true });
    } else {
      resumeRef.current?.focus({ preventScroll: true });
    }
  }, [view]);

  const cancelConfirmation = (): void => {
    returnFocusToAbandon.current = true;
    setView('menu');
  };

  useWindowKeyDown((event) => {
    if (event.key !== 'Escape' || event.repeat) {
      return;
    }
    event.preventDefault();
    if (view === 'confirmAbandon') {
      cancelConfirmation();
    } else {
      onResume();
    }
  });

  const isConfirming = view === 'confirmAbandon';

  return (
    <div className="overlay overlay--pause">
      <div
        className="pause-panel"
        role={isConfirming ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={isConfirming ? confirmTitleId : titleId}
        aria-describedby={isConfirming ? confirmBodyId : undefined}
        onKeyDown={(event) => {
          handleFocusTrap(event);
          handleNavigation(event);
        }}
      >
        {isConfirming ? (
          <>
            <h2 id={confirmTitleId} className="pause-panel__title">
              {text.confirmTitle}
            </h2>
            <p id={confirmBodyId} className="pause-panel__body">
              {text.confirmBody}
            </p>
            <div className="pause-panel__actions">
              <Button ref={cancelRef} data-nav-item="" variant="secondary" onPress={cancelConfirmation}>
                {text.confirmCancel}
              </Button>
              <Button data-nav-item="" variant="danger" onPress={onAbandonRun}>
                {text.confirmAbandon}
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 id={titleId} className="pause-panel__title">
              {text.title}
            </h2>
            {isOverDialog ? <p className="pause-panel__body">{text.choiceWaiting}</p> : null}
            <div className="pause-panel__actions">
              <Button
                ref={resumeRef}
                data-nav-item=""
                variant="primary"
                aria-keyshortcuts="Escape"
                trailing={<KeyHint label={text.resumeKeyHint} />}
                onPress={onResume}
              >
                {text.resume}
              </Button>
              <Button
                ref={abandonRef}
                data-nav-item=""
                variant="danger"
                onPress={() => setView('confirmAbandon')}
              >
                {text.abandon}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
