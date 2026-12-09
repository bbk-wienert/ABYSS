import type { Ref } from 'react';
import { LevelPips } from '../components/LevelPips';
import { RARITY_NOTCHES, monogram, textOrKey } from '../content/contentLabels';
import { formatText, uiText } from '../text/uiText';
import type { CardModel } from './offerModel';

export interface ChoiceCardProps {
  readonly model: CardModel;
  /** 1-based direct key (UI 10.2 "[1]"). */
  readonly number: number;
  /** Visual "locked" state while the dialog input lock runs (UI 6.3). */
  readonly isLocked: boolean;
  onChoose(): void;
  onFocus(): void;
  readonly ref?: Ref<HTMLButtonElement>;
}

/**
 * Card of the upgrade choice (`ChoiceCard`, UI_UX_GUIDELINES.md 10.2): direct
 * key, object kind, NEU/Garantiert, stage pips old → new, rarity with notches
 * only for passives and relics (weapons and abilities have a neutral frame,
 * DECISIONS Q14), rule text, evolution recipe and slot consequence.
 */
export function ChoiceCard({ model, number, isLocked, onChoose, onFocus, ref }: ChoiceCardProps) {
  const classes = ['card', `card--${model.kind}`, model.rarity === 'corrupted' ? 'is-jagged' : '', isLocked ? 'is-locked' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <button
      ref={ref}
      type="button"
      className={classes}
      aria-keyshortcuts={String(number)}
      onClick={() => {
        if (!isLocked) {
          onChoose();
        }
      }}
      onFocus={onFocus}
      onMouseEnter={(event) => event.currentTarget.focus({ preventScroll: true })}
    >
      <span className="card__head">
        <kbd className="key-hint" aria-hidden="true">
          {number}
        </kbd>
        <span className="card__kind">{model.kindLabel}</span>
        {model.badge === undefined ? null : <span className="badge">{model.badge}</span>}
      </span>
      <span className="card__title">
        <span className="glyph" aria-hidden="true">
          {model.kind === 'evolution' ? '♛' : monogram(model.name)}
        </span>
        <span className="title">{model.name}</span>
      </span>
      {model.rarity === undefined ? null : (
        <span className="card__rarity">
          <span className="notches" aria-hidden="true">
            {'◆'.repeat(RARITY_NOTCHES[model.rarity])}
          </span>
          {textOrKey(`rarity.${model.rarity}.name`)}
        </span>
      )}
      {model.levels === undefined ? null : (
        <span className="card__levels">
          <LevelPips level={model.levels.to} max={model.levels.max} from={model.levels.from} />
          <span className="visually-hidden">
            {formatText(uiText.levelUp.levelChange, { from: model.levels.from, to: model.levels.to })}
          </span>
        </span>
      )}
      {model.recipe === undefined ? null : <span className="card__recipe">{model.recipe}</span>}
      <span className="card__text">{model.description}</span>
      {model.slotLine === undefined ? null : <span className="card__slot muted">{model.slotLine}</span>}
    </button>
  );
}
