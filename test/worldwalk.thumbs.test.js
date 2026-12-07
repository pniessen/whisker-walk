import { describe, it, expect } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { AREA_LOADERS } from '../src/world/areas.js';
import { thumbUrl } from '../src/worldwalk/thumbs.js';

describe('the map card pictures', () => {
  it('every place has a baked picture, and all together they stay small', () => {
    let total = 0;
    for (const id of Object.keys(AREA_LOADERS)) {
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
