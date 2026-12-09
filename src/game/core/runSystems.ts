import { PATH_RESOURCE, type AttributeId, type PathId } from '@/shared/canon';
import {
  enemyId,
  toContentRef,
  type AbilityDef,
  type ClassDef,
  type ContentRef,
  type ContentRegistry,
  type EffectDef,
  type RegionDef,
  type ShakeClass,
  type SoundRef,
} from '@/shared/content';
import type { ScreenShakePort } from '@/shared/contracts';
import type { RunOutcome, RunSetup } from '@/shared/state';
import { createRng, type Rng } from '@/shared/utils';
import { abilityCastProfiles } from '@/data/abilities';
import { enemyProfiles, enemyRules } from '@/data/enemies';
import { interimRunEnd, pathResourceRules, playerConstants, playerSounds, runPresentation } from '@/data/player';
import { progressionRules } from '@/data/progression';
import { statusEffectTuning } from '@/data/statusEffects';
import { spawnProfiles, waveTunings } from '@/data/waves';
import { weaponCombatProfiles } from '@/data/weapons';
import {
  CombatOffenseStats,
  CombatSystem,
  PlayerDefense,
  RectObstacleField,
  type CombatPlayerPort,
  type DotEventData,
  type HitEventData,
  type KillEventData,
} from '../systems/combat';
import { DamageLedger } from '../systems/damageLedger';
import { EnemyPlayerState, EnemySystem, type EnemyCombatPort, type EnemyKillEvent, type EnemySoundPort, type WaveEventInfo } from '../systems/enemies';
import { HudExtras } from '../systems/hudReporter';
import { PlayerStateTracker } from '../systems/hudChannels';
import { MagicPassiveState, MagicSystem, type HostResourceId, type MagicHostPort, type WaitReason } from '../systems/magic';
import type { ObstacleRect } from '../systems/obstacleLayout';
import { PathResources } from '../systems/pathResources';
import { PickupField, type PickupKind, type PickupSink } from '../systems/pickupField';
import { PlayerAttributes } from '../systems/playerAttributes';
import {
  buildOfferPool,
  createProgressionConfig,
  magnetRadius,
  orbSizeForValue,
  ProgressionSystem,
  type KillDropRoller,
  type PoolEntry,
} from '../systems/progression';
import { RewardApplier, type RewardPort } from './rewardApplier';
import { applySelfEffect } from './selfEffects';

/*
 * Logic of one run without Phaser (C3): builds combat, magic, enemies and
 * progression from the RunSetup, wires their ports and events and steps them
 * in the fixed order player → combat → magic → enemies → progression
 * (pickups). The GameScene feeds the player frame and renders the pools;
 * tests drive it directly. Separate random streams per system, derived from
 * the run seed. No allocation per frame in the hot paths (events reuse
 * objects; snapshots are built only on change).
 */

/** Sound triggers (`SoundCueCollector` satisfies it). */
export interface RunSoundPort extends EnemySoundPort {
  playAt(sound: SoundRef, worldX: number, duration?: number): void;
}

/** Game-feel requests (`GameContext.feedback` satisfies it). */
export interface RunFeedbackPort extends ScreenShakePort {
  hitStop(durationSeconds: number): void;
}

export interface RunSystemsOptions {
  readonly setup: RunSetup;
  readonly content: ContentRegistry;
  readonly obstacles: readonly ObstacleRect[];
  readonly startX: number;
  readonly startY: number;
  readonly sound: RunSoundPort;
  readonly feedback: RunFeedbackPort;
  /** Wave plan on (default); off in tests and in the stress mode. */
  readonly director?: boolean;
  /** Debug `?stress=N`: keep N enemies alive, player cannot die, offers are auto-picked. */
  readonly stressEnemyCount?: number;
  readonly warn?: (message: string) => void;
}

/** Player input of one frame, written by the scene before `step` (reused object). */
export class PlayerFrame {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facingX = 1;
  facingY = 0;
  /** Unit vector towards the cursor. */
  aimX = 1;
  aimY = 0;
  cursorX = 0;
  cursorY = 0;
  isDashing = false;
  /** A dash started this frame (i-frames, shadow state). */
  dashStarted = false;
  viewWidth = 1920;
  viewHeight = 1080;
}

