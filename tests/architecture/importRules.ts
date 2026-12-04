/*
 * Import boundary rules from docs/TECHNICAL_ARCHITECTURE.md, section 4.1.
 * Pure functions on source text, so they work with `import.meta.glob(..., '?raw')`
 * and need no Node APIs (@types/node is not allowed in M1).
 */

export type Layer =
  | 'shared'
  | 'data'
  | 'audio'
  | 'game'
  | 'game/systems'
  | 'bridge'
  | 'ui'
  | 'app'
  | 'main'
  | 'env';

export interface ImportStatement {
  readonly specifier: string;
  readonly isDynamic: boolean;
}

export type ImportTarget =
  | { readonly kind: 'source'; readonly path: string }
  | { readonly kind: 'package'; readonly name: string };

export interface Violation {
  readonly file: string;
  readonly specifier: string;
  readonly reason: string;
}

const REACT_PACKAGES = ['react', 'react-dom'] as const;
const PHASER_PACKAGES = ['phaser'] as const;

interface LayerRule {
  /** Layers this layer may import statically (own layer included). */
  readonly layers: readonly Layer[];
  readonly packages: readonly string[];
}

const RULES: Readonly<Record<Layer, LayerRule>> = {
  shared: { layers: ['shared'], packages: [] },
  data: { layers: ['shared', 'data'], packages: [] },
  // Procedural audio engine (TA 17.3): Web Audio only, no packages; only the bridge hosts it.
  audio: { layers: ['shared', 'data', 'audio'], packages: [] },
  game: { layers: ['shared', 'data', 'game', 'game/systems'], packages: PHASER_PACKAGES },
  'game/systems': { layers: ['shared', 'data', 'game/systems'], packages: [] },
  // bridge → game is only allowed as dynamic import of the game index (checked separately).
  bridge: { layers: ['shared', 'bridge', 'audio'], packages: REACT_PACKAGES },
  // ui → bridge is only allowed via the bridge index (checked separately).
  ui: { layers: ['shared', 'data', 'ui'], packages: REACT_PACKAGES },
  app: { layers: ['shared', 'data', 'bridge', 'ui', 'app'], packages: REACT_PACKAGES },
  // main → ui is only allowed for ui/styles (checked separately).
  main: { layers: ['shared', 'data', 'app'], packages: REACT_PACKAGES },
  env: { layers: [], packages: [] },
};

/** Removes comments while keeping string and template literal contents intact. */
export function stripComments(source: string): string {
  let result = '';
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') {
        index += 1;
      }
      continue;
    }
    if (char === '/' && next === '*') {
      const end = source.indexOf('*/', index + 2);
      index = end === -1 ? source.length : end + 2;
      result += ' ';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      const start = index;
      index += 1;
      while (index < source.length && source[index] !== char) {
        index += source[index] === '\\' ? 2 : 1;
      }
      index += 1;
      result += source.slice(start, index);
      continue;
    }
    result += char;
    index += 1;
  }
  return result;
}

const STATIC_IMPORT_PATTERN = /(?:^|[;}\n])\s*(?:import|export)\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?['"]([^'"]+)['"]/g;
const DYNAMIC_IMPORT_PATTERN = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;

export function findImports(source: string): ImportStatement[] {
  const code = stripComments(source);
  const imports: ImportStatement[] = [];
  for (const match of code.matchAll(STATIC_IMPORT_PATTERN)) {
    imports.push({ specifier: match[1] ?? '', isDynamic: false });
  }
  for (const match of code.matchAll(DYNAMIC_IMPORT_PATTERN)) {
    imports.push({ specifier: match[1] ?? '', isDynamic: true });
  }
  return imports;
}

function normalizePath(path: string): string {
  const parts: string[] = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') {
      continue;
    }
    if (part === '..') {
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return parts.join('/');
}

