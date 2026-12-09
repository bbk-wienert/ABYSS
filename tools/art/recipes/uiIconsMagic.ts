// Ability icons 24 × 24 (ART 8.3): spells show their effect with the school glyph in a round
// badge bottom right, techniques a square badge. Ultimates have a spark-coloured badge rim,
// evolutions the spark top left. IDs: src/data/abilities.ts (spells, class abilities,
// ultimates) plus the planned MVP evolutions (`abilityEvolutions[].resultId`).

import type { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { newPen, polygon, ring, schoolBadge, sparkStar, techniqueBadge, type Pen, type Point, type SchoolGlyph } from './uiKit.ts';

const FIRE = ['base.ember_700', 'damage.fire', 'base.ember_300', 'base.spark_100'] as const;
const FIRE_SMALL = ['base.ember_700', 'damage.fire', 'base.spark_300'] as const;
const FROST = ['base.blue_600', 'damage.frost', 'base.blue_300', 'base.bone_050'] as const;
/** Thin shapes: bright edge, otherwise they read dark. */
const FROST_THIN = ['damage.frost', 'base.blue_300', 'base.bone_050'] as const;
const ORB = ['base.blue_400', 'damage.lightning', 'base.bone_050'] as const;
const LIGHTNING = ['base.gold_600', 'damage.lightning', 'base.bone_050'] as const;
const CHAOS = ['base.violet_600', 'damage.chaos', 'danger_alt.rim_inner'] as const;
const SHADOW = ['base.violet_800', 'base.violet_400', 'damage.shadow', 'base.bone_100'] as const;
const RADIANT = ['base.gold_600', 'damage.radiant', 'base.spark_300', 'base.spark_100'] as const;

/** Comet: glowing head with a tapered trail towards (tx, ty). */
function comet(pen: Pen, hx: number, hy: number, r: number, tx: number, ty: number, tones: readonly string[]): void {
  const dx = hx - tx;
  const dy = hy - ty;
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * r * 0.9;
  const ny = (dx / len) * r * 0.9;
  pen.glow(tones.slice(0, 2), (m) => polygon(m, [[hx + nx, hy + ny], [tx, ty], [hx - nx, hy - ny]], 1));
  pen.glow(tones, (m) => m.ellipse(hx, hy, r, r, 1));
}

/** Zigzag bolt through the points, `width` 1 or 2, white core on wide bolts. */
function bolt(pen: Pen, points: readonly Point[], width: number): void {
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i] as Point;
    const [bx, by] = points[i + 1] as Point;
    pen.line(ax, ay, bx, by, 'damage.lightning', width);
  }
  if (width > 1) {
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, ay] = points[i] as Point;
      const [bx, by] = points[i + 1] as Point;
      pen.line(ax, ay, bx, by, 'base.bone_050');
    }
  }
}

function spark(pen: Pen, x: number, y: number, tones: readonly string[]): void {
  pen.glow(tones, (m) => {
    m.rect(x - 1, y - 1, 3, 3, 1);
    m.set(x, y - 2, 1);
    m.set(x, y + 2, 1);
    m.set(x - 2, y, 1);
    m.set(x + 2, y, 1);
  });
}

/** Crescent: disc minus a shifted disc. */
function crescent(pen: Pen, tones: readonly string[], cx: number, cy: number, r: number, ox: number, oy: number, r2 = r): void {
  const outer = pen.mask((m) => m.ellipse(cx, cy, r, r, 1));
  const cut = pen.mask((m) => m.ellipse(cx + ox, cy + oy, r2, r2, 1));
  pen.glow(tones, (m) => {
    for (let i = 0; i < m.data.length; i++) if (outer.data[i] !== 0 && cut.data[i] === 0) m.data[i] = 1;
  });
}

function shard(pen: Pen, x: number, y: number, dx: number, dy: number, len: number, tones: readonly string[]): void {
  const n = Math.hypot(dx, dy);
  const ux = dx / n;
  const uy = dy / n;
  const w = 1.6;
  pen.glow(tones, (m) =>
    polygon(m, [[x + ux * len, y + uy * len], [x - uy * w, y + ux * w], [x - ux * len * 0.5, y - uy * len * 0.5], [x + uy * w, y - ux * w]], 1),
  );
}

interface AbilityIcon {
  readonly badge: { readonly kind: 'spell'; readonly school: SchoolGlyph } | { readonly kind: 'technique' };
  readonly ultimate?: true;
  readonly evolved?: true;
  readonly paint: (pen: Pen) => void;
}

