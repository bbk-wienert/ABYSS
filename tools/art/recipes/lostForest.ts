// Region 1, Lost Forest (`lost_forest`, ART 5.1/5.2): floor tiles (16 × 16, 4 seamless
// variants each), decals and obstacle props. Floor stays dark (L* ≤ ~22), obstacles get a
// lighter top-left edge, a dark foot and a black outline. No warm light tones, no signal red.

import type { FrameSpec } from '../core/atlas.ts';
import { Canvas } from '../core/canvas.ts';
import type { Palette } from '../core/palette.ts';
import { Random } from '../core/random.ts';

const REGION = 'lost_forest';
const TILE = 16;
const CENTER = { x: 0.5, y: 0.5 } as const;
const name = (category: string, subject: string, index: number): string =>
  `${category}_${REGION}_${subject}_${String(index).padStart(2, '0')}`;

/** Wraps coordinates so tile features continue across the edges (seamless tiles). */
function setWrapped(c: Canvas, x: number, y: number, color: number): void {
  c.set(((x % c.width) + c.width) % c.width, ((y % c.height) + c.height) % c.height, color);
}

// ---------------------------------------------------------------------------------------
// Floor tiles
// ---------------------------------------------------------------------------------------

function mossTile(p: Palette, rng: Random): Canvas {
  const c = new Canvas(TILE, TILE);
  c.rect(0, 0, TILE, TILE, p.index('region.lost_forest.floor'));
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const r = rng.next();
      if (r < 0.14) c.set(x, y, p.index('region.lost_forest.floor_alt'));
      else if (r < 0.2) c.set(x, y, p.index('base.rot_900'));
    }
  }
  for (let i = 0; i < 3; i++) {
    const cx = rng.int(0, TILE - 1);
    const cy = rng.int(0, TILE - 1);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -2; dx <= 1; dx++) {
        if (rng.chance(0.7)) setWrapped(c, cx + dx, cy + dy, p.index('base.rot_800'));
      }
    }
    setWrapped(c, cx - 1, cy - 1, p.index('region.lost_forest.detail'));
    if (rng.chance(0.5)) setWrapped(c, cx, cy - 1, p.index('region.lost_forest.detail'));
  }
  return c;
}

function leavesTile(p: Palette, rng: Random): Canvas {
  const c = new Canvas(TILE, TILE);
  c.rect(0, 0, TILE, TILE, p.index('base.rot_900'));
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) if (rng.chance(0.12)) c.set(x, y, p.index('region.lost_forest.floor'));
  }
  for (let i = 0; i < 9; i++) {
    const x = rng.int(0, TILE - 1);
    const y = rng.int(0, TILE - 1);
    const horizontal = rng.chance(0.5);
    const body = rng.chance(0.5) ? p.index('base.black') : p.index('base.anthracite_900');
    const cells = horizontal
      ? [
          [0, 0],
          [1, 0],
          [2, 0],
          [1, 1],
        ]
      : [
          [0, 0],
          [0, 1],
          [0, 2],
          [1, 1],
        ];
    for (const [dx, dy] of cells as [number, number][]) setWrapped(c, x + dx, y + dy, body);
    setWrapped(c, x, y, p.index('base.anthracite_800'));
  }
  return c;
}

function stoneTile(p: Palette, rng: Random, variant: number): Canvas {
  const c = new Canvas(TILE, TILE);
  const joint = p.index('base.black');
  c.rect(0, 0, TILE, TILE, joint);
  const offset = [0, 4, 8, 12][variant] ?? 0;
  for (const [row, shift] of [
    [0, offset],
    [8, offset + 6],
  ] as const) {
    for (const start of [0, 8]) {
      // Slab: 7 × 7 inside an 8 × 8 cell, joint on the right and bottom.
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          let token = 'base.anthracite_800';
          if (y === 0 || x === 0) token = 'base.anthracite_700';
          else if (y === 6 || x === 6) token = 'base.anthracite_900';
          else if (rng.chance(0.15)) token = 'region.lost_forest.floor_alt';
          setWrapped(c, start + shift + x, row + y, p.index(token));
        }
      }
      // Crack.
      if (rng.chance(0.6)) {
        const cx = start + shift + rng.int(2, 4);
        for (let y = rng.int(1, 2); y < 6; y++) setWrapped(c, cx + (y % 3 === 0 ? 1 : 0), row + y, joint);
      }
    }
  }
  // Moss in the joints.
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      if (c.get(x, y) === joint && rng.chance(0.35)) c.set(x, y, p.index('base.rot_800'));
    }
  }
  return c;
}

