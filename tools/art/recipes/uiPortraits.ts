// Hero portraits 64 × 64 of the three start classes for the character selection (D3).
// Bust in a heroic pose, facing the viewer, cut off at the bottom edge. Silhouettes follow
// ART 6.2/6.3: Steel trapezoid (open helm, round shield, upright longsword), Arcane triangle
// (high hood and collar, staff with three element stones), Union diamond (half plate on one
// side, robe on the other, blade with elemental groove). Each carries the spark (ART 6.1):
// Steel in the breastplate slit, Arcane in the hand, Union in the pommel. Black outline,
// light from the top left. Parts are stamped back to front with their own outline.

import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { PORTRAIT_SIZE, Pen, polygon, ring } from './uiKit.ts';

export const PORTRAIT_CLASS_IDS = ['warrior', 'elementalist', 'magic_swordsman'] as const;

const PLATE = ['base.anthracite_500', 'base.anthracite_600', 'base.anthracite_800'] as const;
const GOLD = ['base.gold_300', 'base.gold_500', 'base.gold_700'] as const;
const SKIN = ['base.rust_300', 'base.rust_500', 'base.rust_700'] as const;
const SKIN_LIGHT = ['base.rust_300', 'base.rust_300', 'base.rust_500'] as const;
const STEEL = ['base.bone_050', 'base.ash_400', 'base.ash_600'] as const;
const LEATHER = ['base.rust_300', 'base.rust_500', 'base.rust_700'] as const;

/** Paints one part on its own layer; `commit` stamps it with a black outline. */
class Portrait {
  readonly pen: Pen;

  constructor(palette: Palette) {
    this.pen = new Pen(new Canvas(PORTRAIT_SIZE, PORTRAIT_SIZE), palette);
  }

  part(paint: (layer: Pen) => void): void {
    const layer = new Pen(new Canvas(PORTRAIT_SIZE, PORTRAIT_SIZE), this.pen.p);
    paint(layer);
    this.pen.stamp(layer.c);
  }

  /** Spark glow: soft halo plus bright core (ART 6.1 spark point). */
  spark(layer: Pen, x: number, y: number, r: number): void {
    layer.glow(['base.spark_500', 'base.spark_300', 'base.spark_100'], (m) => m.ellipse(x, y, r, r, 1));
  }
}

/** Face with eyes and a hint of mouth; `top` is the brow line. */
function face(layer: Pen, cx: number, top: number, eyes: string, skin: readonly [string, string, string] = SKIN): void {
  layer.shape(layer.tones(...skin), (m) => {
    m.rect(cx - 6, top - 2, 13, 9, 1);
    polygon(m, [[cx - 6, top + 6], [cx + 7, top + 6], [cx + 4, top + 11], [cx - 3, top + 11]], 1);
  });
  // Brow shadow, eyes, nose and mouth.
  layer.line(cx - 5, top, cx - 2, top, 'base.rust_700');
  layer.line(cx + 2, top, cx + 5, top, 'base.rust_700');
  layer.px(cx - 4, top + 1, eyes);
  layer.px(cx - 3, top + 1, 'base.black');
  layer.px(cx + 3, top + 1, eyes);
  layer.px(cx + 4, top + 1, 'base.black');
  layer.line(cx, top + 2, cx, top + 5, 'base.rust_700');
  layer.px(cx - 1, top + 5, 'base.rust_700');
  layer.line(cx - 2, top + 8, cx + 2, top + 8, 'base.rust_700');
}

// ---------------------------------------------------------------------------------------
// Warrior – Way of Steel
// ---------------------------------------------------------------------------------------