/** `file` is a project path like `src/ui/hud/Hud.tsx` (no leading slash). */
export function resolveImport(file: string, specifier: string): ImportTarget {
  const withoutQuery = specifier.split('?')[0] ?? specifier;
  if (withoutQuery.startsWith('@/')) {
    return { kind: 'source', path: normalizePath(`src/${withoutQuery.slice(2)}`) };
  }
  if (withoutQuery.startsWith('/')) {
    return { kind: 'source', path: normalizePath(withoutQuery) };
  }
  if (withoutQuery.startsWith('.')) {
    const directory = file.split('/').slice(0, -1).join('/');
    return { kind: 'source', path: normalizePath(`${directory}/${withoutQuery}`) };
  }
  const segments = withoutQuery.split('/');
  const name = withoutQuery.startsWith('@') ? segments.slice(0, 2).join('/') : (segments[0] ?? withoutQuery);
  return { kind: 'package', name };
}

export function layerOf(path: string): Layer | undefined {
  const segments = path.split('/');
  if (segments[0] !== 'src') {
    return undefined;
  }
  const [, top, second] = segments;
  if (top === 'main.tsx' || top === 'main') {
    return 'main';
  }
  if (top === 'vite-env.d.ts') {
    return 'env';
  }
  switch (top) {
    case 'shared':
    case 'data':
    case 'audio':
    case 'bridge':
    case 'ui':
    case 'app':
      return top;
    case 'game':
      return second === 'systems' ? 'game/systems' : 'game';
    default:
      return undefined;
  }
}

/** Top-level folder, so `game` and `game/systems` count as the same layer for path style. */
function topLevel(layer: Layer): string {
  return layer === 'game/systems' ? 'game' : layer;
}

function isIndexOf(path: string, folder: string): boolean {
  return [folder, `${folder}/index`, `${folder}/index.ts`, `${folder}/index.tsx`].includes(path);
}

function checkPackage(layer: Layer, name: string): string | undefined {
  if (RULES[layer].packages.includes(name)) {
    return undefined;
  }
  return `${layer} must not import package "${name}"`;
}

function checkSource(layer: Layer, statement: ImportStatement, targetPath: string): string | undefined {
  const target = layerOf(targetPath);
  if (target === undefined) {
    return `import target "${targetPath}" is outside the known layers`;
  }
  if (layer === 'bridge' && (target === 'game' || target === 'game/systems')) {
    if (statement.isDynamic && isIndexOf(targetPath, 'src/game')) {
      return undefined;
    }
    return 'bridge may load @/game only via dynamic import() of the game index';
  }
  if (layer === 'ui' && target === 'bridge') {
    return isIndexOf(targetPath, 'src/bridge') ? undefined : 'ui may import the bridge only via @/bridge (index)';
  }
  if (layer === 'main' && target === 'ui') {
    return targetPath.startsWith('src/ui/styles/') ? undefined : 'main.tsx may import only ui/styles from ui';
  }
  if (RULES[layer].layers.includes(target)) {
    return undefined;
  }
  return `${layer} must not import ${target}`;
}

function checkPathStyle(layer: Layer, specifier: string, targetPath: string): string | undefined {
  const target = layerOf(targetPath);
  if (target === undefined) {
    return undefined;
  }
  const isRelative = specifier.startsWith('.');
  const isSameLayer = topLevel(target) === topLevel(layer);
  if (layer === 'shared' && !isRelative) {
    return 'shared uses relative imports only';
  }
  if (isRelative && !isSameLayer && layer !== 'main') {
    return 'cross-layer imports must use the @/ alias';
  }
  return undefined;
}

/** All rule violations of one source file. `file` is a project path like `src/ui/x.ts`. */
export function checkFile(file: string, source: string): Violation[] {
  const layer = layerOf(file);
  if (layer === undefined) {
    return [{ file, specifier: '', reason: 'file is outside the known layers (new folders need architect review)' }];
  }
  const violations: Violation[] = [];
  for (const statement of findImports(source)) {
    const target = resolveImport(file, statement.specifier);
    const reason =
      target.kind === 'package'
        ? checkPackage(layer, target.name)
        : (checkSource(layer, statement, target.path) ?? checkPathStyle(layer, statement.specifier, target.path));
    if (reason !== undefined) {
      violations.push({ file, specifier: statement.specifier, reason });
    }
  }
  return violations;
}

export function formatViolations(violations: readonly Violation[]): string {
  return violations.map((violation) => `${violation.file}: "${violation.specifier}" – ${violation.reason}`).join('\n');
}
