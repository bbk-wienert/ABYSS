import { useEffect, useId, useRef, useState } from 'react';
import { progressionRules } from '@/data';
import { SLOT_COUNTS } from '@/shared/canon';
import type { LevelUpChoice, LevelUpOffer, LoadoutSnapshot } from '@/shared/events';
import { Button } from '../components/Button';
import { HoldButton } from '../components/HoldButton';
import { digitOf, useFocusTrap, useInputLock, useWindowKeyDown } from '../components/keyboard';
import { useContent } from '../content/contentContext';
import { refName } from '../content/contentLabels';
import { formatInteger } from '../text/format';
import { formatText, uiText } from '../text/uiText';
import { BuildBar } from './BuildBar';
import { ChoiceCard } from './ChoiceCard';
import { buildCardModel, relicsFull, type CardModel } from './offerModel';

export interface LevelUpDialogProps {
  readonly offer: LevelUpOffer;
  readonly loadout: LoadoutSnapshot | undefined;
  /** Input lock after opening (UI 6.3: 0,4 s, 0,25 s for the next offer of a chain). */
  readonly lockMs: number;
  /** `false` while the pause menu lies over the dialog: no keys are handled. */
  readonly isInteractive: boolean;
  onChoose(choice: LevelUpChoice): void;
  /** Esc: open the pause menu over the dialog (UI 6.5). */
  onPause(): void;
}

const text = uiText.levelUp;

type Mode = { readonly type: 'cards' } | { readonly type: 'replace'; readonly optionIndex: number };

/** ←/→ and A/D move along a row of choices. */
function rowStep(code: string): number {
  if (code === 'ArrowRight' || code === 'KeyD') {
    return 1;
  }
  return code === 'ArrowLeft' || code === 'KeyA' ? -1 : 0;
}

function titleOf(offer: LevelUpOffer): string {
  switch (offer.source) {
    case 'level_up':
      return formatText(text.titleLevel, { level: formatInteger(offer.level) });
    case 'chest_elite':
      return text.titleChestElite;
    case 'chest_relic':
      return text.titleChestRelic;
  }
}

/**
 * Upgrade choice for level-ups and chests (`dialog.upgrade_choice`,
 * UI_UX_GUIDELINES.md 10): 2–4 cards, build bar, mandatory (Esc opens the
 * pause, never closes). Keys: 1–n direct pick, ←/→ focus, Enter picks the
 * focused card. A relic with full relic slots asks which relic to replace
 * (`replaceRelicIndex`); declining is held (+lightshards, PROGRESSION 2.8).
 * The input lock and key repeats keep a held combat key from picking (6.3).
 * Reroll, banish and skip appear with the spark tree (M3).
 */
