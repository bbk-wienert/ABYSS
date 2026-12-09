// Drawing kit for the UI atlas (icons 24 × 24, portraits 64 × 64; ART 8.3). Shapes are painted
// as masks and shaded with light from the top left; glows are layered from the edge inwards.
// Category markers (school badge, technique frame, stone plate, rarity pips, evolution spark)
// follow ART 8.3. Pure, no Node APIs.

import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';

export const ICON_SIZE = 24;
export const PORTRAIT_SIZE = 64;

export type Point = readonly [number, number];
export type MaskPainter = (m: Canvas) => void;

/** Even-odd polygon fill, tested at pixel centres. */
export function polygon(c: Canvas, points: readonly Point[], color: number): void {
  const ys = points.map((p) => p[1]);
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const y1 = Math.min(c.height - 1, Math.ceil(Math.max(...ys)));
  for (let y = y0; y <= y1; y++) {
    const cy = y + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i] as Point;
      const b = points[(i + 1) % points.length] as Point;
      if ((a[1] <= cy && b[1] > cy) || (b[1] <= cy && a[1] > cy)) {
        xs.push(a[0] + ((cy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const from = Math.ceil((xs[i] ?? 0) - 0.5);
      const to = Math.floor((xs[i + 1] ?? 0) - 0.5);
      for (let x = from; x <= to; x++) c.set(x, y, color);
    }
  }
}

/** Ring between two radii around a (possibly half-integer) centre. */
export function ring(c: Canvas, cx: number, cy: number, outer: number, inner: number, color: number): void {
  for (let y = Math.floor(cy - outer - 1); y <= Math.ceil(cy + outer + 1); y++) {
    for (let x = Math.floor(cx - outer - 1); x <= Math.ceil(cx + outer + 1); x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= outer + 0.3 && d > inner + 0.3) c.set(x, y, color);
    }
  }
}

export interface Tones {
  readonly hi: number;
  readonly mid: number;
  readonly lo: number;
}

/**
 * Pen on one canvas: token lookup, shaded shapes, glows and the category markers.
 * All colours are palette tokens (`base.gold_500`, `damage.fire`).
 */
export class Pen {
  readonly c: Canvas;
  readonly p: Palette;

  constructor(c: Canvas, p: Palette) {
    this.c = c;
    this.p = p;
  }

  i(token: string): number {
    return this.p.index(token);
  }

  tones(hi: string, mid: string, lo: string): Tones {
    return { hi: this.i(hi), mid: this.i(mid), lo: this.i(lo) };
  }

  mask(paint: MaskPainter): Canvas {
    const m = new Canvas(this.c.width, this.c.height);
    paint(m);
    return m;
  }

  /**
   * Fills a mask with three tones: top/left edge `hi`, bottom/right edge `lo`, rest `mid`.
   * One-pixel-thin parts (both edges) stay `mid`.
   */
  shape(t: Tones, paint: MaskPainter): Canvas {
    const m = this.mask(paint);
    for (let y = 0; y < m.height; y++) {
      for (let x = 0; x < m.width; x++) {
        if (m.get(x, y) === 0) continue;
        const lit = m.get(x - 1, y) === 0 || m.get(x, y - 1) === 0;
        const shade = m.get(x + 1, y) === 0 || m.get(x, y + 1) === 0;
        this.c.set(x, y, lit && !shade ? t.hi : shade && !lit ? t.lo : t.mid);
      }
    }
    return m;
  }

  /** Flat fill of a mask. */
  fill(token: string, paint: MaskPainter): Canvas {
    const m = this.mask(paint);
    const color = this.i(token);
    for (let i = 0; i < m.data.length; i++) if (m.data[i] !== 0) this.c.data[i] = color;
    return m;
  }

  /** Glow: `tokens[0]` on the edge of the mask, later tokens deeper inside (bright core). */
  glow(tokens: readonly string[], paint: MaskPainter): Canvas {
    const m = this.mask(paint);
    m.layerByDepth(tokens.map((t) => this.i(t)));
    this.c.blit(m, 0, 0);
    return m;
  }

  px(x: number, y: number, token: string): void {
    this.c.set(x, y, this.i(token));
  }

  /** Pixels from a character grid; `legend` maps characters to tokens. */
  grid(x: number, y: number, rows: readonly string[], legend: Readonly<Record<string, string>>): void {
    this.c.grid(x, y, rows, this.p.legend(legend));
  }

  line(x0: number, y0: number, x1: number, y1: number, token: string, thickness = 1): void {
    this.c.line(x0, y0, x1, y1, this.i(token), thickness);
  }

  outline(token = 'base.black', diagonal = false): void {
    this.c.outline(this.i(token), diagonal);
  }

  /** Copies another canvas on top, with a black outline around it first (sticker look). */
  stamp(source: Canvas, x = 0, y = 0): void {
    const holder = new Canvas(this.c.width, this.c.height);
    holder.blit(source, x, y);
    holder.outline(this.i('base.black'));
    this.c.blit(holder, 0, 0);
  }
}

export function newPen(p: Palette, size = ICON_SIZE): Pen {
  return new Pen(new Canvas(size, size), p);
}

/**
 * Recolours the pixels of `mask` within `depth` pixels of its upper-left boundary (bevelled
 * cutting edge lit from the top left), shaded like `Pen.shape`.
 */
export function bevel(pen: Pen, mask: Canvas, depth: number, t: Tones): void {
  const edge = new Canvas(mask.width, mask.height);
  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      if (mask.get(x, y) === 0) continue;
      for (let d = 1; d <= depth; d++) {
        if (mask.get(x - d, y - d) === 0 || mask.get(x - d, y) === 0 || mask.get(x, y - d) === 0) {
          edge.set(x, y, 1);
          break;
        }
      }
    }
  }
  pen.shape(t, (m) => m.blit(edge, 0, 0));
}

