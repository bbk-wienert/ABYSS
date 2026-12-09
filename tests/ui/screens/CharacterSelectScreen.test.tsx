import type { ReactNode } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ClassId } from '@/shared/canon';
import { createRegistry } from '@/shared/content';
import { textOrKey } from '@/ui/content/contentLabels';
import { ContentContext } from '@/ui/content/contentContext';
import { CharacterSelectScreen } from '@/ui/screens/CharacterSelectScreen';
import { uiText } from '@/ui/text/uiText';
import { createValidBundle, elementalist, magicSwordsman, warrior } from '../../shared/content/fixtures';

const text = uiText.characterSelect;
const registry = createRegistry(createValidBundle());

function Wrapper({ children }: { readonly children: ReactNode }) {
  return <ContentContext value={registry}>{children}</ContentContext>;
}

function renderSelect(initialClassId?: ClassId) {
  const onStart = vi.fn<(classId: ClassId) => void>();
  const onBack = vi.fn();
  render(
    <CharacterSelectScreen
      {...(initialClassId === undefined ? {} : { initialClassId })}
      onStart={onStart}
      onBack={onBack}
    />,
    { wrapper: Wrapper },
  );
  return { onStart, onBack };
}

function selectedClass(): HTMLElement {
  return within(screen.getByRole('radiogroup', { name: text.classesLabel })).getByRole('radio', { checked: true });
}

function detailTitle(): string | null {
  return screen.getByRole('heading', { level: 2 }).textContent;
}

describe('CharacterSelectScreen', () => {
  it('pre-selects the first starter class, focuses it and shows its preview', () => {
    renderSelect();

    expect(selectedClass().textContent).toContain(textOrKey(warrior.nameKey));
    expect(document.activeElement).toBe(selectedClass());
    expect(detailTitle()).toBe(textOrKey(warrior.nameKey));
    expect(screen.getByText(text.startWeapon)).toBeTruthy();
    expect(screen.getByText(text.classAbility)).toBeTruthy();
    expect(screen.getByText(text.ultimate)).toBeTruthy();
    expect(screen.getByRole('img', { name: `Porträt von ${textOrKey(warrior.nameKey)}` })).toBeTruthy();
  });

  it('starts the selected class with Enter and with the button', () => {
    const { onStart } = renderSelect();

    fireEvent.keyDown(selectedClass(), { key: 'Enter', code: 'Enter' });
    fireEvent.keyDown(selectedClass(), { key: 'Enter', code: 'Enter', repeat: true });
    fireEvent.click(screen.getByRole('button', { name: text.embark }));

    expect(onStart.mock.calls).toEqual([[warrior.id], [warrior.id]]);
  });

  it('switches the path with Q/E and the class with the arrows across paths', () => {
    renderSelect();

    fireEvent.keyDown(window, { key: 'e', code: 'KeyE' });
    expect(detailTitle()).toBe(textOrKey(elementalist.nameKey));
    expect(screen.getByRole('tab', { selected: true }).textContent).toContain(textOrKey('path.arcane.name'));

    fireEvent.keyDown(selectedClass(), { key: 'ArrowRight', code: 'ArrowRight' });
    expect(detailTitle()).toBe(textOrKey(magicSwordsman.nameKey));
    expect(document.activeElement).toBe(selectedClass());

    fireEvent.keyDown(window, { key: 'q', code: 'KeyQ' });
    fireEvent.keyDown(window, { key: 'q', code: 'KeyQ' });
    expect(detailTitle()).toBe(textOrKey(warrior.nameKey));
  });

  it('pre-selects the last played class', () => {
    renderSelect(magicSwordsman.id);

    expect(detailTitle()).toBe(textOrKey(magicSwordsman.nameKey));
  });

  it('shows "no specialization" for an empty list and lists existing ones', () => {
    renderSelect(elementalist.id);
    expect(screen.getByText(text.specializationsEmpty)).toBeTruthy();

    fireEvent.keyDown(window, { key: 'q', code: 'KeyQ' });
    expect(screen.queryByText(text.specializationsEmpty)).toBeNull();
    expect(screen.getByText(new RegExp(text.specializationsHint))).toBeTruthy();
  });

  it('shows "Werte nicht verfügbar" when a class has no class ability', () => {
    renderSelect(magicSwordsman.id);

    expect(screen.getAllByText(text.missing).length).toBeGreaterThan(0);
  });

  it('goes back with Escape and Backspace', () => {
    const { onBack, onStart } = renderSelect();

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    fireEvent.keyDown(window, { key: 'Backspace', code: 'Backspace' });

    expect(onBack).toHaveBeenCalledTimes(2);
    expect(onStart).not.toHaveBeenCalled();
  });
});
