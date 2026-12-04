// main.ts — Starlight Survey hand-in program (Node 22, stdlib only).
//
// It hands the game in: copies this repository's game/ and screenshots/
// beside this file into /output (or $MAKEFUN_OUTPUT_DIR outside the
// grader) and writes /output/dossier.json with buildDossier from the
// vendored make.fun library. The two grader runs must produce identical
// bytes, so this program is deterministic: fixed copy order, no clocks,
// no randomness anywhere in it.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's caps for this competition, matching the gate's rows.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function mustExist(path: string, what: string): void {
  if (!existsSync(path)) fail(`${what} is missing at ${path}`);
}

// Copy a tree in sorted order so the output bytes never depend on
// directory listing order.
function copyTreeSorted(source: string, target: string): void {
  mkdirSync(target, { recursive: true });
  const entries = readdirSync(source, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const entry of entries) {
    const from = join(source, entry.name);
    const to = join(target, entry.name);
    if (entry.isDirectory()) copyTreeSorted(from, to);
    else if (entry.isFile()) cpSync(from, to);
    else fail(`game/ holds a non-file entry: ${from}`);
  }
}

function handIn(): void {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  mustExist(gameDir, 'game/');
  mustExist(shotsDir, 'screenshots/');
  const indexStat = statSync(join(gameDir, 'index.html'));
  if (!indexStat.isFile()) fail('game/index.html is not a regular file');
  if (indexStat.size > 1048576) fail('game/index.html is over 1 MiB');

  mkdirSync(outputDir, { recursive: true });
  copyTreeSorted(gameDir, join(outputDir, 'game'));
  copyTreeSorted(shotsDir, join(outputDir, 'screenshots'));

  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
  } catch (err) {
    if (err instanceof DossierError) fail(`no dossier.json written: ${err.message}`);
    throw err;
  }
  console.log(`handed in: game/ + screenshots/ + dossier.json under ${outputDir}`);
}

handIn();
