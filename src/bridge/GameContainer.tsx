import { useEffect, useRef } from 'react';
import type { ContentRegistry } from '@/shared/content';
import { toErrorReport, type ErrorReport } from '@/shared/errors';
import type { Settings } from '@/shared/state';
import { acquireAudio, releaseAudio } from './audioHost';
import { acquireGame, releaseGame } from './gameHost';

export interface GameContainerProps {
  /** Built once at startup; must not change while the container is mounted. */
  content: ContentRegistry;
  /** Initial settings for `createGame`; later changes travel as `settingsChanged` over the bus. */
  settings: Settings;
  onError(report: ErrorReport): void;
}

/**
 * Canvas host for the Phaser instance. Stays mounted for the whole app lifetime
 * (except on the error screen); unmounting destroys the game via the game host.
 * It also holds the app-wide audio host (TA 17.3), which lives independently of the
 * Phaser instance: separate reference count, created before the game chunk loads.
 */
export function GameContainer({ content, settings, onError }: GameContainerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef(settings);
  const onErrorRef = useRef(onError);

  // Keep the latest values for the asynchronous game start without re-acquiring.
  useEffect(() => {
    settingsRef.current = settings;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    acquireAudio({ content, getSettings: () => settingsRef.current.audio });
    return releaseAudio;
  }, [content]);

  useEffect(() => {
    const parent = hostRef.current;
    if (parent === null) {
      return undefined;
    }
    try {
      acquireGame(parent, {
        content,
        getSettings: () => settingsRef.current,
        onError: (report) => {
          onErrorRef.current(report);
        },
      });
    } catch (error) {
      onErrorRef.current(toErrorReport(error, 'bridge', true));
      return undefined;
    }
    return releaseGame;
  }, [content]);

  // Layout (absolute, inset 0, below .ui-layer) comes from .game-container in src/ui/styles/base.css.
  return <div ref={hostRef} className="game-container" />;
}
