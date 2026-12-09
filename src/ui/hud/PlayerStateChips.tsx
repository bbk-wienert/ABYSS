import { useLatestGameEvent } from '@/bridge';
import { PLAYER_STATE_KIND_BY_ID, type PlayerStateId, type PlayerStateKind } from '@/shared/canon';
import type { ContentRegistry } from '@/shared/content';
import type { PlayerStateEntry } from '@/shared/events';
import { useContent } from '../content/contentContext';
import { lookupContentText, textOrKey } from '../content/contentLabels';
import { formatInteger } from '../text/format';
import { formatText, uiText } from '../text/uiText';
import { TimerWipe } from './TimerWipe';
import { timerKey } from './useCountdown';

/** Where a chip appears (UI 9.5.5 "Anker"): at its source, so nobody has to search. */
export type PlayerStateAnchor = 'resource' | 'class' | 'status';

const ANCHOR_BY_STATE: Readonly<Record<PlayerStateId, PlayerStateAnchor>> = {
  attunement: 'resource',
  glory: 'class',
  lead_element: 'class',
  combat_stance: 'class',
  druid_form: 'class',
  // Pact widgets (9.5.3) come with M3; until then pact states sit in the status area.
  frenzy: 'status',
  hunger: 'status',
  shadow_veil: 'status',
  madness_episode: 'status',
  concealed: 'status',
  exposed: 'status',
};

/** States that harm the player use the jagged frame, also as `buff` (9.5.5). */
const NEGATIVE_STATES: ReadonlySet<PlayerStateId> = new Set<PlayerStateId>(['exposed', 'madness_episode']);

const text = uiText.hud;

export interface PlayerStateChipsProps {
  readonly anchor: PlayerStateAnchor;
}

/**
 * All player states (`player_state`) through one component (UI 9.5.5, `PlayerStateChip`):
 * `buff` round with a time wipe, `counter` diamond with a number, `mode` with
 * its active value. Each anchor subscribes to `playerStatesUpdated` itself.
 */
export function PlayerStateChips({ anchor }: PlayerStateChipsProps) {
  const snapshot = useLatestGameEvent('playerStatesUpdated');
  const registry = useContent();
  const entries = snapshot?.states.filter((entry) => ANCHOR_BY_STATE[entry.id] === anchor) ?? [];
  if (entries.length === 0) {
    return null;
  }
  return (
    <ul className="chips" aria-label={text.playerStatesLabel}>
      {entries.map((entry) => (
        <PlayerStateChip key={entry.id} entry={entry} registry={registry} />
      ))}
    </ul>
  );
}

function PlayerStateChip({ entry, registry }: { readonly entry: PlayerStateEntry; readonly registry: ContentRegistry }) {
  const definition = registry.find('player_state', entry.id);
  const kind: PlayerStateKind = definition?.kind ?? PLAYER_STATE_KIND_BY_ID[entry.id];
  const name = textOrKey(definition?.nameKey ?? `player_state.${entry.id}.name`);
  const maxStacks = definition?.kind === 'counter' ? definition.maxStacks : undefined;
  const classes = ['chip', `chip--${kind}`, NEGATIVE_STATES.has(entry.id) ? 'is-jagged' : ''].filter(Boolean).join(' ');

  let value: string | null = null;
  if (kind === 'counter' && entry.stacks !== undefined) {
    value =
      maxStacks === undefined
        ? formatText(text.stateStacks, { value: formatInteger(entry.stacks) })
        : formatText(text.stateStacksMax, { value: formatInteger(entry.stacks), max: formatInteger(maxStacks) });
  } else if (kind === 'mode' && entry.value !== undefined) {
    value = lookupContentText(`player_state.${entry.id}.values.${entry.value}`) ?? entry.value;
  }

  return (
    <li className={classes}>
      {kind === 'buff' && entry.remaining !== undefined && entry.duration !== undefined ? (
        <TimerWipe key={timerKey(entry)} timer={{ remaining: entry.remaining, duration: entry.duration }} />
      ) : null}
      <span className="chip__name">{name}</span>
      {value === null ? null : <span className="num">{value}</span>}
    </li>
  );
}