const ELEMENTAL = { kind: 'spell', school: 'elemental_magic' } as const;

const ABILITY_ICONS: Readonly<Record<string, AbilityIcon>> = {
  ember_volley: {
    badge: ELEMENTAL,
    paint: (pen) => {
      comet(pen, 9, 5, 1.6, 2, 11, FIRE_SMALL);
      comet(pen, 18, 11, 1.6, 11, 17, FIRE_SMALL);
      comet(pen, 15, 6, 2.6, 4, 17, FIRE);
    },
  },
  flame_pillar: {
    badge: ELEMENTAL,
    paint: (pen) => {
      pen.glow(['base.rust_700', 'base.ember_700'], (m) => m.ellipse(10.5, 19, 8, 2.5, 1));
      pen.glow(FIRE, (m) =>
        polygon(m, [[10, 1], [12, 5], [15, 3], [15, 9], [16, 19], [5, 19], [6, 10], [4, 5], [8, 7]], 1),
      );
      pen.px(10, 14, 'base.spark_100');
      pen.px(10, 15, 'base.spark_100');
    },
  },
  frost_ring: {
    badge: ELEMENTAL,
    paint: (pen) => {
      pen.glow(FROST_THIN, (m) => {
        for (let y = 0; y < 24; y++) {
          for (let x = 0; x < 24; x++) {
            const d = ((x - 11.5) / 10) ** 2 + ((y - 13) / 7) ** 2;
            const e = ((x - 11.5) / 6) ** 2 + ((y - 13) / 3.2) ** 2;
            if (d <= 1 && e > 1) m.set(x, y, 1);
          }
        }
      });
      for (const [x, y, h] of [[3, 11, 5], [11, 7, 6], [19, 11, 5]] as const) {
        pen.glow(FROST_THIN, (m) => polygon(m, [[x + 0.5, y - h], [x + 2.5, y + 1], [x + 0.5, y + 3], [x - 1.5, y + 1]], 1));
      }
    },
  },
  hail_shards: {
    badge: ELEMENTAL,
    paint: (pen) => {
      shard(pen, 15, 5, 1, -0.7, 5, FROST_THIN);
      shard(pen, 9, 6, 0.4, -1, 4.5, FROST_THIN);
      shard(pen, 17, 12, 1, -0.2, 4.5, FROST_THIN);
      shard(pen, 8, 14, 1, -1, 3.5, FROST_THIN);
      pen.px(3, 20, 'base.blue_300');
      pen.px(4, 19, 'damage.frost');
    },
  },
  arc_lightning: {
    badge: ELEMENTAL,
    paint: (pen) => {
      bolt(pen, [[3, 18], [7, 12], [5, 11], [10, 5]], 2);
      bolt(pen, [[10, 5], [14, 9], [15, 6], [20, 10]], 2);
      bolt(pen, [[20, 10], [18, 13], [21, 14]], 1);
      spark(pen, 10, 5, LIGHTNING);
      spark(pen, 20, 10, LIGHTNING);
      spark(pen, 3, 18, LIGHTNING);
    },
  },
  storm_orbs: {
    badge: ELEMENTAL,
    paint: (pen) => {
      // Dashed orbit.
      pen.fill('base.blue_400', (m) => {
        ring(m, 11.5, 11.5, 8.5, 7.5, 1);
        for (let y = 0; y < 24; y++) {
          for (let x = 0; x < 24; x++) {
            const a = Math.atan2(y - 11.5, x - 11.5);
            if (Math.floor(((a + Math.PI) / (2 * Math.PI)) * 16) % 2 === 1) m.set(x, y, 0);
          }
        }
      });
      pen.glow(['base.blue_700', 'base.blue_400'], (m) => m.ellipse(11.5, 11.5, 2, 2, 1));
      for (const [x, y] of [[11.5, 3.5], [3.5, 9], [10, 19.5], [19.5, 8]] as const) pen.glow(ORB, (m) => m.ellipse(x, y, 3, 3, 1));
    },
  },
  chaos_bolt: {
    badge: { kind: 'spell', school: 'chaos_magic' },
    paint: (pen) => {
      pen.glow(['base.violet_700', 'base.violet_400'], (m) =>
        polygon(m, [[13, 8], [9, 10], [7, 9], [5, 14], [2, 13], [3, 20], [6, 16], [8, 17], [11, 13], [14, 12]], 1),
      );
      pen.glow(CHAOS, (m) =>
        polygon(m, [[16, 1], [17, 6], [22, 4], [19, 9], [23, 12], [17, 12], [15, 16], [13, 11], [9, 10], [13, 7]], 1),
      );
      pen.line(14, 6, 18, 10, 'base.violet_600');
    },
  },
  umbral_bolt: {
    badge: { kind: 'spell', school: 'shadow_magic' },
    paint: (pen) => {
      pen.glow(['base.violet_900', 'base.violet_700'], (m) => polygon(m, [[12, 7], [2, 19], [5, 19], [15, 11]], 1));
      pen.glow(['base.violet_900', 'base.violet_800'], (m) => polygon(m, [[11, 5], [4, 10], [12, 9]], 1));
      pen.glow(SHADOW, (m) => m.ellipse(15, 8, 4.5, 4.5, 1));
      pen.fill('base.void', (m) => m.ellipse(15.5, 7.5, 1.5, 1.5, 1));
    },
  },
  element_shift: {
    badge: ELEMENTAL,
    paint: (pen) => {
      // Three element stones turning around a centre, linked by curved arrows.
      pen.fill('base.ash_500', (m) => ring(m, 11.5, 10.5, 7.5, 6.5, 1));
      pen.glow(['damage.lightning', 'base.bone_050'], (m) => m.ellipse(4.5, 7, 3, 3, 1));
      pen.glow(FROST_THIN, (m) => m.ellipse(18.5, 7, 3, 3, 1));
      pen.glow(['damage.fire', 'base.ember_300', 'base.spark_100'], (m) => m.ellipse(10, 18, 3, 3, 1));
      // Arrow heads (clockwise).
      pen.grid(10, 2, ['b..', 'bb.', 'b..'], { b: 'base.bone_100' });
      pen.grid(16, 13, ['bbb', '.b.'], { b: 'base.bone_100' });
      pen.grid(4, 13, ['.b.', 'bbb'].reverse(), { b: 'base.bone_100' });
    },
  },
  triune_cataclysm: {
    badge: ELEMENTAL,
    ultimate: true,
    paint: (pen) => {
      // Three-coloured starburst: one spiked sector per element around a white core.
      const cx = 10.5;
      const cy = 10.5;
      const sector = (from: number, tones: readonly string[]): void => {
        pen.glow(tones, (m) => {
          for (let y = 0; y < 24; y++) {
            for (let x = 0; x < 24; x++) {
              const a = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
              const rel = (((a - from) % 360) + 360) % 360;
              const reach = 7 + (Math.cos(((rel - 20) * Math.PI) / 20) > 0.55 ? 3.5 : 0);
              if (rel < 120 && Math.hypot(x - cx, y - cy) <= reach) m.set(x, y, 1);
            }
          }
        });
      };
      sector(-150, LIGHTNING);
      sector(-30, FROST);
      sector(90, FIRE);
      pen.glow(['base.spark_300', 'base.spark_100'], (m) => m.ellipse(cx, cy, 2.5, 2.5, 1));
    },
  },
  sickle_wave: {
    badge: ELEMENTAL,
    paint: (pen) => {
      crescent(pen, FIRE, 12, 11, 9, -5, 0, 8.5);
      pen.glow(['base.ember_700', 'base.ember_500'], (m) => {
        m.line(2, 6, 5, 7, 1);
        m.line(1, 11, 5, 11, 1);
        m.line(2, 16, 5, 15, 1);
      });
    },
  },
  accord: {
    badge: ELEMENTAL,
    ultimate: true,
    paint: (pen) => {
      // Blade point down inside a ring of resonance.
      pen.fill('base.violet_700', (m) => ring(m, 11.5, 11, 9.5, 7.5, 1));
      pen.fill('resource.resonance', (m) => ring(m, 11.5, 11, 9, 8, 1));
      for (const [x, y] of [[11, 1], [2, 11], [20, 11], [5, 4], [18, 4]] as const) pen.px(x, y, 'base.spark_300');
      pen.shape(pen.tones('base.bone_050', 'base.ash_400', 'base.ash_600'), (m) => {
        m.rect(10, 7, 3, 12, 1);
        m.set(11, 19, 1);
      });
      pen.line(11, 8, 11, 17, 'damage.frost');
      pen.px(11, 12, 'damage.fire');
      pen.px(11, 15, 'damage.lightning');
      pen.shape(pen.tones('base.gold_300', 'base.gold_500', 'base.gold_700'), (m) => m.rect(7, 5, 9, 2, 1));
      pen.shape(pen.tones('base.rust_300', 'base.rust_500', 'base.rust_700'), (m) => m.rect(10, 2, 3, 3, 1));
      pen.px(11, 1, 'base.spark_100');
    },
  },
  rampart_sweep: {
    badge: { kind: 'technique' },
    paint: (pen) => {
      // Sweeping arc around a round shield.
      crescent(pen, ['base.ash_600', 'base.ash_400', 'base.bone_100'], 11.5, 11.5, 11, 2.5, 2.5, 9.5);
      pen.shape(pen.tones('base.gold_300', 'base.gold_500', 'base.gold_700'), (m) => m.ellipse(12.5, 12.5, 6, 6, 1));
      pen.shape(pen.tones('base.blood_500', 'base.blood_700', 'base.blood_800'), (m) => m.ellipse(12.5, 12.5, 4.5, 4.5, 1));
      pen.shape(pen.tones('base.gold_300', 'base.gold_500', 'base.gold_700'), (m) => m.ellipse(12.5, 12.5, 1.5, 1.5, 1));
    },
  },
  spark_cleave: {
    badge: { kind: 'technique' },
    ultimate: true,
    paint: (pen) => {
      crescent(pen, RADIANT, 13, 10, 11, -4, 4, 10);
      pen.line(3, 20, 7, 16, 'base.rust_500', 2);
      pen.line(6, 17, 16, 7, 'base.bone_100', 2);
      pen.line(7, 17, 16, 8, 'base.ash_500');
      pen.line(5, 15, 8, 18, 'base.gold_500');
      sparkStar(pen, 16, 7, true);
    },
  },
  // Planned MVP evolutions (MAGIC 15.1).
  ember_swarm: {
    badge: ELEMENTAL,
    evolved: true,
    paint: (pen) => {
      for (const [x, y, tx, ty] of [[14, 4, 10, 6], [20, 9, 19, 5], [17, 15, 20, 13], [10, 16, 13, 18], [5, 11, 5, 15], [12, 10, 9, 12]] as const) {
        comet(pen, x, y, 1.6, tx, ty, FIRE_SMALL);
      }
    },
  },
  storm_lattice: {
    badge: ELEMENTAL,
    evolved: true,
    paint: (pen) => {
      const nodes: readonly Point[] = [[11, 3], [20, 11], [11, 19], [3, 11]];
      bolt(pen, [[11, 3], [15, 8], [20, 11]], 1);
      bolt(pen, [[20, 11], [14, 14], [11, 19]], 1);
      bolt(pen, [[11, 19], [7, 14], [3, 11]], 1);
      bolt(pen, [[3, 11], [8, 7], [11, 3]], 1);
      bolt(pen, [[11, 3], [12, 11], [11, 19]], 2);
      bolt(pen, [[3, 11], [11, 10], [20, 11]], 2);
      for (const [x, y] of nodes) spark(pen, x, y, LIGHTNING);
    },
  },
  winter_crown: {
    badge: ELEMENTAL,
    evolved: true,
    paint: (pen) => {
      pen.glow(FROST, (m) =>
        polygon(m, [[3, 17], [3, 8], [7, 12], [8, 4], [11.5, 10], [15, 4], [16, 12], [20, 8], [20, 17]], 1),
      );
      pen.shape(pen.tones('base.blue_300', 'base.blue_500', 'base.blue_700'), (m) => m.rect(3, 15, 18, 3, 1));
      pen.px(8, 16, 'pickup.essence_glow');
      pen.px(11, 16, 'pickup.essence_glow');
      pen.px(15, 16, 'pickup.essence_glow');
    },
  },
};

export const ABILITY_ICON_IDS: readonly string[] = Object.keys(ABILITY_ICONS);

/** Abilities whose badge marks them as ultimate (checked against the class data in tests). */
export const ULTIMATE_ICON_IDS: readonly string[] = ABILITY_ICON_IDS.filter((id) => ABILITY_ICONS[id]?.ultimate);

export function abilityIcon(palette: Palette, id: string): Canvas {
  const recipe = ABILITY_ICONS[id];
  if (!recipe) throw new Error(`ability icon: unknown id "${id}"`);
  const pen = newPen(palette);
  recipe.paint(pen);
  pen.outline();
  if (recipe.badge.kind === 'spell') schoolBadge(pen, recipe.badge.school, recipe.ultimate === true);
  else techniqueBadge(pen, recipe.ultimate === true);
  if (recipe.evolved) sparkStar(pen, 3, 3);
  return pen.c;
}
