import { ART_PIXEL_SIZE, ART_RASTER_SIZE, VISIBLE_WORLD_SIZE } from '@/shared/canon';

/*
 * Render layout of the art raster (docs/TECHNICAL_ARCHITECTURE.md 17.1).
 * Pure math, no DOM and no Phaser.
 */

export interface RenderLayout {
  /** Backbuffer factor k: the canvas is 640·k × 360·k device pixels. */
  readonly k: number;
  /** Integer CSS magnification m of the backbuffer (device pixels per canvas pixel). */
  readonly cssScale: number;
  readonly canvasWidth: number;
  readonly canvasHeight: number;
  /** Displayed size and offset of the canvas in CSS px (centred, rest = dark border). */
  readonly cssWidth: number;
  readonly cssHeight: number;
  readonly cssLeft: number;
  readonly cssTop: number;
  /** Camera zoom k / 3, so exactly 1920 × 1080 u are visible. */
  readonly zoom: number;
  /** Size of one screen (backbuffer) pixel in u: 3 / k. Positions are rounded to this grid. */
  readonly screenPixelSize: number;
}

/**
 * Computes the layout for a viewport of `cssWidth × cssHeight` CSS px.
 * - Total magnification T = largest integer with 640·T ≤ device width and
 *   360·T ≤ device height (at least 1).
 * - k ≤ `maxK` (render_quality cap, proposal 4); the rest is integer CSS
 *   scaling m, so T' = k·m stays an integer. Among k in [⌈kMax/2⌉, kMax] the
 *   largest k·m wins, ties go to the larger k (finer movement).
 */
export function computeRenderLayout(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
  maxK: number,
): RenderLayout {
  const dpr = devicePixelRatio > 0 && Number.isFinite(devicePixelRatio) ? devicePixelRatio : 1;
  const deviceWidth = Math.max(0, cssWidth) * dpr;
  const deviceHeight = Math.max(0, cssHeight) * dpr;
  const total = Math.max(
    1,
    Math.floor(Math.min(deviceWidth / ART_RASTER_SIZE.width, deviceHeight / ART_RASTER_SIZE.height)),
  );
  const kMax = Math.max(1, Math.min(total, Math.floor(maxK)));
  let bestK = kMax;
  let bestTotal = kMax * Math.max(1, Math.floor(total / kMax));
  for (let k = kMax - 1; k >= Math.ceil(kMax / 2); k -= 1) {
    const candidate = k * Math.max(1, Math.floor(total / k));
    if (candidate > bestTotal) {
      bestTotal = candidate;
      bestK = k;
    }
  }
  const k = bestK;
  const cssScale = Math.max(1, Math.floor(total / k));
  const canvasWidth = ART_RASTER_SIZE.width * k;
  const canvasHeight = ART_RASTER_SIZE.height * k;
  const displayDeviceWidth = canvasWidth * cssScale;
  const displayDeviceHeight = canvasHeight * cssScale;
  // Offsets in whole device pixels keep the canvas on the device pixel grid.
  const leftDevice = Math.max(0, Math.floor((deviceWidth - displayDeviceWidth) / 2));
  const topDevice = Math.max(0, Math.floor((deviceHeight - displayDeviceHeight) / 2));
  return {
    k,
    cssScale,
    canvasWidth,
    canvasHeight,
    cssWidth: displayDeviceWidth / dpr,
    cssHeight: displayDeviceHeight / dpr,
    cssLeft: leftDevice / dpr,
    cssTop: topDevice / dpr,
    zoom: k / ART_PIXEL_SIZE,
    screenPixelSize: ART_PIXEL_SIZE / k,
  };
}

/** Rounds a world coordinate (u) to the nearest multiple of `step` (a screen pixel in u). */
export function snapToGrid(value: number, step: number): number {
  return step > 0 ? Math.round(value / step) * step : value;
}

/**
 * Camera centre on one axis: follows `target`, clamped so the visible span
 * stays inside [0, worldSize] (centred when the world is smaller than the view),
 * and snapped to the screen pixel grid.
 */
export function cameraCenterOnAxis(target: number, worldSize: number, viewSize: number, step: number): number {
  const half = viewSize / 2;
  const clamped = worldSize <= viewSize ? worldSize / 2 : target < half ? half : target > worldSize - half ? worldSize - half : target;
  return snapToGrid(clamped, step);
}

/** Visible world size in u (canon, fixed for every resolution). */
export const VIEW_WIDTH = VISIBLE_WORLD_SIZE.width;
export const VIEW_HEIGHT = VISIBLE_WORLD_SIZE.height;
