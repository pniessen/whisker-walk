import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { AREA_LOADERS } from '../src/world/areas.js';
import { thumbUrl } from '../src/worldwalk/thumbs.js';
import { placeHash, worldFiles, staleIds, readSources } from '../scripts/placehash.mjs';

// Places that are no card on the map (not in the catalog or the regions): the secret garden is found, never picked.
const NO_CARD = new Set(['garden', 'upstairs', 'playroom', 'hollow', 'lakefen', 'skyreach', 'aurora', 'venice']); // (and the den's Upstairs: only its doors reach it; the Hollow is a dev-switch world, ?hollow=1; so are Lake and Fen, Skyreach, Aurora Ice Bay and Venice)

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