function warrior(palette: Palette): Canvas {
  const pt = new Portrait(palette);
  // Longsword upright behind the right shoulder.
  pt.part((l) => {
    l.shape(l.tones(...STEEL), (m) => {
      m.rect(52, 4, 5, 34, 1);
      polygon(m, [[52, 4], [57, 4], [54.5, -0.5]], 1);
    });
    l.line(54, 3, 54, 36, 'base.ash_500');
    l.shape(l.tones(...GOLD), (m) => m.rect(46, 37, 17, 3, 1));
    l.shape(l.tones(...LEATHER), (m) => m.rect(53, 40, 3, 6, 1));
  });
  // Chain mail neck and torso plate.
  pt.part((l) => {
    l.shape(l.tones('base.ash_500', 'base.ash_600', 'base.anthracite_600'), (m) => m.rect(24, 34, 16, 10, 1));
    for (let y = 35; y < 44; y += 2) for (let x = 25 + (y % 4 === 1 ? 1 : 0); x < 40; x += 2) l.px(x, y, 'base.anthracite_700');
  });
  pt.part((l) => {
    l.shape(l.tones(...PLATE), (m) => polygon(m, [[10, 44], [54, 44], [50, 64], [14, 64]], 1));
    // Faded tabard with gold hem.
    l.shape(l.tones('base.blood_600', 'base.blood_700', 'base.blood_800'), (m) => polygon(m, [[24, 50], [40, 50], [41, 64], [23, 64]], 1));
    l.line(24, 50, 40, 50, 'base.gold_500');
    l.line(23, 51, 23, 63, 'base.gold_700');
    l.line(41, 51, 41, 63, 'base.gold_700');
    // Spark heart: glowing slit in the breastplate.
    l.line(27, 46, 37, 46, 'base.black', 3);
  });
  pt.part((l) => {
    pt.spark(l, 32, 46, 1.5);
    l.line(29, 46, 35, 46, 'base.spark_300');
    l.line(30, 46, 34, 46, 'base.spark_100');
  });
  // Pauldrons with gold trim.
  for (const cx of [12, 52]) {
    pt.part((l) => {
      l.shape(l.tones(...PLATE), (m) => m.ellipse(cx, 45, 10, 7, 1));
      l.shape(l.tones(...PLATE), (m) => m.ellipse(cx, 51, 9, 4, 1));
      for (let x = cx - 9; x <= cx + 9; x++) {
        const y = Math.round(45 - 7 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 10.5) ** 2)));
        l.px(x, y + 1, 'base.gold_500');
      }
      l.line(cx - 8, 50, cx + 8, 50, 'base.gold_700');
      l.px(cx - 3, 41, 'base.bone_100');
    });
  }
  // Head: face, then the open helm with nasal, cheek guards and flared nape guard.
  pt.part((l) => face(l, 32, 22, 'base.bone_100'));
  pt.part((l) => {
    const t = l.tones('base.ash_500', 'base.anthracite_500', 'base.anthracite_700');
    l.shape(t, (m) => {
      m.ellipse(32, 17, 11, 10, 1);
      for (let y = 18; y < 30; y++) for (let x = 0; x < 64; x++) m.set(x, y, 0);
      // Nape guard flaring out behind the cheeks.
      polygon(m, [[20, 18], [44, 18], [48, 34], [42, 35], [40, 22], [24, 22], [22, 35], [16, 34]], 1);
    });
    l.shape(t, (m) => {
      m.rect(22, 19, 4, 11, 1);
      m.rect(38, 19, 4, 11, 1);
    });
    l.shape(l.tones(...GOLD), (m) => m.rect(21, 17, 22, 3, 1));
    l.shape(l.tones(...PLATE), (m) => m.rect(31, 18, 2, 9, 1));
    // Ridge on the dome and rivets.
    l.line(32, 7, 32, 16, 'base.ash_400');
    for (const x of [24, 28, 36, 40]) l.px(x, 18, 'base.gold_300');
  });
  // Round shield in front, lower left.
  pt.part((l) => {
    l.shape(l.tones(...GOLD), (m) => m.ellipse(11, 56, 13, 13, 1));
    l.shape(l.tones('base.blood_500', 'base.blood_700', 'base.blood_800'), (m) => m.ellipse(11, 56, 10.5, 10.5, 1));
    l.fill('base.gold_600', (m) => {
      m.rect(10, 45, 2, 22, 1);
      m.rect(0, 55, 22, 2, 1);
    });
    l.shape(l.tones(...GOLD), (m) => m.ellipse(11, 56, 3, 3, 1));
    l.px(10, 55, 'base.bone_050');
  });
  return pt.pen.c;
}

// ---------------------------------------------------------------------------------------
// Elementalist – Arcane Power
// ---------------------------------------------------------------------------------------

