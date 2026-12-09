import type { PathId } from '@/shared/canon';
import type { EffectDef } from '@/shared/content';
import { createRng } from '@/shared/utils';
import { abilities } from '@/data/abilities';
import type { CombatEventSink, HitEventData } from '@/game/systems/combat';
import { MagicSystem, type HostResourceId, type MagicEventSink, type MagicHostPort } from '@/game/systems/magic';
import { createHarness, FRAME, ORIGIN, type Harness } from '../combat/harness';

/** Test double of the player side for the magic system. */
export class DummyHost implements MagicHostPort {
  px = ORIGIN;
  py = ORIGIN;
  fx = 1;
  fy = 0;
  cx = ORIGIN + 300;
  cy = ORIGIN;
  level = 1;
  attuned = false;
  readonly resources: Record<HostResourceId, number> = { resolve: 0, resonance: 0, spark: 0 };
  readonly selfEffects: EffectDef[] = [];
  readonly attunements: number[] = [];
  readonly curses: number[] = [];

  x(): number {
    return this.px;
  }
  y(): number {
    return this.py;
  }
  facingX(): number {
    return this.fx;
  }
  facingY(): number {
    return this.fy;
  }
  cursorX(): number {
    return this.cx;
  }
  cursorY(): number {
    return this.cy;
  }
  playerLevel(): number {
    return this.level;
  }
  resource(id: HostResourceId): number {
    return this.resources[id];
  }
  spendResource(id: HostResourceId, amount: number): void {
    this.resources[id] -= amount;
  }
  isAttuned(): boolean {
    return this.attuned;
  }
  startAttunement(duration: number): void {
    this.attuned = true;
    this.attunements.push(duration);
  }
  applySelfEffect(block: EffectDef): void {
    this.selfEffects.push(block);
  }
  applyPlayerStatus(_id: 'curse', duration: number): void {
    this.curses.push(duration);
  }
}

export interface MagicHarness extends Harness {
  readonly magic: MagicSystem;
  readonly host: DummyHost;
  readonly hits: HitEventData[];
}

export function createMagicHarness(
  path: PathId,
  options: { seed?: number; events?: MagicEventSink; combatEvents?: CombatEventSink; applyStatuses?: boolean } = {},
): MagicHarness {
  const hits: HitEventData[] = [];
  let magicRef: MagicSystem | null = null;
  const combatEvents: CombatEventSink = {
    ...options.combatEvents,
    onHit: (event) => {
      hits.push({ ...event });
      magicRef?.onHit(event);
      options.combatEvents?.onHit?.(event);
    },
  };
  const harness = createHarness({
    seed: options.seed ?? 1,
    events: combatEvents,
    ...(options.applyStatuses === undefined ? {} : { applyStatuses: options.applyStatuses }),
  });
  const host = new DummyHost();
  const magic = new MagicSystem({
    combat: harness.combat,
    host,
    rng: createRng((options.seed ?? 1) + 7),
    path,
    abilities,
    ...(options.events === undefined ? {} : { events: options.events }),
  });
  magicRef = magic;
  return { ...harness, magic, host, hits };
}

/** Advances combat and magic like the scene does: combat first, then magic. */
export function step(harness: MagicHarness, seconds: number, dt = FRAME): void {
  const frames = Math.round(seconds / dt);
  for (let frame = 0; frame < frames; frame += 1) {
    harness.combat.update(dt);
    harness.magic.update(dt);
  }
}

export { FRAME, ORIGIN };
