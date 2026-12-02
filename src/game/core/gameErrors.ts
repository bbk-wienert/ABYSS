import { toErrorReport } from '@/shared/errors';
import type { GameErrorKind, GameErrorPayload, GameSceneKey } from '@/shared/events';

/**
 * Builds a `gameError` payload from anything that was thrown.
 * Optional fields are only set when present (exactOptionalPropertyTypes).
 */
export function createGameErrorPayload(
  kind: GameErrorKind,
  error: unknown,
  isFatal: boolean,
  sceneKey?: GameSceneKey,
): GameErrorPayload {
  const report = toErrorReport(error, 'game', isFatal);
  return {
    kind,
    message: report.message,
    isFatal,
    ...(sceneKey === undefined ? {} : { sceneKey }),
    ...(report.stack === undefined ? {} : { stack: report.stack }),
  };
}
