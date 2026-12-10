import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { AREA_LOADERS } from '../src/world/areas.js';
import { thumbUrl } from '../src/worldwalk/thumbs.js';

// Places that are no card on the map are the ones the save counts no walks for (features/worlds.json, walksKey null): the secret garden
// (found, never picked), the den's Upstairs rooms (only its doors reach them) and a dev-switch world (?<id>=1).
/** @type {{ id: string, walksKey: string | null }[]} */
const ROWS = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds;
const NO_CARD = new Set(ROWS.filter((r) => r.walksKey === null).map((r) => r.id));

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