function elementalist(palette: Palette): Canvas {
  const pt = new Portrait(palette);
  const robe = ['base.blue_700', 'base.blue_800', 'base.blue_900'] as const;
  // Staff on the right with three floating element stones.
  pt.part((l) => {
    l.shape(l.tones('base.rust_300', 'base.rust_500', 'base.rust_700'), (m) => m.rect(53, 14, 3, 50, 1));
    // Open gold ring holding the stones.
    l.shape(l.tones(...GOLD), (m) => {
      ring(m, 54.5, 9, 6, 4.5, 1);
      for (let y = 0; y < 6; y++) for (let x = 50; x < 60; x++) m.set(x, y, 0);
      m.rect(52, 14, 5, 2, 1);
    });
  });
  pt.part((l) => l.glow(['base.gold_600', 'damage.lightning', 'base.bone_050'], (m) => polygon(m, [[54.5, 0], [57.5, 3.5], [54.5, 7], [51.5, 3.5]], 1)));
  pt.part((l) => l.glow(['base.ember_700', 'damage.fire', 'base.ember_300', 'base.spark_100'], (m) => m.ellipse(48, 9, 2.5, 2.5, 1)));
  pt.part((l) => l.glow(['base.blue_600', 'damage.frost', 'base.blue_300', 'base.bone_050'], (m) => m.ellipse(61, 9, 2.5, 2.5, 1)));
  // Wide robe (triangle) with gold-trimmed opening.
  pt.part((l) => {
    l.shape(l.tones(...robe), (m) => polygon(m, [[18, 34], [46, 34], [60, 64], [4, 64]], 1));
    // Folds and the gold-trimmed opening.
    for (const [x0, x1] of [[20, 12], [26, 22], [38, 42], [44, 52]] as const) l.line(x0, 44, x1, 63, 'base.blue_900');
    l.line(21, 44, 13, 63, 'base.blue_700');
    l.line(32, 42, 32, 63, 'base.gold_500');
    l.line(31, 42, 31, 63, 'base.gold_700');
    // Element beads on the trim.
    l.px(32, 48, 'damage.fire');
    l.px(32, 53, 'damage.lightning');
    l.px(32, 58, 'damage.frost');
  });
  // High collar rising around the chin.
  pt.part((l) => {
    l.shape(l.tones(...robe), (m) => {
      polygon(m, [[14, 22], [24, 30], [26, 42], [18, 40]], 1);
      polygon(m, [[50, 22], [40, 30], [38, 42], [46, 40]], 1);
    });
    l.line(14, 22, 18, 39, 'base.gold_500');
    l.line(50, 22, 46, 39, 'base.gold_500');
  });
  // Hood with the shadowed face inside.
  pt.part((l) => {
    l.shape(l.tones('base.blue_600', 'base.blue_800', 'base.blue_900'), (m) =>
      polygon(m, [[33, 1], [44, 14], [47, 34], [17, 34], [20, 14]], 1),
    );
    l.line(33, 2, 44, 15, 'base.blue_500');
    l.fill('base.void', (m) => m.ellipse(32, 25, 8, 10, 1));
  });
  pt.part((l) => {
    // Lower face in the hood shadow.
    l.shape(l.tones('base.rust_500', 'base.rust_500', 'base.rust_700'), (m) =>
      polygon(m, [[26, 26], [38, 26], [37, 31], [34, 34], [30, 34], [27, 31]], 1),
    );
    l.line(32, 27, 32, 30, 'base.rust_700');
    l.line(31, 32, 33, 32, 'base.rust_700');
  });
  // Glowing eyes in the hood shadow.
  for (const x of [28, 35]) {
    l2(pt, (l) => {
      l.px(x, 23, 'base.blue_300');
      l.px(x + 1, 23, 'pickup.essence_glow');
    });
  }
  // Hand on the staff carrying the spark.
  pt.part((l) => {
    l.shape(l.tones(...SKIN), (m) => m.ellipse(54.5, 44, 4, 3.5, 1));
    l.line(51, 43, 58, 43, 'base.rust_700');
  });
  pt.part((l) => pt.spark(l, 46, 44, 2.5));
  return pt.pen.c;
}

/** Paints directly on the portrait without an outline (small details on top). */
function l2(pt: Portrait, paint: (layer: Pen) => void): void {
  paint(pt.pen);
}

// ---------------------------------------------------------------------------------------
// Magic Swordsman – Union
// ---------------------------------------------------------------------------------------

