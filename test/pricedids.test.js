// Catalogue safety for what a child pays for. (1) canBuy compares state.walks[requires.area] with the walks needed, and
// `undefined < 2` is false: a place whose required area has no walk count would be sold with no walks at all. So every
// requires.area (the catalogue's and a kept offer's) must be a walk count of a fresh save. (2) The save cleaner drops an id
// it no longer knows, with no refund (only RETIRED_CATS refunds), so every id that was ever sold for paws must stay known.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CATALOG, sanitizeSave } from '../src/progression.js';
import { RETIRED_CATS } from '../src/progcatalogue.js';
import { defaultState } from '../src/progsanitize.js';
import { KEPT_OFFERS } from '../src/areaoffer.js';
import { DEN_ITEMS } from '../src/den.js';

const PRICED = JSON.parse(readFileSync(new URL('./fixtures/priced-ids.json', import.meta.url), 'utf8'));

describe('a place\'s required area always has a walk count', () => {
  const walks = Object.keys(defaultState().walks);
  it('every requires.area in CATALOG.areas is a key of a fresh save\'s walks', () => {
    const seen = Object.entries(CATALOG.areas).filter(([, a]) => a.requires);
    expect(seen.length).toBeGreaterThan(0);
    for (const [id, a] of seen) expect(walks, `${id} requires ${a.requires.area}`).toContain(a.requires.area);
  });
  it('every requires.area in KEPT_OFFERS is a key of a fresh save\'s walks', () => {
    expect(Object.keys(KEPT_OFFERS).length).toBeGreaterThan(0);
    for (const [id, k] of Object.entries(KEPT_OFFERS)) expect(walks, `${id} (kept offer) requires ${k.requires.area}`).toContain(k.requires.area);
  });
  it('and a loaded save keeps those keys as numbers', () => {
    const w = sanitizeSave({ walks: {} }).walks;
    for (const a of [...Object.values(CATALOG.areas), ...Object.values(KEPT_OFFERS)]) if (a.requires) expect(w[a.requires.area]).toBe(0);
  });
});

describe('a priced id never silently vanishes', () => {
  const shelves = { cats: CATALOG.cats, accessories: CATALOG.accessories, areas: CATALOG.areas, den: DEN_ITEMS };
  for (const kind of /** @type {const} */ (['cats', 'accessories', 'areas', 'den'])) {
    it(`every ${kind} id sold on 2026-12-09 is still in the catalogue${kind === 'cats' ? ' or in RETIRED_CATS' : ''}`, () => {
      expect(PRICED[kind].length).toBeGreaterThan(0);
      for (const id of PRICED[kind]) {
        const known = Object.hasOwn(shelves[kind], id) || (kind === 'cats' && Object.hasOwn(RETIRED_CATS, id));
        expect(known, `${kind} ${id}`).toBe(true);
      }
    });
  }
  it('and a save that owns them all keeps them all through the cleaner', () => {
    const owned = (kind) => PRICED[kind].filter((id) => Object.hasOwn(kind === 'den' ? DEN_ITEMS : CATALOG[kind], id));
    const s = sanitizeSave({ unlocked: { cats: owned('cats'), accessories: owned('accessories'), areas: owned('areas') }, den: { owned: owned('den'), placed: {} } });
    for (const kind of ['cats', 'accessories', 'areas']) for (const id of owned(kind)) expect(s.unlocked[kind], `${kind} ${id}`).toContain(id);
    for (const id of owned('den')) expect(s.den.owned, `den ${id}`).toContain(id);
  });
});
