import { useAudioVoiceStats, useLatestGameEvent } from '@/bridge';
import { formatInteger, formatOneDecimal } from '../text/format';
import { formatText, uiText } from '../text/uiText';
import { ActionCluster } from './ActionCluster';
import { BossBar } from './BossBar';
import { CaptionDisplay } from './CaptionDisplay';
import { CounterWidget, HealthWidget, TimerWidget, XpWidget } from './HudWidgets';
import { LoadoutPanel } from './LoadoutPanel';
import { PlayerStateChips } from './PlayerStateChips';

export interface HudProps {
  /** Debug (`?debug=1`) or `settings.display.showFps`: show the performance panel. */
  readonly showPerfStats: boolean;
  /** The run is paused: timer wipes and countdowns hold (TA 17.8). */
  readonly isPaused?: boolean;
  /** `audio.muted`: visible mute state (UI 12.3, Z5). */
  readonly isMuted?: boolean;
}

const text = uiText.hud;

/**
 * Run HUD (`hud.run`, UI_UX_GUIDELINES.md 9): health and player states (top
 * left), timer and boss bar (top centre), kills, lightshards and mute state
 * (top right), loadout (bottom left), path resource and action cluster (bottom
 * centre), relics (bottom right), level + XP bar (bottom edge), sound captions
 * in the lower band. The combat zone in the middle stays free.
 *
 * Three channels (TA 17.8, UI 9.8): this component subscribes to `hudUpdated`
 * (≤ 10 Hz) and hands rounded primitives to memoised widgets; the action
 * cluster, loadout, player states and boss bar subscribe to their own events,
 * so a health change never re-renders the slots. Timers run as CSS animations.
 */
export function Hud({ showPerfStats, isPaused = false, isMuted = false }: HudProps) {
  const snapshot = useLatestGameEvent('hudUpdated');

  return (
    <section className={isPaused ? 'hud is-paused' : 'hud'} aria-label={text.regionLabel}>
      {snapshot === undefined ? null : (
        <>
          <div className="hud-zone hud-zone--top-left">
            <HealthWidget
              current={roundHealth(snapshot.health)}
              max={Math.round(snapshot.maxHealth)}
            />
            <PlayerStateChips anchor="status" />
          </div>
          <div className="hud-zone hud-zone--bottom">
            <XpWidget
              level={Math.round(snapshot.level)}
              xp={Math.round(snapshot.xp)}
              xpToNextLevel={Math.round(snapshot.xpToNextLevel)}
            />
          </div>
          <ActionCluster
            pathResourceId={snapshot.pathResourceId}
            pathResource={roundDown(snapshot.pathResource)}
            pathResourceMax={roundDown(snapshot.pathResourceMax)}
            pathResourceDecaying={snapshot.pathResourceDecaying}
            resonanceLastHit={snapshot.resonanceLastHit}
            spark={roundDown(snapshot.spark)}
            sparkMax={roundDown(snapshot.sparkMax)}
            isPaused={isPaused}
          />
          <LoadoutPanel manaWaitingMask={snapshot.manaWaitingMask ?? 0} />
        </>
      )}
      <div className="hud-zone hud-zone--top-center">
        {snapshot === undefined ? null : <TimerWidget seconds={Math.floor(snapshot.elapsedSeconds)} />}
        <BossBar />
      </div>
      <div className="hud-zone hud-zone--top-right">
        {snapshot === undefined ? null : (
          <>
            <CounterWidget label={text.kills} value={Math.round(snapshot.kills)} />
            {snapshot.lightshards === undefined ? null : (
              <CounterWidget label={text.lightshards} value={Math.floor(snapshot.lightshards)} />
            )}
          </>
        )}
        {isMuted ? <span className="hud-counter hud-label">{text.muted}</span> : null}
      </div>
      <CaptionDisplay />
      {showPerfStats ? <PerfStatsPanel /> : null}
    </section>
  );
}

function roundDown(value: number | undefined): number | undefined {
  return value === undefined ? undefined : Math.floor(value);
}

/** A living player never shows "0" health: round up, but keep exactly 0 at death. */
function roundHealth(health: number): number {
  return health <= 0 ? 0 : Math.ceil(health);
}

function PerfStatsPanel() {
  const stats = useLatestGameEvent('perfStatsUpdated');
  if (stats === undefined) {
    return null;
  }
  return (
    <dl className="hud-perf" aria-label={text.perfLabel}>
      <PerfEntry label={text.perfFps} value={formatInteger(stats.fps)} />
      <PerfEntry
        label={text.perfFrameTime}
        value={formatText(text.perfFrameTimeValue, { value: formatOneDecimal(stats.frameTimeMs) })}
      />
      {stats.maxFrameTimeMs === undefined ? null : (
        <PerfEntry
          label={text.perfMaxFrameTime}
          value={formatText(text.perfFrameTimeValue, {
            value: formatOneDecimal(stats.maxFrameTimeMs),
          })}
        />
      )}
      <PerfEntry label={text.perfEnemies} value={formatInteger(stats.activeEnemies)} />
      <PerfEntry label={text.perfProjectiles} value={formatInteger(stats.activeProjectiles)} />
      <PerfEntry label={text.perfParticles} value={formatInteger(stats.activeParticles)} />
      <AudioVoiceEntries />
    </dl>
  );
}

/**
 * Audio voices per pool (TA 13.2). Own subscription, so the ≤ 2 Hz voice polling
 * never re-renders the rest of the panel. `null` (no debug, no audio host, no
 * sample yet) shows nothing.
 */
function AudioVoiceEntries() {
  const voices = useAudioVoiceStats();
  if (voices === null) {
    return null;
  }
  return (
    <>
      <PerfEntry
        label={text.perfVoices}
        value={formatText(text.perfVoicesValue, {
          sfx: formatInteger(voices.sfx),
          music: formatInteger(voices.music),
          ambience: formatInteger(voices.ambience),
          ui: formatInteger(voices.ui),
        })}
      />
      <PerfEntry label={text.perfVoicesDropped} value={formatInteger(voices.dropped)} />
    </>
  );
}

function PerfEntry({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="hud-perf__entry">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
