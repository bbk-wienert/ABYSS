// Weapon icons 24 × 24 (ART 8.3: silhouette of the weapon family, no rarity frame – DECISIONS
// Q14). Long weapons lie on the diagonal (handle bottom left, tip top right). Evolutions keep
// the base silhouette, glow in their accent colour and carry the spark top left.
// IDs: src/data/weapons.ts (checked by tests/art/uiAtlas.test.ts).

import type { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { bevel, diagBand, diagCross, newPen, polygon, ring, sparkStar, type Pen } from './uiKit.ts';

/** Diagonal axis of long weapons: x + y = K. */
const K = 23;

interface SwordLook {
  readonly blade: readonly [string, string, string];
  /** Fuller (groove) colours from hilt to tip; empty = plain blade. */
  readonly fuller: readonly string[];
  readonly guard: readonly [string, string, string];
  readonly grip: readonly [string, string, string];
  readonly pommel: string;
  /** Wider runeblade. */
  readonly broad?: boolean;
  /** Winged guard (Union blades). */
  readonly winged?: boolean;
}

function sword(pen: Pen, look: SwordLook): void {
  const blade = pen.tones(...look.blade);
  const w0 = look.broad ? -2 : -1;
  diagBand(pen, K, 9, 17, w0, 2, blade);
  diagBand(pen, K, 18, 18, w0 + 1, 1, blade);
  diagBand(pen, K, 19, 19, -1, 0, blade);
  diagBand(pen, K, 20, 20, -1, -1, blade);
  // Fuller along the middle of the blade.
  const per = Math.ceil(8 / Math.max(1, look.fuller.length));
  look.fuller.forEach((token, n) => {
    for (let x = 10 + n * per; x < Math.min(18, 10 + (n + 1) * per); x++) {
      pen.px(x, K - x + (look.broad ? 0 : 1), token);
      if (look.broad) pen.px(x, K - x - 1, token);
    }
  });
  diagBand(pen, K, 5, 7, 0, 1, pen.tones(...look.grip));
  const guard = pen.tones(...look.guard);
  diagCross(pen, 8, K - 8 + 1, look.winged ? 3 : 2, guard);
  if (look.winged) {
    pen.px(4, 12, look.guard[0]);
    pen.px(13, 21, look.guard[2]);
  }
  pen.c.rect(3, 19, 2, 2, pen.i(look.pommel));
  pen.px(3, 19, look.guard[0]);
}

const STEEL: readonly [string, string, string] = ['base.bone_050', 'base.ash_400', 'base.ash_600'];
const DARK_STEEL: readonly [string, string, string] = ['base.ash_500', 'base.anthracite_500', 'base.anthracite_700'];
const GOLD: readonly [string, string, string] = ['base.gold_300', 'base.gold_500', 'base.gold_700'];
const LEATHER: readonly [string, string, string] = ['base.rust_300', 'base.rust_500', 'base.rust_700'];
const WOOD: readonly [string, string, string] = ['base.rust_300', 'base.rust_500', 'base.rust_700'];
const DARK_WOOD: readonly [string, string, string] = ['base.rust_500', 'base.rust_700', 'base.anthracite_800'];

/** Long haft along the diagonal from x0 to x1. */
function haft(pen: Pen, x0: number, x1: number, wood: readonly [string, string, string]): void {
  diagBand(pen, K, x0, x1, 0, 1, pen.tones(...wood));
}

function axe(pen: Pen, edge: string, stain: string, evolved: boolean): void {
  haft(pen, 3, 17, WOOD);
  pen.px(18, 5, 'base.rust_700');
  // Bearded head towards the upper left of the haft: dark cheek, bright bevelled edge.
  const head = pen.shape(pen.tones(...DARK_STEEL), (m) =>
    polygon(m, [[13, 11], [18, 6], [15, 3], [12, 1], [7, 1], [4, 4], [3, 9], [5, 12], [9, 11]], 1),
  );
  bevel(pen, head, 2, pen.tones('base.bone_050', edge, 'base.ash_500'));
  // Back spike.
  pen.shape(pen.tones(...DARK_STEEL), (m) => polygon(m, [[16, 9], [19, 10], [20, 12], [17, 11]], 1));
  pen.px(6, 6, stain);
  pen.px(6, 7, stain);
  pen.px(5, 9, stain);
  pen.px(5, 10, stain);
  if (evolved) {
    // Glowing rift through the head.
    pen.line(13, 4, 8, 9, 'base.blood_300');
    pen.line(12, 4, 8, 8, 'base.blood_500');
    pen.px(9, 10, 'base.blood_300');
  }
}

function spear(pen: Pen, tassel: string, evolved: boolean): void {
  haft(pen, 2, 15, DARK_WOOD);
  // Leaf blade at the top right.
  pen.shape(pen.tones(...STEEL), (m) => polygon(m, [[13, 8], [17, 3], [22, 1], [20, 6], [15, 10]], 1));
  pen.line(15, 8, 19, 4, 'base.ash_600');
  diagCross(pen, 14, K - 14, 2, pen.tones(...GOLD));
  // Tassel / thorn vines.
  if (evolved) {
    for (const [x, y] of [[5, 16], [7, 14], [9, 12], [11, 10]] as const) {
      pen.px(x - 1, y, 'base.rot_400');
      pen.px(x, y + 2, 'base.rot_300');
      pen.px(x + 1, y + 2, 'base.rot_500');
    }
    pen.px(3, 17, 'base.rot_300');
  } else {
    pen.shape(pen.tones('base.rot_300', tassel, 'base.rot_600'), (m) => polygon(m, [[12, 12], [14, 12], [12, 17], [10, 16]], 1));
  }
}

function hammer(pen: Pen, face: string, evolved: boolean): void {
  haft(pen, 3, 14, DARK_WOOD);
  pen.c.rect(3, 19, 2, 2, pen.i('base.anthracite_600'));
  // Block head perpendicular to the haft (rotated square).
  const head = pen.shape(pen.tones('base.ash_400', 'base.ash_600', 'base.anthracite_600'), (m) =>
    polygon(m, [[8, 4], [13, -1], [24, 10], [19, 15]], 1),
  );
  bevel(pen, head, 1, pen.tones('base.bone_100', 'base.ash_400', 'base.ash_500'));
  // Gold band around the middle of the head and the glowing striking face (lower right end).
  pen.line(13, 9, 18, 4, 'base.gold_500');
  pen.line(14, 9, 18, 5, 'base.gold_700');
  pen.line(19, 14, 23, 10, face);
  pen.line(19, 13, 22, 10, face);
  pen.px(21, 11, 'base.spark_300');
  if (evolved) {
    // Anvil horn on the back end and glowing cracks.
    pen.line(13, 4, 16, 7, 'base.gold_300');
    pen.px(9, 3, 'base.gold_500');
    pen.px(10, 2, 'base.gold_300');
    pen.px(17, 10, 'base.ember_500');
    pen.px(18, 10, 'base.ember_300');
  }
}

function bow(pen: Pen): void {
  // Curved limb from top left to bottom right, string along the diagonal.
  const limb = pen.tones('base.rust_300', 'base.rust_500', 'base.rust_700');
  pen.shape(limb, (m) => {
    const pts: [number, number][] = [];
    for (let a = 0; a <= 16; a++) {
      const t = (a / 16) * Math.PI;
      pts.push([Math.round(12 + 9.5 * Math.cos(t + Math.PI * 0.75)), Math.round(12 + 9.5 * Math.sin(t + Math.PI * 0.75))]);
    }
    for (let n = 0; n + 1 < pts.length; n++) {
      const [ax, ay] = pts[n] as [number, number];
      const [bx, by] = pts[n + 1] as [number, number];
      m.line(ax, ay, bx, by, 1, 2);
    }
  });
  // Grip wrap.
  pen.c.rect(4, 13, 2, 3, pen.i('base.rot_600'));
  // String.
  pen.line(6, 5, 18, 17, 'base.bone_100');
  // Arrow across the bow towards the top right.
  diagBand(pen, K, 6, 18, 0, 0, pen.tones('base.rust_300', 'base.rust_300', 'base.rust_300'));
  pen.shape(pen.tones(...STEEL), (m) => polygon(m, [[18, 2], [21.9, 1.1], [21, 5], [19.5, 4.5]], 1));
  pen.px(5, 18, 'base.bone_100');
  pen.px(6, 18, 'base.bone_100');
  pen.px(5, 17, 'base.ash_400');
}

interface StaffLook {
  readonly glow: readonly string[];
  /** Ice crystal instead of a flame orb. */
  readonly crystal: boolean;
  readonly evolved: boolean;
}

function staff(pen: Pen, look: StaffLook): void {
  haft(pen, 2, 13, DARK_WOOD);
  // Claw holding the focus.
  pen.shape(pen.tones(...GOLD), (m) => {
    m.line(12, 11, 12, 8, 1);
    m.line(14, 11, 17, 11, 1);
    m.line(13, 10, 14, 9, 1);
  });
  if (look.crystal) {
    pen.glow(look.glow, (m) => polygon(m, [[16.5, 1], [21, 5.5], [16.5, 12], [12, 5.5]], 1));
    pen.px(15, 4, 'base.bone_050');
    if (look.evolved) {
      for (const [x, y] of [[11, 2], [21, 10], [20, 1]] as const) pen.px(x, y, 'damage.frost');
    }
  } else {
    const r = look.evolved ? 4.5 : 3.5;
    pen.glow(look.glow, (m) => m.ellipse(16.5, 6.5, r, r, 1));
    // Flame licking up and to the right.
    pen.glow(look.glow.slice(0, 2), (m) =>
      polygon(m, look.evolved ? [[15, 3], [20, 0], [19, 4], [22, 2], [21, 7]] : [[16, 4], [20, 1], [20, 6]], 1),
    );
  }
}

function wand(pen: Pen, moon: readonly string[], evolved: boolean): void {
  // Short black rod with a silver ferrule.
  diagBand(pen, K, 4, 13, 0, 1, pen.tones('base.ash_500', 'base.anthracite_500', 'base.anthracite_700'));
  diagCross(pen, 6, K - 6, 1, pen.tones(...GOLD));
  diagCross(pen, 13, K - 13, 2, pen.tones('base.ash_400', 'base.ash_500', 'base.ash_600'));
  // Crescent moon at the tip.
  const m1 = pen.mask((m) => m.ellipse(16.5, 6.5, 5.5, 5.5, 1));
  const m2 = pen.mask((m) => m.ellipse(19, 4, 4.2, 4.2, 1));
  pen.glow(moon, (m) => {
    for (let i = 0; i < m.data.length; i++) if (m1.data[i] !== 0 && m2.data[i] === 0) m.data[i] = 1;
  });
  if (evolved) {
    for (const [x, y] of [[20, 9], [22, 7], [19, 12]] as const) pen.px(x, y, 'base.violet_300');
  }
}

function chaosFocus(pen: Pen): void {
  // Floating broken crystal over a small hand ring.
  pen.shape(pen.tones('base.gold_400', 'base.gold_600', 'base.gold_800'), (m) => {
    m.ellipse(11.5, 19, 5, 2, 1);
  });
  pen.fill('base.anthracite_900', (m) => m.ellipse(11.5, 19, 3, 1, 1));
  pen.glow(['base.violet_700', 'damage.chaos', 'danger_alt.rim_inner'], (m) =>
    polygon(m, [[11.5, 1], [16, 7], [12, 15], [7, 7]], 1),
  );
  // Crack through the crystal.
  pen.line(10, 4, 12, 8, 'base.violet_800');
  pen.line(12, 8, 11, 11, 'base.violet_800');
  // Orbiting fragments.
  pen.glow(['base.violet_700', 'damage.chaos'], (m) => polygon(m, [[18, 4], [21, 6], [19, 9], [17, 7]], 1));
  pen.glow(['base.violet_700', 'damage.chaos'], (m) => polygon(m, [[4, 10], [6, 12], [4, 14], [2, 12]], 1));
  pen.px(19, 13, 'damage.chaos');
}

function soulCage(pen: Pen): void {
  // Short hilt bottom left, hanging soul cage top right.
  diagBand(pen, K, 3, 11, 0, 1, pen.tones('base.anthracite_500', 'base.anthracite_700', 'base.black'));
  diagCross(pen, 4, K - 4, 1, pen.tones(...GOLD));
  pen.c.rect(2, 20, 2, 2, pen.i('base.gold_500'));
  // Hook from the rod to the cage.
  pen.line(12, 11, 13, 9, 'base.gold_500');
  // Cage: dark glass, soul flame inside, curved gold bars, caps top and bottom.
  pen.fill('base.blue_900', (m) => m.ellipse(16.5, 9, 4, 5, 1));
  pen.glow(['base.blue_700', 'damage.soul', 'pickup.essence_glow'], (m) =>
    polygon(m, [[16.5, 4.5], [19, 9], [18.5, 12.5], [14.5, 12.5], [14, 9]], 1),
  );
  const bars = pen.tones('base.gold_300', 'base.gold_500', 'base.gold_700');
  pen.shape(bars, (m) => {
    ring(m, 16.5, 9, 5, 4, 1);
    m.line(16, 4, 16, 14, 1);
  });
  pen.px(16, 8, 'pickup.essence_glow');
  pen.px(17, 8, 'damage.soul');
  pen.shape(bars, (m) => {
    m.rect(14, 2, 6, 2, 1);
    m.rect(14, 14, 6, 2, 1);
    m.rect(16, 0, 2, 2, 1);
  });
}

type WeaponPainter = (pen: Pen) => void;

const TRISTORM_FULLER = ['damage.fire', 'damage.frost', 'damage.lightning'];

/** Icon recipe per weapon id; evolutions add the spark (`sparkStar`) automatically. */
const WEAPON_ICONS: Readonly<Record<string, { readonly paint: WeaponPainter; readonly evolved?: true }>> = {
  ashen_longsword: {
    paint: (pen) => sword(pen, { blade: STEEL, fuller: [], guard: GOLD, grip: LEATHER, pommel: 'base.gold_500' }),
  },
  last_ember_blade: {
    evolved: true,
    paint: (pen) =>
      sword(pen, {
        blade: ['base.ember_300', 'base.ash_400', 'base.ember_700'],
        fuller: ['base.ember_500', 'base.ember_300', 'base.spark_100'],
        guard: GOLD,
        grip: LEATHER,
        pommel: 'base.ember_500',
      }),
  },
  woodcutters_grief: { paint: (pen) => axe(pen, 'base.ash_400', 'base.blood_700', false) },
  grief_of_the_wood: { evolved: true, paint: (pen) => axe(pen, 'base.ash_400', 'base.blood_600', true) },
  veyrwald_pike: { paint: (pen) => spear(pen, 'base.rot_400', false) },
  thornwall: { evolved: true, paint: (pen) => spear(pen, 'base.rot_400', true) },
  pyrrhen_forgehammer: { paint: (pen) => hammer(pen, 'base.ember_500', false) },
  anvil_of_pyrrhen: { evolved: true, paint: (pen) => hammer(pen, 'base.ember_300', true) },
  yew_huntbow: { paint: (pen) => bow(pen) },
  cinder_staff: {
    paint: (pen) => staff(pen, { glow: ['base.ember_700', 'damage.fire', 'base.ember_300', 'base.spark_100'], crystal: false, evolved: false }),
  },
  pyre_of_pyrrhen: {
    evolved: true,
    paint: (pen) =>
      staff(pen, { glow: ['base.ember_700', 'damage.fire', 'base.ember_300', 'base.spark_300', 'base.spark_100'], crystal: false, evolved: true }),
  },
  rimefrost_staff: {
    paint: (pen) => staff(pen, { glow: ['base.blue_600', 'damage.frost', 'base.blue_300', 'base.bone_050'], crystal: true, evolved: false }),
  },
  winters_heart: {
    evolved: true,
    paint: (pen) =>
      staff(pen, { glow: ['base.blue_500', 'damage.frost', 'pickup.essence', 'pickup.essence_glow', 'base.bone_050'], crystal: true, evolved: true }),
  },
  shadow_rod: { paint: (pen) => wand(pen, ['base.blue_500', 'damage.shadow', 'base.bone_100', 'base.bone_050'], false) },
  nightfall_rod: { evolved: true, paint: (pen) => wand(pen, ['base.violet_400', 'base.violet_300', 'damage.shadow', 'base.bone_050'], true) },
  chaos_shard_focus: { paint: (pen) => chaosFocus(pen) },
  soulcatcher: { paint: (pen) => soulCage(pen) },
  tristorm_blade: {
    paint: (pen) =>
      sword(pen, { blade: DARK_STEEL, fuller: TRISTORM_FULLER, guard: ['base.violet_300', 'resource.resonance', 'base.violet_700'], grip: LEATHER, pommel: 'resource.resonance', winged: true }),
  },
  turning_of_elements: {
    evolved: true,
    paint: (pen) =>
      sword(pen, {
        blade: ['base.bone_100', 'base.anthracite_500', 'base.anthracite_700'],
        fuller: ['damage.fire', 'base.ember_300', 'damage.frost', 'pickup.essence_glow', 'damage.lightning', 'base.bone_050'],
        guard: ['base.violet_300', 'resource.resonance', 'base.violet_700'],
        grip: LEATHER,
        pommel: 'base.spark_300',
        winged: true,
      }),
  },
  warden_runeblade: {
    paint: (pen) => {
      sword(pen, { blade: STEEL, fuller: [], guard: DARK_STEEL, grip: LEATHER, pommel: 'base.anthracite_500', broad: true });
      for (const x of [11, 14, 17]) pen.px(x, K - x - 1, 'damage.lightning');
      pen.px(12, K - 12 - 1, 'base.gold_500');
      pen.px(15, K - 15 - 1, 'base.gold_500');
    },
  },
  thunder_warden: {
    evolved: true,
    paint: (pen) => {
      sword(pen, { blade: STEEL, fuller: [], guard: GOLD, grip: LEATHER, pommel: 'damage.lightning', broad: true });
      for (let x = 10; x <= 18; x++) pen.px(x, K - x - 1, x % 2 === 0 ? 'damage.lightning' : 'base.bone_050');
      // Lightning bolt beside the blade.
      pen.glow(['base.gold_600', 'damage.lightning', 'base.bone_050'], (m) =>
        polygon(m, [[17, 11], [22, 11], [19.5, 14.5], [22, 14.5], [15, 22], [17.5, 16.5], [15, 16.5]], 1),
      );
    },
  },
};

/**
 * Legacy weapon ids that mirror a real weapon (`LEGACY_WEAPON_ALIASES` in src/data/weapons.ts);
 * they get the icon of the weapon they mirror. Remove together with the aliases (after I1).
 */
export const WEAPON_ICON_ALIASES: Readonly<Record<string, string>> = {
  veteran_longsword: 'ashen_longsword',
  triad_staff: 'cinder_staff',
  spellsteel_edge: 'tristorm_blade',
};

export const WEAPON_ICON_IDS: readonly string[] = Object.keys(WEAPON_ICONS);

export function weaponIcon(palette: Palette, id: string): Canvas {
  const recipe = WEAPON_ICONS[WEAPON_ICON_ALIASES[id] ?? id];
  if (!recipe) throw new Error(`weapon icon: unknown id "${id}"`);
  const pen = newPen(palette);
  recipe.paint(pen);
  pen.outline();
  if (recipe.evolved) sparkStar(pen, 4, 4);
  return pen.c;
}
