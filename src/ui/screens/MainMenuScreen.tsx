import { useId, useRef } from 'react';
import { Button } from '../components/Button';
import { useArrowNavigation, useInitialFocus } from '../components/keyboard';
import { toPercent } from '../text/format';
import { formatText, lookupText, uiText } from '../text/uiText';

export interface MainMenuScreenProps {
  readonly isGameReady: boolean;
  /** 0–1 */
  readonly loadProgress: number;
  /** "Aufbrechen": opens the character selection. */
  onStartRun(): void;
  onOpenSettings(): void;
  /** Name key of the last played class; with `onQuickRestart` shows "Erneut aufbrechen" (UI 7.3, 1 click). */
  readonly quickRestartClassKey?: string;
  onQuickRestart?(): void;
}

const text = uiText.mainMenu;

/** Areas that exist in the design but not yet in M1: visible, focusable, locked. */
const LOCKED_ENTRIES = [
  { id: 'sanctum', label: text.sanctum },
  { id: 'codex', label: text.codex },
  { id: 'achievements', label: text.achievements },
] as const;

const ignorePress = (): void => {
  // Locked entries never trigger an action; Button shows the "denied" feedback.
};

/**
 * Main menu (`screen.main_menu`, UI_UX_GUIDELINES.md 8.2): "Aufbrechen" opens the
 * character selection, "Erneut aufbrechen" (after a run) starts the last class directly.
 * Main action "Aufbrechen" is focused on open and stays disabled until the game
 * has finished loading (TECHNICAL_ARCHITECTURE.md 8.1).
 */
export function MainMenuScreen({
  isGameReady,
  loadProgress,
  onStartRun,
  onOpenSettings,
  quickRestartClassKey,
  onQuickRestart,
}: MainMenuScreenProps) {
  const startRef = useRef<HTMLButtonElement>(null);
  const statusId = useId();
  const lockedHintId = useId();
  const titleId = useId();
  const handleNavigation = useArrowNavigation();
  useInitialFocus(startRef);

  const progressPercent = toPercent(loadProgress);
  const statusText = isGameReady
    ? text.ready
    : formatText(text.loadingProgress, { percent: progressPercent });

  return (
    <main className="screen screen--main-menu" aria-labelledby={titleId}>
      <div className="main-menu">
        <h1 id={titleId} className="game-title">
          <span className="game-title__main">{uiText.title.main}</span>
          <span className="visually-hidden">{uiText.title.separator}</span>
          <span className="game-title__sub">{uiText.title.sub}</span>
        </h1>

        <nav aria-label={text.menuLabel}>
          <ul className="menu-list" onKeyDown={handleNavigation}>
            <li>
              <Button
                ref={startRef}
                data-nav-item=""
                variant="primary"
                isDisabled={!isGameReady}
                aria-describedby={statusId}
                onPress={onStartRun}
              >
                {text.embark}
              </Button>
            </li>
            {quickRestartClassKey === undefined || onQuickRestart === undefined ? null : (
              <li>
                <Button
                  data-nav-item=""
                  variant="menu"
                  isDisabled={!isGameReady}
                  trailing={
                    <span className="menu-list__locked">
                      {formatText(text.quickRestartHint, { className: lookupText(quickRestartClassKey) ?? quickRestartClassKey })}
                    </span>
                  }
                  onPress={onQuickRestart}
                >
                  {text.quickRestart}
                </Button>
              </li>
            )}
            {LOCKED_ENTRIES.map((entry) => (
              <li key={entry.id}>
                <Button
                  data-nav-item=""
                  variant="menu"
                  isDisabled
                  aria-describedby={lockedHintId}
                  trailing={
                    <span className="menu-list__locked" aria-hidden="true">
                      {text.locked}
                    </span>
                  }
                  onPress={ignorePress}
                >
                  {entry.label}
                </Button>
              </li>
            ))}
            <li>
              <Button data-nav-item="" variant="menu" onPress={onOpenSettings}>
                {text.settings}
              </Button>
            </li>
          </ul>
        </nav>

        <div className="main-menu__status">
          <p id={statusId} className="main-menu__status-text">
            {statusText}
          </p>
          {isGameReady ? null : (
            <div className="load-bar" aria-hidden="true">
              <div
                className="load-bar__fill"
                style={{ transform: `scaleX(${progressPercent / 100})` }}
              />
            </div>
          )}
        </div>
        <span id={lockedHintId} hidden>
          {text.locked}
        </span>
        <p className="key-hints">{text.keyHints}</p>
      </div>
    </main>
  );
}
