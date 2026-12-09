import { memo } from 'react';
import type { CSSProperties } from 'react';
import { useLatestGameEvent } from '@/bridge';
import type { PathResourceId } from '@/shared/canon';
import type { ActiveSkillSnapshot, DashSnapshot, ResonanceHitKind } from '@/shared/events';
import { KeyHint } from '../components/KeyHint';
import { LevelPips } from '../components/LevelPips';
import { useContent } from '../content/contentContext';
import { monogram, textOrKey } from '../content/contentLabels';
import { formatInteger, toRatio } from '../text/format';
import { formatText, uiText } from '../text/uiText';
import { PlayerStateChips } from './PlayerStateChips';
import { TimerWipe } from './TimerWipe';
import { formatCountdown, timerKey, useCountdown } from './useCountdown';

const text = uiText.hud;
/** UI 9.5.4: cooldown seconds appear below 10 s. */
const COOLDOWN_TEXT_BELOW = 10;

export interface ActionClusterProps {
  readonly pathResourceId?: PathResourceId | undefined;
  readonly pathResource?: number | undefined;
  readonly pathResourceMax?: number | undefined;
  readonly pathResourceDecaying?: boolean | undefined;
  readonly resonanceLastHit?: ResonanceHitKind | undefined;
  readonly spark?: number | undefined;
  readonly sparkMax?: number | undefined;
  readonly isPaused: boolean;
}

/**
 * Bottom centre (UI 9.4 L + M, 9.5.1, 9.5.4): the path resource bar with the
 * cost mark of the class ability, then class ability, ultimate in the spark
 * ring and dash. Own subscription to `actionsUpdated`; the fast values come as
 * rounded props from the HUD snapshot.
 */
export const ActionCluster = memo(function ActionCluster(props: ActionClusterProps) {
  const actions = useLatestGameEvent('actionsUpdated');
  const { isPaused } = props;
  return (
    <div className="hud-zone hud-zone--bottom-center">
      {props.pathResourceId === undefined ? null : (
        <PathResourceBar {...props} resourceId={props.pathResourceId} cost={actions?.classAbility?.cost} />
      )}
      <div className="hud-actions" role="group" aria-label={text.actionsLabel}>
        <PlayerStateChips anchor="class" />
        {actions?.classAbility === undefined ? null : (
          <ClassAbilityIcon skill={actions.classAbility} resource={props.pathResource} resourceId={props.pathResourceId} isPaused={isPaused} />
        )}
        {actions?.ultimate === undefined ? null : (
          <UltimateIcon skill={actions.ultimate} spark={props.spark} sparkMax={props.sparkMax} isPaused={isPaused} />
        )}
        {actions === undefined ? null : <DashIcon dash={actions.dash} isPaused={isPaused} />}
      </div>
    </div>
  );
});

interface PathResourceBarProps extends ActionClusterProps {
  readonly resourceId: PathResourceId;
  readonly cost: number | undefined;
}

function PathResourceBar({ resourceId, pathResource = 0, pathResourceMax = 100, pathResourceDecaying, resonanceLastHit, cost }: PathResourceBarProps) {
  const name = textOrKey(`resource.${resourceId}.name`);
  const ratio = toRatio(pathResource, pathResourceMax);
  const costRatio = cost === undefined ? null : toRatio(cost, pathResourceMax);
  return (
    <div className={`hud-resource hud-resource--${resourceId}`}>
      {resourceId === 'resonance' ? (
        <span className="seals">
          <Seal label={text.sealPhysical} isLit={resonanceLastHit === 'physical'} />
          <Seal label={text.sealMagical} isLit={resonanceLastHit === 'magical'} />
        </span>
      ) : null}
      <span className="hud-label">{name}</span>
      <div className="hud-bar hud-bar--resource" aria-hidden="true">
        <div className="hud-bar__fill" style={{ transform: `scaleX(${String(ratio)})` }} />
        {resourceId === 'resolve' ? <div className="hud-bar__ticks hud-bar__ticks--4" /> : null}
        {costRatio === null ? null : <div className="hud-bar__mark" style={{ left: `${String(costRatio * 100)}%` }} />}
      </div>
      <span className="hud-value">
        {formatText(text.resourceValue, { current: formatInteger(pathResource), max: formatInteger(pathResourceMax) })}
      </span>
      {pathResourceDecaying === true ? <span className="hud-decay">↓ {text.decaying}</span> : null}
      <PlayerStateChips anchor="resource" />
    </div>
  );
}

function Seal({ label, isLit }: { readonly label: string; readonly isLit: boolean }) {
  return (
    <span className={isLit ? 'seal is-lit' : 'seal'}>
      {label}
      {isLit ? <span className="visually-hidden"> – {formatText(text.sealLastHit, { seal: label })}</span> : null}
    </span>
  );
}

interface ClassAbilityIconProps {
  readonly skill: ActiveSkillSnapshot;
  readonly resource: number | undefined;
  readonly resourceId: PathResourceId | undefined;
  readonly isPaused: boolean;
}