/** Counters for the HUD and the result screen. */
export class RunCounters {
  kills = 0;
  eliteKills = 0;
  damageTaken = 0;
  /** Lightshards from pickups and from progression (fallbacks, skips, overflow). */
  lightshards = 0;
  killedBy: ContentRef | null = null;
}

/** Stream salts: each system draws from its own stream of the run seed. */
const STREAMS = { map: 0, combat: 0x636f6d62, magic: 0x6d616769, enemies: 0x656e656d, defense: 0x64656665 } as const;

export function streamRng(seed: number, stream: keyof typeof STREAMS): Rng {
  if (stream === 'map') {
    return createRng(seed);
  }
  const mixer = createRng((seed ^ STREAMS[stream]) | 0);
  return createRng(Math.floor(mixer.next() * 0x100000000) | 0);
}

const STRESS_RING_RADIUS = 1150;

export class RunSystems implements CombatPlayerPort, MagicHostPort, PickupSink {
  readonly setup: RunSetup;
  readonly classDef: ClassDef;
  readonly region: RegionDef;
  readonly path: PathId;
  readonly frame = new PlayerFrame();
  readonly stats = new CombatOffenseStats();
  readonly counters = new RunCounters();
  readonly defense: PlayerDefense;
  readonly resources: PathResources;
  readonly attributes: PlayerAttributes;
  readonly combat: CombatSystem;
  readonly magic: MagicSystem;
  readonly enemies: EnemySystem;
  readonly progression: ProgressionSystem;
  readonly pickups: PickupField;
  readonly ledger: DamageLedger;
  readonly rewards: RewardApplier;
  /** Offer pool of the progression (max levels, evolution recipes) for the loadout channel. */
  readonly offerPool: ReadonlyMap<ContentRef, PoolEntry>;
  readonly hudExtras = new HudExtras();
  readonly playerStates = new PlayerStateTracker();
  /** Set when the run is decided this frame (`defeat`, interim `victory`). */
  outcome: RunOutcome | null = null;
  /** True after a reward or the start: the scene sends `loadoutUpdated`. */
  loadoutDirty = true;
  /** Movement speed in u/s (base × `move_speed`). */
  moveSpeed = playerConstants.baseMoveSpeed;
  private readonly sound: RunSoundPort;
  private readonly feedback: RunFeedbackPort;
  private readonly warn: (message: string) => void;
  private readonly enemyPlayer = new EnemyPlayerState();
  private readonly dropRoller: KillDropRoller;
  private readonly shakeByEffect = new Map<string, ShakeClass>();
  private readonly weaponShake = { source: 'player_weapon' as const, shakeClass: 'none' as ShakeClass, key: '' };
  private readonly hitShake = { source: 'player_hit' as const, lostHealthShare: 0 };
  private readonly stressCount: number;
  private readonly stressEnemyId: string | null;
  private stressAngle = 0;
  private magnetRadiusValue = 0;
  private healthRegen = 0;
  private grantedRevives = 0;
  private attunementRevision = -1;
  private time = 0;

