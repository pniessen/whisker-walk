import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { AREA_LOADERS } from '../src/world/areas.js';
import { thumbUrl } from '../src/worldwalk/thumbs.js';
import { placeHash, worldFiles, staleIds, readSources } from '../scripts/placehash.mjs';

// Places that are no card on the map are the ones with no spot on it (features/worlds.json, map null), but for the den, which is home:
// the secret garden (found, never picked), the den's Upstairs rooms (only its doors reach them) and a dev-switch world (?<id>=1).
// (Not walksKey: a reserved id, like the Hollow, is counted in the save before it is on the map.)
/** @type {{ id: string, map: object | null }[]} */
const ROWS = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds;
const NO_CARD = new Set(ROWS.filter((r) => r.map === null && r.id !== 'den').map((r) => r.id));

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
  it('a missing or old record counts as stale', () => {
    expect(staleIds(['farm'], 'test/fixtures')).toEqual(['farm']);
  });
  it('the url is under the base path', () => {
    expect(thumbUrl('farm')).toMatch(/places\/thumb\/farm\.webp$/);
  });
});
