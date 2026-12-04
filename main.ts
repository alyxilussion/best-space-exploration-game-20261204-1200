// Kestrel Drift hand-in program.
// Copies game/ and screenshots/ into the output directory and writes the
// dossier with the kit library. The output directory itself is never
// removed: the grader mounts it, so only its contents are cleared.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function repoRoot() {
  return dirname(fileURLToPath(import.meta.url));
}

function outputDir() {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return resolve(fromEnv && fromEnv.length > 0 ? fromEnv : '/output');
}

function clearDirectoryContents(dir) {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  for (const entry of readdirSync(sourceDir)) {
    const source = join(sourceDir, entry);
    const target = join(targetDir, entry);
    const info = statSync(source);
    if (info.isDirectory()) {
      copyTree(source, target);
    } else if (info.isFile()) {
      copyFileSync(source, target);
    }
  }
}

function countTreeEntries(dir) {
  let count = 0;
  for (const entry of readdirSync(dir)) {
    count += 1;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) count += countTreeEntries(full);
  }
  return count;
}

function requireInput(path, label) {
  if (!existsSync(path) || !statSync(path).isDirectory()) {
    console.error('hand-in refused: missing ' + label + ' directory at ' + path);
    process.exit(1);
  }
}

function main() {
  const root = repoRoot();
  const out = outputDir();
  requireInput(join(root, 'game'), 'game');
  requireInput(join(root, 'screenshots'), 'screenshots');
  if (!existsSync(join(root, 'game', 'index.html'))) {
    console.error('hand-in refused: game/index.html is missing');
    process.exit(1);
  }
  clearDirectoryContents(out);
  copyTree(join(root, 'game'), join(out, 'game'));
  copyTree(join(root, 'screenshots'), join(out, 'screenshots'));
  const gameEntries = countTreeEntries(join(out, 'game'));
  const shotCount = readdirSync(join(out, 'screenshots')).length;
  if (gameEntries > CAPS.game_max_files) {
    console.error('hand-in refused: game/ holds ' + gameEntries + ' entries, cap is ' + CAPS.game_max_files);
    process.exit(1);
  }
  if (shotCount < 3 || shotCount > CAPS.screenshots.max) {
    console.error('hand-in refused: screenshots/ holds ' + shotCount + ' files, need 3 to ' + CAPS.screenshots.max);
    process.exit(1);
  }
  try {
    const dossier = buildDossier(out, CAPS);
    writeFileSync(join(out, 'dossier.json'), dossier);
    console.log('hand-in complete: ' + gameEntries + ' game entries, ' + shotCount + ' screenshots, dossier ' + dossier.length + ' bytes');
  } catch (error) {
    if (error instanceof DossierError) {
      const limit = error.limit ? ' (limit: ' + error.limit + ')' : '';
      console.error('dossier refused: ' + error.message + limit);
      process.exit(1);
    }
    throw error;
  }
}

main();
