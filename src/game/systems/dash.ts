/*
 * Dash rules (docs/COMBAT_SYSTEM.md 8.3) as pure, allocation-free functions.
 * All times are game seconds from the GameClock.
 */

/** Float tolerance for timers summed from many frame deltas. */
const TIME_EPSILON = 1e-9;

export interface DashConfig {
  /** Maximum charges (canon `DASH_RULES.charges`). */
  readonly charges: number;
  /** Recharge time of one charge in s; starts when the dash starts (canon `DASH_RULES.cooldown` × modifiers). */
  readonly cooldownSeconds: number;
  /** Duration of the dash movement in s. */
  readonly durationSeconds: number;
  /** Dash distance in u; does not scale with `move_speed`. */
  readonly distance: number;
  /** Invulnerability from the start of the dash in s. */
  readonly invulnerableSeconds: number;
  /** A press up to this long before a charge is ready (or the active dash ends) is stored. */
  readonly inputBufferSeconds: number;
}

export interface DashState {
  charges: number;
  /** Remaining time until the next charge; 0 when all charges are full. */
  rechargeRemaining: number;
  /** Remaining dash movement time; > 0 while dashing. */
  activeRemaining: number;
  invulnerableRemaining: number;
  /** Remaining lifetime of a buffered press; > 0 while a press is stored. */
  bufferedRemaining: number;
  /** Unit direction of the current dash. */
  directionX: number;
  directionY: number;
  /** Dashes started since the last reset (immediate and buffered); compare with a stored value to detect starts. */
  startCount: number;
  /** Charges that came back since the last reset (feedback: rim, optional `dash_ready` cue). */
  rechargeCount: number;
}

export function createDashState(config: DashConfig): DashState {
  return {
    charges: config.charges,
    rechargeRemaining: 0,
    activeRemaining: 0,
    invulnerableRemaining: 0,
    bufferedRemaining: 0,
    directionX: 1,
    directionY: 0,
    startCount: 0,
    rechargeCount: 0,
  };
}

export function resetDashState(state: DashState, config: DashConfig): void {
  state.charges = config.charges;
  state.rechargeRemaining = 0;
  state.activeRemaining = 0;
  state.invulnerableRemaining = 0;
  state.bufferedRemaining = 0;
  state.directionX = 1;
  state.directionY = 0;
  state.startCount = 0;
  state.rechargeCount = 0;
}

/** Dash speed in u/s (distance / duration, COMBAT 8.3: 160 u in 0.2 s = 800 u/s). */
export function dashSpeed(config: DashConfig): number {
  return config.durationSeconds > 0 ? config.distance / config.durationSeconds : 0;
}

export function isDashing(state: DashState): boolean {
  return state.activeRemaining > 0;
}

export function isDashInvulnerable(state: DashState): boolean {
  return state.invulnerableRemaining > 0;
}

/** Outcome of a dash press. */
export type DashPressResult = 'started' | 'buffered' | 'rejected';

/**
 * Handles a dash press. Direction: movement direction, or the facing direction
 * when not moving (both expected as unit vectors; zero movement = not moving).
 * - Starts immediately when a charge is available and no dash is active.
 * - Otherwise the press is stored when a charge (or the end of the active dash)
 *   is at most `inputBufferSeconds` away; it then starts in `updateDash`.
 */
export function pressDash(
  state: DashState,
  config: DashConfig,
  moveX: number,
  moveY: number,
  facingX: number,
  facingY: number,
): DashPressResult {
  if (canStart(state)) {
    startDash(state, config, moveX, moveY, facingX, facingY);
    return 'started';
  }
  if (timeUntilStartPossible(state) <= config.inputBufferSeconds) {
    state.bufferedRemaining = config.inputBufferSeconds;
    return 'buffered';
  }
  return 'rejected';
}

