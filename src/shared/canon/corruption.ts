/** CORRUPTION_SYSTEM.md 4.1 – corruption tiers 0–4. */
export const CORRUPTION_TIER_IDS = ['pure', 'tainted', 'defiled', 'lost', 'abyss_touched'] as const;
export type CorruptionTierId = (typeof CORRUPTION_TIER_IDS)[number];

/** CORRUPTION_SYSTEM.md 6 – corruption boons. */
export const CORRUPTION_BOON_IDS = [
  'bloodlust',
  'shadowheart',
  'madness',
  'soul_hunger',
  'hollow_crown',
  'restless_dead',
  'cinder_veins',
  'abyss_gaze',
  'black_covenant',
  'broken_oath',
] as const;
export type CorruptionBoonId = (typeof CORRUPTION_BOON_IDS)[number];

/** CORRUPTION_SYSTEM.md 9.3 – boss modifiers from corruption (tier 4). */
export const CORRUPTION_BOSS_MODIFIER_IDS = ['abyss_echo'] as const;
export type CorruptionBossModifierId = (typeof CORRUPTION_BOSS_MODIFIER_IDS)[number];

/** CORRUPTION_SYSTEM.md 6.3 – variants of the player state `madness_episode`. */
export const MADNESS_EPISODE_VARIANTS = ['mirror', 'leaden'] as const;
export type MadnessEpisodeVariant = (typeof MADNESS_EPISODE_VARIANTS)[number];
