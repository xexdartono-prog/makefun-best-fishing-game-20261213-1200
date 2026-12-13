// main.ts — hands Lantern Tide in.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });

for (const part of ['game', 'screenshots']) {
  const from = join(here, part);
  if (!existsSync(from)) throw new Error('missing ' + part + '/ beside main.ts');
  cpSync(from, join(outDir, part), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
// The gate caps dossier.json at 1.5 MiB; fail loudly here rather than
// hand in an entry the scorer would refuse.
if (dossier.length > 1.5 * 1024 * 1024) {
  throw new Error('dossier.json is ' + dossier.length + ' bytes, over the 1.5 MiB cap');
}
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('Lantern Tide handed in: dossier.json ' + dossier.length + ' bytes -> ' + outDir);
