import { useLatestGameEvent } from '@/bridge';
import { formatInteger, formatOneDecimal } from '../text/format';
import { formatText, uiText } from '../text/uiText';
import { HealthWidget, KillsWidget, TimerWidget, XpWidget } from './HudWidgets';

export interface HudProps {
  /** Debug (`?debug=1`) or `settings.display.showFps`: show the performance panel. */
  readonly showPerfStats: boolean;
}

const text = uiText.hud;

/**
 * Run HUD (`hud.run`, UI_UX_GUIDELINES.md 9), minimal M1 version for the
 * placeholder world: health (top left), timer (top centre), kills and optional
 * perf stats (top right), level + XP bar (bottom edge). The combat zone in the
 * middle stays free.
 *
 * Data only via the bridge hook `useLatestGameEvent('hudUpdated')`, which Phaser
 * emits at most 10 Hz and only on change (TECHNICAL_ARCHITECTURE.md 9.2). Values are
 * rounded here, and every widget is memoised on primitives, so unchanged widgets
 * do not re-render. Perf stats live in their own component with their own
 * subscription, so 2 Hz perf updates never re-render the HUD widgets.
 */
export function Hud({ showPerfStats }: HudProps) {
  const snapshot = useLatestGameEvent('hudUpdated');

  return (
    <section className="hud" aria-label={text.regionLabel}>
      {snapshot === undefined ? null : (
        <>
          <div className="hud-zone hud-zone--top-left">
            <HealthWidget
              current={roundHealth(snapshot.health)}
              max={Math.round(snapshot.maxHealth)}
            />
          </div>
          <div className="hud-zone hud-zone--top-center">
            <TimerWidget seconds={Math.floor(snapshot.elapsedSeconds)} />
          </div>
          <div className="hud-zone hud-zone--top-right">
            <KillsWidget kills={Math.round(snapshot.kills)} />
          </div>
          <div className="hud-zone hud-zone--bottom">
            <XpWidget
              level={Math.round(snapshot.level)}
              xp={Math.round(snapshot.xp)}
              xpToNextLevel={Math.round(snapshot.xpToNextLevel)}
            />
          </div>
        </>
      )}
      {showPerfStats ? <PerfStatsPanel /> : null}
    </section>
  );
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
      <PerfEntry label={text.perfEnemies} value={formatInteger(stats.activeEnemies)} />
      <PerfEntry label={text.perfProjectiles} value={formatInteger(stats.activeProjectiles)} />
      <PerfEntry label={text.perfParticles} value={formatInteger(stats.activeParticles)} />
    </dl>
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