export function LevelUpDialog({ offer, loadout, lockMs, isInteractive, onChoose, onPause }: LevelUpDialogProps) {
  const registry = useContent();
  const isLocked = useInputLock(lockMs);
  const [mode, setMode] = useState<Mode>({ type: 'cards' });
  const [focusIndex, setFocusIndex] = useState(0);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const relicRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const titleId = useId();
  const handleFocusTrap = useFocusTrap();

  const models: readonly CardModel[] = offer.options.map((option) => buildCardModel(registry, offer, option, loadout));
  const relics = offer.relics ?? [];
  const onlyFallbacks = offer.options.every((option) => option.kind === 'fallback');
  const isFull = relicsFull(offer);

  // Focus follows the mode: the first card, or the first relic to replace.
  useEffect(() => {
    if (!isInteractive) {
      return;
    }
    if (mode.type === 'replace') {
      relicRefs.current[0]?.focus({ preventScroll: true });
    } else {
      cardRefs.current[0]?.focus({ preventScroll: true });
    }
  }, [mode, isInteractive]);

  const choose = (optionIndex: number): void => {
    const model = models[optionIndex];
    if (model === undefined || isLocked) {
      return;
    }
    if (model.needsReplace) {
      setMode({ type: 'replace', optionIndex });
      return;
    }
    onChoose({ action: 'pick', optionIndex });
  };

  const replace = (relicIndex: number): void => {
    if (mode.type !== 'replace' || relicIndex >= relics.length || isLocked) {
      return;
    }
    onChoose({ action: 'pick', optionIndex: mode.optionIndex, replaceRelicIndex: relicIndex });
  };

  useWindowKeyDown((event) => {
    if (!isInteractive || event.repeat || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (mode.type === 'replace') {
        setMode({ type: 'cards' });
      } else {
        onPause();
      }
      return;
    }
    const step = rowStep(event.code);
    if (step !== 0) {
      event.preventDefault();
      const refs = mode.type === 'replace' ? relicRefs.current : cardRefs.current;
      const count = mode.type === 'replace' ? relics.length : models.length;
      const active = refs.findIndex((element) => element === document.activeElement);
      refs[(Math.max(0, active) + step + count) % count]?.focus();
      return;
    }
    const digit = digitOf(event);
    if (digit === null) {
      return;
    }
    event.preventDefault();
    if (mode.type === 'replace') {
      replace(digit - 1);
    } else {
      choose(digit - 1);
    }
  });

  const pending =
    offer.pendingCount <= 0
      ? null
      : formatText(offer.pendingCount === 1 ? text.pending : text.pendingPlural, { count: offer.pendingCount });
  const focusedModel = mode.type === 'replace' ? models[mode.optionIndex] : models[focusIndex];

  return (
    <div className="overlay overlay--dialog">
      <div
        className={isLocked ? 'dialog is-locked' : 'dialog'}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleFocusTrap}
      >
        <header className="dialog__head">
          <h2 id={titleId} className="screen-header__title">
            {titleOf(offer)}
          </h2>
          {pending === null ? null : <p className="muted">{pending}</p>}
          <p>{onlyFallbacks ? text.subtitleFallbackOnly : text.subtitle}</p>
          {isFull ? <p className="muted">{formatText(text.relicsFull, { count: relics.length, max: SLOT_COUNTS.relic })}</p> : null}
        </header>

        {mode.type === 'replace' ? (
          <div className="dialog__body" role="group" aria-label={text.replaceTitle}>
            <h3 className="title">{text.replaceTitle}</h3>
            <div className="row">
              {relics.map((ref, index) => (
                <Button
                  key={ref}
                  ref={(element) => {
                    relicRefs.current[index] = element;
                  }}
                  variant="secondary"
                  aria-keyshortcuts={String(index + 1)}
                  trailing={<kbd className="key-hint">{index + 1}</kbd>}
                  onPress={() => replace(index)}
                >
                  {formatText(text.replaceRelic, { name: refName(registry, ref) })}
                </Button>
              ))}
              <Button variant="secondary" onPress={() => setMode({ type: 'cards' })}>
                {text.replaceCancel}
              </Button>
            </div>
            <p className="key-hints">{formatText(text.replaceHint, { count: relics.length })}</p>
          </div>
        ) : (
          <div className="dialog__body">
            <div className="cards" role="group" aria-label={text.optionsLabel}>
              {models.map((model, index) => (
                <ChoiceCard
                  key={`${String(index)}-${model.name}`}
                  ref={(element) => {
                    cardRefs.current[index] = element;
                  }}
                  model={model}
                  number={index + 1}
                  isLocked={isLocked}
                  onChoose={() => choose(index)}
                  onFocus={() => setFocusIndex(index)}
                />
              ))}
            </div>
            {isFull ? (
              <HoldButton isDisabled={isLocked} onConfirm={() => onChoose({ action: 'skip' })}>
                {formatText(text.decline, {
                  amount: formatInteger(progressionRules.fallbacks.relicDeclineLightshards),
                })}
              </HoldButton>
            ) : null}
            <p className="key-hints">{formatText(text.keyHints, { count: models.length })}</p>
          </div>
        )}

        <BuildBar loadout={loadout} registry={registry} target={focusedModel?.target} />
      </div>
    </div>
  );
}
