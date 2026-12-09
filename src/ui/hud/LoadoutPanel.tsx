import { memo } from 'react';
import { useLatestGameEvent } from '@/bridge';
import { SLOT_COUNTS } from '@/shared/canon';
import type { ContentRegistry } from '@/shared/content';
import type { LoadoutSlot } from '@/shared/events';
import { LevelPips } from '../components/LevelPips';
import { useContent } from '../content/contentContext';
import { monogram, refName } from '../content/contentLabels';
import { formatText, uiText } from '../text/uiText';
import { evolutionReadyText } from './hudText';

const text = uiText.hud;

export interface LoadoutPanelProps {
  /** `HudSnapshot.manaWaitingMask`: bit i = ability i waits for mana. */
  readonly manaWaitingMask: number;
}

/**
 * Loadout (UI 9.4 K, bottom left) and relics (N, bottom right). Own
 * subscription to `loadoutUpdated`; re-renders only on loadout changes and
 * when the mana wait mask changes (hourglass, 9.5.1).
 */
export const LoadoutPanel = memo(function LoadoutPanel({ manaWaitingMask }: LoadoutPanelProps) {
  const loadout = useLatestGameEvent('loadoutUpdated');
  const registry = useContent();
  if (loadout === undefined) {
    return null;
  }
  const evolutionHint = evolutionReadyText(loadout);
  return (
    <>
      <div className="hud-zone hud-zone--bottom-left">
        <div className="hud-loadout" role="group" aria-label={text.loadoutLabel}>
          <SlotRow label={text.rowWeapons} slots={loadout.weapons} count={SLOT_COUNTS.weapon} registry={registry} />
          <SlotRow
            label={text.rowAbilities}
            slots={loadout.abilities}
            count={SLOT_COUNTS.ability}
            registry={registry}
            waitingMask={manaWaitingMask}
          />
          <SlotRow label={text.rowPassives} slots={loadout.passives} count={SLOT_COUNTS.passive} registry={registry} />
          {evolutionHint === null ? null : <p className="hud-hint">♛ {evolutionHint}</p>}
        </div>
      </div>
      <div className="hud-zone hud-zone--bottom-right">
        <div className="hud-loadout" role="group" aria-label={text.relicsLabel}>
          <SlotRow label="" slots={loadout.relics} count={SLOT_COUNTS.relic} registry={registry} />
        </div>
      </div>
    </>
  );
});

interface SlotRowProps {
  readonly label: string;
  readonly slots: readonly LoadoutSlot[];
  readonly count: number;
  readonly registry: ContentRegistry;
  readonly waitingMask?: number;
}

function SlotRow({ label, slots, count, registry, waitingMask = 0 }: SlotRowProps) {
  const total = Math.max(count, slots.length);
  return (
    <div className="slots">
      {label === '' ? null : (
        <span className="hud-label" aria-hidden="true">
          {label}
        </span>
      )}
      {Array.from({ length: total }, (_, index) => {
        const slot = slots[index];
        if (slot === undefined) {
          return (
            <span key={index} className="slot is-empty">
              <span className="visually-hidden">{text.slotEmpty}</span>
            </span>
          );
        }
        const name = refName(registry, slot.ref);
        const isWaiting = (waitingMask & (1 << index)) !== 0;
        return (
          <span key={slot.ref} className={slot.evolutionReady === true ? 'slot is-evolution' : 'slot'}>
            <span aria-hidden="true">{monogram(name)}</span>
            {slot.maxLevel > 1 ? <LevelPips level={slot.level} max={slot.maxLevel} /> : null}
            {slot.evolutionReady === true ? (
              <span className="slot__badge" aria-hidden="true">
                ♛
              </span>
            ) : null}
            {isWaiting ? (
              <span className="slot__badge slot__badge--wait" aria-hidden="true">
                ⧗
              </span>
            ) : null}
            <span className="visually-hidden">
              {formatText(text.slotLabel, { name, level: slot.level, max: slot.maxLevel })}
              {slot.evolutionReady === true ? `, ${text.slotEvolutionReady}` : ''}
              {isWaiting ? `, ${text.slotWaitingMana}` : ''}
            </span>
          </span>
        );
      })}
    </div>
  );
}
