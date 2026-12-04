import { describe, expect, it } from 'vitest';
import { checkFile, findImports, layerOf, resolveImport, stripComments } from './importRules';

// Self-test of the rule engine, so the boundary test cannot pass vacuously.

function reasonsFor(file: string, source: string): string[] {
  return checkFile(file, source).map((violation) => violation.reason);
}

describe('findImports', () => {
  it('finds static, type-only, re-export, side-effect and dynamic imports', () => {
    const source = [
      "import { a, type B } from './a';",
      "import type { C } from '@/shared/c';",
      'import Default, {',
      '  d,',
      "} from 'react';",
      "export * from './e';",
      "export { f } from './f';",
      "import './styles.css';",
      "const game = await import('@/game');",
    ].join('\n');

    expect(findImports(source)).toEqual([
      { specifier: './a', isDynamic: false },
      { specifier: '@/shared/c', isDynamic: false },
      { specifier: 'react', isDynamic: false },
      { specifier: './e', isDynamic: false },
      { specifier: './f', isDynamic: false },
      { specifier: './styles.css', isDynamic: false },
      { specifier: '@/game', isDynamic: true },
    ]);
  });

  it('ignores imports inside comments', () => {
    const source = "// import x from 'phaser';\n/* import y from 'react'; */\nconst url = 'http://example.org';";

    expect(findImports(source)).toEqual([]);
    expect(stripComments(source)).toContain("'http://example.org'");
  });
});

describe('resolveImport / layerOf', () => {
  it('resolves alias, relative and package specifiers', () => {
    expect(resolveImport('src/ui/hud/Hud.tsx', '@/bridge')).toEqual({ kind: 'source', path: 'src/bridge' });
    expect(resolveImport('src/ui/hud/Hud.tsx', '../../game/index')).toEqual({ kind: 'source', path: 'src/game/index' });
    expect(resolveImport('src/app/App.tsx', 'react-dom/client')).toEqual({ kind: 'package', name: 'react-dom' });
    expect(resolveImport('src/app/App.tsx', '@scope/pkg/sub')).toEqual({ kind: 'package', name: '@scope/pkg' });
    expect(resolveImport('src/ui/x.ts', './icon.svg?url')).toEqual({ kind: 'source', path: 'src/ui/icon.svg' });
  });

  it('maps paths to layers', () => {
    expect(layerOf('src/main.tsx')).toBe('main');
    expect(layerOf('src/game/systems/movement.ts')).toBe('game/systems');
    expect(layerOf('src/game/scenes/GameScene.ts')).toBe('game');
    expect(layerOf('src/shared/events/eventBus.ts')).toBe('shared');
    expect(layerOf('src/audio/engine/voicePool.ts')).toBe('audio');
    expect(layerOf('src/unknown/x.ts')).toBeUndefined();
  });
});

