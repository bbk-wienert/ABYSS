import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChoiceField } from '@/ui/components/ChoiceField';

const OPTIONS = [
  { value: 'low', label: 'Niedrig' },
  { value: 'high', label: 'Hoch' },
] as const;

function renderChoice(value: 'low' | 'high' = 'low') {
  const onChange = vi.fn<(next: 'low' | 'high') => void>();
  render(
    <ChoiceField label="Qualität" help="Hilfe" options={OPTIONS} value={value} onChange={onChange} />,
  );
  return { onChange };
}

describe('ChoiceField', () => {
  it('is a labelled radio group with one tabbable, selected option', () => {
    renderChoice('high');
    const group = screen.getByRole('radiogroup', { name: 'Qualität' });
    expect(group.getAttribute('aria-describedby')).toBeTruthy();
    const selected = screen.getByRole('radio', { name: 'Hoch' });
    expect(selected.getAttribute('aria-checked')).toBe('true');
    expect(selected.tabIndex).toBe(0);
    expect(screen.getByRole('radio', { name: 'Niedrig' }).tabIndex).toBe(-1);
  });

  it('passes focus on the group to the selected option', () => {
    renderChoice('high');
    screen.getByRole('radiogroup', { name: 'Qualität' }).focus();
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Hoch' }));
  });

  it('reports a new value on click, but not for the selected option', () => {
    const { onChange } = renderChoice('low');
    fireEvent.click(screen.getByRole('radio', { name: 'Niedrig' }));
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('radio', { name: 'Hoch' }));
    expect(onChange).toHaveBeenCalledWith('high');
  });

  it('leaves ArrowUp/ArrowDown to the screen navigation', () => {
    const { onChange } = renderChoice('low');
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Niedrig' }), {
      key: 'ArrowDown',
      code: 'ArrowDown',
    });
    expect(onChange).not.toHaveBeenCalled();
  });
});
