import type { ContentBundle } from '@/shared/content';
import { abilities } from './abilities';
import { attributes } from './attributes';
import { musicPieces, soundPatches } from './audio';
import { bosses } from './bosses';
import { classes } from './classes';
import { enemies } from './enemies';
import { magicPassives } from './magicPassives';
import { passives } from './passives';
import { playerStates } from './playerStates';
import { regions } from './regions';
import { relics } from './relics';
import { specializations } from './specializations';
import { statusEffects } from './statusEffects';
import { weapons } from './weapons';

/** All content definitions (every content kind). Validated at startup by validateContent. */
export const contentBundle = {
  attribute: attributes,
  class: classes,
  weapon: weapons,
  ability: abilities,
  enemy: enemies,
  region: regions,
  status_effect: statusEffects,
  player_state: playerStates,
  /** General passives (progression) and the 4 magic passives (MAGIC 13). */
  passive: [...passives, ...magicPassives],
  relic: relics,
  specialization: specializations,
  boss: bosses,
  sound: soundPatches,
  music: musicPieces,
} satisfies ContentBundle;

export { combatRules } from './combat';
export { enemyRules } from './enemies';
export { playerConstants, type PlayerConstants } from './player';
export { progressionRules } from './progression';