describe('checkFile', () => {
  it('accepts imports allowed by the layer table', () => {
    expect(reasonsFor('src/ui/hud/Hud.tsx', "import { useLatestGameEvent } from '@/bridge';\nimport { x } from '@/shared/events';")).toEqual([]);
    expect(reasonsFor('src/bridge/gameHost.ts', "const module = await import('@/game');")).toEqual([]);
    expect(reasonsFor('src/app/App.tsx', "import { GameContainer } from '@/bridge/GameContainer';")).toEqual([]);
    expect(reasonsFor('src/game/scenes/GameScene.ts', "import Phaser from 'phaser';\nimport { step } from '../systems/movement';")).toEqual([]);
    expect(reasonsFor('src/main.tsx', "import '@/ui/styles/global.css';\nimport { App } from '@/app/App';")).toEqual([]);
    expect(reasonsFor('src/shared/content/registry.ts', "import { CONTENT_KINDS } from './contentBundle';")).toEqual([]);
  });

  it('rejects ui importing game or app', () => {
    expect(reasonsFor('src/ui/hud/Hud.tsx', "import { createGame } from '@/game';")).toEqual(['ui must not import game']);
    expect(reasonsFor('src/ui/hud/Hud.tsx', "import { App } from '@/app/App';")).toEqual(['ui must not import app']);
  });

  it('rejects ui importing bridge internals', () => {
    expect(reasonsFor('src/ui/hud/Hud.tsx', "import { gameBus } from '@/bridge/gameBus';")).toEqual([
      'ui may import the bridge only via @/bridge (index)',
    ]);
  });

  it('rejects game importing ui, bridge, app or react', () => {
    const file = 'src/game/scenes/GameScene.ts';

    expect(reasonsFor(file, "import { Hud } from '@/ui/hud/Hud';")).toEqual(['game must not import ui']);
    expect(reasonsFor(file, "import { gameBus } from '@/bridge/gameBus';")).toEqual(['game must not import bridge']);
    expect(reasonsFor(file, "import { App } from '@/app/App';")).toEqual(['game must not import app']);
    expect(reasonsFor(file, "import { useState } from 'react';")).toEqual(['game must not import package "react"']);
  });

  it('rejects phaser in game/systems and game/systems importing the rest of game', () => {
    const file = 'src/game/systems/movement.ts';

    expect(reasonsFor(file, "import Phaser from 'phaser';")).toEqual(['game/systems must not import package "phaser"']);
    expect(reasonsFor(file, "import { x } from '../core/gameContext';")).toEqual(['game/systems must not import game']);
  });

  it('rejects react, phaser and other layers in shared, and alias imports in shared', () => {
    const file = 'src/shared/events/eventBus.ts';

    expect(reasonsFor(file, "import { useState } from 'react';")).toEqual(['shared must not import package "react"']);
    expect(reasonsFor(file, "import Phaser from 'phaser';")).toEqual(['shared must not import package "phaser"']);
    expect(reasonsFor(file, "import { x } from '../../data';")).toEqual(['shared must not import data']);
    expect(reasonsFor(file, "import { x } from '@/shared/utils';")).toEqual(['shared uses relative imports only']);
  });

  it('rejects static game imports in the bridge', () => {
    expect(reasonsFor('src/bridge/gameHost.ts', "import { createGame } from '@/game';")).toEqual([
      'bridge may load @/game only via dynamic import() of the game index',
    ]);
    expect(reasonsFor('src/bridge/gameHost.ts', "import type { GameContext } from '@/game/core/gameContext';")).toEqual([
      'bridge may load @/game only via dynamic import() of the game index',
    ]);
    expect(reasonsFor('src/bridge/gameHost.ts', "const m = await import('@/game/createGame');")).toEqual([
      'bridge may load @/game only via dynamic import() of the game index',
    ]);
  });

  it('rejects relative imports that leave the layer', () => {
    expect(reasonsFor('src/ui/hud/Hud.tsx', "import { x } from '../../shared/events';")).toEqual([
      'cross-layer imports must use the @/ alias',
    ]);
    expect(reasonsFor('src/ui/hud/Hud.tsx', "import { x } from '../../game/index';")).toEqual(['ui must not import game']);
  });

  it('rejects unknown packages and files outside the known layers', () => {
    expect(reasonsFor('src/app/App.tsx', "import _ from 'lodash';")).toEqual(['app must not import package "lodash"']);
    expect(reasonsFor('src/misc/helper.ts', '')).toEqual([
      'file is outside the known layers (new folders need architect review)',
    ]);
  });
});

describe('checkFile – audio layer (TA 17.3)', () => {
  const file = 'src/audio/engine/audioEngine.ts';

  it('lets audio import shared, data and itself', () => {
    expect(
      reasonsFor(file, ["import { x } from '@/shared/contracts';", "import { y } from '@/data';", "import { z } from './voicePool';"].join(' ')),
    ).toEqual([]);
  });

  it.each([
    ["import { createGame } from '@/game';", 'audio must not import game'],
    ["import { step } from '@/game/systems/movement';", 'audio must not import game/systems'],
    ["import { gameBus } from '@/bridge/gameBus';", 'audio must not import bridge'],
    ["import { Hud } from '@/ui/hud/Hud';", 'audio must not import ui'],
    ["import { App } from '@/app/App';", 'audio must not import app'],
    ["import Phaser from 'phaser';", 'audio must not import package "phaser"'],
    ["import { useState } from 'react';", 'audio must not import package "react"'],
    ["import { x } from '../../shared/contracts';", 'cross-layer imports must use the @/ alias'],
  ])('rejects %s in audio', (source, reason) => {
    expect(reasonsFor(file, source)).toEqual([reason]);
  });

  it('lets only the bridge import audio', () => {
    const source = "import { createAudioEngine } from '@/audio';";

    expect(reasonsFor('src/bridge/audioHost.ts', source)).toEqual([]);
    expect(reasonsFor('src/ui/hud/Hud.tsx', source)).toEqual(['ui must not import audio']);
    expect(reasonsFor('src/app/App.tsx', source)).toEqual(['app must not import audio']);
    expect(reasonsFor('src/game/scenes/GameScene.ts', source)).toEqual(['game must not import audio']);
    expect(reasonsFor('src/game/systems/movement.ts', source)).toEqual(['game/systems must not import audio']);
    expect(reasonsFor('src/data/index.ts', source)).toEqual(['data must not import audio']);
    expect(reasonsFor('src/main.tsx', source)).toEqual(['main must not import audio']);
    expect(reasonsFor('src/shared/contracts/audioContract.ts', "import { x } from '../../audio';")).toEqual([
      'shared must not import audio',
    ]);
  });
});
