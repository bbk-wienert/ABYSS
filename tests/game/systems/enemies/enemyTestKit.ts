import { enemies, enemyProfiles, enemyRules, type EnemyRules } from '@/data/enemies';
import { progressionRules } from '@/data/progression';
import { regions } from '@/data/regions';
import { lostForestSpawnProfile, lostForestWaveTuning } from '@/data/waves';
import { EnemyHitRequest, PlayerDefense, type PlayerHitOutcome } from '@/game/systems/combat';
import {
  EnemyPlayerState,
  EnemySystem,
  NO_COMBAT,
  type EnemyCombatPort,
  type EnemyPlayerDefensePort,
  type EnemySystemEvents,
  type EnemySystemOptions,
} from '@/game/systems/enemies';
import type { ObstacleRect } from '@/game/systems/obstacleLayout';
import { createRng } from '@/shared/utils';

/** Shared setup of the enemy tests: real data, real PlayerDefense, fixed seed. */

export const FRAME = 1 / 60;
export const region = regions[0];

/** Records every queued hit (time, damage, projectile flag) and forwards to a real PlayerDefense. */
export class RecordingDefense implements EnemyPlayerDefensePort {
  readonly inner: PlayerDefense;
  readonly queued: { time: number; damage: number; isProjectile: boolean; status: string | null }[] = [];
  readonly damaged: number[] = [];
  readonly negated: string[] = [];
  now = 0;

  constructor(maxHealth = 100) {
    this.inner = new PlayerDefense({
      maxHealth,
      events: { onDamaged: (amount) => this.damaged.push(amount), onNegated: (reason) => this.negated.push(reason) },
    });
  }

  get maxHealth(): number {
    return this.inner.maxHealth;
  }

  get appliedToken(): number {
    return this.inner.appliedToken;
  }

  queueHit(request: EnemyHitRequest): number {
    const damage = this.inner.queueHit(request);
    this.queued.push({ time: this.now, damage, isProjectile: request.isProjectile, status: request.status });
    return damage;
  }

  resolveFrame(): PlayerHitOutcome {
    return this.inner.resolveFrame();
  }
}

export class TestCombat implements EnemyCombatPort {
  incapacitated = new Set<number>();
  feared = new Set<number>();
  released: number[] = [];
  speedMultiplier(): number {
    return 1;
  }
  isIncapacitated(target: number): boolean {
    return this.incapacitated.has(target);
  }
  isFeared(target: number): boolean {
    return this.feared.has(target);
  }
  weakenAmount(): number {
    return 0;
  }
  releaseTarget(target: number): void {
    this.released.push(target);
  }
}

export interface Harness {
  readonly system: EnemySystem;
  readonly player: EnemyPlayerState;
  readonly defense: RecordingDefense;
  readonly combat: TestCombat;
  /** Advances one frame: defense timers, enemy update. */
  step(dt?: number): void;
  run(seconds: number, perFrame?: () => void): void;
}

export function createHarness(
  options: Partial<EnemySystemOptions> & { seed?: number; obstacles?: readonly ObstacleRect[]; rules?: EnemyRules } = {},
  events: EnemySystemEvents = {},
): Harness {
  const defense = new RecordingDefense();
  const combat = new TestCombat();
  const system = new EnemySystem({
    defs: enemies,
    profiles: enemyProfiles,
    rules: options.rules ?? enemyRules,
    region,
    spawnProfile: lostForestSpawnProfile,
    waveTuning: lostForestWaveTuning,
    essenceRules: progressionRules.essence,
    rng: createRng(options.seed ?? 7),
    worldWidth: region.worldWidth,
    worldHeight: region.worldHeight,
    obstacles: options.obstacles ?? [],
    combat: options.combat ?? combat,
    playerDefense: options.playerDefense === undefined ? defense : options.playerDefense,
    events,
    director: options.director ?? false,
    ...(options.allies === undefined ? {} : { allies: options.allies }),
    ...(options.sound === undefined ? {} : { sound: options.sound }),
  });
  const player = new EnemyPlayerState();
  player.x = 3000;
  player.y = 3000;
  const harness: Harness = {
    system,
    player,
    defense,
    combat,
    step(dt = FRAME) {
      defense.inner.update(dt);
      defense.now = system.now + dt;
      system.update(dt, player);
    },
    run(seconds, perFrame) {
      const frames = Math.round(seconds / FRAME);
      for (let frame = 0; frame < frames; frame += 1) {
        perFrame?.();
        harness.step();
      }
    },
  };
  return harness;
}

export { NO_COMBAT };
