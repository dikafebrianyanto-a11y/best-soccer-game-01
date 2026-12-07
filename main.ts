// Senja Liga — hand-in program (main.ts, Node 22).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from
// vendor/makefun-game.ts. Running it twice writes identical bytes:
// it copies files in sorted order and the dossier is a pure function
// of the copied files. It never deletes the output directory itself,
// only the files inside it, so a grader-mounted volume stays valid.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function listFilesSorted(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(p);
    }
  };
  walk(dir);
  return out;
}

function copyTree(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true });
  for (const file of listFilesSorted(srcDir)) {
    const rel = file.slice(srcDir.length + 1);
    const dst = join(dstDir, rel);
    mkdirSync(join(dst, '..'), { recursive: true });
    cpSync(file, dst);
  }
}

function main(): void {
  const repoRoot = resolve(import.meta.dirname);
  const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

  // Clear the previous run's files, never the directory itself.
  mkdirSync(outDir, { recursive: true });
  for (const name of readdirSync(outDir)) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }

  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');

  copyTree(gameDir, join(outDir, 'game'));
  copyTree(shotsDir, join(outDir, 'screenshots'));

  const dossier = buildDossier(outDir, DOSSIER_CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);

  // A short, stable report so a human can see what was handed in.
  const gameFiles = listFilesSorted(join(outDir, 'game')).length;
  const shotFiles = listFilesSorted(join(outDir, 'screenshots')).length;
  const dossierBytes = readFileSync(join(outDir, 'dossier.json')).length;
  console.log(`Senja Liga handed in: ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossierBytes} bytes -> ${outDir}`);
}

main();