function graveEarthTile(p: Palette, rng: Random): Canvas {
  const c = new Canvas(TILE, TILE);
  c.rect(0, 0, TILE, TILE, p.index('base.anthracite_900'));
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const r = rng.next();
      if (r < 0.25) c.set(x, y, p.index('base.rot_900'));
      else if (r < 0.32) c.set(x, y, p.index('base.void'));
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = rng.int(0, TILE - 1);
    const y = rng.int(0, TILE - 1);
    setWrapped(c, x, y, p.index('base.rust_700'));
    setWrapped(c, x + 1, y, p.index('base.rust_700'));
    setWrapped(c, x, y + 1, p.index('base.void'));
    setWrapped(c, x + 1, y + 1, p.index('base.black'));
  }
  for (let i = 0; i < 3; i++) {
    const x = rng.int(0, TILE - 1);
    const y = rng.int(0, TILE - 1);
    setWrapped(c, x, y, p.index('base.anthracite_700'));
    setWrapped(c, x + 1, y + 1, p.index('base.black'));
  }
  return c;
}

export const LOST_FOREST_TILES = ['moss', 'leaves', 'stone', 'grave_earth'] as const;

function tileFrames(p: Palette): FrameSpec[] {
  const frames: FrameSpec[] = [];
  LOST_FOREST_TILES.forEach((kind, k) => {
    for (let v = 0; v < 4; v++) {
      const rng = new Random(1000 + k * 100 + v);
      let canvas: Canvas;
      if (kind === 'moss') canvas = mossTile(p, rng);
      else if (kind === 'leaves') canvas = leavesTile(p, rng);
      else if (kind === 'stone') canvas = stoneTile(p, rng, v);
      else canvas = graveEarthTile(p, rng);
      frames.push({ name: name('tile', kind, v), canvas, pivot: CENTER });
    }
  });
  return frames;
}

// ---------------------------------------------------------------------------------------
// Decals (transparent, lie flat on the floor)
// ---------------------------------------------------------------------------------------

function rootsDecal(p: Palette, rng: Random): Canvas {
  const c = new Canvas(32, 32);
  for (let r = 0; r < 4; r++) {
    let x = rng.int(4, 27);
    let y = rng.int(4, 27);
    let dx = rng.pick([-1, 1]);
    let dy = rng.pick([-1, 0, 1]);
    const length = rng.int(10, 18);
    for (let i = 0; i < length; i++) {
      c.set(x, y, p.index('base.rust_700'));
      if (i < length / 2) c.set(x, y + 1, p.index('base.black'));
      if (rng.chance(0.3)) dy = rng.pick([-1, 0, 1]);
      if (rng.chance(0.15)) dx = -dx;
      x = Math.min(30, Math.max(1, x + dx));
      y = Math.min(30, Math.max(1, y + dy));
    }
  }
  return c;
}

function mushroomRingDecal(p: Palette, rng: Random): Canvas {
  const c = new Canvas(24, 16);
  const count = 9;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rng.next() * 0.3;
    const x = Math.round(11.5 + Math.cos(a) * 9);
    const y = Math.round(8 + Math.sin(a) * 5);
    c.set(x, y + 1, p.index('base.ash_600'));
    c.set(x - 1, y, p.index('region.lost_forest.accent'));
    c.set(x, y, p.index('region.lost_forest.accent'));
    c.set(x + 1, y, p.index('base.rot_500'));
    c.set(x - 1, y, p.index('base.rot_300'));
  }
  return c;
}

function decalFrames(p: Palette): FrameSpec[] {
  return [
    { name: name('decal', 'roots', 0), canvas: rootsDecal(p, new Random(2001)), pivot: CENTER },
    { name: name('decal', 'roots', 1), canvas: rootsDecal(p, new Random(2002)), pivot: CENTER },
    { name: name('decal', 'mushroom_ring', 0), canvas: mushroomRingDecal(p, new Random(2101)), pivot: CENTER },
  ];
}

