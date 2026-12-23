import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Map tests judge one new world at a time. Many new worlds are on by default, so an address for such a test must turn the
// others off. Writing them out by hand meant every switch-on edited every other world's test (and they conflicted).
// alone('?paris=1') adds &<id>=0 for every new world the address does not name; the list comes from features/worlds and
// src/<id>flag.js, so a new world is covered without touching a test. To keep a second world on, name it: ?paris=1&alpine=1.

/** Worlds from before the new-world ladder: the maps tests take them as given. */
const ESTABLISHED = new Set(['crystal', 'greenhouse', 'hollow', 'house', 'jungle', 'lighthouse', 'market', 'moon', 'reef', 'roofs', 'savanna', 'skyreach', 'snowville', 'terraces', 'treehouse', 'upstairs', 'venice']);

const list = (/** @type {string} */ dir) => readdirSync(fileURLToPath(new URL(dir, import.meta.url)));
const worlds = new Set(list('../../features/worlds').map((f) => f.replace(/\.json$/, '')));
export const NEW_WORLDS = list('../../src').flatMap((f) => (f.endsWith('flag.js') ? [f.slice(0, -'flag.js'.length)] : []))
  .filter((id) => worlds.has(id) && !ESTABLISHED.has(id)).sort();

/**
 * @param {string} search an address such as '?paris=1' ('' for none)
 * @param {string} [keep] a world to leave unnamed, for a test of what that world does by default
 * @returns {string}
 */
export function alone(search, keep) {
  const params = new URLSearchParams(search);
  for (const id of NEW_WORLDS) if (id !== keep && !params.has(id)) params.set(id, '0');
  if (!params.has('landscape')) params.set('landscape', '0'); // these tests judge the old maps; the landscape map has its own tests (name ?landscape=1 to keep it on)
  return `?${params}`;
}
