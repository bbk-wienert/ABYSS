export interface LevelPipsProps {
  /** Filled pips. */
  readonly level: number;
  readonly max: number;
  /** Pips filled before an upgrade; the new ones are marked (UI 10.2 "alt → neu"). */
  readonly from?: number;
}

/**
 * Stage pips (UI 5.2: ●●●○○). Decorative; the owner provides the accessible
 * text ("Stufe 3 von 5"). New pips of an upgrade differ by shape, not colour.
 */
export function LevelPips({ level, max, from }: LevelPipsProps) {
  const count = Math.max(0, Math.min(max, 10));
  return (
    <span className="pips" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const filled = index < level;
        const isNew = filled && from !== undefined && index >= from;
        return <span key={index} className={isNew ? 'pip is-new' : filled ? 'pip is-on' : 'pip'} />;
      })}
    </span>
  );
}