  constructor(options: RunSystemsOptions) {
    const { setup, content } = options;
    this.setup = setup;
    this.sound = options.sound;
    this.feedback = options.feedback;
    this.warn = options.warn ?? (() => undefined);
    this.classDef = content.get('class', setup.classId);
    this.region = content.get('region', setup.regionId);
    this.path = this.classDef.path;
    const region = this.region;
    const { worldWidth, worldHeight } = region;
    const abilities = content.all('ability');

    this.attributes = new PlayerAttributes(content.all('attribute'));
    this.resources = new PathResources(this.path, pathResourceRules);
    this.defense = new PlayerDefense({
      maxHealth: this.attributes.get('max_health'),
      rng: streamRng(setup.seed, 'defense'),
      events: {
        onDamaged: (amount, _health, isDot) => {
          this.onPlayerDamaged(amount, isDot);
        },
        onDied: () => {
          this.onPlayerDied();
        },
      },
    });

    const waveTuning = waveTunings[region.id];
    const spawnProfile = region.spawnProfile ?? spawnProfiles[region.id];
    if (waveTuning === undefined || spawnProfile === undefined) {
      throw new Error(`Region "${region.id}" has no wave plan`);
    }
    this.stressCount = Math.max(0, Math.floor(options.stressEnemyCount ?? 0));
    this.stressEnemyId = this.stressCount > 0 ? (region.enemyIds[0] ?? null) : null;
    this.enemies = new EnemySystem({
      defs: content.all('enemy'),
      profiles: enemyProfiles,
      rules: enemyRules,
      region,
      spawnProfile,
      waveTuning,
      essenceRules: progressionRules.essence,
      rng: streamRng(setup.seed, 'enemies'),
      worldWidth,
      worldHeight,
      obstacles: options.obstacles,
      playerDefense: this.defense,
      sound: this.sound,
      director: (options.director ?? true) && this.stressCount === 0,
      events: {
        onKill: (event) => {
          this.onEnemyKilled(event);
        },
        onWaveEvent: (event) => {
          this.onWaveEvent(event);
        },
      },
    });

    this.combat = new CombatSystem({
      // The enemy pool is the combat target adapter (G1).
      targets: this.enemies.pool,
      player: this,
      rng: streamRng(setup.seed, 'combat'),
      statusEffects: content.all('status_effect'),
      statusTuning: statusEffectTuning,
      weaponProfiles: weaponCombatProfiles,
      worldWidth,
      worldHeight,
      obstacles: new RectObstacleField(options.obstacles, worldWidth, worldHeight),
      events: {
        onHit: (event) => {
          this.onCombatHit(event);
        },
        onDotTick: (event) => {
          this.onDotTick(event);
        },
        onKill: (event) => {
          this.onCombatKill(event);
        },
        onHitStop: (seconds) => {
          this.feedback.hitStop(seconds);
        },
      },
    });
    this.combat.registerWeapons(content.all('weapon'));

    this.magic = new MagicSystem({
      combat: this.combat,
      host: this,
      rng: streamRng(setup.seed, 'magic'),
      path: this.path,
      abilities,
      events: {
        onWaitChanged: (slot, reason) => {
          this.onWaitChanged(slot, reason);
        },
        onLeadElementChanged: (element) => {
          this.playerStates.setMode('lead_element', element);
        },
        onShadowStateChanged: (state) => {
          this.playerStates.setFlag('concealed', state === 'concealed');
          this.playerStates.setFlag('exposed', state === 'exposed');
        },
      },
    });

    const combat = this.combat;
    const magic = this.magic;
    const combatPort: EnemyCombatPort = {
      speedMultiplier: (target) => combat.speedMultiplier(target),
      isIncapacitated: (target) => combat.isIncapacitated(target),
      isFeared: (target) => combat.isFeared(target),
      weakenAmount: (target) => combat.weakenAmount(target),
      releaseTarget: (target) => {
        combat.releaseTarget(target);
        magic.releaseTarget(target);
      },
    };
    this.enemies.setCombat(combatPort);

    const progressionConfig = createProgressionConfig({
      seed: setup.seed,
      rules: progressionRules,
      bundle: {
        weapon: content.all('weapon'),
        ability: abilities,
        passive: content.all('passive'),
        relic: content.all('relic'),
      },
      classDef: this.classDef,
      attribute: (id: AttributeId) => this.attributes.get(id),
    });
    this.progression = new ProgressionSystem(progressionConfig);
    this.offerPool = buildOfferPool(progressionConfig.content, progressionRules.offer);
    this.dropRoller = this.progression.createKillDropRoller();
    this.pickups = new PickupField(runPresentation.pickups.capacity, progressionRules.essence, progressionRules.magnet, runPresentation.pickups.scatter);
    this.ledger = new DamageLedger(abilities);
    this.rewards = new RewardApplier(this.createRewardPort());
    this.indexShakeClasses(content);

    this.equipStartLoadout();
    this.refreshAttributes();
    this.defense.health = this.defense.maxHealth;
    this.frame.x = options.startX;
    this.frame.y = options.startY;
    this.frame.cursorX = options.startX + 1;
    this.frame.cursorY = options.startY;
    if (this.stressCount > 0) {
      // Debug only: the stress test measures load, the player must not die.
      this.defense.setInvulnerable(Number.POSITIVE_INFINITY);
      this.defense.setLifeFloor(1, Number.POSITIVE_INFINITY);
    }
    this.hudExtras.pathResourceId = PATH_RESOURCE[this.path];
    this.updateHudExtras();
  }

