import type { ContentBundle } from '@/shared/content';
import { abilities } from './abilities';
import { attributes } from './attributes';
import { musicPieces, soundPatches } from './audio';
import { bosses } from './bosses';
import { classes } from './classes';
import { enemies } from './enemies';
import { passives } from './passives';
import { regions } from './regions';
import { relics } from './relics';
import { specializations } from './specializations';
import { statusEffects } from './statusEffects';
import { weapons } from './weapons';

/**
 * All content definitions. Validated at startup by validateContent.
 * `player_state` has no data file yet (owner to be assigned, see TA 17.6).
 */
export const contentBundle = {
  attribute: attributes,
  class: classes,
  weapon: weapons,
  ability: abilities,
  enemy: enemies,
  region: regions,
  status_effect: statusEffects,
  passive: passives,
  relic: relics,
  specialization: specializations,
  boss: bosses,
  sound: soundPatches,
  music: musicPieces,
} satisfies ContentBundle;

export { playerConstants, type PlayerConstants } from './player';
export { progressionRules } from './progression';
