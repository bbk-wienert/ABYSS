import type { SoundRef } from './ids';

/*
 * Rules of the enemy runtime (ENEMY_BOSS_DESIGN.md 1.3–9.5, AUDIO 6.12; A5b).
 * Template: `EnemyRules` of G1 (`enemyRules` in src/data/enemies.ts, owner
 * enemy-boss-designer), whose shape this type mirrors. Distances in u, speeds
 * in u/s, times in game seconds, shares 0–1.
 */

/** ENEMY 2.4 – share of max health one hit may take, per attack kind. */
export interface EnemyFairnessCapsDef {
  /** Contact, projectiles without ground marker, zone ticks. */
  readonly contact: number;
  readonly minor: number;
  readonly major: number;
  readonly critical: number;
}

export interface EnemyRuntimeRulesDef {
  /** ENEMY 8.9 – budgets. */
  readonly limits: {
    readonly total: number;
    readonly normal: number;
    readonly telegraphMarkers: number;
    readonly enemyProjectiles: number;
    /** No new projectile attack starts above this many enemy projectiles. */
    readonly enemyProjectilesSoft: number;
    /** ENEMY 1.4.8 – chargers telegraphing at once. */
    readonly chargersTelegraphing: number;
    /** ENEMY 1.4.8 – share of ranged enemies among the active ones. */
    readonly rangedShare: number;
  };
  /** ENEMY 2.1–2.4 */
  readonly scaling: {
    /** Factor at full minutes 0 … n; linear in between. */
    readonly healthCurve: readonly number[];
    readonly healthSlopeAfterCurve: number;
    /** `swarm` until the end of this list (minutes), then `healthCurve`. */
    readonly swarmHealthCurve: readonly number[];
    readonly referenceHealth: { readonly base: number; readonly perMinute: number; readonly perRegion: number };
    readonly fairnessCaps: EnemyFairnessCapsDef;
  };
  readonly timing: {
    /** ENEMY 1.4.5 – no contact damage after spawning. */
    readonly spawnProtection: number;
    readonly spawnAppear: number;
    /** Marker fade after a cancelled telegraph (ENEMY 1.3.5). */
    readonly markerFade: number;
    /** ENEMY 9.2 – cooldown of a cancelled attack × this. */
    readonly cancelledCooldownFactor: number;
    /** ENEMY 9.3 – elites rest after this many attacks. */
    readonly eliteBreatherEvery: number;
    readonly eliteBreather: number;
    readonly eliteRetry: number;
  };
  readonly fairness: {
    /** ENEMY 1.3.3 – the hit zone is this share of the marker. */
    readonly mercy: number;
    /** ENEMY 1.4.3 – escape speed without dash. */
    readonly escapeSpeed: number;
    /** ENEMY 1.4.6 – ranged enemies fire only this far inside the view. */
    readonly onScreenMargin: number;
    readonly minInSightSpawnDistance: number;
    /** COMBAT 7.1 – player hurtbox. */
    readonly playerHurtRadius: number;
  };
  /** ENEMY 9.4 – staggered updates. */
  readonly ai: {
    readonly decisionGroupsOnScreen: number;
    readonly decisionGroupsOffScreen: number;
    readonly directionFramesOnScreen: number;
    readonly directionFramesOffScreen: number;
    readonly separationEveryFrames: number;
    readonly separationNeighbours: number;
    readonly separationSpeed: number;
    readonly gridCellSize: number;
    readonly strafeShare: number;
    readonly lineOfSightStep: number;
  };
  /** ENEMY 8.4 – leash rule. */
  readonly leash: { readonly distance: number; readonly time: number; readonly checkInterval: number };
  /** ENEMY 9.5 */
  readonly targeting: {
    readonly interval: number;
    readonly radius: number;
    readonly minDistance: number;
    readonly playerAggro: number;
    readonly holdTime: number;
    readonly dropDistance: number;
    readonly maxAttackersPerAlly: number;
    readonly allyContactInterval: number;
  };
  readonly targetLost: { readonly circleRadius: number; readonly speedFactor: number; readonly untargetableRefresh: number };
  /** AUDIO 6.12 – telegraph and hit cues. */
  readonly sounds: {
    readonly telegraphTick: SoundRef;
    readonly tickLead: number;
    readonly minorVoices: number;
    readonly minorTypeGap: number;
    readonly playerHurtSmall: SoundRef;
    readonly playerHurtLarge: SoundRef;
    readonly playerHurtLargeShare: number;
  };
}
