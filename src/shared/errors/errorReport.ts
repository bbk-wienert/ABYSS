/** Where an error was detected. */
export type ErrorSource =
  | 'react'
  | 'window'
  | 'promise'
  | 'game'
  | 'asset'
  | 'content'
  | 'save'
  | 'bridge'
  | 'event_bus';

/** Normalised error description shown on the error screen and logged. */
export interface ErrorReport {
  readonly source: ErrorSource;
  readonly message: string;
  /** Fatal errors replace the current screen with the error screen. */
  readonly isFatal: boolean;
  readonly stack?: string;
  /** Additional lines, e.g. content validation issues. */
  readonly details?: readonly string[];
}

/** Converts anything that was thrown into an ErrorReport. Pure function. */
export function toErrorReport(error: unknown, source: ErrorSource, isFatal: boolean): ErrorReport {
  if (error instanceof Error) {
    return error.stack === undefined
      ? { source, message: error.message, isFatal }
      : { source, message: error.message, isFatal, stack: error.stack };
  }
  if (typeof error === 'string') {
    return { source, message: error, isFatal };
  }
  return { source, message: `Non-error value thrown: ${safeStringify(error)}`, isFatal };
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}
