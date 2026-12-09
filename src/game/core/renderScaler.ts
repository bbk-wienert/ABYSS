import type Phaser from 'phaser';
import { computeRenderLayout, type RenderLayout } from '../systems/renderScale';

/** Layout for the parent element's current size (CSS px) and device pixel ratio. */
export function measureRenderLayout(parent: HTMLElement, maxK: number): RenderLayout {
  return computeRenderLayout(parent.clientWidth, parent.clientHeight, window.devicePixelRatio, maxK);
}

function isSameLayout(a: RenderLayout, b: RenderLayout): boolean {
  return (
    a.k === b.k &&
    a.cssScale === b.cssScale &&
    a.cssWidth === b.cssWidth &&
    a.cssHeight === b.cssHeight &&
    a.cssLeft === b.cssLeft &&
    a.cssTop === b.cssTop
  );
}

/** Applies the CSS part of a layout: integer magnification, centred, nearest-neighbour. */
function applyCanvasStyle(canvas: HTMLCanvasElement, layout: RenderLayout): void {
  const style = canvas.style;
  style.position = 'absolute';
  style.left = `${String(layout.cssLeft)}px`;
  style.top = `${String(layout.cssTop)}px`;
  style.width = `${String(layout.cssWidth)}px`;
  style.height = `${String(layout.cssHeight)}px`;
  style.margin = '0';
  style.imageRendering = 'pixelated';
}

export interface RenderScalerOptions {
  readonly game: Phaser.Game;
  readonly parent: HTMLElement;
  /** Current cap for k (`renderScaleCap(settings.graphics.renderQuality)`, TA 17.1); read on every measure. */
  readonly maxK: () => number;
  /** Receives every new layout (after the canvas was resized). */
  readonly onLayout: (layout: RenderLayout) => void;
  /** Called after a resize while the loop sleeps (the resized canvas is blank). */
  readonly onRedrawNeeded: () => void;
}

export interface RenderScalerHandle {
  /** Measures again, e.g. after the k cap changed (`settingsChanged`). No-op when nothing changed. */
  refresh(): void;
  /** Removes the resize listeners. */
  detach(): void;
}

/**
 * Resize handler of TA 17.1 (Phaser `scale.mode: NONE`): keeps the backbuffer
 * at 640·k × 360·k and scales the canvas by an integer CSS factor, centred in
 * the parent (the rest stays the dark stage background).
 */
export function attachRenderScaler(options: RenderScalerOptions, initial: RenderLayout): RenderScalerHandle {
  const { game, parent, maxK, onLayout, onRedrawNeeded } = options;
  let current = initial;

  const apply = (layout: RenderLayout, force: boolean): void => {
    if (!force && isSameLayout(layout, current)) {
      return;
    }
    const sizeChanged = layout.canvasWidth !== game.scale.width || layout.canvasHeight !== game.scale.height;
    current = layout;
    if (sizeChanged) {
      game.scale.resize(layout.canvasWidth, layout.canvasHeight);
    }
    applyCanvasStyle(game.canvas, layout);
    game.scale.updateBounds();
    onLayout(layout);
    if (sizeChanged && game.loop.started && !game.loop.running) {
      onRedrawNeeded();
    }
  };

  const handleResize = (): void => {
    apply(measureRenderLayout(parent, maxK()), false);
  };

  // The canvas exists once Phaser booted (its constructor creates it synchronously).
  apply(initial, true);
  window.addEventListener('resize', handleResize);
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(handleResize);
  observer?.observe(parent);
  return {
    refresh: handleResize,
    detach() {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    },
  };
}
