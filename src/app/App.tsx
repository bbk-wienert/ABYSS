import { useCallback, useEffect, useReducer } from 'react';
import { useGameCommands, useGameEvent } from '@/bridge';
import { readDebugOptions } from '@/bridge/debugOptions';
import { GameContainer } from '@/bridge/GameContainer';
import type { ClassId, RegionId } from '@/shared/canon';
import type { ContentRegistry } from '@/shared/content';
import type { ErrorReport, ErrorSource } from '@/shared/errors';
import type { GameErrorPayload } from '@/shared/events';
import type { Settings } from '@/shared/state';
import type { Result } from '@/shared/utils';
import { Hud } from '@/ui/hud/Hud';
import { PauseMenu } from '@/ui/overlays/PauseMenu';
import { ErrorScreen } from '@/ui/screens/ErrorScreen';
import { MainMenuScreen } from '@/ui/screens/MainMenuScreen';
import { SettingsScreen } from '@/ui/screens/SettingsScreen';
import { appReducer, createInitialAppState, type AppState } from './appState';
import { ErrorBoundary } from './ErrorBoundary';
import type { ErrorReportChannel } from './globalErrorHandlers';

export interface AppProps {
  /** Result of `bootstrapContent`; an error starts the app on the error screen. */
  content: Result<ContentRegistry, ErrorReport>;
  /** Fatal errors from the global window handlers (optional, e.g. in tests). */
  errorReports?: ErrorReportChannel;
}

// M1: class and region are fixed; the character selection replaces this later.
const M1_CLASS_ID: ClassId = 'warrior';
const M1_REGION_ID: RegionId = 'lost_forest';

export function App(props: AppProps) {
  return (
    <ErrorBoundary renderFallback={renderErrorScreen}>
      <AppShell {...props} />
    </ErrorBoundary>
  );
}

function AppShell({ content, errorReports }: AppProps) {
  const [state, dispatch] = useReducer(appReducer, content, initAppState);
  const commands = useGameCommands();

  const reportFatal = useCallback((report: ErrorReport) => {
    dispatch({ type: 'fatalError', report });
  }, []);

  useEffect(() => errorReports?.subscribe(reportFatal), [errorReports, reportFatal]);

  useGameEvent('loadProgress', ({ progress }) => {
    dispatch({ type: 'loadProgressed', progress });
  });
  useGameEvent('gameReady', () => {
    dispatch({ type: 'gameReady' });
  });
  useGameEvent('gamePaused', () => {
    dispatch({ type: 'gamePaused' });
  });
  useGameEvent('gameResumed', () => {
    dispatch({ type: 'gameResumed' });
  });
  useGameEvent('runEnded', () => {
    dispatch({ type: 'runEnded' });
  });
  useGameEvent('gameError', (payload) => {
    const report = gameErrorToReport(payload);
    if (report.isFatal) {
      console.error('Fatal game error:', report);
      reportFatal(report);
    } else {
      console.warn('Game error (non-fatal):', report);
    }
  });

  if (state.screen === 'error' || !content.ok) {
    const report = state.error ?? (content.ok ? null : content.error);
    return report === null ? null : renderErrorScreen(report);
  }

  const handleStartRun = (): void => {
    if (state.screen !== 'mainMenu' || !state.isGameReady) {
      return;
    }
    commands.emit('startRun', { classId: M1_CLASS_ID, regionId: M1_REGION_ID, seed: createSeed() });
    dispatch({ type: 'runStartRequested' });
  };

  const handleSettingsChange = (next: Settings): void => {
    dispatch({ type: 'settingsChanged', settings: next });
    commands.emit('settingsChanged', next);
  };

  const showPerfStats = readDebugOptions().isEnabled || state.settings.display.showFps;

  return (
    <div className="app-stage">
      <GameContainer content={content.value} settings={state.settings} onError={reportFatal} />
      <div className="ui-layer">
        {state.screen === 'mainMenu' && (
          <MainMenuScreen
            isGameReady={state.isGameReady}
            loadProgress={state.loadProgress}
            onStartRun={handleStartRun}
            onOpenSettings={() => {
              dispatch({ type: 'settingsOpened' });
            }}
          />
        )}
        {state.screen === 'settings' && (
          <SettingsScreen
            settings={state.settings}
            onChange={handleSettingsChange}
            onBack={() => {
              dispatch({ type: 'settingsClosed' });
            }}
          />
        )}
        {state.screen === 'game' && <Hud showPerfStats={showPerfStats} />}
        {state.screen === 'game' && state.isPaused && (
          <PauseMenu
            onResume={() => {
              commands.emit('resumeGame');
            }}
            onAbandonRun={() => {
              commands.emit('abandonRun');
            }}
          />
        )}
      </div>
    </div>
  );
}

function initAppState(content: Result<ContentRegistry, ErrorReport>): AppState {
  return createInitialAppState({ error: content.ok ? null : content.error });
}

function renderErrorScreen(report: ErrorReport) {
  return <ErrorScreen report={report} showDetails={import.meta.env.DEV} onReload={reloadPage} />;
}

function reloadPage(): void {
  window.location.reload();
}

/** Run seed from the platform CSPRNG (not for gameplay randomness, which uses Rng). */
function createSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

function gameErrorToReport(payload: GameErrorPayload): ErrorReport {
  const source: ErrorSource = payload.kind === 'asset_load' ? 'asset' : 'game';
  const details: string[] = [`kind: ${payload.kind}`];
  if (payload.sceneKey !== undefined) {
    details.push(`scene: ${payload.sceneKey}`);
  }
  if (payload.assetKey !== undefined) {
    details.push(`asset: ${payload.assetKey}`);
  }
  const report: ErrorReport = { source, message: payload.message, isFatal: payload.isFatal, details };
  return payload.stack === undefined ? report : { ...report, stack: payload.stack };
}
