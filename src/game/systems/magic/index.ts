/*
 * Magic system (package H1): pure logic without Phaser. Entry point for the
 * scene: `MagicSystem` (mana, ability slots, class ability, ultimate,
 * reactions, magic passives) on top of the combat system's `castEffect`.
 */
export * from './abilitySlot';
export * from './castTargeting';
export * from './chaos';
export * from './chaosVariants';
export * from './elementalReactions';
export * from './magicPassiveState';
export * from './magicSystem';
export * from './magicTypes';
export * from './manaPool';
export * from './orbitDriver';
export * from './pendingCasts';
export * from './shadowState';
