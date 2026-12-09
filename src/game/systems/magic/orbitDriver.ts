import type { EffectDef, EffectDefOf } from '@/shared/content';
import { COMBAT_RULES, type AttackInstance } from '../combat';
import { MutableCastContext, type MagicCombatPort } from './magicTypes';

/*
 * Spell orbits with a lifetime (`storm_orbs`, MAGIC 5.3.6). The combat system
 * moves orbits only for weapon slots; an orbit cast through `castEffect` stays
 * an inactive shell. Until combat supports timed cast orbits (wish to the
 * combat-weapon-specialist), this driver moves the objects, resolves their
 * hits through the instance (registry, re-hit interval, statuses) and ends the
 * instance after its lifetime. Fixed pool, no allocation per frame.
 */

const QUERY_LIMIT = 256;

interface OrbitDischarge {
  readonly interval: number;
  readonly range: number;
  readonly block: EffectDef;
}

class OrbitEntry {
  instance: AttackInstance | null = null;
  block: EffectDefOf<'orbit'> | null = null;
  lifeLeft = 0;
  discharge: OrbitDischarge | null = null;
  dischargeLeft = 0;
  damageFactor = 1;
}

export class OrbitDriver {
  private readonly combat: MagicCombatPort;
  private readonly entries: OrbitEntry[];
  private readonly ids = new Int32Array(QUERY_LIMIT);
  private readonly context = new MutableCastContext();

  constructor(combat: MagicCombatPort, capacity = 8) {
    this.combat = combat;
    this.entries = Array.from({ length: capacity }, () => new OrbitEntry());
  }

  /** Number of orbits currently driven. */
  get activeCount(): number {
    let count = 0;
    for (const entry of this.entries) {
      if (entry.instance !== null) {
        count += 1;
      }
    }
    return count;
  }

  /** Takes over an orbit instance returned by `castEffect`. False when the pool is full. */
  start(instance: AttackInstance, block: EffectDefOf<'orbit'>, lifetime: number, discharge: OrbitDischarge | null, damageFactor: number): boolean {
    const entry = this.entries.find((candidate) => candidate.instance === null);
    if (entry === undefined) {
      this.combat.endInstance(instance);
      return false;
    }
    entry.instance = instance;
    entry.block = block;
    entry.lifeLeft = lifetime * (1 + Math.max(0, this.combat.player.stats.duration));
    entry.discharge = discharge;
    entry.dischargeLeft = discharge?.interval ?? 0;
    entry.damageFactor = damageFactor;
    return true;
  }

  update(dt: number, playerX: number, playerY: number): void {
    for (const entry of this.entries) {
      const instance = entry.instance;
      const block = entry.block;
      if (instance === null || block === null) {
        continue;
      }
      if (!instance.active || instance.block !== block) {
        this.release(entry, false);
        continue;
      }
      this.step(entry, instance, block, dt, playerX, playerY);
      entry.lifeLeft -= dt;
      if (entry.lifeLeft <= 1e-9) {
        this.release(entry, true);
      }
    }
  }

  private step(entry: OrbitEntry, instance: AttackInstance, block: EffectDefOf<'orbit'>, dt: number, px: number, py: number): void {
    const combat = this.combat;
    instance.orbitAngle += ((2 * Math.PI) / block.period) * dt;
    const count = block.count + Math.min(COMBAT_RULES.attack.amountTechnicalCap, Math.max(0, Math.floor(combat.player.stats.amount)));
    const radius = block.orbitRadius * instance.sizeFactor;
    const objectRadius = block.objectRadius * instance.sizeFactor;
    const rehit = block.rehitInterval ?? 0.5;
    let discharge = false;
    if (entry.discharge !== null) {
      entry.dischargeLeft -= dt;
      if (entry.dischargeLeft <= 1e-9) {
        entry.dischargeLeft += entry.discharge.interval;
        discharge = true;
      }
    }
    for (let object = 0; object < count; object += 1) {
      const angle = instance.orbitAngle + (object * 2 * Math.PI) / count;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const ox = px + cos * radius;
      const oy = py + sin * radius;
      const found = combat.grid.queryCircle(ox, oy, objectRadius, this.ids);
      for (let index = 0; index < found && instance.active; index += 1) {
        combat.hits.resolveHit(instance, this.ids[index] ?? -1, cos, sin, false, rehit);
      }
      if (discharge && entry.discharge !== null) {
        this.discharge(entry.discharge, ox, oy, entry.damageFactor);
      }
    }
  }

  private discharge(rules: OrbitDischarge, ox: number, oy: number, damageFactor: number): void {
    const combat = this.combat;
    const target = combat.grid.findNearest(ox, oy, rules.range);
    if (target < 0) {
      return;
    }
    const tx = combat.targets.x(target);
    const ty = combat.targets.y(target);
    combat.castEffect(rules.block, this.context.set(tx, ty, tx - ox, ty - oy, target, damageFactor));
  }

  private release(entry: OrbitEntry, endInstance: boolean): void {
    if (endInstance && entry.instance !== null && entry.instance.active) {
      this.combat.endInstance(entry.instance);
    }
    entry.instance = null;
    entry.block = null;
    entry.discharge = null;
  }

  clear(): void {
    for (const entry of this.entries) {
      this.release(entry, true);
    }
  }
}
