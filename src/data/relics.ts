import type { PathId } from '@/shared/canon';
import { effectId, relicId, type EffectDefOf, type RelicDef } from '@/shared/content';

/*
 * Relics (owner: roguelite-progression-specialist).
 * PROGRESSION_SYSTEM.md 4.2/4.3 – the 10 MVP relics (12): no. 1–6, 9, 14
 * (`vigil_lamp`, in the start pool for the MVP), 17, 18.
 *
 * Plain attribute bonuses are `modifiers`; effects that the shared blocks can
 * express are `effects`; periodic rules, kill counters and conditions are
 * `triggers` (`RelicTriggerDef`). Executing relic effects is up to the
 * combat/gameplay systems.
 */

const ALL_PATHS: readonly PathId[] = ['steel', 'arcane', 'union'];
const NO_ARCANE: readonly PathId[] = ['steel', 'union'];

/** `pilgrim_soles`: after every dash +0.15 `move_speed` for 1.5 s. */
const pilgrimSolesDash: EffectDefOf<'dash_effect'> = {
  kind: 'dash_effect',
  effectId: effectId('pilgrim_soles_dash'),
  tags: ['dash_effect', 'movement'],
  synergyTags: [],
  hitClass: 'none',
  statuses: [],
  targeting: 'self',
  scaling: [],
  children: [],
  at: 'end',
  block: {
    kind: 'buff',
    effectId: effectId('pilgrim_soles_haste'),
    tags: ['buff', 'movement'],
    synergyTags: [],
    hitClass: 'none',
    statuses: [],
    targeting: 'self',
    scaling: [],
    children: [],
    target: 'self',
    modifiers: [{ attribute: 'move_speed', mode: 'add', value: 0.15 }],
    duration: 1.5,
    stackRule: 'refresh',
  },
};

/** `ember_heart`: light wave 60 (+ 8 × level, see `triggers`) radiant, radius 180 u. */
const emberHeartWave: EffectDefOf<'aoe'> = {
  kind: 'aoe',
  effectId: effectId('ember_heart_wave'),
  tags: ['aoe', 'radiant'],
  synergyTags: [],
  hitClass: 'none',
  damage: { base: 60, components: [{ type: 'radiant', share: 1 }] },
  statuses: [],
  targeting: 'around',
  scaling: ['damage', 'area'],
  children: [],
  shape: 'circle',
  radius: 180,
};

type RelicParts = Pick<RelicDef, 'effects'> &
  Partial<Pick<RelicDef, 'modifiers' | 'synergyTags' | 'paths' | 'triggers'>> & {
    /** Reliquary purchase or first boss victory (M3): not startable, not in the start pool. */
    readonly metaUnlock?: boolean;
  };

function relic(id: string, rarity: RelicDef['rarity'], tags: RelicDef['tags'], parts: RelicParts): RelicDef {
  const inStartPool = parts.metaUnlock !== true;
  return {
    id: relicId(id),
    nameKey: `relic.${id}.name`,
    descriptionKey: `relic.${id}.description`,
    rarity,
    effects: parts.effects,
    ...(parts.modifiers === undefined ? {} : { modifiers: parts.modifiers }),
    tags,
    synergyTags: parts.synergyTags ?? [],
    unique: true,
    paths: parts.paths ?? ALL_PATHS,
    startable: inStartPool,
    sources: ['chest_relic'],
    inStartPool,
    ...(parts.triggers === undefined ? {} : { triggers: parts.triggers }),
  };
}

export const relics: readonly RelicDef[] = [
  relic('ashen_locket', 'common', ['relic', 'heal', 'defense'], {
    effects: [],
    modifiers: [{ attribute: 'max_health', mode: 'add', value: 15 }],
    triggers: [{ kind: 'heal_vial_bonus', maxHealthShare: 0.1 }],
  }),
  relic('pilgrim_soles', 'common', ['relic', 'movement', 'on_dash'], {
    effects: [pilgrimSolesDash],
    modifiers: [{ attribute: 'move_speed', mode: 'add', value: 0.05 }],
  }),
  relic('veyrwald_whetstone', 'common', ['relic', 'physical'], {
    effects: [],
    paths: NO_ARCANE,
    triggers: [{ kind: 'damage_type_bonus', damageType: 'physical', value: 0.12 }],
  }),
  relic('cracked_hourglass', 'common', ['relic', 'timed'], {
    effects: [],
    modifiers: [
      { attribute: 'duration', mode: 'add', value: 0.1 },
      { attribute: 'cooldown_reduction', mode: 'add', value: 0.04 },
    ],
  }),
  relic('lantern_wick', 'common', ['relic', 'pickup'], {
    effects: [],
    modifiers: [{ attribute: 'pickup_radius', mode: 'add', value: 0.4 }],
    triggers: [{ kind: 'periodic_pickup', pickup: 'spark_lure', intervalSeconds: 90, distance: 300 }],
  }),
  relic('tallow_candle', 'common', ['relic'], {
    effects: [],
    modifiers: [{ attribute: 'spark_gain', mode: 'add', value: 0.1 }],
    synergyTags: ['ultimate'],
    triggers: [{ kind: 'start_resource', resource: 'spark', amount: 30 }],
  }),
  relic('hunters_tally', 'rare', ['relic', 'on_kill'], {
    effects: [],
    triggers: [{ kind: 'kill_milestone_damage', killsPerStep: 150, damagePerStep: 0.01, maxDamage: 0.15 }],
  }),
  // In the start pool for the MVP (PROGRESSION 12).
  relic('vigil_lamp', 'rare', ['relic', 'heal', 'defense'], {
    effects: [],
    triggers: [{ kind: 'regen_without_hit', delaySeconds: 4, maxHealthSharePerSecond: 0.015 }],
  }),
  // Reliquary, 400 LS (M3).
  relic('ember_heart', 'epic', ['relic', 'radiant', 'timed', 'on_hit', 'aoe'], {
    effects: [emberHeartWave],
    triggers: [
      { kind: 'periodic_hit_discharge', intervalSeconds: 8, effectId: emberHeartWave.effectId, damagePerLevel: 8 },
    ],
    metaUnlock: true,
  }),
  // First victory over `bone_king` (M3).
  relic('bone_king_signet', 'epic', ['relic', 'projectile'], {
    effects: [],
    metaUnlock: true,
    modifiers: [
      { attribute: 'amount', mode: 'add', value: 1 },
      { attribute: 'damage', mode: 'add', value: -0.08 },
    ],
  }),
];
