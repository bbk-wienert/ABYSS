import type { EnemyRoleId, TelegraphClass } from '@/shared/canon';
import type { EnemyId, SoundRef } from '@/shared/content';
import type { SpawnEventType } from '@/shared/content';
import type { EnemyHitRequest, PlayerHitOutcome } from '../combat/playerDefense';

/*
 * Interfaces between the enemy system and its host (GameScene or a test
 * harness). The combat system, PlayerDefense and SoundCueCollector satisfy
 * the ports structurally; allies (summons, companions) come later through
 * `EnemyAllyPort`. Event payloads are reused objects: copy what you keep.
 */

/** Queries of the combat system the enemy AI needs (`CombatSystem` satisfies it). */
export interface EnemyCombatPort {
  speedMultiplier(target: number): number;
  isIncapacitated(target: number): boolean;
  isFeared(target: number): boolean;
  weakenAmount(target: number): number;
  releaseTarget(target: number): void;
}

export const NO_COMBAT: EnemyCombatPort = {
  speedMultiplier: () => 1,
  isIncapacitated: () => false,
  isFeared: () => false,
  weakenAmount: () => 0,
  releaseTarget: () => undefined,
};

/** The player as target of enemy hits (`PlayerDefense` satisfies it). */
export interface EnemyPlayerDefensePort {
  readonly maxHealth: number;
  readonly appliedToken: number;
  queueHit(request: EnemyHitRequest): number;
  resolveFrame(): PlayerHitOutcome;
}

/** Allies of the player that enemies may target (ENEMY 9.5). Ids are dense integers. */
export interface EnemyAllyPort {
  readonly capacity: number;
  activeCount(): number;
  activeIdAt(index: number): number;
  /** `targetable: true` and alive. */
  isTargetable(id: number): boolean;
  /** Increments when the slot is reused. */
  generation(id: number): number;
  x(id: number): number;
  y(id: number): number;
  radius(id: number): number;
  aggroWeight(id: number): number;
  /** Damage of an enemy hit (fairness caps do not apply to allies, ENEMY 9.5). */
  applyEnemyHit(id: number, damage: number, sourceX: number, sourceY: number): void;
}

/** Sound triggers (`SoundCueCollector` satisfies it). */
export interface EnemySoundPort {
  play(sound: SoundRef, pan?: number, duration?: number): void;
  panAt(worldX: number): number;
}

/** Player state the scene writes before `EnemySystem.update` (reused object). */
export class EnemyPlayerState {
  x = 0;
  y = 0;
  /** Movement velocity in u/s (spawn direction, ENEMY 8.4). */
  vx = 0;
  vy = 0;
  /** Dashing: no contact with enemies (COMBAT 7.9). */
  isIntangible = false;
  /** `untargetable` buff (COMBAT 12.4): normal enemies lose the player (ENEMY 9.5). */
  isUntargetable = false;
  /** Visible world area around the player (camera centre = player), in u. */
  viewWidth = 1920;
  viewHeight = 1080;
}

export class EnemySpawnEvent {
  id = -1;
  enemyId: EnemyId | null = null;
  role: EnemyRoleId = 'swarm';
  x = 0;
  y = 0;
  isElite = false;
  /** Director event id or null (wave spawn). */
  eventId: string | null = null;
}

export class EnemyKillEvent {
  id = -1;
  enemyId: EnemyId | null = null;
  role: EnemyRoleId = 'swarm';
  x = 0;
  y = 0;
  isElite = false;
  /** False for kills the player gets no credit for (canon 8.7): no essence. */
  creditedToPlayer = true;
  /** Essence orb values (PROGRESSION 2.3.2); empty without credit. The scene spawns the orbs. */
  essence: readonly number[] = [];
}

export class TelegraphEvent {
  marker = -1;
  enemy = -1;
  telegraphClass: TelegraphClass = 'minor';
  duration = 0;
  x = 0;
  y = 0;
}

export type WaveEventPhase = 'started' | 'ended';

export class WaveEventInfo {
  id = '';
  type: SpawnEventType = 'elite';
  phase: WaveEventPhase = 'started';
  time = 0;
}

export interface EnemySystemEvents {
  onSpawn?(event: EnemySpawnEvent): void;
  onKill?(event: EnemyKillEvent): void;
  onTelegraphStarted?(event: TelegraphEvent): void;
  /** Elites, horde, guardian, region event, harbinger, boss (start and end). */
  onWaveEvent?(event: WaveEventInfo): void;
  onSegmentChanged?(segmentId: string | null): void;
}