function magicSwordsman(palette: Palette): Canvas {
  const pt = new Portrait(palette);
  const robe = ['base.violet_600', 'base.violet_700', 'base.violet_800'] as const;
  // Hair falling behind the shoulders.
  pt.part((l) => {
    l.shape(l.tones('base.anthracite_700', 'base.anthracite_800', 'base.black'), (m) => {
      m.ellipse(32, 18, 11, 11, 1);
      polygon(m, [[21, 18], [43, 18], [46, 40], [18, 40]], 1);
    });
  });
  // Torso: robe on the right half of the picture's left side, plate on the other.
  pt.part((l) => {
    l.shape(l.tones(...robe), (m) => polygon(m, [[16, 38], [34, 36], [34, 64], [6, 64]], 1));
    l.line(20, 44, 14, 63, 'base.violet_600');
    l.line(27, 42, 24, 63, 'base.violet_800');
  });
  pt.part((l) => {
    l.shape(l.tones(...PLATE), (m) => polygon(m, [[32, 36], [48, 38], [58, 64], [32, 64]], 1));
    l.line(33, 50, 52, 50, 'base.gold_700');
    l.line(33, 57, 55, 57, 'base.gold_700');
  });
  // Neck and face.
  pt.part((l) => l.shape(l.tones(...SKIN_LIGHT), (m) => m.rect(28, 30, 8, 8, 1)));
  pt.part((l) => face(l, 32, 20, 'base.bone_050', SKIN_LIGHT));
  // Hair parting over the brow, strands down both sides.
  pt.part((l) => {
    l.shape(l.tones('base.anthracite_600', 'base.anthracite_800', 'base.black'), (m) => {
      polygon(m, [[20, 19], [22, 9], [32, 6], [42, 9], [44, 19], [40, 14], [33, 12], [26, 15]], 1);
      polygon(m, [[20, 16], [24, 16], [23, 34], [19, 30]], 1);
    });
    l.line(31, 7, 27, 14, 'base.anthracite_500');
  });
  // Half-plate pauldron on one shoulder, cloth drape on the other.
  pt.part((l) => {
    l.shape(l.tones(...PLATE), (m) => {
      m.ellipse(50, 41, 11, 7, 1);
      m.ellipse(52, 47, 9, 4, 1);
    });
    for (let x = 41; x <= 59; x++) {
      const y = Math.round(41 - 7 * Math.sqrt(Math.max(0, 1 - ((x - 50) / 11.5) ** 2)));
      l.px(x, y + 1, 'base.gold_500');
    }
    l.line(42, 46, 58, 46, 'resource.resonance');
  });
  pt.part((l) => {
    l.shape(l.tones(...robe), (m) => polygon(m, [[8, 40], [24, 36], [26, 44], [12, 50]], 1));
    l.line(10, 41, 24, 37, 'base.gold_500');
  });
  // Blade with elemental groove held diagonally across the body.
  pt.part((l) => {
    l.shape(l.tones('base.bone_100', 'base.anthracite_500', 'base.anthracite_700'), (m) =>
      polygon(m, [[18, 56], [56, 14], [62, 9], [60, 16], [23, 60]], 1),
    );
    const groove: readonly [string, number][] = [['damage.fire', 0], ['damage.frost', 1], ['damage.lightning', 2]];
    for (const [token, n] of groove) {
      const from = 24 + n * 11;
      l.line(from, Math.round(55 - (from - 24) * 1.1), from + 9, Math.round(55 - (from + 9 - 24) * 1.1), token);
    }
    // Winged guard and grip.
    l.shape(l.tones('base.violet_300', 'resource.resonance', 'base.violet_700'), (m) => polygon(m, [[12, 51], [16, 53], [26, 63], [24, 64], [14, 56]], 1));
    l.shape(l.tones(...LEATHER), (m) => polygon(m, [[13, 59], [16, 61], [12, 64], [9, 63]], 1));
  });
  // Spark in the pommel.
  pt.part((l) => pt.spark(l, 8, 62, 2.5));
  return pt.pen.c;
}

const PORTRAITS: Readonly<Record<(typeof PORTRAIT_CLASS_IDS)[number], (palette: Palette) => Canvas>> = {
  warrior,
  elementalist,
  magic_swordsman: magicSwordsman,
};

export function portrait(palette: Palette, classId: string): Canvas {
  const paint = PORTRAITS[classId as (typeof PORTRAIT_CLASS_IDS)[number]];
  if (!paint) throw new Error(`portrait: unknown class "${classId}"`);
  const c = paint(palette);
  const pen = new Pen(c, palette);
  pen.outline();
  // Spark outline of allies (ART 6.1), here as the outer rim of the portrait.
  pen.outline('player.outline');
  return pen.c;
}