  // ------------------------------------------------------------ frame

  /** Game time of this run in s (sum of `dt`). */
  get now(): number {
    return this.time;
  }

  get magnetRadius(): number {
    return this.magnetRadiusValue;
  }

  /** One frame of `dt` game seconds; `frame` must be written before. */
  step(dt: number): void {
    if (dt <= 0 || this.outcome !== null) {
      return;
    }
    this.time += dt;
    const frame = this.frame;
    // 1. Player: defense timers, dash, resources, regeneration.
    const defense = this.defense;
    defense.positionX = frame.x;
    defense.positionY = frame.y;
    defense.facingX = frame.facingX;
    defense.facingY = frame.facingY;
    if (frame.dashStarted) {
      defense.onDash(playerConstants.dash.invulnerableSeconds);
      this.magic.onDash();
      frame.dashStarted = false;
    }
    defense.update(dt);
    this.resources.attunementBonusSeconds = this.magic.passives.attunementBonusSeconds;
    this.resources.update(dt);
    if (this.resources.revision !== this.attunementRevision) {
      this.attunementRevision = this.resources.revision;
      this.refreshAttributes();
    }
    if (this.healthRegen > 0) {
      defense.heal(this.healthRegen * dt);
    }
    // 2. Combat, 3. magic.
    this.combat.update(dt);
    this.magic.update(dt);
    // 4. Enemies (contact hits → PlayerDefense.resolveFrame inside).
    this.writeEnemyPlayer();
    this.enemies.update(dt, this.enemyPlayer);
    if (this.stressCount > 0) {
      this.topUpStressEnemies();
    }
    // 5. Progression: pickups, then the interim run end.
    this.pickups.step(dt, frame.x, frame.y, this.magnetRadiusValue, this);
    this.playerStates.setTimed('attunement', this.resources.attunementRemaining, this.resources.attunementDuration);
    this.updateHudExtras();
    if (this.outcome === null && this.time >= interimRunEnd.fallbackVictorySeconds) {
      // TODO(G2): replace by the boss fight (bone_king) and the region guardian.
      this.outcome = 'victory';
    }
  }

  /** Run end: free pools and loops of the logic side. */
  clear(): void {
    this.enemies.clear();
    this.combat.clear();
    this.magic.clear();
    this.pickups.clear();
  }

  // ------------------------------------------------------ CombatPlayerPort

  x(): number {
    return this.frame.x;
  }
  y(): number {
    return this.frame.y;
  }
  radius(): number {
    return playerConstants.radius;
  }
  facingX(): number {
    return this.frame.facingX;
  }
  facingY(): number {
    return this.frame.facingY;
  }
  aimX(): number {
    return this.frame.aimX;
  }
  aimY(): number {
    return this.frame.aimY;
  }
  autoAim(): boolean {
    return false;
  }
  /** Life steal of weapon hits (COMBAT 8.4: capped per second). */
  heal(amount: number): void {
    this.defense.lifeSteal(amount);
  }

  // -------------------------------------------------------- MagicHostPort

