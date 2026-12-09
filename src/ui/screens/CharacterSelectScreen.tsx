import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { PATH_IDS, PATH_RESOURCE, type ClassId, type PathId } from '@/shared/canon';
import type { AbilityDef, ClassDef, ContentRegistry } from '@/shared/content';
import { Button } from '../components/Button';
import { KeyHint } from '../components/KeyHint';
import { Tabs } from '../components/Tabs';
import { useWindowKeyDown } from '../components/keyboard';
import { tabHotkeyDelta, tabPanelId, type TabItem } from '../components/tabKeys';
import { useContent } from '../content/contentContext';
import { monogram, signOf, textOrKey } from '../content/contentLabels';
import { formatDecimal, formatInteger } from '../text/format';
import { formatText, uiText } from '../text/uiText';

export interface CharacterSelectScreenProps {
  /** Pre-selected class: the last one played, else the first starter class (UI 8.6). */
  readonly initialClassId?: ClassId;
  onStart(classId: ClassId): void;
  onBack(): void;
}

const text = uiText.characterSelect;
const ID_PREFIX = 'character-select';

/** Starter classes in path order (M2: no locked classes in the grid, UI 8.6). */
function selectableClasses(registry: ContentRegistry): readonly ClassDef[] {
  const starters = registry.all('class').filter((definition) => definition.isStarter);
  return [...starters].sort((a, b) => PATH_IDS.indexOf(a.path) - PATH_IDS.indexOf(b.path));
}

/**
 * Character selection (`screen.character_select`, UI_UX_GUIDELINES.md 8.6, M2):
 * the starter classes with a static portrait and their preview data from the
 * content registry. The region selection is skipped (UI O2), so the main action
 * is "Aufbrechen". Keys: Q/E path, arrows class, Enter start, Esc/Backspace back.
 */
export function CharacterSelectScreen({ initialClassId, onStart, onBack }: CharacterSelectScreenProps) {
  const registry = useContent();
  const classes = selectableClasses(registry);
  const firstClass = classes.find((definition) => definition.id === initialClassId) ?? classes[0];
  const [selectedId, setSelectedId] = useState<ClassId | undefined>(firstClass?.id);
  const radioRefs = useRef(new Map<ClassId, HTMLButtonElement>());
  const titleId = useId();
  const detailTitleId = useId();

  const selected = classes.find((definition) => definition.id === selectedId) ?? classes[0];
  const paths: readonly TabItem<PathId>[] = PATH_IDS.flatMap((path) => {
    const count = classes.filter((definition) => definition.path === path).length;
    return count === 0
      ? []
      : [{ id: path, label: textOrKey(`path.${path}.name`), badge: formatText(text.pathCount, { count }) }];
  });

  // The focus follows the selection (arrows, Q/E), so Enter always starts the shown class.
  useEffect(() => {
    if (selectedId !== undefined) {
      radioRefs.current.get(selectedId)?.focus({ preventScroll: true });
    }
  }, [selectedId]);

  const selectPath = (path: PathId): void => {
    const first = classes.find((definition) => definition.path === path);
    if (first !== undefined) {
      setSelectedId(first.id);
    }
  };

  const start = (): void => {
    if (selected !== undefined) {
      onStart(selected.id);
    }
  };

  useWindowKeyDown((event) => {
    if (event.repeat) {
      return;
    }
    if (event.key === 'Escape' || (event.key === 'Backspace' && !(event.target instanceof HTMLInputElement))) {
      event.preventDefault();
      onBack();
      return;
    }
    const delta = tabHotkeyDelta(event);
    if (delta !== 0 && selected !== undefined) {
      event.preventDefault();
      const index = paths.findIndex((path) => path.id === selected.path);
      const next = paths[(index + delta + paths.length) % paths.length];
      if (next !== undefined) {
        selectPath(next.id);
      }
    }
  });

  const handleGridKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) {
        start();
      }
      return;
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step === undefined || selected === undefined) {
      return;
    }
    event.preventDefault();
    const index = classes.indexOf(selected);
    const next = classes[(index + step + classes.length) % classes.length];
    if (next !== undefined) {
      setSelectedId(next.id);
    }
  };

  const pathClasses = classes.filter((definition) => definition.path === selected?.path);

  return (
    <main className="screen" aria-labelledby={titleId}>
      <div className="page">
        <header className="screen-header">
          <Button
            variant="secondary"
            aria-keyshortcuts="Escape"
            trailing={<KeyHint label={uiText.common.backKeyHint} />}
            onPress={onBack}
          >
            {uiText.common.back}
          </Button>
          <h1 id={titleId} className="screen-header__title">
            {text.title}
          </h1>
        </header>

        {selected === undefined ? null : (
          <>
            <Tabs label={text.pathsLabel} items={paths} selected={selected.path} onSelect={selectPath} idPrefix={ID_PREFIX} />
            <p className="muted">{textOrKey(`path.${selected.path}.rule`)}</p>
            <div
              className="select"
              id={tabPanelId(ID_PREFIX)}
              role="tabpanel"
              aria-labelledby={`${ID_PREFIX}-tab-${selected.path}`}
            >
              <div role="radiogroup" aria-label={text.classesLabel} className="select__grid" onKeyDown={handleGridKeyDown}>
                {pathClasses.map((definition) => {
                  const name = textOrKey(definition.nameKey);
                  const isSelected = definition.id === selected.id;
                  return (
                    <button
                      key={definition.id}
                      ref={(element) => {
                        if (element === null) {
                          radioRefs.current.delete(definition.id);
                        } else {
                          radioRefs.current.set(definition.id, element);
                        }
                      }}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      className="select__class"
                      onClick={() => setSelectedId(definition.id)}
                    >
                      <span className="glyph" aria-hidden="true">
                        {monogram(name)}
                      </span>
                      {name}
                    </button>
                  );
                })}
              </div>
              <ClassDetail registry={registry} definition={selected} titleId={detailTitleId} />
            </div>
          </>
        )}

        <footer className="screen-footer">
          <p className="key-hints">{text.keyHints}</p>
          <Button
            variant="primary"
            isDisabled={selected === undefined}
            aria-keyshortcuts="Enter"
            trailing={<KeyHint label={uiText.common.keyEnter} />}
            onPress={start}
          >
            {text.embark}
          </Button>
        </footer>
      </div>
    </main>
  );
}

