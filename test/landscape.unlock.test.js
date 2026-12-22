// Landscape map slice 4 (docs/superpowers/plans/2026-12-22-landscape-roads.md): the unlock rule behind ?landscape=1.
import { describe, it, expect, afterEach } from 'vitest';
import { areaOffer, loadLandscapeRoads } from '../src/areaoffer.js';
import { setLandscape } from '../src/landscapeflag.js';
import { CATALOG } from '../src/progcatalogue.js';
import { SECRET_IDS, TOUR_IDS, TODAY_ONLY } from '../src/mapregions.js';

const cat = { areas: {
  neighborhood: { price: 0 },
  river: { price: 0, requires: { area: 'neighborhood', walks: 2 } },
  gorge: { price: 0, requires: { area: 'neighborhood', walks: 2 } },
  alpine: { price: 0, requires: { area: 'snowville', walks: 2 } },
  snowville: { price: 0 },
  fjord: { price: 0, requires: { area: 'snowville', walks: 2 } },
  granite: { price: 0, requires: { area: 'river', walks: 2 } },
  treehouse: { price: 0, requires: { area: 'farm', walks: 2 } },
  farm: { price: 80, requires: { area: 'park', walks: 2 } },
  park: { price: 50, requires: { area: 'neighborhood', walks: 2 } },
  hollow: { price: 0, requires: { area: 'river', walks: 2 } },
} };
const save = (walks = {}, unlocked = []) => ({ walks, unlocked: { areas: unlocked } });
await loadLandscapeRoads();
afterEach(() => setLandscape(null));

describe('areaOffer with the landscape switch', () => {
  it('is exactly today\'s offer with the switch off, for every world of the real catalog', () => {
    setLandscape(false);
    for (const id of Object.keys(CATALOG.areas)) {
      const r = CATALOG.areas[id].requires;
      expect(areaOffer({}, CATALOG, id), id).toEqual({ requires: r ? { area: r.area, walks: r.walks } : null, price: CATALOG.areas[id].price });
    }
  });

  it('opens a free world after 2 walks in a neighbour joined by a road, and still by today\'s rule', () => {
    setLandscape(true);
    // Alpine: today's rule is Snowville (a secret); the Gorge joins it by a road
    expect(areaOffer(save({ gorge: 2 }), cat, 'alpine').requires).toEqual({ area: 'gorge', walks: 2 });
    expect(areaOffer(save({ snowville: 2 }), cat, 'alpine').requires).toEqual({ area: 'snowville', walks: 2 });
    // Granite: today's River, and by road the Treehouse
    expect(areaOffer(save({ treehouse: 2 }), cat, 'granite').requires.area).toBe('treehouse');
    expect(areaOffer(save({ river: 2 }), cat, 'granite').requires.area).toBe('river');
    expect(areaOffer(save({ treehouse: 1 }), cat, 'granite').requires.walks).toBe(2);
  });

  it('lists the ways in, today\'s first', () => {
    setLandscape(true);
    const o = areaOffer(save(), cat, 'granite').options;
    expect(o[0]).toEqual({ area: 'river', walks: 2 });
    expect(o.map((x) => x.area)).toContain('treehouse');
  });

  it('never names a secret place in the hint', () => {
    setLandscape(true);
    for (const id of ['alpine', 'fjord']) {
      expect(SECRET_IDS).not.toContain(areaOffer(save(), cat, id).requires.area);
    }
    expect(areaOffer(save(), cat, 'alpine').requires.area).toBe('gorge');
  });

  it('names an open neighbour, the one she has walked, else the nearest home', () => {
    setLandscape(true);
    expect(areaOffer(save({ river: 1 }), cat, 'granite').requires.area).toBe('river');
  });

  it('leaves paid worlds and a world with no rule as today', () => {
    setLandscape(true);
    expect(areaOffer(save({}), cat, 'farm')).toEqual({ requires: { area: 'park', walks: 2 }, price: 80 });
    expect(areaOffer(save({}), cat, 'neighborhood')).toEqual({ requires: null, price: 0 });
    expect(areaOffer(save({ river: 5 }), cat, 'nowhere')).toBeNull();
  });

  it('never offers the town\'s places, secret places or tour stops a new way in', () => {
    setLandscape(true);
    for (const id of [...TODAY_ONLY, ...SECRET_IDS, ...TOUR_IDS]) {
      const row = CATALOG.areas[id];
      if (!row || (row.price ?? 0) !== 0) continue;
      const o = areaOffer(save({}), CATALOG, id);
      expect(o.options ?? [o.requires].filter(Boolean), id).toHaveLength(o.requires ? 1 : 0);
    }
  });

  it('never offers a world the catalog lacks (not built, or switched off)', () => {
    setLandscape(true);
    // the Fjord's road neighbours are Alpine and Aurora; Aurora is not in this catalog
    const areas = areaOffer(save(), cat, 'fjord').options.map((x) => x.area);
    expect(areas).not.toContain('aurora');
  });
});
