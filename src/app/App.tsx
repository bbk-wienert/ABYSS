import { lazy, Suspense, useCallback, useEffect, useReducer } from 'react';
import { useGameCommands, useGameEvent } from '@/bridge';
import { readDebugOptions } from '@/bridge/debugOptions';
import { GameContainer } from '@/bridge/GameContainer';
import type { ClassId, RegionId } from '@/shared/canon';
import type { ContentRegistry } from '@/shared/content';
import type { ErrorReport, ErrorSource } from '@/shared/errors';
import type { GameErrorPayload } from '@/shared/events';
import type { Settings } from '@/shared/state';
import type { Result } from '@/shared/utils';
import { ContentContext } from '@/ui/content/contentContext';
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

// M2: only region 1, the region selection is skipped (UI O2).
const M2_REGION_ID: RegionId = 'lost_forest';

// Screens after the main menu load on demand (entry budget, TA 13.2). They are
// preloaded once the game is ready, so the HUD is mounted before the first
// `actionsUpdated` / `loadoutUpdated` of a run (those are sent only on change).
const loadCharacterSelect = () => import('@/ui/screens/CharacterSelectScreen');
const loadResult = () => import('@/ui/screens/ResultScreen');
const loadHud = () => import('@/ui/hud/Hud');
const loadRunOverlays = () => import('@/ui/overlays/RunOverlays');

const CharacterSelectScreen = lazy(() =>
  loadCharacterSelect().then((module) => ({ default: module.CharacterSelectScreen })),
);
const ResultScreen = lazy(() => loadResult().then((module) => ({ default: module.ResultScreen })));
const Hud = lazy(() => loadHud().then((module) => ({ default: module.Hud })));
const RunOverlays = lazy(() => loadRunOverlays().then((module) => ({ default: module.RunOverlays })));

function preloadRunScreens(): void {
  // A failed preload is retried by the lazy component, which reports to the ErrorBoundary.
  Promise.all([loadCharacterSelect(), loadResult(), loadHud(), loadRunOverlays()]).catch(() => undefined);
}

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
  useEffect(() => {
    if (state.isGameReady) {
      preloadRunScreens();
    }
  }, [state.isGameReady]);

  useGameEvent('loadProgress', ({ progress }) => {
    dispatch({ type: 'loadProgressed', progress });
  });
  useGameEvent('gameReady', () => {
    dispatch({ type: 'gameReady' });
  });
  useGameEvent('gamePaused', ({ reason }) => {
    dispatch({ type: 'gamePaused', reason });
  });
  useGameEvent('gameResumed', () => {
    dispatch({ type: 'gameResumed' });
  });
  useGameEvent('runEnded', (summary) => {
    dispatch({ type: 'runEnded', summary });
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

  const handleSettingsChange = (next: Settings): void => {
    dispatch({ type: 'settingsChanged', settings: next });
    commands.emit('settingsChanged', next);
  };

  // TA 17.3: the game detects the mute key in a run; the app owns `audio.muted`.
  useGameEvent('muteToggleRequested', () => {
    const { settings } = state;
    handleSettingsChange({ ...settings, audio: { ...settings.audio, muted: !settings.audio.muted } });
  });

  if (state.screen === 'error' || !content.ok) {
    const report = state.error ?? (content.ok ? null : content.error);
    return report === null ? null : renderErrorScreen(report);
  }

  const startRun = (classId: ClassId): void => {
    if (!state.isGameReady) {
      return;
    }
    commands.emit('startRun', { classId, regionId: M2_REGION_ID, seed: createSeed() });
    dispatch({ type: 'runStartRequested', classId });
  };
  const lastClass = state.lastClassId === null ? undefined : content.value.find('class', state.lastClassId);

  const showPerfStats = readDebugOptions().isEnabled || state.settings.display.showFps;

  return (
    <div className="app-stage">
      <GameContainer content={content.value} settings={state.settings} onError={reportFatal} />
      <div className="ui-layer">
        <ContentContext value={content.value}>
          <Suspense fallback={null}>
            {state.screen === 'mainMenu' && (
              <MainMenuScreen
                isGameReady={state.isGameReady}
                loadProgress={state.loadProgress}
                onStartRun={() => {
                  dispatch({ type: 'characterSelectOpened' });
                }}
                {...(lastClass === undefined
                  ? {}
                  : {
                      quickRestartClassKey: lastClass.nameKey,
                      onQuickRestart: () => {
                        startRun(lastClass.id);
                      },
                    })}
                onOpenSettings={() => {
                  dispatch({ type: 'settingsOpened' });
                }}
              />
            )}
            {state.screen === 'characterSelect' && (
              <CharacterSelectScreen
                {...(state.lastClassId === null ? {} : { initialClassId: state.lastClassId })}
                onStart={startRun}
                onBack={() => {
                  dispatch({ type: 'characterSelectClosed' });
                }}
              />
            )}
            {state.screen === 'result' && state.lastSummary !== null && (
              <ResultScreen
                summary={state.lastSummary}
                onRetry={() => {
                  if (state.lastSummary !== null) {
                    startRun(state.lastSummary.setup.classId);
                  }
                }}
                onMainMenu={() => {
                  dispatch({ type: 'resultClosed' });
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
            {state.screen === 'game' && (
              <Hud showPerfStats={showPerfStats} isPaused={state.isPaused} isMuted={state.settings.audio.muted} />
            )}
            {state.screen === 'game' && <RunOverlays pauseReason={state.pauseReason} />}
          </Suspense>
        </ContentContext>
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
