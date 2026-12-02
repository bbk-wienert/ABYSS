/**
 * Canon 8.2 – the three paths. IDs are binding (docs/GAME_DESIGN.md, section 8).
 */
export const PATH_IDS = ['steel', 'arcane', 'union'] as const;
export type PathId = (typeof PATH_IDS)[number];
