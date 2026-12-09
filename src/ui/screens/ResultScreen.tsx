import { useId, useRef } from 'react';
import type { RunOutcome, RunSummary } from '@/shared/state';
import { Button } from '../components/Button';
import { KeyHint } from '../components/KeyHint';
import { useArrowNavigation, useInitialFocus } from '../components/keyboard';
import { useContent } from '../content/contentContext';
import { refName, textOrKey } from '../content/contentLabels';
import { formatInteger, formatRunTime, toPercent, toRatio } from '../text/format';
import { formatText, uiText } from '../text/uiText';

export interface ResultScreenProps {
  readonly summary: RunSummary;
  onRetry(): void;
  onMainMenu(): void;
}

const text = uiText.result;
/** UI 8.17: the six strongest sources. */
const DAMAGE_SOURCE_LIMIT = 6;

const TITLES: Readonly<Record<RunOutcome, string>> = {
  victory: text.titleVictory,
  defeat: text.titleDefeat,
  abandoned: text.titleAbandoned,
};

const OUTCOMES: Readonly<Record<RunOutcome, string>> = {
  victory: text.outcomeVictory,
  defeat: text.outcomeDefeat,
  abandoned: text.outcomeAbandoned,
};

/**
 * Result screen (`screen.result`, UI_UX_GUIDELINES.md 8.17, M2 version): header,
 * run values, damage by source and collected lightshards. Optional M2 fields of
 * `RunSummary` are hidden while the game does not send them. "Erneut aufbrechen"
 * has the focus (Enter), arrows move between the actions.
 */
export function ResultScreen({ summary, onRetry, onMainMenu }: ResultScreenProps) {
  const registry = useContent();
  const retryRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const handleNavigation = useArrowNavigation(true);
  useInitialFocus(retryRef);

  const { setup } = summary;
  const classDef = registry.find('class', setup.classId);
  const region = registry.find('region', setup.regionId);
  const headline = [
    classDef === undefined ? setup.classId : textOrKey(classDef.nameKey),
    region === undefined ? setup.regionId : textOrKey(region.nameKey),
    formatRunTime(summary.elapsedSeconds),
    formatText(text.levelValue, { level: formatInteger(summary.levelReached) }),
  ];
  if (summary.outcome === 'defeat' && summary.killedBy !== undefined) {
    headline.push(formatText(text.killedBy, { name: refName(registry, summary.killedBy) }));
  }

  const kills =
    summary.eliteKills === undefined
      ? formatInteger(summary.kills)
      : formatText(text.killsWithElites, {
          kills: formatInteger(summary.kills),
          elites: formatInteger(summary.eliteKills),
        });

  const stats: readonly (readonly [string, string | undefined])[] = [
    [text.kills, kills],
    [text.lightshards, optionalInteger(summary.lightshardsEarned)],
    [text.damageTaken, optionalInteger(summary.damageTaken)],
    [text.essence, optionalInteger(summary.essenceCollected)],
    [text.totalXp, optionalInteger(summary.totalXp)],
    [text.chests, optionalInteger(summary.chestsOpened)],
    [
      text.specialization,
      summary.specializationId === undefined
        ? undefined
        : refName(registry, `specialization:${summary.specializationId}`),
    ],
    [
      text.evolutions,
      summary.evolutions === undefined || summary.evolutions.length === 0
        ? undefined
        : summary.evolutions.map((ref) => refName(registry, ref)).join(', '),
    ],
  ];

  const sources = summary.damageBySource ?? [];
  const totalDamage = sources.reduce((sum, source) => sum + Math.max(0, source.damage), 0);
  const topSources = sources.slice(0, DAMAGE_SOURCE_LIMIT);

  return (
    <main className="screen" aria-labelledby={titleId}>
      <div className="page">
        <header className="result__head">
          <p className="muted">{OUTCOMES[summary.outcome]}</p>
          <h1 id={titleId} className="screen-header__title">
            {TITLES[summary.outcome]}
          </h1>
          <p>{headline.join(' · ')}</p>
        </header>

        <div className="result">
          <section className="panel" aria-label={text.runLabel}>
            <dl className="facts">
              {stats.map(([label, value]) =>
                value === undefined ? null : (
                  <div key={label} className="facts__row">
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ),
              )}
            </dl>
          </section>

          {topSources.length === 0 ? null : (
            <section className="panel" aria-labelledby={`${titleId}-damage`}>
              <h2 id={`${titleId}-damage`} className="title">
                {text.damageBySource}
              </h2>
              <ul className="damage">
                {topSources.map((source) => {
                  const ratio = toRatio(source.damage, totalDamage);
                  return (
                    <li key={source.ref} className="damage__row">
                      <span>{refName(registry, source.ref)}</span>
                      <span className="bar" aria-hidden="true">
                        <span className="bar__fill" style={{ transform: `scaleX(${String(ratio)})` }} />
                      </span>
                      <span className="num">{formatText(text.damageShare, { percent: toPercent(ratio) })}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <footer className="screen-footer">
          <p className="key-hints">{text.keyHints}</p>
          <nav aria-label={text.actionsLabel} className="row" onKeyDown={handleNavigation}>
            <Button
              ref={retryRef}
              data-nav-item=""
              variant="primary"
              trailing={<KeyHint label={uiText.common.keyEnter} />}
              onPress={onRetry}
            >
              {text.retry}
            </Button>
            <Button data-nav-item="" variant="secondary" onPress={onMainMenu}>
              {text.mainMenu}
            </Button>
          </nav>
        </footer>
      </div>
    </main>
  );
}

function optionalInteger(value: number | undefined): string | undefined {
  return value === undefined ? undefined : formatInteger(value);
}
