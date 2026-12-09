import type { ContentRegistry } from '@/shared/content';
import type { LoadoutSnapshot } from '@/shared/events';
import { monogram, refName } from '../content/contentLabels';
import { evolutionReadyText } from '../hud/hudText';
import { formatText, uiText } from '../text/uiText';
import { SLOT_GROUP_COUNTS, type SlotGroup, type SlotTarget } from './offerModel';

const text = uiText.levelUp;

const GROUPS: readonly { readonly group: SlotGroup; readonly label: string }[] = [
  { group: 'weapons', label: text.slotWeapons },
  { group: 'abilities', label: text.slotAbilities },
  { group: 'passives', label: text.slotPassives },
  { group: 'relics', label: text.slotRelics },
];

export interface BuildBarProps {
  readonly loadout: LoadoutSnapshot | undefined;
  readonly registry: ContentRegistry;
  /** Slot the focused card affects (UI 10.3: highlighted, a new slot blinks once). */
  readonly target: SlotTarget | undefined;
}

/** Build bar at the bottom of the upgrade dialog (UI 10.3 "immer sichtbar"). */
export function BuildBar({ loadout, registry, target }: BuildBarProps) {
  if (loadout === undefined) {
    return null;
  }
  const evolutionHint = evolutionReadyText(loadout);
  return (
    <div className="build" aria-label={text.buildLabel} role="group">
      {GROUPS.map(({ group, label }) => {
        const slots = loadout[group];
        const total = Math.max(SLOT_GROUP_COUNTS[group], slots.length);
        return (
          <span key={group} className="slots">
            <span className="hud-label">{label}</span>
            {Array.from({ length: total }, (_, index) => {
              const slot = slots[index];
              const isTarget = target?.group === group && target.index === index;
              const classes = ['slot', slot === undefined ? 'is-empty' : '', isTarget ? 'is-target' : '', isTarget && target.isNew ? 'is-new' : '']
                .filter(Boolean)
                .join(' ');
              if (slot === undefined) {
                return (
                  <span key={index} className={classes}>
                    <span className="visually-hidden">{text.buildFree}</span>
                  </span>
                );
              }
              const name = refName(registry, slot.ref);
              return (
                <span key={slot.ref} className={classes} title={name}>
                  <span aria-hidden="true">{monogram(name)}</span>
                  <span className="visually-hidden">
                    {formatText(uiText.hud.slotLabel, { name, level: slot.level, max: slot.maxLevel })}
                  </span>
                </span>
              );
            })}
          </span>
        );
      })}
      {evolutionHint === null ? null : <span className="hud-hint">♛ {evolutionHint}</span>}
    </div>
  );
}
