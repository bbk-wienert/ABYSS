import { toErrorReport, type ErrorReport } from '@/shared/errors';

export type ErrorReportListener = (report: ErrorReport) => void;

/**
 * Hands fatal error reports from the global handlers to the app state.
 * The handlers are installed before the first render, so the first report is
 * buffered until the app subscribes. Later reports are only logged by the
 * handlers (the first fatal error stays on screen).
 */
export interface ErrorReportChannel {
  readonly report: ErrorReportListener;
  /** Delivers a buffered report immediately. Returns the unsubscribe function. */
  subscribe(listener: ErrorReportListener): () => void;
}

export function createErrorReportChannel(): ErrorReportChannel {
  let listener: ErrorReportListener | null = null;
  let pending: ErrorReport | null = null;

  return {
    report(report) {
      if (listener !== null) {
        listener(report);
      } else if (pending === null) {
        pending = report;
      }
    },
    subscribe(next) {
      listener = next;
      if (pending !== null) {
        const buffered = pending;
        pending = null;
        next(buffered);
      }
      return () => {
        if (listener === next) {
          listener = null;
        }
      };
    },
  };
}

type ErrorEventTarget = Pick<Window, 'addEventListener' | 'removeEventListener'>;

/**
 * Installs `window` handlers for uncaught errors (including errors re-thrown by
 * the event bus) and unhandled promise rejections. Each one is logged with
 * `console.error` and reported as fatal. Returns the uninstall function (tests).
 */
export function installGlobalErrorHandlers(
  onFatalError: ErrorReportListener,
  target: ErrorEventTarget = window,
): () => void {
  const handleError = (event: ErrorEvent): void => {
    // `error` is null for cross-origin "Script error."; fall back to the message.
    const thrown: unknown = event.error ?? event.message;
    console.error('Uncaught error:', thrown);
    onFatalError(toErrorReport(thrown, 'window', true));
  };
  const handleRejection = (event: PromiseRejectionEvent): void => {
    const reason: unknown = event.reason;
    console.error('Unhandled promise rejection:', reason);
    onFatalError(toErrorReport(reason, 'promise', true));
  };

  target.addEventListener('error', handleError);
  target.addEventListener('unhandledrejection', handleRejection);
  return () => {
    target.removeEventListener('error', handleError);
    target.removeEventListener('unhandledrejection', handleRejection);
  };
}