// ---------------------------------------------------------------------------------------
// Obstacle props (pivot bottom centre; collision is defined separately by gameplay)
// ---------------------------------------------------------------------------------------

/** Lighter top-left edge, black outline (ART 5.1, 9.7). */
function finishProp(c: Canvas, p: Palette, body: readonly string[]): void {
  c.rimLight(new Set(body.map((t) => p.index(t))), p.index('base.anthracite_500'));
  c.outline(p.index('base.black'));
}

function deadTrunk(p: Palette, rng: Random): Canvas {
  const c = new Canvas(24, 40);
  const ground = 37;
  // Roots flaring at the foot.
  for (const [x0, x1] of [
    [11, 3],
    [12, 20],
    [10, 6],
  ] as const) {
    c.line(x0, ground - 4, x1, ground, p.index('base.anthracite_700'), 2);
  }
  // Trunk with a jagged broken top.
  const tops = [14, 10, 4, 8, 12, 7, 2, 9, 13, 16] as const;
  for (let x = 7; x <= 16; x++) {
    const top = (tops[x - 7] ?? 10) + rng.int(0, 1);
    for (let y = top; y <= ground - 1; y++) {
      let token = 'base.anthracite_700';
      if (x >= 15) token = 'base.anthracite_800';
      else if (x <= 8) token = 'base.anthracite_600';
      c.set(x, y, p.index(token));
    }
  }
  // Bark furrows.
  for (let i = 0; i < 5; i++) {
    const x = rng.int(9, 14);
    const y = rng.int(12, 26);
    c.line(x, y, x, y + rng.int(3, 7), p.index('base.anthracite_900'));
  }
  // Hollow knot hole.
  c.ellipse(12, 19, 1.2, 1.8, p.index('base.anthracite_900'));
  c.ellipse(12, 19.5, 0.6, 1.1, p.index('base.void'));
  // Moss on the left side and on the roots.
  for (let y = 22; y <= ground - 2; y++) if (rng.chance(0.6)) c.set(7 + rng.int(0, 1), y, p.index('base.rot_600'));
  c.set(4, ground - 1, p.index('base.rot_600'));
  c.set(5, ground - 2, p.index('base.rot_500'));
  // Dark foot.
  c.rect(7, ground - 1, 10, 1, p.index('base.anthracite_900'));
  finishProp(c, p, ['base.anthracite_700', 'base.anthracite_600', 'base.anthracite_800']);
  return c;
}

function twistedTree(p: Palette, rng: Random): Canvas {
  const c = new Canvas(48, 64);
  const ground = 61;
  const centerAt = (y: number): number => 24 + Math.round(3 * Math.sin((ground - y) / 9));
  // Branches first (behind the trunk).
  const branches: readonly [number, number, number][] = [
    [26, -1, 14],
    [22, 1, 13],
    [18, -1, 10],
    [16, 1, 9],
  ];
  for (const [y0, dir, len] of branches) {
    let x = centerAt(y0);
    let y = y0;
    for (let i = 0; i < len; i++) {
      const thick = i < len / 3 ? 3 : i < (2 * len) / 3 ? 2 : 1;
      c.rect(x - (thick >> 1), y, thick, thick, p.index('base.anthracite_700'));
      x += dir;
      if (i % 2 === 0 || rng.chance(0.3)) y -= 1;
    }
    // Twig.
    c.line(x, y, x + dir * 2, y - 3, p.index('base.anthracite_700'));
  }
  // Trunk.
  for (let y = 12; y <= ground - 1; y++) {
    const t = (y - 12) / (ground - 13);
    const half = Math.round(2 + t * 4);
    const cx = centerAt(y);
    for (let x = cx - half; x <= cx + half; x++) {
      let token = 'base.anthracite_700';
      if (x <= cx - half + 1) token = 'base.anthracite_600';
      else if (x >= cx + half - 1) token = 'base.anthracite_800';
      c.set(x, y, p.index(token));
    }
  }
  // Roots.
  for (const dx of [-11, -6, 7, 12]) c.line(centerAt(ground - 4), ground - 5, 24 + dx, ground, p.index('base.anthracite_700'), 2);
  // Hollow knot holes like empty eyes.
  c.ellipse(centerAt(36) - 2, 36, 1, 1.5, p.index('base.void'));
  c.ellipse(centerAt(40) + 2, 41, 0.8, 1.2, p.index('base.void'));
  c.ellipse(centerAt(48), 50, 1.4, 2.2, p.index('base.anthracite_900'));
  c.ellipse(centerAt(48), 50.5, 0.7, 1.3, p.index('base.void'));
  // Moss patches.
  for (let i = 0; i < 10; i++) {
    const y = rng.int(30, ground - 2);
    c.tint(centerAt(y) - rng.int(3, 5), y, p.index('base.rot_600'));
  }
  c.rect(centerAt(ground) - 5, ground - 1, 11, 1, p.index('base.anthracite_900'));
  finishProp(c, p, ['base.anthracite_700', 'base.anthracite_600', 'base.anthracite_800']);
  return c;
}