// ---------------------------------------------------------------------------------------
// Diagonal weapons: handle bottom left, tip top right (axis x + y = k)
// ---------------------------------------------------------------------------------------

/**
 * Band along the diagonal x + y = k: columns x0..x1, cross offsets v0..v1 (v = x + y - k,
 * negative = upper left). Shaded by v: v0 lit, v1 shadowed.
 */
export function diagBand(pen: Pen, k: number, x0: number, x1: number, v0: number, v1: number, t: Tones): void {
  for (let x = x0; x <= x1; x++) {
    for (let v = v0; v <= v1; v++) {
      const color = v0 === v1 ? t.mid : v === v0 ? t.hi : v === v1 ? t.lo : t.mid;
      pen.c.set(x, k + v - x, color);
    }
  }
}

/** Cross bar perpendicular to the diagonal through (cx, cy), `half` pixels each way. */
export function diagCross(pen: Pen, cx: number, cy: number, half: number, t: Tones): void {
  for (let s = -half; s <= half; s++) {
    pen.c.set(cx + s, cy + s, s < 0 ? t.hi : s > 0 ? t.lo : t.mid);
    pen.c.set(cx + s + 1, cy + s, s < 0 ? t.hi : t.mid);
  }
}

// ---------------------------------------------------------------------------------------
// Category markers (ART 8.3)
// ---------------------------------------------------------------------------------------

/** Four-ray spark (evolutions, ultimates): 5 × 5 around (cx, cy). */
export function sparkStar(pen: Pen, cx: number, cy: number, big = false): void {
  const star = new Canvas(pen.c.width, pen.c.height);
  const core = pen.i('base.spark_100');
  const ray = pen.i('base.spark_300');
  const tip = pen.i('base.spark_500');
  const reach = big ? 3 : 2;
  for (let d = 1; d <= reach; d++) {
    const color = d === reach ? tip : ray;
    star.set(cx + d, cy, color);
    star.set(cx - d, cy, color);
    star.set(cx, cy + d, color);
    star.set(cx, cy - d, color);
  }
  star.set(cx, cy, core);
  pen.stamp(star);
}

export type SchoolGlyph = 'elemental_magic' | 'chaos_magic' | 'shadow_magic';

const SCHOOL_GLYPHS: Readonly<Record<SchoolGlyph, { rows: readonly string[]; legend: Readonly<Record<string, string>> }>> = {
  // Triangle with three segments: lightning top, fire bottom left, frost bottom right (ART 3.3.5).
  elemental_magic: {
    rows: ['..y..', '.yyy.', '.f.c.', 'ff.cc', 'ffccc'],
    legend: { y: 'damage.lightning', f: 'damage.fire', c: 'damage.frost' },
  },
  chaos_magic: {
    rows: ['c.c.c', '.ccc.', 'cc.cc', '.ccc.', 'c.c.c'],
    legend: { c: 'damage.chaos' },
  },
  shadow_magic: {
    rows: ['.sss.', 'sss..', 'ss...', 'sss..', '.sss.'],
    legend: { s: 'damage.shadow' },
  },
};

