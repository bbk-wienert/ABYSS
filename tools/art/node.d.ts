// Minimal ambient declarations for the Node globals used by tools/art
// (docs/TECHNICAL_ARCHITECTURE.md 17.2: no @types/node). Only members actually used.

declare const console: {
  log(...data: unknown[]): void;
  warn(...data: unknown[]): void;
  error(...data: unknown[]): void;
};

declare const process: {
  readonly argv: readonly string[];
  exitCode: number | undefined;
};

declare class URL {
  constructor(url: string, base?: string | URL);
  readonly href: string;
}

declare class TextEncoder {
  encode(input: string): Uint8Array;
}

interface ImportMeta {
  /** `file:` URL of the current module (Node ESM). */
  readonly url: string;
}

declare module 'node:fs' {
  export function readFileSync(path: string | URL, encoding: 'utf8'): string;
  export function readFileSync(path: string | URL): Uint8Array;
  export function writeFileSync(path: string | URL, data: string | Uint8Array): void;
  export function mkdirSync(path: string | URL, options: { recursive: true }): void;
  export function existsSync(path: string | URL): boolean;
}

declare module 'node:zlib' {
  export function deflateSync(data: Uint8Array, options?: { level?: number }): Uint8Array;
}
