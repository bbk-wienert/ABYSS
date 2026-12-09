// Passive and relic icons 24 × 24 (ART 8.3). Passives: attribute symbol on a stone plate
// (magic passives on a violet slab); the rolled rarity is shown by the card frame, not the icon.
// Relics: the object itself with rarity pips bottom right (relic rarity is fixed per relic).
// IDs: src/data/passives.ts, src/data/magicPassives.ts, src/data/relics.ts.

import type { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { newPen, polygon, rarityPips, ring, stonePlate, type Pen, type RelicRarity } from './uiKit.ts';

const GOLD = ['base.gold_300', 'base.gold_500', 'base.gold_700'] as const;
const STEEL = ['base.bone_050', 'base.ash_400', 'base.ash_600'] as const;
const LEATHER = ['base.rust_300', 'base.rust_500', 'base.rust_700'] as const;
const FLAME = ['base.ember_500', 'base.spark_500', 'base.spark_300', 'base.spark_100'] as const;

type Painter = (pen: Pen) => void;

function heart(m: Canvas, cx: number, cy: number, r: number): void {
  m.ellipse(cx - r * 0.55, cy - r * 0.25, r * 0.6, r * 0.6, 1);
  m.ellipse(cx + r * 0.55, cy - r * 0.25, r * 0.6, r * 0.6, 1);
  polygon(m, [[cx - r * 1.15, cy - r * 0.1], [cx + r * 1.15, cy - r * 0.1], [cx, cy + r * 1.05]], 1);
}

function flame(pen: Pen, x: number, y: number, h: number): void {
  pen.glow(FLAME, (m) => polygon(m, [[x + 0.5, y - h], [x + 2.5, y - 1], [x + 2, y + 1], [x - 1, y + 1], [x - 1.5, y - 1]], 1));
}

// ---------------------------------------------------------------------------------------
// Passives (symbol on stone plate)
// ---------------------------------------------------------------------------------------

const PASSIVE_ICONS: Readonly<Record<string, { readonly magic: boolean; readonly paint: Painter }>> = {
  war_fervor: {
    magic: false,
    paint: (pen) => {
      // Crossed swords.
      for (const dir of [1, -1] as const) {
        const tipX = dir === 1 ? 17 : 6;
        const hiltX = dir === 1 ? 8 : 15;
        pen.line(tipX, 5, hiltX, 14, 'base.bone_100', 2);
        pen.line(tipX, 5, hiltX + dir, 14 - 1, 'base.ash_500');
        pen.line(hiltX - 2 * dir, 12, hiltX + 2 * dir, 16, 'base.gold_500', 1);
        pen.line(hiltX, 14, hiltX - 2 * dir, 17, 'base.rust_500', 2);
      }
      pen.line(6, 5, 15, 14, 'base.bone_100', 2);
      pen.px(11, 9, 'base.bone_050');
    },
  },
  vital_ember: {
    magic: false,
    paint: (pen) => {
      pen.shape(pen.tones('base.bone_100', 'base.blood_300', 'base.blood_400'), (m) => heart(m, 11.5, 11.5, 6));
      pen.glow(['base.ember_500', 'base.ember_300', 'base.spark_100'], (m) => polygon(m, [[11.5, 8.5], [13.5, 12.5], [11.5, 15], [9.5, 12.5]], 1));
      pen.px(8, 8, 'base.bone_050');
    },
  },
  mending_ash: {
    magic: false,
    paint: (pen) => {
      pen.shape(pen.tones('base.bone_050', 'pickup.heal', 'base.rot_400'), (m) => {
        m.rect(10, 5, 4, 13, 1);
        m.rect(5, 9, 14, 4, 1);
      });
      for (const [x, y] of [[6, 6], [17, 15], [16, 6]] as const) pen.px(x, y, 'base.ash_400');
      pen.px(7, 16, 'base.ash_500');
    },
  },
  fleetfoot: {
    magic: false,
    paint: (pen) => {
      // Boot with a wing at the heel and speed lines.
      pen.shape(pen.tones(...LEATHER), (m) => polygon(m, [[9, 5], [14, 5], [14, 12], [19, 14], [19, 18], [9, 18]], 1));
      pen.line(9, 17, 19, 17, 'base.anthracite_800');
      pen.line(9, 7, 14, 7, 'base.gold_500');
      pen.shape(pen.tones('base.bone_050', 'base.bone_100', 'base.ash_500'), (m) =>
        polygon(m, [[9, 8], [4, 5], [5, 8], [3, 9], [5, 11], [4, 13], [9, 12]], 1),
      );
      pen.line(4, 16, 7, 16, 'base.ash_400');
      pen.line(5, 18, 7, 18, 'base.ash_500');
    },
  },
  quick_hands: {
    magic: false,
    paint: (pen) => {
      // Fast swing: a blade with fading motion lines on its trailing side.
      pen.line(5, 13, 12, 5, 'base.anthracite_500');
      pen.line(6, 16, 14, 7, 'base.ash_600');
      pen.line(9, 18, 18, 7, 'base.bone_100', 2);
      pen.line(10, 18, 18, 8, 'base.ash_500');
      pen.line(6, 16, 10, 20, 'base.gold_500', 2);
      pen.line(7, 20, 5, 22 - 2, 'base.rust_500', 2);
    },
  },
  clear_mind: {
    magic: false,
    paint: (pen) => {
      // Cooldown dial: three quarters lit, one quarter still in shadow.
      pen.fill('base.blue_800', (m) => m.ellipse(11.5, 11.5, 7, 7, 1));
      pen.glow(['resource.mana', 'base.blue_300'], (m) => {
        m.ellipse(11.5, 11.5, 7, 7, 1);
        for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (x < 12 && y < 12) m.set(x, y, 0);
      });
      pen.fill('base.blue_300', (m) => ring(m, 11.5, 11.5, 7, 6, 1));
      pen.line(11, 11, 11, 5, 'base.bone_050');
      pen.line(12, 11, 16, 11, 'base.bone_050');
    },
  },
  wide_reach: {
    magic: false,
    paint: (pen) => {
      pen.fill('base.gold_500', (m) => ring(m, 11.5, 11.5, 3, 2, 1));
      const arrow = (cells: readonly string[], x: number, y: number): void =>
        pen.grid(x, y, cells, { g: 'base.gold_300', h: 'base.gold_500' });
      arrow(['..g..', '.ggg.', 'ggggg', '..h..', '..h..'], 9, 3);
      arrow(['..h..', '..h..', 'ggggg', '.ggg.', '..g..'], 9, 15);
      arrow(['..g..', '.gg..', 'ggghh', '.gg..', '..g..'], 3, 9);
      arrow(['..g..', '..gg.', 'hhggg', '..gg.', '..g..'], 15, 9);
    },
  },
  lingering: {
    magic: false,
    paint: (pen) => {
      // Lingering spiral of mist.
      const pts: [number, number][] = [];
      for (let a = 0; a <= 15; a += 0.25) pts.push([Math.round(11.5 + Math.cos(a * 0.9) * (0.5 + a * 0.45)), Math.round(11.5 + Math.sin(a * 0.9) * (0.5 + a * 0.45))]);
      pen.glow(['base.blue_400', 'base.blue_300'], (m) => {
        for (let i = 0; i + 1 < pts.length; i++) {
          const [ax, ay] = pts[i] as [number, number];
          const [bx, by] = pts[i + 1] as [number, number];
          m.line(ax, ay, bx, by, 1, i > pts.length * 0.5 ? 2 : 1);
        }
      });
      pen.px(11, 11, 'base.bone_050');
    },
  },
  keen_eye: {
    magic: false,
    paint: (pen) => {
      pen.shape(pen.tones('base.bone_050', 'base.bone_100', 'base.ash_500'), (m) =>
        polygon(m, [[3.5, 12], [8, 8], [15, 8], [20.5, 12], [15, 16], [8, 16]], 1),
      );
      pen.glow(['base.gold_600', 'base.gold_400', 'base.gold_300'], (m) => m.ellipse(11.5, 12, 3, 3, 1));
      pen.fill('base.black', (m) => m.rect(11, 11, 2, 2, 1));
      pen.px(10, 10, 'base.bone_050');
      // Crosshair ticks.
      for (const [x, y, w, h] of [[11, 3, 2, 3], [11, 18, 2, 3], [2, 11, 1, 2], [21, 11, 1, 2]] as const) pen.c.rect(x, y, w, h, pen.i('base.blood_300'));
    },
  },
  lodestar: {
    magic: false,
    paint: (pen) => {
      // Horseshoe magnet pulling essence.
      pen.shape(pen.tones('base.blood_300', 'base.blood_400', 'base.blood_600'), (m) => {
        ring(m, 11.5, 13.5, 6, 2.5, 1);
        for (let y = 0; y < 13; y++) for (let x = 0; x < 24; x++) m.set(x, y, 0);
        m.rect(5, 8, 4, 6, 1);
        m.rect(15, 8, 4, 6, 1);
      });
      pen.shape(pen.tones(...STEEL), (m) => {
        m.rect(5, 6, 4, 2, 1);
        m.rect(15, 6, 4, 2, 1);
      });
      for (const [x, y] of [[7, 3], [16, 3], [11, 5]] as const) {
        pen.glow(['pickup.essence', 'pickup.essence_glow'], (m) => {
          m.set(x, y - 1, 1);
          m.rect(x - 1, y, 3, 1, 1);
          m.set(x, y + 1, 1);
        });
      }
    },
  },
  spell_weave: {
    magic: true,
    paint: (pen) => {
      // Two threads of different schools woven together.
      const strand = (phase: number): [number, number][] => {
        const pts: [number, number][] = [];
        for (let x = 4; x <= 19; x++) pts.push([x, Math.round(11.5 + Math.sin((x - 4) * 0.62 + phase) * 4)]);
        return pts;
      };
      const draw = (pts: [number, number][], tones: readonly string[], over: (x: number) => boolean): void => {
        pen.glow(tones, (m) => {
          for (const [x, y] of pts) if (over(x)) m.rect(x, y - 1, 1, 3, 1);
        });
      };
      const a = strand(0);
      const b = strand(Math.PI);
      const frost = ['damage.frost', 'base.blue_300', 'base.bone_050'];
      draw(a, frost, () => true);
      draw(b, ['damage.chaos', 'danger_alt.rim_inner'], () => true);
      draw(a, frost, (x) => Math.floor((x - 4) / 5) % 2 === 0);
    },
  },
  mana_overflow: {
    magic: true,
    paint: (pen) => {
      // Chalice brimming over with mana.
      pen.shape(pen.tones(...GOLD), (m) => {
        polygon(m, [[5, 8], [18, 8], [16, 13], [13, 14], [10, 14], [7, 13]], 1);
        m.rect(10, 14, 3, 3, 1);
        m.rect(8, 17, 7, 2, 1);
      });
      pen.glow(['resource.mana', 'base.blue_300', 'base.bone_050'], (m) => {
        m.ellipse(11.5, 7.5, 6, 2, 1);
        m.rect(4, 8, 2, 5, 1);
        m.ellipse(4.5, 14.5, 1, 1.5, 1);
        m.rect(18, 8, 2, 3, 1);
      });
      pen.glow(['resource.mana', 'base.blue_300'], (m) => m.ellipse(19, 14, 1, 1.5, 1));
      pen.px(11, 3, 'base.blue_300');
      pen.px(14, 4, 'resource.mana');
    },
  },
  resonant_edge: {
    magic: true,
    paint: (pen) => {
      for (const r of [5, 8]) {
        pen.fill(r === 5 ? 'resource.resonance' : 'base.violet_400', (m) => {
          ring(m, 11.5, 11.5, r, r - 1, 1);
          for (let y = 0; y < 24; y++) for (let x = 8; x <= 15; x++) m.set(x, y, 0);
        });
      }
      pen.shape(pen.tones(...STEEL), (m) => {
        m.rect(10, 3, 3, 13, 1);
        m.set(11, 2, 1);
      });
      pen.line(11, 4, 11, 14, 'resource.resonance');
      pen.shape(pen.tones(...GOLD), (m) => m.rect(8, 16, 7, 2, 1));
      pen.shape(pen.tones(...LEATHER), (m) => m.rect(10, 18, 3, 3, 1));
    },
  },
  prism_heart: {
    magic: true,
    paint: (pen) => {
      // Faceted prism: three element facets around a bright core.
      pen.fill('damage.lightning', (m) => polygon(m, [[11.5, 3], [16, 9], [11.5, 11], [7, 9]], 1));
      pen.fill('damage.fire', (m) => polygon(m, [[7, 9], [11.5, 11], [11.5, 20], [5, 11]], 1));
      pen.fill('damage.frost', (m) => polygon(m, [[16, 9], [18, 11], [11.5, 20], [11.5, 11]], 1));
      pen.line(7, 9, 11, 4, 'base.bone_050');
      pen.px(11, 11, 'base.bone_050');
      pen.px(12, 11, 'base.bone_050');
      pen.line(12, 12, 12, 18, 'base.ember_300');
    },
  },
};

// ---------------------------------------------------------------------------------------
// Relics (object with rarity pips)
// ---------------------------------------------------------------------------------------

const RELIC_ICONS: Readonly<Record<string, { readonly rarity: RelicRarity; readonly paint: Painter }>> = {
  ashen_locket: {
    rarity: 'common',
    paint: (pen) => {
      // Chain loop and oval locket with an ember-grey stone.
      pen.fill('base.gold_600', (m) => {
        polygon(m, [[11.5, 1], [16, 7], [15, 7], [11.5, 2.5], [8, 7], [7, 7]], 1);
      });
      pen.shape(pen.tones(...GOLD), (m) => m.ellipse(11.5, 13.5, 6, 7, 1));
      pen.shape(pen.tones('base.ash_400', 'base.ash_600', 'base.anthracite_600'), (m) => m.ellipse(11.5, 13.5, 3.5, 4.5, 1));
      pen.glow(['base.ember_700', 'base.ember_500', 'base.ember_300'], (m) => m.ellipse(11.5, 14, 1.5, 1.5, 1));
      pen.px(10, 10, 'base.bone_100');
    },
  },
  pilgrim_soles: {
    rarity: 'common',
    paint: (pen) => {
      // Pair of worn sandal soles with straps.
      for (const [x, y] of [[3, 5], [12, 3]] as const) {
        pen.shape(pen.tones(...LEATHER), (m) => {
          m.ellipse(x + 3.5, y + 4, 3.5, 4, 1);
          m.rect(x + 1, y + 5, 5, 8, 1);
          m.ellipse(x + 3.5, y + 13.5, 3, 3, 1);
        });
        pen.line(x, y + 7, x + 7, y + 6, 'base.bone_100');
        pen.line(x, y + 12, x + 7, y + 11, 'base.bone_100');
        pen.px(x + 3, y + 3, 'base.rust_700');
      }
    },
  },
  veyrwald_whetstone: {
    rarity: 'common',
    paint: (pen) => {
      pen.shape(pen.tones('base.ash_400', 'base.ash_600', 'base.anthracite_600'), (m) =>
        polygon(m, [[3, 15], [15, 4], [21, 9], [9, 20]], 1),
      );
      // Mossy band and sparks off the edge.
      pen.line(9, 9, 15, 15, 'base.rot_500', 2);
      pen.line(10, 9, 15, 14, 'base.rot_300');
      for (const [x, y] of [[18, 2], [21, 4], [16, 1]] as const) pen.px(x, y, 'base.spark_300');
      pen.px(19, 3, 'base.spark_100');
    },
  },
  cracked_hourglass: {
    rarity: 'common',
    paint: (pen) => {
      pen.shape(pen.tones('base.blue_300', 'base.blue_500', 'base.blue_700'), (m) => {
        polygon(m, [[6, 4], [17, 4], [12.5, 11.5], [17, 19], [6, 19], [10.5, 11.5]], 1);
      });
      pen.fill('base.gold_400', (m) => {
        polygon(m, [[8, 17], [15, 17], [11.5, 13]], 1);
        polygon(m, [[9, 7], [14, 7], [11.5, 10]], 1);
      });
      pen.line(11, 10, 11, 16, 'base.gold_300');
      // Crack through the upper glass.
      pen.line(14, 5, 12, 8, 'base.bone_050');
      pen.px(15, 7, 'base.bone_050');
      pen.shape(pen.tones(...GOLD), (m) => {
        m.rect(4, 2, 15, 2, 1);
        m.rect(4, 19, 15, 2, 1);
        m.rect(5, 4, 1, 15, 1);
        m.rect(17, 4, 1, 15, 1);
      });
    },
  },
  lantern_wick: {
    rarity: 'common',
    paint: (pen) => {
      pen.fill('base.gold_600', (m) => ring(m, 11.5, 3.5, 3, 2, 1));
      pen.shape(pen.tones('base.anthracite_500', 'base.anthracite_600', 'base.anthracite_800'), (m) => {
        polygon(m, [[7, 7], [16, 7], [18, 9], [5, 9]], 1);
        m.rect(6, 19, 12, 2, 1);
      });
      pen.glow(['base.ember_700', 'base.spark_500', 'base.spark_300'], (m) => m.rect(7, 9, 10, 10, 1));
      flame(pen, 11, 16, 6);
      pen.fill('base.anthracite_700', (m) => {
        m.rect(6, 9, 1, 10, 1);
        m.rect(17, 9, 1, 10, 1);
        m.rect(11, 9, 2, 1, 1);
      });
      pen.px(11, 17, 'base.black');
      pen.px(12, 17, 'base.black');
    },
  },
  tallow_candle: {
    rarity: 'common',
    paint: (pen) => {
      pen.shape(pen.tones('base.bone_050', 'base.bone_100', 'base.ash_500'), (m) => {
        m.rect(9, 9, 6, 11, 1);
        m.rect(13, 10, 3, 3, 1);
        m.rect(14, 13, 2, 2, 1);
        m.ellipse(8.5, 15, 1, 2, 1);
      });
      pen.shape(pen.tones(...GOLD), (m) => {
        m.ellipse(11.5, 20.5, 7, 1.5, 1);
        m.rect(18, 18, 3, 2, 1);
      });
      pen.line(11, 7, 11, 9, 'base.black');
      flame(pen, 11, 6, 5);
      pen.glow(['base.spark_500', 'base.spark_300'], (m) => m.ellipse(11.5, 5, 0.5, 0.5, 1));
    },
  },
  hunters_tally: {
    rarity: 'rare',
    paint: (pen) => {
      // Cord with three fangs and beads.
      pen.fill('base.rust_500', (m) => {
        ring(m, 11.5, -3, 14, 13, 1);
        for (let y = 0; y < 2; y++) for (let x = 0; x < 24; x++) m.set(x, y, 0);
      });
      for (const [x, h] of [[5, 6], [11.5, 9], [18, 6]] as const) {
        const y = Math.round(-3 + Math.sqrt(13.5 ** 2 - (x - 11.5) ** 2));
        pen.shape(pen.tones('base.bone_050', 'base.bone_100', 'base.ash_500'), (m) =>
          polygon(m, [[x - 2, y - 1], [x + 2, y - 1], [x + 0.5, y + h], [x - 0.5, y + h]], 1),
        );
      }
      for (const x of [8, 15]) pen.fill('base.rust_300', (m) => m.ellipse(x, Math.round(-3 + Math.sqrt(13.5 ** 2 - (x - 11.5) ** 2)), 1, 1, 1));
    },
  },
  vigil_lamp: {
    rarity: 'rare',
    paint: (pen) => {
      // Hanging oil lamp on three chains with a pale, steady flame.
      pen.line(11, 1, 5, 11, 'base.ash_500');
      pen.line(12, 1, 18, 11, 'base.ash_500');
      pen.line(11, 1, 11, 9, 'base.ash_600');
      pen.shape(pen.tones('base.bone_100', 'base.ash_400', 'base.ash_600'), (m) => {
        polygon(m, [[3, 11], [20, 11], [17, 15], [6, 15]], 1);
        m.rect(10, 15, 4, 2, 1);
      });
      pen.line(4, 12, 19, 12, 'base.gold_500');
      pen.glow(['base.blue_300', 'pickup.lightshard', 'base.spark_100'], (m) =>
        polygon(m, [[11.5, 3.5], [14, 8], [13, 11], [10, 11], [9, 8]], 1),
      );
    },
  },
  ember_heart: {
    rarity: 'epic',
    paint: (pen) => {
      for (const [x0, y0, x1, y1] of [[11, 0, 11, 2], [1, 10, 3, 10], [20, 10, 22, 10], [3, 2, 5, 4], [20, 2, 18, 4]] as const) {
        pen.line(x0, y0, x1, y1, 'damage.radiant');
      }
      pen.glow(['base.ember_700', 'base.ember_500', 'damage.radiant', 'base.spark_300', 'base.spark_100'], (m) => heart(m, 11.5, 11, 7));
      pen.line(7, 8, 11, 12, 'base.ember_700');
      pen.line(11, 12, 15, 9, 'base.ember_700');
    },
  },
  bone_king_signet: {
    rarity: 'epic',
    paint: (pen) => {
      pen.shape(pen.tones(...GOLD), (m) => ring(m, 11.5, 13, 7, 4.5, 1));
      pen.shape(pen.tones('base.bone_050', 'base.bone_100', 'base.ash_500'), (m) => {
        m.ellipse(11.5, 7, 5, 4.5, 1);
        m.rect(8, 10, 7, 3, 1);
      });
      pen.fill('base.black', (m) => {
        m.rect(8, 7, 3, 2, 1);
        m.rect(13, 7, 3, 2, 1);
        m.set(11, 10, 1);
        m.set(12, 10, 1);
        m.set(9, 12, 1);
        m.set(11, 12, 1);
        m.set(13, 12, 1);
      });
      // Crown of the Bone King.
      pen.shape(pen.tones(...GOLD), (m) => polygon(m, [[6.5, 4], [8, 0], [10, 2], [11.5, -1], [13, 2], [15, 0], [16.5, 4]], 1));
    },
  },
};

export const PASSIVE_ICON_IDS: readonly string[] = Object.keys(PASSIVE_ICONS);
export const RELIC_ICON_IDS: readonly string[] = Object.keys(RELIC_ICONS);

/** Rarity baked into the relic icon (pips); tests compare it with src/data/relics.ts. */
export function relicIconRarity(id: string): RelicRarity | undefined {
  return RELIC_ICONS[id]?.rarity;
}

export function passiveIcon(palette: Palette, id: string): Canvas {
  const recipe = PASSIVE_ICONS[id];
  if (!recipe) throw new Error(`passive icon: unknown id "${id}"`);
  const pen = newPen(palette);
  stonePlate(pen, recipe.magic);
  const symbol = newPen(palette);
  recipe.paint(symbol);
  pen.stamp(symbol.c);
  pen.outline();
  return pen.c;
}

export function relicIcon(palette: Palette, id: string): Canvas {
  const recipe = RELIC_ICONS[id];
  if (!recipe) throw new Error(`relic icon: unknown id "${id}"`);
  const pen = newPen(palette);
  recipe.paint(pen);
  pen.outline();
  rarityPips(pen, recipe.rarity);
  return pen.c;
}
