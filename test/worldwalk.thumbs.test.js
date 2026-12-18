import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { AREA_LOADERS } from '../src/world/areas.js';
import { thumbUrl } from '../src/worldwalk/thumbs.js';
import { DEV_WORLD_IDS } from '../src/devworlds.js';
import { placeHash, worldFiles, staleIds, readSources } from '../scripts/placehash.mjs';

// Places that are no card on the map: the dev-switch worlds (src/devworlds.js, ?<id>=1: the Hollow, Lake and Fen, Aurora Ice Bay, Venice, Bonebrook; scripts/newworld.mjs adds a new one there, so it needs no card here), and the secret garden (found, never picked), the den's Upstairs (only its doors reach it), the playroom and Skyreach.
const NO_CARD = new Set([...DEV_WORLD_IDS, 'garden', 'upstairs', 'playroom', 'skyreach']);

describe('the map card pictures', () => {
  it('every place has a baked picture, and all together they stay small', () => {
    let total = 0;
    for (const id of Object.keys(AREA_LOADERS).filter((k) => !NO_CARD.has(k))) {
      const f = `public/places/thumb/${id}.webp`;
      expect(existsSync(f), id).toBe(true);
      total += statSync(f).size;
    }
    expect(total).toBeLessThan(400 * 1024);
  });
  it('every place has a recorded hash, and the places changed since their picture was baked are named', () => {
    const ids = Object.keys(AREA_LOADERS).filter((k) => !NO_CARD.has(k));
    expect(ids.filter((id) => !readSources()[id]), 'places with no recorded hash').toEqual([]);
    // Stale pictures are named, not failed: a beauty pass cannot bake in CI, and the owner reviews the re-bake (node scripts/bake-places.mjs --stale).
    const stale = staleIds(ids);
    if (stale.length) console.warn(`map pictures older than their place: ${stale.join(', ')}  (run: node scripts/bake-places.mjs --stale)`);
    expect(Array.isArray(stale)).toBe(true);
  });
  it('the hash follows a place\'s own world files, not the engine', () => {
    const files = worldFiles('farm');
    expect(files).toContain('src/world/farm.js');
    expect(files.every((f) => f.startsWith('src/world/'))).toBe(true);
    expect(placeHash('farm', 'a')).not.toBe(placeHash('farm', 'b'));
    expect(placeHash('farm', 'a')).toBe(placeHash('farm', 'a'));
  });
  it('only the code counts: comments, JSDoc and layout keep the hash, a real change does not', () => {
    const of = (/** @type {string} */ src) => placeHash('farm', '', (f) => (f.endsWith('/world/farm.js') ? src : null));
    const base = of('export const sign = (n) => n.at(0) + "a";');
    expect(of('/** @param {string[]} n */\n// a note\nexport const sign = (n) =>\n  /** @type {string} */ (n.at(0)) + \'a\'; /* end */\n')).toBe(base);
    expect(of('export const sign = (n) => n.at(1) + "a";')).not.toBe(base);
    expect(of('export const url = "http://a";')).not.toBe(of('export const url = "http://b";'));
    expect(of('export const url = "x /* y */";')).not.toBe(of('export const url = "x ";'));
  });
  it('a file named only in a JSDoc type is not one of the place\'s files', () => {
    const read = (/** @type {string} */ f) => (f.endsWith('/world/farm.js') ? '/** @type {import("./moon.js").X} */\nimport "./den.js";' : '');
    expect(worldFiles('farm', read)).toEqual(['src/world/den.js', 'src/world/farm.js']);
  });
  it('a missing or old record counts as stale', () => {
    expect(staleIds(['farm'], 'test/fixtures')).toEqual(['farm']);
  });
  it('the url is under the base path', () => {
    expect(thumbUrl('farm')).toMatch(/places\/thumb\/farm\.webp$/);
  });
});
