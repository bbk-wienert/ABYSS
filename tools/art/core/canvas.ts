// Palette-indexed pixel buffer with the rasterizers used by the recipes (ART 9.4).
// Index 0 = transparent. Pure, no Node APIs, no anti-aliasing.

export class Canvas {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height);
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  get(x: number, y: number): number {
    return this.inside(x, y) ? (this.data[y * this.width + x] ?? 0) : 0;
  }

  set(x: number, y: number, color: number): void {
    if (this.inside(x, y)) this.data[y * this.width + x] = color;
  }

  /** Sets only where the pixel is already opaque (shading inside a shape). */
  tint(x: number, y: number, color: number): void {
    if (this.get(x, y) !== 0) this.set(x, y, color);
  }

  rect(x: number, y: number, w: number, h: number, color: number): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color);
  }

  /** Filled ellipse around the pixel centre (cx, cy); half-integer centres give even sizes. */
  ellipse(cx: number, cy: number, rx: number, ry: number, color: number): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / (rx + 0.5);
        const dy = (y - cy) / (ry + 0.5);
        if (dx * dx + dy * dy <= 1) this.set(x, y, color);
      }
    }
  }

  /** Bresenham line, `thickness` pixels wide (square brush). */
  line(x0: number, y0: number, x1: number, y1: number, color: number, thickness = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    const offset = Math.floor((thickness - 1) / 2);
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.rect(x - offset, y - offset, thickness, thickness, color);
      if (x === x1 && y === y1) return;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  /** Stamps a character grid; characters missing from the legend or `.` are skipped. */
  grid(x: number, y: number, rows: readonly string[], legend: ReadonlyMap<string, number>): void {
    rows.forEach((row, yy) => {
      for (let xx = 0; xx < row.length; xx++) {
        const color = legend.get(row.charAt(xx));
        if (color !== undefined && color !== 0) this.set(x + xx, y + yy, color);
      }
    });
  }

  /** Copies another canvas (transparent pixels skipped). */
  blit(source: Canvas, x: number, y: number): void {
    for (let yy = 0; yy < source.height; yy++) {
      for (let xx = 0; xx < source.width; xx++) {
        const color = source.get(xx, yy);
        if (color !== 0) this.set(x + xx, y + yy, color);
      }
    }
  }

  /** 1-px outline around all opaque pixels (4-neighbourhood, or 8 with `diagonal`). */
  outline(color: number, diagonal = false): void {
    const add: number[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) !== 0) continue;
        const near =
          this.get(x - 1, y) !== 0 ||
          this.get(x + 1, y) !== 0 ||
          this.get(x, y - 1) !== 0 ||
          this.get(x, y + 1) !== 0 ||
          (diagonal &&
            (this.get(x - 1, y - 1) !== 0 ||
              this.get(x + 1, y - 1) !== 0 ||
              this.get(x - 1, y + 1) !== 0 ||
              this.get(x + 1, y + 1) !== 0));
        if (near) add.push(y * this.width + x);
      }
    }
    for (const i of add) this.data[i] = color;
  }

  /** Recolours opaque pixels whose upper or left neighbour is transparent (light from top left). */
  rimLight(from: ReadonlySet<number>, color: number): void {
    const hits: number[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const c = this.get(x, y);
        if (!from.has(c)) continue;
        if (this.get(x, y - 1) === 0 || this.get(x - 1, y) === 0) hits.push(y * this.width + x);
      }
    }
    for (const i of hits) this.data[i] = color;
  }

  /** Recolours pixels of one colour. */
  replace(from: number, to: number): void {
    for (let i = 0; i < this.data.length; i++) if (this.data[i] === from) this.data[i] = to;
  }

  /**
   * Recolours every opaque pixel by its distance to the shape edge (4-neighbourhood):
   * `tokens[0]` on the edge, `tokens[1]` one pixel in, the last entry for everything deeper.
   */
  layerByDepth(tokens: readonly number[]): void {
    const depth = new Int16Array(this.data.length).fill(-1);
    let frontier: number[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) === 0) continue;
        const edge = this.get(x - 1, y) === 0 || this.get(x + 1, y) === 0 || this.get(x, y - 1) === 0 || this.get(x, y + 1) === 0;
        if (edge) {
          depth[y * this.width + x] = 0;
          frontier.push(y * this.width + x);
        }
      }
    }
    for (let d = 1; frontier.length > 0; d++) {
      const next: number[] = [];
      for (const i of frontier) {
        const x = i % this.width;
        const y = (i - x) / this.width;
        for (const [nx, ny] of [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1],
        ] as const) {
          const j = ny * this.width + nx;
          if (this.get(nx, ny) !== 0 && depth[j] === -1) {
            depth[j] = d;
            next.push(j);
          }
        }
      }
      frontier = next;
    }
    for (let i = 0; i < this.data.length; i++) {
      const d = depth[i] ?? -1;
      if (d >= 0) this.data[i] = tokens[Math.min(d, tokens.length - 1)] ?? 0;
    }
  }

  clone(): Canvas {
    const copy = new Canvas(this.width, this.height);
    copy.data.set(this.data);
    return copy;
  }
}