  cursorX(): number {
    return this.frame.cursorX;
  }
  cursorY(): number {
    return this.frame.cursorY;
  }
  playerLevel(): number {
    return this.progression.level;
  }
  resource(id: HostResourceId): number {
    return this.resources.value(id);
  }
  spendResource(id: HostResourceId, amount: number): void {
    this.resources.spend(id, amount);
  }
  isAttuned(): boolean {
    return this.resources.isAttuned;
  }
  startAttunement(duration: number): void {
    this.resources.startAttunement(duration);
  }
  applySelfEffect(block: EffectDef, damageFactor: number): void {
    applySelfEffect(block, damageFactor, { defense: this.defense, resources: this.resources, mana: this.magic.mana });
  }
  applyPlayerStatus(id: 'curse', duration: number): void {
    this.defense.applyStatus(id, 0, duration);
  }

  // ------------------------------------------------------------ PickupSink

  collect(kind: PickupKind, value: number, x: number): void {
    switch (kind) {
      case 'essence': {
        const size = orbSizeForValue(value, progressionRules.essence);
        this.sound.playAt(playerSounds.pickupEssence[size], x);
        this.progression.collectEssence(value);
        return;
      }
      case 'heal_vial':
        this.defense.heal(progressionRules.bonusDrops.healVial.healShare * this.defense.maxHealth);
        return;
      case 'spark_lure':
        this.pickups.attractAllEssence();
        return;
      case 'lightshard':
        this.counters.lightshards += value;
        return;
    }
  }

  // ---------------------------------------------------------- input actions

  /** Right click (class ability). */
  requestClassAbility(): void {
    this.magic.requestClassAbility();
  }

  /** Key Q (ultimate). */
  requestUltimate(): void {
    this.magic.requestUltimate();
  }

  /** Recomputes attributes from class, build and attunement and pushes them into the systems. */
  refreshAttributes(): void {
    const attributes = this.attributes;
    attributes.recompute(this.classDef.attributeModifiers, this.progression.attributeModifiers());
    const attuned = this.resources.isAttuned;
    const attunement = pathResourceRules.attunement;
    const stats = this.stats;
    stats.power = attributes.get('damage') + (attuned ? attunement.damageBonus : 0);
    stats.critChance = attributes.get('crit_chance');
    stats.critDamage = attributes.get('crit_damage');
    stats.attackSpeed = attributes.get('attack_speed') + (attuned ? attunement.attackSpeedBonus : 0);
    stats.area = attributes.get('area');
    stats.amount = attributes.get('amount');
    stats.duration = attributes.get('duration');
    stats.projectileSpeed = attributes.get('projectile_speed');
    stats.lifeSteal = attributes.get('life_steal');
    const defense = this.defense;
    const maxHealth = attributes.get('max_health');
    if (maxHealth !== defense.maxHealth) {
      const gained = Math.max(0, maxHealth - defense.maxHealth);
      defense.maxHealth = maxHealth;
      defense.health = Math.min(maxHealth, defense.health + gained);
    }
    defense.armor = attributes.get('armor');
    const revives = Math.floor(attributes.get('revives'));
    if (revives > this.grantedRevives) {
      defense.revives += revives - this.grantedRevives;
      this.grantedRevives = revives;
    }
    this.magic.stats.cooldownReduction = attributes.get('cooldown_reduction');
    this.magic.stats.resourceGain = attributes.get('resource_gain');
    this.resources.resourceGain = attributes.get('resource_gain');
    this.resources.sparkGain = attributes.get('spark_gain');
    this.moveSpeed = playerConstants.baseMoveSpeed * attributes.get('move_speed');
    this.magnetRadiusValue = magnetRadius(attributes.get('pickup_radius'), progressionRules.magnet);
    this.healthRegen = attributes.get('health_regen');
  }

  // --------------------------------------------------------------- events

  private onCombatHit(event: HitEventData): void {
    this.magic.onHit(event);
    const isWeaponHit = event.weaponSlot >= 0;
    this.resources.onHitDealt(event.hitClass, isWeaponHit, event.isTick);
    this.ledger.addHit(event.amount, isWeaponHit ? event.weaponId : null, event.effectId);
    if (event.amount > 0 && !event.isTick) {
      this.sound.playAt(event.isCrit ? playerSounds.impactCrit : playerSounds.impact, event.x);
    }
    const effectId = event.effectId;
    if (effectId === null || event.isTick) {
      return;
    }
    const shakeClass = this.shakeByEffect.get(effectId);
    if (shakeClass !== undefined) {
      const request = this.weaponShake;
      request.shakeClass = shakeClass;
      request.key = effectId;
      this.feedback.screenShake(request);
    }
  }

