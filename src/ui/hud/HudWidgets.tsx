import { memo } from 'react';
import { formatInteger, formatRunTime, toPercent, toRatio } from '../text/format';
import { formatText, uiText } from '../text/uiText';

/*
 * HUD widgets (UI_UX_GUIDELINES.md 9.4). Each widget receives already rounded
 * primitives and is memoised, so a snapshot that only changes the timer does not
 * re-render the health bar (9.8: "jedes HUD-Element nur seine Daten").
 * Bars animate via transform: scaleX (no layout properties at 10 Hz).
 */

const text = uiText.hud;

/** Below this share of max health the bar switches to the low state (Startwert 30 %). */
const LOW_HEALTH_RATIO = 0.3;

export interface HealthWidgetProps {
  readonly current: number;
  readonly max: number;
}

export const HealthWidget = memo(function HealthWidget({ current, max }: HealthWidgetProps) {
  const ratio = toRatio(current, max);
  const isLow = current > 0 && ratio < LOW_HEALTH_RATIO;
  return (
    <div className={isLow ? 'hud-health is-low' : 'hud-health'} data-low={isLow ? 'true' : 'false'}>
      <span className="hud-label">{text.health}</span>
      <div className="hud-bar hud-bar--health" aria-hidden="true">
        <div className="hud-bar__fill" style={{ transform: `scaleX(${ratio})` }} />
        <div className="hud-bar__ticks" />
      </div>
      <span className="hud-value">
        {formatText(text.healthValue, { current: formatInteger(current), max: formatInteger(max) })}
      </span>
      {isLow ? <span className="hud-health__warning">{text.healthLow}</span> : null}
    </div>
  );
});

export interface TimerWidgetProps {
  readonly seconds: number;
}

export const TimerWidget = memo(function TimerWidget({ seconds }: TimerWidgetProps) {
  return (
    <div className="hud-timer">
      <span className="visually-hidden">{text.time}</span>
      <span className="hud-timer__value">{formatRunTime(seconds)}</span>
    </div>
  );
});

export interface CounterWidgetProps {
  readonly label: string;
  readonly value: number;
}

/** Kills, lightshards (UI 9.4 F). */
export const CounterWidget = memo(function CounterWidget({ label, value }: CounterWidgetProps) {
  return (
    <div className="hud-counter">
      <span className="hud-label">{label}</span>
      <span className="hud-value">{formatInteger(value)}</span>
    </div>
  );
});

export interface XpWidgetProps {
  readonly level: number;
  readonly xp: number;
  readonly xpToNextLevel: number;
}

export const XpWidget = memo(function XpWidget({ level, xp, xpToNextLevel }: XpWidgetProps) {
  const ratio = toRatio(xp, xpToNextLevel);
  return (
    <div className="hud-xp">
      <span className="hud-xp__level">
        {formatText(text.levelValue, { level: formatInteger(level) })}
      </span>
      <div className="hud-bar hud-bar--xp" aria-hidden="true">
        <div className="hud-bar__fill" style={{ transform: `scaleX(${ratio})` }} />
      </div>
      <span className="hud-xp__percent">
        <span className="visually-hidden">{text.xp} </span>
        {formatText(text.xpValue, { percent: toPercent(ratio) })}
      </span>
    </div>
  );
});
