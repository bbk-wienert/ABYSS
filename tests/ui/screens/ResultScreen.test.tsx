import type { ReactNode } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createRegistry, toContentRef } from '@/shared/content';
import type { RunSummary } from '@/shared/state';
import { ContentContext } from '@/ui/content/contentContext';
import { textOrKey } from '@/ui/content/contentLabels';
import { ResultScreen } from '@/ui/screens/ResultScreen';
import { uiText } from '@/ui/text/uiText';
import { createValidBundle, emberStaff, rustedSword, shambler, stormBlade, warrior } from '../../shared/content/fixtures';

const text = uiText.result;
const registry = createRegistry(createValidBundle());

const base: RunSummary = {
  setup: { classId: 'warrior', regionId: 'lost_forest', seed: 1 },
  outcome: 'defeat',
  elapsedSeconds: 754,
  levelReached: 19,
  kills: 1482,
};

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ContentContext value={registry}>{children}</ContentContext>;
}

function renderResult(summary: RunSummary) {
  const onRetry = vi.fn();
  const onMainMenu = vi.fn();
  render(<ResultScreen summary={summary} onRetry={onRetry} onMainMenu={onMainMenu} />, { wrapper: Wrapper });
  return { onRetry, onMainMenu };
}

describe('ResultScreen', () => {
  it('shows the outcome, class, time, level and the killer', () => {
    renderResult({ ...base, killedBy: toContentRef('enemy', shambler.id) });

    expect(screen.getByRole('heading', { level: 1, name: text.titleDefeat })).toBeTruthy();
    const headline = screen.getByText(new RegExp(`${textOrKey(warrior.nameKey)} · `));
    expect(headline.textContent).toContain('12:34');
    expect(headline.textContent).toContain('Level 19');
    expect(headline.textContent).toContain('Gefallen durch');
  });

  it('shows only the values the game sent', () => {
    renderResult(base);
    const run = screen.getByRole('region', { name: text.runLabel });

    expect(within(run).getByText('1.482')).toBeTruthy();
    expect(within(run).queryByText(text.lightshards)).toBeNull();
    expect(screen.queryByText(text.damageBySource)).toBeNull();
  });

  it('shows kills with elites, lightshards and the top six damage sources with their share', () => {
    const damageBySource = [
      { ref: toContentRef('weapon', rustedSword.id), damage: 600 },
      { ref: toContentRef('weapon', stormBlade.id), damage: 300 },
      { ref: toContentRef('weapon', emberStaff.id), damage: 50 },
      { ref: 'relic:a' as const, damage: 20 },
      { ref: 'relic:b' as const, damage: 10 },
      { ref: 'relic:c' as const, damage: 10 },
      { ref: 'relic:d' as const, damage: 10 },
    ];
    renderResult({ ...base, outcome: 'victory', eliteKills: 2, lightshardsEarned: 312, damageBySource });

    expect(screen.getByRole('heading', { level: 1, name: text.titleVictory })).toBeTruthy();
    expect(screen.getByText('1.482 (Elites 2)')).toBeTruthy();
    expect(screen.getByText('312')).toBeTruthy();
    const rows = document.querySelectorAll('.damage__row');
    expect(rows).toHaveLength(6);
    expect(rows[0]?.textContent).toContain('60 %');
    expect(rows[1]?.textContent).toContain('30 %');
  });

  it('focuses "Erneut aufbrechen" and moves between the actions with the arrow keys', () => {
    const { onRetry, onMainMenu } = renderResult(base);
    const retry = screen.getByRole('button', { name: text.retry });
    const menu = screen.getByRole('button', { name: text.mainMenu });
    expect(document.activeElement).toBe(retry);

    fireEvent.keyDown(retry, { key: 'ArrowRight', code: 'ArrowRight' });
    expect(document.activeElement).toBe(menu);

    fireEvent.click(menu);
    fireEvent.click(retry);
    expect(onMainMenu).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