  private onDotTick(event: DotEventData): void {
    this.ledger.addDot(event.amount, event.status);
  }

  private onCombatKill(event: KillEventData): void {
    this.enemies.onCombatKill(event);
  }

  private onEnemyKilled(event: EnemyKillEvent): void {
    if (!event.creditedToPlayer) {
      return;
    }
    const counters = this.counters;
    counters.kills += 1;
    this.resources.onKill(event.role);
    this.pickups.dropEssence(event.essence, event.x, event.y);
    const bonus = progressionRules.bonusDrops;
    if (event.isElite) {
      counters.eliteKills += 1;
      this.pickups.spawnPickup('lightshard', bonus.eliteLightshards, event.x, event.y);
      const chest = this.progression.openEliteChest();
      if (chest.type === 'overflow') {
        this.pickups.spawnEssence(progressionRules.essence.orbValues[chest.essenceOrb], event.x, event.y);
        counters.lightshards += chest.lightshards;
      }
      return;
    }
    if (event.role === 'miniboss' || event.role === 'boss') {
      return;
    }
    const drops = this.dropRoller.roll(this.time, this.attributes.get('luck'), this.region.id);
    if (drops.lightshards > 0) {
      this.pickups.spawnPickup('lightshard', drops.lightshards, event.x, event.y);
    }
    if (drops.healVial) {
      this.pickups.spawnPickup('heal_vial', 1, event.x, event.y);
    }
    if (drops.sparkLure) {
      this.pickups.spawnPickup('spark_lure', 1, event.x, event.y);
    }
  }

  private onWaveEvent(event: WaveEventInfo): void {
    if (event.type === 'boss' && event.phase === 'started' && this.outcome === null) {
      // TODO(G2): the boss fight starts here; until then the timeline end is a victory.
      this.outcome = 'victory';
    }
  }

  private onPlayerDamaged(amount: number, isDot: boolean): void {
    this.counters.damageTaken += amount;
    if (amount > 0) {
      this.combat.damageNumbers.push(-2, -1, amount, 'player', 'physical', this.frame.x, this.frame.y);
    }
    if (isDot) {
      return;
    }
    this.resources.onHitTaken();
    this.magic.onPlayerHit();
    const request = this.hitShake;
    request.lostHealthShare = this.defense.maxHealth > 0 ? amount / this.defense.maxHealth : 0;
    this.feedback.screenShake(request);
  }

  private onPlayerDied(): void {
    const source = this.defense.lastHitSource;
    this.counters.killedBy = source === null ? null : toContentRef('enemy', enemyId(source));
    this.outcome = 'defeat';
  }

  private onWaitChanged(slot: number, reason: WaitReason): void {
    const bit = 1 << slot;
    const extras = this.hudExtras;
    extras.manaWaitingMask = reason === 'mana' ? extras.manaWaitingMask | bit : extras.manaWaitingMask & ~bit;
  }

  // ------------------------------------------------------------- helpers

  private writeEnemyPlayer(): void {
    const frame = this.frame;
    const player = this.enemyPlayer;
    player.x = frame.x;
    player.y = frame.y;
    player.vx = frame.vx;
    player.vy = frame.vy;
    player.isIntangible = frame.isDashing;
    player.isUntargetable = this.defense.isUntargetable;
    player.viewWidth = frame.viewWidth;
    player.viewHeight = frame.viewHeight;
  }

  private updateHudExtras(): void {
    const extras = this.hudExtras;
    const resources = this.resources;
    switch (this.path) {
      case 'steel':
        extras.pathResource = resources.resolve;
        extras.pathResourceMax = resources.max;
        break;
      case 'arcane':
        extras.pathResource = this.magic.mana.current;
        extras.pathResourceMax = this.magic.mana.max;
        break;
      case 'union':
        extras.pathResource = resources.resonance;
        extras.pathResourceMax = resources.max;
        break;
    }
    extras.pathResourceDecaying = resources.isDecaying;
    extras.resonanceLastHit = resources.lastHitKind;
    extras.spark = resources.spark;
    extras.sparkMax = resources.sparkMax;
    extras.lightshards = this.counters.lightshards;
  }

