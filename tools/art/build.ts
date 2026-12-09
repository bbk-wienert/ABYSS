// Entry point of the procedural art build: `npm run art:build`
// (docs/TECHNICAL_ARCHITECTURE.md 17.2, ART_DIRECTION.md 9.4). Reads the palette, generates
// all atlases, writes PNG + Phaser JSON-hash to public/assets/atlases/ and the manifest
// src/data/art/atlases.ts. Deterministic: same inputs → identical bytes.
// Option `--review <dir>`: additionally writes contact sheets (×4) for the visual review.
// Rules for tools/art: erasable TS syntax only, relative imports with `.ts`, Node APIs via node.d.ts.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { encodePng } from './core/png.ts';
import type { PaletteSource } from './core/palette.ts';
import { Palette, generateAtlases } from './generate.ts';
import { renderManifestModule } from './manifest.ts';
import { contactSheet } from './review.ts';
import { generateUiAtlas, renderUiAtlasModule } from './uiAtlas.ts';

const root = new URL('../../', import.meta.url);
const deflate = (data: Uint8Array): Uint8Array => deflateSync(data, { level: 9 });

const source = JSON.parse(readFileSync(new URL('src/data/art/palette.json', root), 'utf8')) as PaletteSource;
const atlases = generateAtlases(source);

const outDir = new URL('public/assets/atlases/', root);
mkdirSync(outDir, { recursive: true });
for (const atlas of atlases) {
  writeFileSync(new URL(`${atlas.key}.png`, outDir), encodePng(atlas.rgba, atlas.width, atlas.height, deflate));
  writeFileSync(new URL(`${atlas.key}.json`, outDir), `${JSON.stringify(atlas.json, null, 2)}\n`);
  const frames = Object.keys(atlas.json.frames).length;
  console.log(`art:build ${atlas.key}: ${atlas.width}×${atlas.height}, ${frames} frames`);
}
writeFileSync(new URL('src/data/art/atlases.ts', root), renderManifestModule(atlases));

// UI atlas for React (icons, portraits): not part of the Phaser manifest, own data module.
const uiAtlas = generateUiAtlas(source);
writeFileSync(new URL(`${uiAtlas.key}.png`, outDir), encodePng(uiAtlas.rgba, uiAtlas.width, uiAtlas.height, deflate));
writeFileSync(new URL(`${uiAtlas.key}.json`, outDir), `${JSON.stringify(uiAtlas.json, null, 2)}
`);
writeFileSync(new URL('src/data/art/uiAtlas.ts', root), renderUiAtlasModule(uiAtlas));
console.log(`art:build ${uiAtlas.key}: ${uiAtlas.width}×${uiAtlas.height}, ${Object.keys(uiAtlas.json.frames).length} frames`);

const reviewFlag = process.argv.indexOf('--review');
const reviewDir = reviewFlag >= 0 ? process.argv[reviewFlag + 1] : undefined;
if (reviewDir !== undefined) {
  const path = reviewDir.replace(/\\/g, '/').replace(/\/?$/, '/');
  // Absolute paths (`C:/…`, `/…`) as file URLs, relative ones from the repository root.
  const dir = /^([a-zA-Z]:)?\//.test(path) ? new URL(`file:///${path.replace(/^\/+/, '')}`) : new URL(path, root);
  mkdirSync(dir, { recursive: true });
  const palette = new Palette(source);
  for (const atlas of [...atlases, uiAtlas]) {
    const bg = atlas === uiAtlas ? 'ui.surface' : 'region.lost_forest.floor';
    const sheet = contactSheet(atlas, palette, atlas === uiAtlas ? 5 : 4, bg);
    writeFileSync(new URL(`${atlas.key}.review.png`, dir), encodePng(sheet.rgba, sheet.width, sheet.height, deflate));
  }
  console.log(`art:build review sheets → ${dir.href}`);
}
