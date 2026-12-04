// Minimal ambient declarations for the Node globals used by tools/art
// (docs/TECHNICAL_ARCHITECTURE.md 17.2: no @types/node). Add `declare module 'node:…'`
// blocks here (node:fs/promises, node:zlib, node:path) with only the members actually used.

declare const console: {
  log(...data: unknown[]): void;
  warn(...data: unknown[]): void;
  error(...data: unknown[]): void;
};

declare const process: {
  readonly argv: readonly string[];
  exitCode: number | undefined;
};