/** Spark rays around a badge centred at (18, 18): marks ultimates. */
function ultimateRays(badge: Pen, reach: number): void {
  for (let d = 1; d <= 3; d++) {
    const token = d === 3 ? 'base.spark_100' : 'base.spark_300';
    badge.px(18, 18 - reach - d, token);
    badge.px(18 - reach - d, 18, token);
    if (d < 3) badge.px(18 - reach - d + 2, 18 - reach - d + 2, token);
  }
}

/** Round school badge bottom right (spells). Ultimates: spark rim and spark rays. */
export function schoolBadge(pen: Pen, school: SchoolGlyph, ultimate: boolean): void {
  const badge = new Pen(new Canvas(pen.c.width, pen.c.height), pen.p);
  if (ultimate) ultimateRays(badge, 4);
  badge.fill('base.anthracite_900', (m) => m.ellipse(18, 18, 4, 4, 1));
  const rim = ultimate ? 'base.spark_300' : `school.${school}`;
  badge.fill(rim, (m) => ring(m, 18, 18, 4, 3, 1));
  const glyph = SCHOOL_GLYPHS[school];
  badge.grid(16, 16, glyph.rows, glyph.legend);
  pen.stamp(badge.c);
}

/** Square technique frame bottom right with a small blade glyph. */
export function techniqueBadge(pen: Pen, ultimate: boolean): void {
  const badge = new Pen(new Canvas(pen.c.width, pen.c.height), pen.p);
  if (ultimate) ultimateRays(badge, 4);
  badge.fill(ultimate ? 'base.spark_300' : 'base.gold_500', (m) => m.rect(14, 14, 9, 9, 1));
  badge.fill('base.anthracite_900', (m) => m.rect(15, 15, 7, 7, 1));
  badge.grid(16, 16, ['....b', '...b.', 'gbb..', '.g...', 'g.g..'], { b: 'base.bone_100', g: 'base.gold_400' });
  pen.stamp(badge.c);
}

/** Stone plate behind passive symbols; magic passives use a violet slab. */
export function stonePlate(pen: Pen, magic: boolean): void {
  const t = magic
    ? pen.tones('base.violet_600', 'base.violet_800', 'base.violet_900')
    : pen.tones('base.anthracite_500', 'base.anthracite_700', 'base.anthracite_800');
  pen.shape(t, (m) => {
    m.rect(3, 2, 18, 20, 1);
    m.rect(2, 3, 20, 18, 1);
  });
  // Chiselled inner groove.
  const groove = magic ? 'base.violet_900' : 'base.anthracite_800';
  for (let x = 5; x <= 18; x++) {
    pen.px(x, 4, groove);
    pen.px(x, 19, magic ? 'base.violet_700' : 'base.anthracite_600');
  }
  for (let y = 5; y <= 18; y++) {
    pen.px(4, y, groove);
    pen.px(19, y, magic ? 'base.violet_700' : 'base.anthracite_600');
  }
}

export type RelicRarity = 'common' | 'rare' | 'epic' | 'legendary';

export const RARITY_PIPS: Readonly<Record<RelicRarity, number>> = { common: 0, rare: 1, epic: 2, legendary: 3 };

/** Rarity pips bottom right (ART 3.3.3: rare 1, epic 2, legendary 3), small diamonds. */
export function rarityPips(pen: Pen, rarity: RelicRarity): void {
  const count = RARITY_PIPS[rarity];
  if (count === 0) return;
  const pips = new Canvas(pen.c.width, pen.c.height);
  const color = pen.i(`rarity.${rarity}`);
  const light = pen.i('base.bone_050');
  for (let n = 0; n < count; n++) {
    const cx = 20 - n * 4;
    const cy = 20;
    pips.set(cx, cy - 1, light);
    pips.set(cx - 1, cy, color);
    pips.set(cx, cy, color);
    pips.set(cx + 1, cy, color);
    pips.set(cx, cy + 1, color);
  }
  pen.stamp(pips);
}
