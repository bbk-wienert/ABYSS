import { useId, useRef } from 'react';
import type { ErrorReport, ErrorSource } from '@/shared/errors';
import { Button } from '../components/Button';
import { useInitialFocus } from '../components/keyboard';
import { formatText, uiText } from '../text/uiText';

export interface ErrorScreenProps {
  readonly report: ErrorReport;
  /** Development only: show stack and detail lines (TECHNICAL_ARCHITECTURE.md 11.2). */
  readonly showDetails: boolean;
  onReload(): void;
}

const text = uiText.error;

/** Player-facing explanation per error source: clear, not in role-play tone, always with a way out. */
function messageForSource(source: ErrorSource): string {
  switch (source) {
    case 'content':
      return text.messageContent;
    case 'asset':
      return text.messageAsset;
    case 'game':
    case 'bridge':
      return text.messageGame;
    case 'save':
      return text.messageSave;
    case 'react':
    case 'window':
    case 'promise':
    case 'event_bus':
      return text.messageGeneric;
  }
}

/**
 * Fatal error screen (`screen.system_error`, UI_UX_GUIDELINES.md 8.21).
 * Must render without any game data; the main action "Neu laden" is focused.
 */
export function ErrorScreen({ report, showDetails, onReload }: ErrorScreenProps) {
  const reloadRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const messageId = useId();
  useInitialFocus(reloadRef);

  return (
    <main className="screen screen--error" aria-labelledby={titleId}>
      <div className="error-panel">
        <h1 id={titleId} className="error-panel__title">
          {text.title}
        </h1>
        <p id={messageId} role="alert" className="error-panel__message">
          {messageForSource(report.source)}
        </p>
        <p className="error-panel__hint">{text.hint}</p>
        <div className="error-panel__actions">
          <Button ref={reloadRef} variant="primary" aria-describedby={messageId} onPress={onReload}>
            {text.reload}
          </Button>
        </div>

        {showDetails ? (
          <details className="error-details" open>
            <summary>{text.detailsSummary}</summary>
            <p>{formatText(text.detailsSource, { source: report.source })}</p>
            <p>{formatText(text.detailsMessage, { message: report.message })}</p>
            {report.details !== undefined && report.details.length > 0 ? (
              <ul className="error-details__list">
                {report.details.map((line, index) => (
                  <li key={`${index}-${line}`}>{line}</li>
                ))}
              </ul>
            ) : null}
            {report.stack === undefined ? null : (
              <pre className="error-details__stack">{report.stack}</pre>
            )}
          </details>
        ) : null}
      </div>
    </main>
  );
}