function ClassAbilityIcon({ skill, resource, resourceId, isPaused }: ClassAbilityIconProps) {
  const name = useAbilityName(skill);
  const left = useCountdown(skill.cooldown, isPaused);
  const isStarved = skill.cost !== undefined && resource !== undefined && resource < skill.cost;
  const isReady = skill.cooldown === undefined && !isStarved;
  const resourceName = resourceId === undefined ? '' : textOrKey(`resource.${resourceId}.name`);
  const status = isStarved
    ? formatText(text.starved, { resource: resourceName })
    : left === undefined
      ? text.ready
      : formatText(text.cooldownFor, { value: formatCountdown(left) });
  return (
    <div className={['hud-skill', isReady ? 'is-ready' : '', isStarved ? 'is-starved' : ''].filter(Boolean).join(' ')}>
      <span className="hud-skill__icon">
        <span aria-hidden="true">{monogram(name)}</span>
        {skill.cooldown === undefined ? null : <TimerWipe key={timerKey(skill.cooldown)} timer={skill.cooldown} />}
        {left !== undefined && left < COOLDOWN_TEXT_BELOW ? (
          <span className="hud-skill__count" aria-hidden="true">
            {formatCountdown(left)}
          </span>
        ) : null}
      </span>
      <span className="visually-hidden">
        {name}, {status}, {formatText(uiText.common.levelOf, { level: skill.level, max: skill.maxLevel })}
      </span>
      <LevelPips level={skill.level} max={skill.maxLevel} />
      <span className="hud-skill__meta">
        <KeyHint label={uiText.common.keyRightMouse} />
        {skill.cost === undefined ? null : <span className="hud-skill__cost num">{formatInteger(skill.cost)}</span>}
      </span>
    </div>
  );
}

interface UltimateIconProps {
  readonly skill: ActiveSkillSnapshot;
  readonly spark: number | undefined;
  readonly sparkMax: number | undefined;
  readonly isPaused: boolean;
}

function UltimateIcon({ skill, spark = 0, sparkMax = 100, isPaused }: UltimateIconProps) {
  const name = useAbilityName(skill);
  const ratio = toRatio(spark, sparkMax);
  const isActive = skill.active !== undefined;
  const isReady = !isActive && skill.cooldown === undefined && ratio >= 1;
  const left = useCountdown(skill.active ?? skill.cooldown, isPaused);
  const status = isActive ? text.active : isReady ? text.ready : `${String(Math.round(ratio * 100))} %`;
  const ringStyle = { '--fill': String(isActive ? 1 : ratio) } as CSSProperties;
  return (
    <div className={['hud-skill', 'hud-skill--ultimate', isReady ? 'is-ready' : '', isActive ? 'is-active' : ''].filter(Boolean).join(' ')}>
      <span className="hud-skill__icon ring" style={ringStyle}>
        <span aria-hidden="true">{monogram(name)}</span>
        {skill.active !== undefined ? <TimerWipe key={timerKey(skill.active)} timer={skill.active} /> : null}
        {skill.active === undefined && skill.cooldown !== undefined ? (
          <TimerWipe key={timerKey(skill.cooldown)} timer={skill.cooldown} />
        ) : null}
        {/* One pulse when the ring closes (9.6 "Ultimate bereit"), no permanent pulsing. */}
        {isReady ? <span className="pulse" aria-hidden="true" /> : null}
        {left !== undefined && left < COOLDOWN_TEXT_BELOW ? (
          <span className="hud-skill__count" aria-hidden="true">
            {formatCountdown(left)}
          </span>
        ) : null}
      </span>
      <span className="visually-hidden">
        {name}, {status}, {formatText(uiText.common.levelOf, { level: skill.level, max: skill.maxLevel })}
      </span>
      <LevelPips level={skill.level} max={skill.maxLevel} />
      <span className="hud-skill__meta">
        <KeyHint label={uiText.common.keyUltimate} />
      </span>
    </div>
  );
}

function DashIcon({ dash, isPaused }: { readonly dash: DashSnapshot; readonly isPaused: boolean }) {
  const recharge = useCountdown(dash.recharge, isPaused);
  const lockLeft = useCountdown(dash.lock, isPaused);
  const isLocked = dash.lock !== undefined;
  const isReady = !isLocked && dash.charges > 0;
  const status = isLocked
    ? formatText(text.lockedFor, { value: formatCountdown(lockLeft ?? 0) })
    : recharge === undefined
      ? text.ready
      : formatText(text.cooldownFor, { value: formatCountdown(recharge) });
  return (
    <div className={['hud-skill', isReady ? 'is-ready' : '', isLocked ? 'is-locked' : ''].filter(Boolean).join(' ')}>
      <span className="hud-skill__icon">
        <span aria-hidden="true">{isLocked ? <LockIcon /> : '»'}</span>
        {dash.recharge === undefined ? null : <TimerWipe key={timerKey(dash.recharge)} timer={dash.recharge} />}
        {/* One light rim per returned charge (9.5.4), keyed by the charge count. */}
        {dash.charges > 0 ? <span key={dash.charges} className="pulse" aria-hidden="true" /> : null}
        {isLocked && lockLeft !== undefined ? (
          <span className="hud-skill__count" aria-hidden="true">
            {formatCountdown(lockLeft)}
          </span>
        ) : recharge !== undefined ? (
          <span className="hud-skill__count" aria-hidden="true">
            {formatCountdown(recharge)}
          </span>
        ) : null}
      </span>
      <span className="visually-hidden">
        {text.dash}, {status}, {formatText(text.dashCharges, { charges: dash.charges, max: dash.maxCharges })}
      </span>
      <span className="pips" aria-hidden="true">
        {Array.from({ length: Math.min(dash.maxCharges, 5) }, (_, index) => (
          <span key={index} className={index < dash.charges ? 'pip is-on' : 'pip'} />
        ))}
      </span>
      <span className="hud-skill__meta">
        <KeyHint label={uiText.common.keySpace} />
      </span>
    </div>
  );
}

/** Lock symbol for a locked dash (form, not colour, UI 5.2). */
function LockIcon() {
  return (
    <svg className="lock" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm2 0h4V5a2 2 0 0 0-4 0z" fill="currentColor" />
    </svg>
  );
}

function useAbilityName(skill: ActiveSkillSnapshot): string {
  const registry = useContent();
  const definition = registry.find('ability', skill.abilityId);
  return textOrKey(definition?.nameKey ?? `ability.${skill.abilityId}.name`);
}
