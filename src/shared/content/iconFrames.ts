import type { ClassId } from '../canon/classes';

/*
 * Icon and portrait naming convention (playtest 2026-12-09, A5b; Standard-
 * entscheidung project-director): content data carries **no** `iconKey`. The
 * art data (`src/data/art`, art-director) delivers one frame per content id:
 *
 * - `icon_<contentId>` for weapons, abilities (spells, techniques, class
 *   abilities, ultimates), passives, relics and specializations. Their ids
 *   share one global id space (canon 8.1), so the name is unambiguous.
 * - `portrait_<classId>` for the class portraits of the character selection.
 *
 * A missing frame is not an error: the UI shows the neutral frame of the
 * object kind (UI 10.2) until the art data has the icon.
 */

export type IconFrameName = `icon_${string}`;
export type PortraitFrameName = `portrait_${ClassId}`;

export const ICON_FRAME_PREFIX = 'icon_';
export const PORTRAIT_FRAME_PREFIX = 'portrait_';

/** Frame name of the icon of a content object, e.g. `icon_ashen_longsword`. */
export function iconFrameName(contentId: string): IconFrameName {
  return `${ICON_FRAME_PREFIX}${contentId}`;
}

/** Frame name of a class portrait, e.g. `portrait_warrior`. */
export function portraitFrameName(classId: ClassId): PortraitFrameName {
  return `${PORTRAIT_FRAME_PREFIX}${classId}`;
}
