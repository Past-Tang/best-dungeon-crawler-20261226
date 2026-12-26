// Entrypoint for Embervault: The Sunken Astrolabe (Node 22+, standard library only).
// Copies static game files under game/ and browser renders under screenshots/ into /output
// (or MAKEFUN_OUTPUT_DIR locally) and writes deterministic /output/dossier.json via vendor/makefun-game.ts.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const EMBERVAULT_GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const DOSSIER_HARD_BYTE_CEILING = 1520435; // <= 1.45 MiB safety ceiling under the 1.5 MiB gate cap

function stageDeliverableTree(sourceRoot: string, targetRoot: string): void {
  mkdirSync(targetRoot, { recursive: true });
  cpSync(join(sourceRoot, 'game'), join(targetRoot, 'game'), { recursive: true });
  const targetShots = join(targetRoot, 'screenshots');
  mkdirSync(targetShots, { recursive: true });
  const sourceShots = join(sourceRoot, 'screenshots');
  if (existsSync(sourceShots)) {
    cpSync(sourceShots, targetShots, { recursive: true });
  }
}

function collectDossierCapViolations(dir: string, caps: DossierCaps): string[] {
  const issues: string[] = [];
  const fmt = (val: number): string => val.toLocaleString('en-US');
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const gameRoot = join(dir, 'game');
  try {
    if (!lstatSync(gameRoot).isDirectory()) {
      issues.push('dossier: game/ is not a directory');
    } else {
      let entryCount = 0;
      let totalBytes = 0;
      let indexBytes: number | null = null;
      const pending = [''];
      while (pending.length > 0) {
        const relDir = pending.pop()!;
        const absDir = relDir === '' ? gameRoot : join(gameRoot, relDir);
        for (const item of readdirSync(absDir, { withFileTypes: true })) {
          const relPath = relDir === '' ? item.name : `${relDir}/${item.name}`;
          const pathLen = Buffer.byteLength(relPath, 'utf8');
          const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
          if (pathLen > maxPath) {
            issues.push(`dossier cap: game/${relPath} path is ${fmt(pathLen)} bytes (max ${fmt(maxPath)})`);
          }
          entryCount += 1;
          const st = lstatSync(join(gameRoot, relPath));
          if (st.isDirectory()) {
            pending.push(relPath);
          } else if (st.isFile()) {
            totalBytes += st.size;
            if (relPath === 'index.html') indexBytes = st.size;
          } else {
            issues.push(`dossier: game/${relPath} is not a regular file or directory`);
          }
        }
      }
      if (caps.game_max_files !== undefined && entryCount > caps.game_max_files) {
        issues.push(`dossier cap: game/ contains ${fmt(entryCount)} entries (max ${fmt(caps.game_max_files)})`);
      }
      if (caps.game_max_bytes !== undefined && totalBytes > caps.game_max_bytes) {
        issues.push(`dossier cap: game/ totals ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
      }
      if (indexBytes === null) {
        issues.push('dossier: game/index.html is missing');
      } else if (indexBytes > INDEX_HTML_MAX_BYTES) {
        issues.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
      }
    }
  } catch {
    issues.push('dossier: game/ directory cannot be read');
  }

  const shotsRoot = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  try {
    const names = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (names.length === 0) issues.push('dossier: screenshots/ contains no images');
    if (names.length > maxShots) issues.push(`dossier cap: screenshots/ has ${fmt(names.length)} images (max ${fmt(maxShots)})`);
    for (const name of names) {
      const shotPath = join(shotsRoot, name);
      const size = lstatSync(shotPath).size;
      if (size > maxShotBytes) {
        issues.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const header = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try {
        readSync(fd, header, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      if (!header.equals(pngMagic) && !isJpeg) {
        issues.push(`dossier: screenshots/${name} must be PNG or JPEG`);
      }
    }
  } catch {
    issues.push('dossier: screenshots/ directory cannot be read');
  }

  return issues;
}

stageDeliverableTree(repoRoot, outputDir);

try {
  const dossierBytes = buildDossier(outputDir, EMBERVAULT_GATE_CAPS);
  if (dossierBytes.byteLength > DOSSIER_HARD_BYTE_CEILING) {
    console.error(`main.ts: dossier.json size ${dossierBytes.byteLength} exceeds safety ceiling ${DOSSIER_HARD_BYTE_CEILING}`);
    process.exitCode = 1;
  } else {
    writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
  }
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const details = collectDossierCapViolations(outputDir, EMBERVAULT_GATE_CAPS);
  if (details.length > 0) {
    console.error(`main.ts: buildDossier refused deliverable (${details.length} issue(s)):`);
    for (const line of details) console.error(`  ${line}`);
  }
  console.error(`main.ts: ${err.message}`);
  process.exitCode = 1;
}