function rootGrave(p: Palette, rng: Random): Canvas {
  const c = new Canvas(20, 28);
  const ground = 25;
  // Heaved grave earth.
  c.ellipse(9.5, ground, 7, 1.6, p.index('base.rot_900'));
  // Slab, lifted and tilted to the right by the roots.
  for (let y = 5; y <= ground - 1; y++) {
    const tilt = y < 12 ? 1 : 0;
    const round = y === 5 ? 2 : y === 6 ? 1 : 0;
    for (let x = 5 + round + tilt; x <= 14 - round + tilt; x++) {
      let token = 'base.anthracite_600';
      if (x >= 13 + tilt) token = 'base.anthracite_700';
      c.set(x, y, p.index(token));
    }
  }
  // Carved rune and crack.
  c.line(10, 9, 10, 14, p.index('base.anthracite_800'));
  c.line(8, 11, 12, 11, p.index('base.anthracite_800'));
  c.line(7, 17, 9, 20, p.index('base.anthracite_800'));
  // Roots wrapping the stone.
  c.line(3, ground, 7, 16, p.index('base.rust_700'));
  c.line(7, 16, 13, 19, p.index('base.rust_700'));
  c.line(13, 19, 16, ground, p.index('base.rust_700'));
  c.line(4, ground - 1, 8, 15, p.index('base.rust_500'));
  c.line(11, ground, 14, 13, p.index('base.rust_700'));
  // Moss on top.
  for (let x = 7; x <= 12; x++) if (rng.chance(0.6)) c.set(x + 1, 5 + (x === 7 || x === 12 ? 1 : 0), p.index('base.rot_600'));
  c.rect(6, ground - 1, 8, 1, p.index('base.anthracite_800'));
  finishProp(c, p, ['base.anthracite_600', 'base.anthracite_700']);
  return c;
}

function huntingShrine(p: Palette): Canvas {
  const c = new Canvas(24, 36);
  const ground = 33;
  // Stone base.
  c.rect(4, ground - 3, 16, 3, p.index('base.anthracite_700'));
  c.rect(4, ground - 3, 16, 1, p.index('base.anthracite_600'));
  // Posts.
  for (const x of [6, 16]) {
    c.rect(x, 10, 2, ground - 13, p.index('base.rust_700'));
    c.rect(x, 10, 1, ground - 13, p.index('base.rust_500'));
  }
  // Back board and offering shelf.
  c.rect(8, 12, 8, 10, p.index('base.anthracite_800'));
  c.rect(7, 22, 10, 1, p.index('base.rust_500'));
  // Gabled roof with moss.
  for (let i = 0; i < 6; i++) {
    c.rect(11 - i * 2 + 1, 4 + i, 2 + i * 4 - 1, 1, p.index(i < 2 ? 'base.anthracite_600' : 'base.anthracite_700'));
  }
  c.rect(1, 10, 22, 1, p.index('base.anthracite_800'));
  c.set(10, 5, p.index('base.rot_600'));
  c.set(4, 8, p.index('base.rot_600'));
  c.set(17, 8, p.index('base.rot_500'));
  // Broken antler offering (cool grey, no warm light tones).
  const bone = p.index('base.ash_500');
  const boneShade = p.index('base.ash_600');
  c.line(12, 20, 12, 15, bone);
  c.line(12, 17, 10, 14, bone);
  c.line(12, 16, 14, 13, boneShade);
  c.line(10, 14, 9, 13, boneShade);
  c.set(11, 21, boneShade);
  c.set(13, 21, bone);
  c.rect(6, ground - 1, 12, 1, p.index('base.anthracite_900'));
  finishProp(c, p, ['base.anthracite_700', 'base.anthracite_800']);
  return c;
}

