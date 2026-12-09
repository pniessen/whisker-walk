import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { AREA_LOADERS } from '../src/world/areas.js';
import { thumbUrl } from '../src/worldwalk/thumbs.js';

// Places that are no card on the map (not in the catalog or the regions): the secret garden is found, never picked.
const NO_CARD = new Set(['garden', 'upstairs', 'playroom', 'hollow']); // (and the den's Upstairs: only its doors reach it; the Hollow is a dev-switch world, ?hollow=1)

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
  it('the url is under the base path', () => {
    expect(thumbUrl('farm')).toMatch(/places\/thumb\/farm\.webp$/);
  });
});