/**
 * Advances the dash by `dt` game seconds. Returns the dash movement time that
 * falls into this frame (0 when not dashing), so the caller moves exactly
 * `dashSpeed × returned seconds` – the full distance even when the dash ends mid-frame.
 * A buffered press starts here as soon as it is possible.
 */
export function updateDash(
  state: DashState,
  config: DashConfig,
  dt: number,
  moveX: number,
  moveY: number,
  facingX: number,
  facingY: number,
): number {
  if (!(dt > 0)) {
    return 0;
  }
  let movedSeconds = 0;
  if (state.activeRemaining > 0) {
    movedSeconds = Math.min(dt, state.activeRemaining);
    state.activeRemaining -= movedSeconds;
  }
  state.invulnerableRemaining = Math.max(0, state.invulnerableRemaining - dt);
  if (state.charges < config.charges) {
    state.rechargeRemaining -= dt;
    while (state.rechargeRemaining <= TIME_EPSILON && state.charges < config.charges) {
      state.charges += 1;
      state.rechargeCount += 1;
      state.rechargeRemaining = state.charges < config.charges ? state.rechargeRemaining + config.cooldownSeconds : 0;
    }
  }
  if (state.bufferedRemaining > 0) {
    if (canStart(state)) {
      state.bufferedRemaining = 0;
      startDash(state, config, moveX, moveY, facingX, facingY);
    } else {
      state.bufferedRemaining = Math.max(0, state.bufferedRemaining - dt);
    }
  }
  return movedSeconds;
}

function canStart(state: DashState): boolean {
  return state.charges >= 1 && state.activeRemaining <= 0;
}

/** Game seconds until a dash could start (charge available and no active dash). */
function timeUntilStartPossible(state: DashState): number {
  const untilCharge = state.charges >= 1 ? 0 : state.rechargeRemaining;
  const untilDashEnds = state.activeRemaining > 0 ? state.activeRemaining : 0;
  return Math.max(untilCharge, untilDashEnds);
}

function startDash(
  state: DashState,
  config: DashConfig,
  moveX: number,
  moveY: number,
  facingX: number,
  facingY: number,
): void {
  const isMoving = moveX !== 0 || moveY !== 0;
  writeUnitDirection(state, isMoving ? moveX : facingX, isMoving ? moveY : facingY);
  if (state.charges >= config.charges) {
    // The cooldown starts with the dash (COMBAT 8.3).
    state.rechargeRemaining = config.cooldownSeconds;
  }
  state.charges -= 1;
  state.activeRemaining = config.durationSeconds;
  state.invulnerableRemaining = config.invulnerableSeconds;
  state.bufferedRemaining = 0;
  state.startCount += 1;
}

function writeUnitDirection(state: DashState, x: number, y: number): void {
  const length = Math.sqrt(x * x + y * y);
  if (length === 0) {
    // No movement and no facing: keep the previous direction.
    return;
  }
  state.directionX = x / length;
  state.directionY = y / length;
}

/**
 * Average velocity for a frame of `dt` seconds of which `dashSeconds` belong to
 * the dash (from `updateDash`) and the rest to normal movement. Integrating it
 * over `dt` moves exactly `dashSpeed × dashSeconds` along the dash direction
 * plus the walked distance. Writes into `out`.
 */
export function writeFrameVelocity(
  out: { x: number; y: number },
  state: DashState,
  speedOfDash: number,
  dashSeconds: number,
  dt: number,
  moveX: number,
  moveY: number,
  moveSpeed: number,
): void {
  if (!(dt > 0)) {
    out.x = 0;
    out.y = 0;
    return;
  }
  const dashShare = dashSeconds > 0 ? Math.min(1, dashSeconds / dt) : 0;
  const walkShare = 1 - dashShare;
  out.x = state.directionX * speedOfDash * dashShare + moveX * moveSpeed * walkShare;
  out.y = state.directionY * speedOfDash * dashShare + moveY * moveSpeed * walkShare;
}