function palisade(p: Palette, rng: Random): Canvas {
  const c = new Canvas(36, 28);
  const ground = 25;
  const stakes: readonly [number, number, number][] = [
    [5, 9, -1],
    [11, 5, 0],
    [17, 8, 1],
    [23, 12, 0],
  ];
  // Fallen stake lying in front.
  c.line(20, ground - 1, 32, ground - 4, p.index('base.rust_700'), 2);
  c.set(33, ground - 5, p.index('base.rust_500'));
  for (const [x, top, lean] of stakes) {
    for (let y = top; y <= ground - 1; y++) {
      const shift = Math.round((lean * (ground - y)) / 12);
      const tip = y - top;
      const w = tip === 0 ? 1 : tip === 1 ? 2 : 3;
      for (let i = 0; i < w; i++) {
        const token = i === 0 ? 'base.rust_500' : i === 1 ? 'base.rust_700' : 'base.gold_900';
        c.set(x + shift + i - (w === 1 ? -1 : 0), y, p.index(token));
      }
    }
  }
  // Rope binding.
  c.line(5, 16, 26, 17, p.index('base.gold_800'));
  for (let i = 0; i < 6; i++) if (rng.chance(0.5)) c.set(rng.int(6, 25), ground - 1, p.index('base.rot_600'));
  finishProp(c, p, ['base.rust_700', 'base.gold_900']);
  return c;
}

function huntingLantern(p: Palette): Canvas {
  const c = new Canvas(12, 28);
  const ground = 25;
  c.rect(5, 8, 2, ground - 8, p.index('base.rust_700'));
  c.rect(5, 8, 1, ground - 8, p.index('base.rust_500'));
  c.rect(4, 7, 6, 1, p.index('base.rust_700'));
  // Extinguished lantern hanging from the arm: dark glass, no light.
  c.set(8, 8, p.index('base.anthracite_600'));
  c.rect(7, 9, 3, 1, p.index('base.anthracite_600'));
  c.rect(7, 10, 3, 4, p.index('base.blue_900'));
  c.set(7, 10, p.index('base.anthracite_600'));
  c.set(9, 13, p.index('base.anthracite_700'));
  c.rect(7, 14, 3, 1, p.index('base.anthracite_700'));
  c.rect(4, ground - 1, 4, 1, p.index('base.anthracite_800'));
  finishProp(c, p, ['base.rust_700', 'base.anthracite_700']);
  return c;
}

/** Collision suggestion in art pixels (base footprint, centred on the pivot). */
export const PROP_FOOTPRINTS = {
  prop_lost_forest_dead_trunk: { width: 12, height: 5 },
  prop_lost_forest_twisted_tree: { width: 14, height: 6 },
  prop_lost_forest_root_grave: { width: 12, height: 4 },
  prop_lost_forest_hunting_shrine: { width: 16, height: 5 },
  prop_lost_forest_palisade: { width: 28, height: 5 },
  prop_lost_forest_hunting_lantern: { width: 4, height: 3 },
} as const;

const footPivot = (c: Canvas): { x: number; y: number } => ({ x: 0.5, y: (c.height - 2) / c.height });

function propFrames(p: Palette): FrameSpec[] {
  const props: readonly [string, Canvas][] = [
    ['dead_trunk', deadTrunk(p, new Random(3001))],
    ['twisted_tree', twistedTree(p, new Random(3101))],
    ['root_grave', rootGrave(p, new Random(3201))],
    ['hunting_shrine', huntingShrine(p)],
    ['palisade', palisade(p, new Random(3401))],
    ['hunting_lantern', huntingLantern(p)],
  ];
  return props.map(([subject, canvas]) => ({ name: name('prop', subject, 0), canvas, pivot: footPivot(canvas) }));
}

export function lostForestFrames(palette: Palette): FrameSpec[] {
  return [...tileFrames(palette), ...decalFrames(palette), ...propFrames(palette)];
}