interface ClassDetailProps {
  readonly registry: ContentRegistry;
  readonly definition: ClassDef;
  readonly titleId: string;
}

function ClassDetail({ registry, definition, titleId }: ClassDetailProps) {
  const name = textOrKey(definition.nameKey);
  const weapon = registry.find('weapon', definition.startWeaponId);
  const resource = PATH_RESOURCE[definition.path];
  const specializations = definition.specializations.map(
    (id) => registry.find('specialization', id)?.nameKey ?? `specialization.${id}.name`,
  );

  return (
    <section className="select__detail" aria-labelledby={titleId}>
      <div className="select__head">
        <span className="portrait" role="img" aria-label={formatText(text.portraitLabel, { name })}>
          {monogram(name)}
        </span>
        <div>
          <h2 id={titleId} className="title">
            {name}
          </h2>
          <p className="muted">{textOrKey(`path.${definition.path}.name`)}</p>
          <p>{textOrKey(definition.descriptionKey)}</p>
        </div>
      </div>
      <dl className="facts">
        <Fact label={text.pathResource}>
          {textOrKey(`resource.${resource}.name`)} – {textOrKey(`resource.${resource}.rule`)}
        </Fact>
        <Fact label={text.startWeapon}>
          {weapon === undefined
            ? text.missing
            : formatText(text.weaponWithFamily, {
                name: textOrKey(weapon.nameKey),
                family: textOrKey(`family.${weapon.family}.name`),
              })}
        </Fact>
        <AbilityFact
          label={text.classAbility}
          keyLabel={uiText.common.keyRightMouse}
          ability={definition.classAbilityId === undefined ? undefined : registry.find('ability', definition.classAbilityId)}
        />
        <AbilityFact
          label={text.ultimate}
          keyLabel={uiText.common.keyUltimate}
          ability={definition.ultimateId === undefined ? undefined : registry.find('ability', definition.ultimateId)}
        />
        {definition.primarySchool === undefined ? null : (
          <Fact label={text.schools}>
            {definition.secondarySchool === undefined
              ? formatText(text.schoolsValue, { primary: textOrKey(`school.${definition.primarySchool}.name`) })
              : formatText(text.schoolsValueSecondary, {
                  primary: textOrKey(`school.${definition.primarySchool}.name`),
                  secondary: textOrKey(`school.${definition.secondarySchool}.name`),
                })}
          </Fact>
        )}
        {definition.attributeModifiers.length === 0 ? null : (
          <Fact label={text.attributes}>
            {definition.attributeModifiers
              .map((modifier) => {
                const attribute = textOrKey(`attribute.${modifier.attribute}.name`);
                return modifier.mode === 'add'
                  ? formatText(text.attributeAdd, {
                      name: attribute,
                      sign: signOf(modifier.value),
                      value: formatDecimal(Math.abs(modifier.value)),
                    })
                  : formatText(text.attributeMultiply, {
                      name: attribute,
                      sign: signOf(modifier.value - 1),
                      value: formatInteger(Math.abs(modifier.value - 1) * 100),
                    });
              })
              .join(' · ')}
          </Fact>
        )}
        <Fact label={text.specializations}>
          {specializations.length === 0
            ? text.specializationsEmpty
            : `${specializations.map(textOrKey).join(', ')} – ${text.specializationsHint}`}
        </Fact>
      </dl>
    </section>
  );
}

function Fact({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="facts__row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface AbilityFactProps {
  readonly label: string;
  readonly keyLabel: string;
  readonly ability: AbilityDef | undefined;
}

/** Name, key, cost and cooldown of stage 1 (data values, formatted only). */
function AbilityFact({ label, keyLabel, ability }: AbilityFactProps) {
  if (ability === undefined) {
    return <Fact label={label}>{text.missing}</Fact>;
  }
  const stage = ability.levels[0];
  const parts = [textOrKey(ability.nameKey), formatText(text.keyLabel, { key: keyLabel })];
  if (stage?.cost !== undefined) {
    parts.push(
      formatText(text.cost, {
        amount: formatInteger(stage.cost.amount),
        resource: textOrKey(`resource.${stage.cost.resource}.name`),
      }),
    );
  }
  if (stage !== undefined && stage.cooldown > 0) {
    parts.push(formatText(text.cooldown, { value: formatDecimal(stage.cooldown) }));
  }
  return (
    <Fact label={label}>
      {parts.join(' · ')}
      <span className="facts__note">{textOrKey(ability.descriptionKey)}</span>
    </Fact>
  );
}
