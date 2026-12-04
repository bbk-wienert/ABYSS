import { describe, expect, it } from 'vitest';
import { cameraCenterOnAxis, computeRenderLayout, snapToGrid } from '@/game/systems/renderScale';
import { ART_PIXEL_SIZE, VISIBLE_WORLD_SIZE } from '@/shared/canon';

describe('computeRenderLayout (TA 17.1)', () => {
  it.each([
    [1280, 720, 1, 2, 1],
    [1920, 1080, 1, 3, 1],
    [2560, 1440, 1, 4, 1],
    [1280, 720, 1.5, 3, 1], // 1920 × 1080 device pixels
    [3840, 2160, 1, 3, 2], // T = 6 with cap 4 → k 3 × CSS 2
    [5120, 2880, 1, 4, 2], // T = 8 → k 4 × CSS 2
  ])('%i × %i @%f → k %i, CSS ×%i', (width, height, dpr, k, cssScale) => {
    const layout = computeRenderLayout(width, height, dpr, 4);
    expect(layout.k).toBe(k);
    expect(layout.cssScale).toBe(cssScale);
    expect(layout.canvasWidth).toBe(640 * k);
    expect(layout.canvasHeight).toBe(360 * k);
    expect(layout.zoom).toBeCloseTo(k / ART_PIXEL_SIZE, 12);
    // Always exactly 1920 × 1080 u visible.
    expect(layout.canvasWidth / layout.zoom).toBeCloseTo(VISIBLE_WORLD_SIZE.width, 9);
    expect(layout.canvasHeight / layout.zoom).toBeCloseTo(VISIBLE_WORLD_SIZE.height, 9);
    // Total magnification stays an integer number of device pixels per art pixel.
    expect(Number.isInteger(layout.cssWidth * dpr)).toBe(true);
  });

  it('centres the canvas on whole device pixels and leaves the rest as border', () => {
    const layout = computeRenderLayout(1400, 800, 1, 4);
    expect(layout.k).toBe(2);
    expect(layout.cssWidth).toBe(1280);
    expect(layout.cssLeft).toBe(60);
    expect(layout.cssTop).toBe(40);
  });

  it('never goes below k = 1 and keeps the cap', () => {
    expect(computeRenderLayout(300, 200, 1, 4).k).toBe(1);
    expect(computeRenderLayout(0, 0, Number.NaN, 4).k).toBe(1);
    expect(computeRenderLayout(2560, 1440, 1, 2)).toMatchObject({ k: 2, cssScale: 2 });
  });
});

describe('pixel grid helpers', () => {
  it('snaps to multiples of one screen pixel', () => {
    expect(snapToGrid(10.3, 0.75)).toBeCloseTo(10.5, 12);
    expect(snapToGrid(10.3, 0)).toBe(10.3);
  });

  it('keeps on-screen offsets integral at every k (no sub-pixel jitter at 200 u/s)', () => {
    for (const k of [1, 2, 3, 4, 5, 6]) {
      const step = ART_PIXEL_SIZE / k;
      const zoom = k / ART_PIXEL_SIZE;
      for (let frame = 0; frame < 120; frame += 1) {
        const playerX = 3000 + (200 * frame) / 60 + 0.123;
        const cameraX = cameraCenterOnAxis(playerX, 6000, VISIBLE_WORLD_SIZE.width, step);
        const enemyX = snapToGrid(2500 + frame * 1.37, step);
        const offset = (enemyX - cameraX) * zoom;
        expect(Math.abs(offset - Math.round(offset))).toBeLessThan(1e-6);
        expect(snapToGrid(playerX, step)).toBeCloseTo(cameraX, 9);
      }
    }
  });

  it('clamps the camera to the world and centres small worlds', () => {
    expect(cameraCenterOnAxis(100, 6000, 1920, 1)).toBe(960);
    expect(cameraCenterOnAxis(5990, 6000, 1920, 1)).toBe(5040);
    expect(cameraCenterOnAxis(300, 1000, 1920, 1)).toBe(500);
  });
});
