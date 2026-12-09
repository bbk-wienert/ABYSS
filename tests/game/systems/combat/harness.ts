import type { DamageType, EnemyRoleId } from '@/shared/canon';
import { createRng } from '@/shared/utils';
import { statusEffects, statusEffectTuning } from '@/data/statusEffects';
import { weaponCombatProfiles, weapons } from '@/data/weapons';
import {
  CombatOffenseStats,
  CombatSystem,
  type CombatEventSink,
  type CombatPlayerPort,
  type CombatTargetAdapter,
  type ObstacleQuery,
  type StaggerProfile,
} from '@/game/systems/combat';

/** Test double of the enemy side: dense slots with plain arrays. */
export class DummyTargets implements CombatTargetAdapter {
  readonly capacity: number;
  readonly alive: boolean[];
  readonly xs: number[];
  readonly ys: number[];
  readonly radii: number[];
  readonly hp: number[];
  readonly roles: EnemyRoleId[];
  readonly armors: number[];
  readonly resists: Partial<Record<DamageType, number>>[];
  readonly kbResist: number[];
  readonly staggers: (StaggerProfile | null)[];
  readonly impulses: { id: number; vx: number; vy: number; duration: number }[] = [];
  immortal = false;
  staggerable = true;
  totalDamage = 0;

  constructor(capacity = 64) {
    this.capacity = capacity;
    this.alive = new Array<boolean>(capacity).fill(false);
    this.xs = new Array<number>(capacity).fill(0);
    this.ys = new Array<number>(capacity).fill(0);
    this.radii = new Array<number>(capacity).fill(16);
    this.hp = new Array<number>(capacity).fill(0);
    this.roles = new Array<EnemyRoleId>(capacity).fill('swarm');
    this.armors = new Array<number>(capacity).fill(0);
    this.resists = Array.from({ length: capacity }, () => ({}));
    this.kbResist = new Array<number>(capacity).fill(0);
    this.staggers = new Array<StaggerProfile | null>(capacity).fill(null);
  }

  add(
    x: number,
    y: number,
    options: {
      radius?: number;
      health?: number;
      role?: EnemyRoleId;
      armor?: number;
      resist?: Partial<Record<DamageType, number>>;
      knockbackResist?: number;
      stagger?: StaggerProfile;
    } = {},
  ): number {
    const id = this.alive.indexOf(false);
    this.alive[id] = true;
    this.xs[id] = x;
    this.ys[id] = y;
    this.radii[id] = options.radius ?? 16;
    this.hp[id] = options.health ?? 1000;
    this.roles[id] = options.role ?? 'swarm';
    this.armors[id] = options.armor ?? 0;
    this.resists[id] = options.resist ?? {};
    this.kbResist[id] = options.knockbackResist ?? 0;
    this.staggers[id] = options.stagger ?? null;
    return id;
  }

  activeCount(): number {
    return this.capacity;
  }
  activeIdAt(index: number): number {
    return index;
  }
  isAlive(id: number): boolean {
    return this.alive[id] === true;
  }
  x(id: number): number {
    return this.xs[id] ?? 0;
  }
  y(id: number): number {
    return this.ys[id] ?? 0;
  }
  radius(id: number): number {
    return this.radii[id] ?? 0;
  }
  health(id: number): number {
    return this.hp[id] ?? 0;
  }
  applyDamage(id: number, amount: number): number {
    this.totalDamage += amount;
    if (this.immortal) {
      return Number.POSITIVE_INFINITY;
    }
    const next = (this.hp[id] ?? 0) - amount;
    this.hp[id] = next;
    if (next <= 0) {
      this.alive[id] = false;
    }
    return next;
  }
  role(id: number): EnemyRoleId {
    return this.roles[id] ?? 'swarm';
  }
  armor(id: number): number {
    return this.armors[id] ?? 0;
  }
  resistance(id: number, type: DamageType): number {
    return this.resists[id]?.[type] ?? 0;
  }
  knockbackResist(id: number): number {
    return this.kbResist[id] ?? 0;
  }
  applyImpulse(id: number, vx: number, vy: number, duration: number): void {
    this.impulses.push({ id, vx, vy, duration });
  }
  staggerProfile(id: number): StaggerProfile | null {
    return this.staggers[id] ?? null;
  }
  canBeStaggered(): boolean {
    return this.staggerable;
  }
}

export class DummyPlayer implements CombatPlayerPort {
  readonly stats = new CombatOffenseStats();
  px: number;
  py: number;
  fx = 1;
  fy = 0;
  auto = false;
  healed = 0;

  constructor(x: number, y: number) {
    this.px = x;
    this.py = y;
  }
  x(): number {
    return this.px;
  }
  y(): number {
    return this.py;
  }
  radius(): number {
    return 14;
  }
  facingX(): number {
    return this.fx;
  }
  facingY(): number {
    return this.fy;
  }
  aimX(): number {
    return this.fx;
  }
  aimY(): number {
    return this.fy;
  }
  autoAim(): boolean {
    return this.auto;
  }
  heal(amount: number): void {
    this.healed += amount;
  }
}

export const ORIGIN = 2000;

export interface Harness {
  readonly combat: CombatSystem;
  readonly targets: DummyTargets;
  readonly player: DummyPlayer;
}

export function createHarness(
  options: { seed?: number; events?: CombatEventSink; applyStatuses?: boolean; obstacles?: ObstacleQuery; capacity?: number } = {},
): Harness {
  const targets = new DummyTargets(options.capacity ?? 64);
  const player = new DummyPlayer(ORIGIN, ORIGIN);
  const combat = new CombatSystem({
    targets,
    player,
    rng: createRng(options.seed ?? 1),
    statusEffects,
    statusTuning: statusEffectTuning,
    weaponProfiles: weaponCombatProfiles,
    worldWidth: 4000,
    worldHeight: 4000,
    ...(options.events !== undefined ? { events: options.events } : {}),
    ...(options.obstacles !== undefined ? { obstacles: options.obstacles } : {}),
    applyStatuses: options.applyStatuses ?? true,
  });
  combat.registerWeapons(weapons);
  return { combat, targets, player };
}

export const FRAME = 1 / 60;

export function run(combat: CombatSystem, seconds: number, dt = FRAME): void {
  const frames = Math.round(seconds / dt);
  for (let frame = 0; frame < frames; frame += 1) {
    combat.update(dt);
  }
}
