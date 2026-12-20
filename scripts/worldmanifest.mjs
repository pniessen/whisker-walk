// The world manifest's one loader (docs/new-world.md). The manifest is split per pack: features/worlds/<pack>.json, each file laid out as
// scripts/manifest-from-today.mjs writes it ({ "worlds": [rows sorted by id] }). The hand-built worlds sit in a few themed packs (home, town,
// rural, shore, clans, gates); a world scripts/newworld.mjs makes gets a pack of its own, features/worlds/<id>.json, so two pull requests that
// each add a world add two files and never touch the same lines. Every reader goes through loadWorlds(): it returns what the one file
// features/worlds.json held, { worlds: every row, sorted by id }.
//
// Build-time only: nothing in src/ reads the manifest (test/worldmanifest.test.js holds it so).
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const WORLDS_DIR = 'features/worlds';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const repoRead = (/** @type {string} */ p) => readFileSync(`${ROOT}${p}`, 'utf8');
export const defaultList = (/** @type {string} */ dir) => readdirSync(`${ROOT}${dir}`);

/** The pack file a generated world is written to: its own. */
export const ownPack = (/** @type {string} */ id) => `${WORLDS_DIR}/${id}.json`;

/** The pack files, as repo paths, sorted. `list(dir)` gives a folder's file names. */
export function packFiles(list = defaultList) {
  return list(WORLDS_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => `${WORLDS_DIR}/${f}`);
}

/** Each pack: its path, its text and its rows. `read(path)` gives a repo file's text. */
export function readPacks(read = repoRead, list = defaultList) {
  return packFiles(list).map((file) => {
    const text = read(file);
    return { file, text, rows: /** @type {{ id: string }[]} */ (JSON.parse(text).worlds) };
  });
}

/** The pack file that holds world `id`, or null. */
export function packOf(id, read = repoRead, list = defaultList) {
  return readPacks(read, list).find((p) => p.rows.some((r) => r.id === id))?.file ?? null;
}

/** The whole manifest, as the one file held it: { worlds: every pack's rows, sorted by id }. Stops on an id in two packs. */
export function loadWorlds(read = repoRead, list = defaultList) {
  const worlds = readPacks(read, list).flatMap((p) => p.rows);
  const seen = new Set();
  for (const r of worlds) {
    if (seen.has(r.id)) throw new Error(`${WORLDS_DIR}: '${r.id}' has a row in two packs`);
    seen.add(r.id);
  }
  return { worlds: worlds.sort((a, b) => (a.id < b.id ? -1 : 1)) };
}
