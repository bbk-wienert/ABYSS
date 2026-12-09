import type { LoadoutSnapshot, SoundCaption } from '@/shared/events';
import { formatText, lookupText, uiText } from '../text/uiText';

const text = uiText.hud;
/** |pan| from this value on shows a direction arrow. */
const PAN_THRESHOLD = 0.25;

/**
 * "Evolution bereit" (UI 8.13, 9.6): with several ready evolutions only one
 * comes per offer (PROGRESSION 2.5), so the text says "in einer der nächsten".
 */
export function evolutionReadyText(loadout: LoadoutSnapshot): string | null {
  const ready = [...loadout.weapons, ...loadout.abilities].filter((slot) => slot.evolutionReady === true).length;
  if (ready === 0) {
    return null;
  }
  return ready === 1 ? uiText.levelUp.evolutionReadyOne : uiText.levelUp.evolutionReadyMany;
}

/** Caption text with the direction from `pan` (−1 left … 1 right, AUDIO 9.2). */
export function captionText(caption: SoundCaption): string | undefined {
  const base = lookupText(caption.captionKey);
  if (base === undefined) {
    return undefined;
  }
  const pan = caption.pan ?? 0;
  if (pan <= -PAN_THRESHOLD) {
    return formatText(text.captionLeft, { text: base });
  }
  return pan >= PAN_THRESHOLD ? formatText(text.captionRight, { text: base }) : base;
}
