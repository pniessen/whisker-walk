// The "world source" fingerprint of a place, for its baked map picture (public/places/thumb/sources.json).
// It hashes the place's own module src/world/<id>.js plus every src/world/ file it pulls in (static imports and literal
// import() calls, followed through), and the place's camera row in tools/verify/bake-places-views.js. Files outside
// src/world/ (the engine, the cat, the people) are left out on purpose: they would make every picture stale at once.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PLACE_VIEWS } from '../tools/verify/bake-places-views.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORLD = join(root, 'src/world') + '/';
const SPEC = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g;

/** @param {string} id the place's world files, sorted, relative to the repo */
export function worldFiles(id) {
  /** @type {Set<string>} */
  const seen = new Set();
  const walk = (/** @type {string} */ f) => {
    if (seen.has(f) || !existsSync(f)) return;
    seen.add(f);
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(SPEC)) {
      const t = resolve(dirname(f), m[1]);
      if (t.startsWith(WORLD) && t !== join(WORLD, 'areas.js')) walk(t);
    }
  };
  walk(join(WORLD, `${id}.js`));
  return [...seen].map((f) => f.slice(root.length + 1)).sort();
}

/** @param {string} id @param {string} view the place's camera row (so aiming it again also counts as a change) */
export function placeHash(id, view = '') {
  const h = createHash('sha256');
  h.update(`view:${view}\n`);
  for (const f of worldFiles(id)) h.update(`${f}\n${readFileSync(join(root, f), 'utf8').replace(/\r\n/g, '\n')}\n`);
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
