import type { ContentBundle } from '@/shared/content';
import { abilities } from './abilities';
import { attributes } from './attributes';
import { classes } from './classes';
import { enemies } from './enemies';
import { regions } from './regions';
import { weapons } from './weapons';

/** All content definitions. Validated at startup by validateContent. */
export const contentBundle = {
  attribute: attributes,
  class: classes,
  weapon: weapons,
  ability: abilities,
  enemy: enemies,
  region: regions,
} satisfies ContentBundle;

export { playerConstants, type PlayerConstants } from './player';