  private equipStartLoadout(): void {
    const classDef = this.classDef;
    this.combat.equipWeapon(0, classDef.startWeaponId, 1);
    this.rewards.registerStartWeapon(toContentRef('weapon', classDef.startWeaponId));
    if (classDef.classAbilityId !== undefined) {
      this.magic.setClassAbility(classDef.classAbilityId, 1);
    }
    if (classDef.ultimateId !== undefined) {
      this.magic.setUltimate(classDef.ultimateId, 1);
    }
  }

  private createRewardPort(): RewardPort {
    return {
      equipWeapon: (slot, weaponId, level) => {
        this.combat.equipWeapon(slot, weaponId, level);
      },
      equipAbility: (slot, abilityId, level) => {
        if (abilityCastProfiles[abilityId] === undefined) {
          this.warn(`[game] Ability "${abilityId}" has no cast profile and is not equipped`);
          return;
        }
        this.magic.equipAbility(slot, abilityId, level);
      },
      setClassAbility: (abilityId, level) => {
        this.magic.setClassAbility(abilityId, level);
      },
      setUltimate: (abilityId, level) => {
        this.magic.setUltimate(abilityId, level);
      },
      addPassiveStage: (passiveId, ref) => {
        if (!MagicPassiveState.isMagicPassive(passiveId)) {
          return;
        }
        const item = this.progression.build.find(ref);
        const rarity = item?.stageRarities[item.stageRarities.length - 1] ?? 'common';
        this.magic.passives.addStage(passiveId, progressionRules.rarity.factors[rarity]);
      },
      refreshAttributes: () => {
        this.refreshAttributes();
      },
      healShare: (share) => {
        this.defense.heal(share * this.defense.maxHealth);
      },
      addLightshards: (amount) => {
        this.counters.lightshards += amount;
      },
      loadoutChanged: () => {
        this.loadoutDirty = true;
      },
      warn: (message) => {
        this.warn(message);
      },
    };
  }

  /** `shakeClass` of every weapon and ability block (screen shake per hit, COMBAT 11.3). */
  private indexShakeClasses(content: ContentRegistry): void {
    const visit = (block: EffectDef, depth: number): void => {
      if (block.shakeClass !== undefined && block.shakeClass !== 'none') {
        this.shakeByEffect.set(block.effectId, block.shakeClass);
      }
      if (depth < 4) {
        for (const child of block.children) {
          visit(child.block, depth + 1);
        }
      }
    };
    for (const weapon of content.all('weapon')) {
      for (const level of weapon.levels) {
        for (const block of level.effects) {
          visit(block, 0);
        }
      }
    }
    const abilities: readonly AbilityDef[] = content.all('ability');
    for (const ability of abilities) {
      for (const level of ability.levels) {
        for (const block of level.effects) {
          visit(block, 0);
        }
      }
    }
  }

  /** Stress mode: keeps `stressCount` enemies alive on a ring around the player. */
  private topUpStressEnemies(): void {
    const enemyId = this.stressEnemyId;
    if (enemyId === null) {
      return;
    }
    const { worldWidth, worldHeight } = this.region;
    let missing = this.stressCount - this.enemies.pool.usedCount;
    while (missing > 0) {
      this.stressAngle += 2.399963; // golden angle
      const x = clamp(this.frame.x + Math.cos(this.stressAngle) * STRESS_RING_RADIUS, 32, worldWidth - 32);
      const y = clamp(this.frame.y + Math.sin(this.stressAngle) * STRESS_RING_RADIUS, 32, worldHeight - 32);
      if (this.enemies.spawnEnemy(enemyId, x, y) < 0) {
        return;
      }
      missing -= 1;
    }
  }
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}
