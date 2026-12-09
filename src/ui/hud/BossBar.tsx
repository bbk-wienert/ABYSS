import { useState } from 'react';
import { useGameEvent } from '@/bridge';
import type { BossBarSnapshot } from '@/shared/events';
import { textOrKey } from '../content/contentLabels';
import { formatRoman, toRatio } from '../text/format';
import { formatText, uiText } from '../text/uiText';

const text = uiText.hud;

/**
 * Boss bar (`hud.boss_bar`, UI 9.7): name and subtitle, health with phase
 * marks (reached marks break open), the current phase in Roman numerals and
 * the stagger bar with "Taumelt" while staggered. Shown between
 * `bossBarUpdated` and `bossBarHidden`; always mounted so no event is missed.
 */
export function BossBar() {
  const [bar, setBar] = useState<BossBarSnapshot | null>(null);
  useGameEvent('bossBarUpdated', (snapshot) => {
    setBar(snapshot);
  });
  useGameEvent('bossBarHidden', () => {
    setBar(null);
  });
  if (bar === null) {
    return null;
  }

  const ratio = toRatio(bar.health, bar.maxHealth);
  const marks = Array.from({ length: Math.max(0, bar.phaseCount - 1) }, (_, index) => 1 - (index + 1) / bar.phaseCount);
  const name = textOrKey(bar.nameKey);
  return (
    <section className="boss" aria-label={text.bossLabel}>
      <p className="boss__name">
        {name}
        {bar.subtitleKey === undefined ? null : <span className="muted"> · {textOrKey(bar.subtitleKey)}</span>}
      </p>
      <div className="hud-bar hud-bar--boss" aria-hidden="true">
        <div className="hud-bar__fill" style={{ transform: `scaleX(${String(ratio)})` }} />
        {marks.map((mark, index) => (
          <div
            key={mark}
            className={index < bar.phase ? 'hud-bar__mark is-broken' : 'hud-bar__mark'}
            style={{ left: `${String(mark * 100)}%` }}
          />
        ))}
      </div>
      <div className="boss__meta">
        <span className="hud-label">{text.bossStagger}</span>
        <div className={bar.isStaggered ? 'hud-bar hud-bar--stagger is-full' : 'hud-bar hud-bar--stagger'} aria-hidden="true">
          <div className="hud-bar__fill" style={{ transform: `scaleX(${String(bar.isStaggered ? 1 : toRatio(bar.stagger, 1))})` }} />
        </div>
        {bar.isStaggered ? <strong>{text.bossStaggered}</strong> : null}
        <span>{formatText(text.bossPhase, { phase: formatRoman(bar.phase + 1) })}</span>
      </div>
    </section>
  );
}
