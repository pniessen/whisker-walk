// The "world source" fingerprint of a place, for its baked map picture (public/places/thumb/sources.json).
// It hashes the place's own module src/world/<id>.js plus every src/world/ file it pulls in (static imports and literal
// import() calls, followed through), and the place's camera row in tools/verify/bake-places-views.js. Only the code counts
// (scripts/codeonly.mjs): a comment, JSDoc or layout edit leaves the picture fresh. Files outside
// src/world/ (the engine, the cat, the people) are left out on purpose: they would make every picture stale at once.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLACE_VIEWS } from '../tools/verify/bake-places-views.js';
import { parseModule, codeOnly, importedSpecs } from './codeonly.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORLD = join(root, 'src/world') + '/';

/** @param {string} f an absolute path @returns {string | null} */
const readDisk = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : null);

/** @param {string} id @param {(f: string) => string | null} read @returns {Map<string, string>} the place's world files (relative to the repo) and each one's code */
function worldCode(id, read) {
  /** @type {Map<string, string>} */
  const seen = new Map();
  const walk = (/** @type {string} */ f) => {
    const name = f.slice(root.length + 1);
    if (seen.has(name)) return;
    const src = read(f);
    if (src === null) return;
    const tree = parseModule(src);
    seen.set(name, codeOnly(tree));
    for (const spec of importedSpecs(tree)) {
      const t = resolve(dirname(f), spec);
      if (spec.startsWith('.') && t.startsWith(WORLD) && t !== join(WORLD, 'areas.js')) walk(t);
    }
  };
  walk(join(WORLD, `${id}.js`));
  return seen;
}

/** @param {string} id @param {(f: string) => string | null} [read] @returns {string[]} the place's world files, sorted, relative to the repo */
export function worldFiles(id, read = readDisk) {
  return [...worldCode(id, read).keys()].sort();
}

/** @param {string} id @param {string} view the place's camera row (so aiming it again also counts as a change) @param {(f: string) => string | null} [read] */
export function placeHash(id, view = '', read = readDisk) {
  const h = createHash('sha256');
  h.update(`view:${view}\n`);
  const code = worldCode(id, read);
  for (const f of [...code.keys()].sort()) h.update(`${f}\n${code.get(f)}\n`);
  return h.digest('hex').slice(0, 16);
}

/** @param {string} id the place's camera row, as the baker uses it */
export const viewOf = (id) => /** @type {Record<string, string>} */ (PLACE_VIEWS)[id] ?? '';

/** @param {string} dir the thumbnail folder @returns {Record<string, string>} id -> hash recorded when its picture was baked */
export function readSources(dir = join(root, 'public/places/thumb')) {
  const f = join(dir, 'sources.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {};
}

/** @param {string[]} ids @param {string} dir @returns {string[]} the places whose world source changed since their picture was baked (or never had a record) */
export function staleIds(ids, dir = join(root, 'public/places/thumb')) {
  const rec = readSources(dir);
  return ids.filter((id) => rec[id] !== placeHash(id, viewOf(id)));
}
