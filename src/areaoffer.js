// What a place costs and what it waits for, for this save.
//
// World map step 1 (docs/superpowers/specs/2026-11-19-world-map-design.md,
// decision 5) moved the Seaside behind the Docks: after 2 Docks explores, for
// 200. A save that could already buy the Seaside (2 Park explores done, not
// bought) would find it locked again, which takes away something she had. So
// such a save keeps the old offer whole, after the Park for 100: a kept offer.
// The save marks it in state.keptOffers once, on the first load by a build
// that knows about it; a new save never gets one. An old cached build drops
// the mark on its next save, and the next load works it out again from the
// walks, so the worst case is the old offer coming back. That is generous,
// never a loss, and kept that way on purpose.
//
// Landscape map (docs/superpowers/specs/2026-12-21-landscape-map-design.md, section 6): with ?landscape=1 a FREE world also opens after
// 2 walks in any world a road or boat joins it to (mapregions.js openFrom). `options` lists every way in (today's first); `requires` is
// the way she has met, else the hint: the open neighbour nearest home, never a secret place. Paid worlds, the town's places and the clan
// lands keep today's rule only. Today's rule still counts, so no save changes, and a place she owns stays owned.
//
// Pure: the catalog is a parameter; the road table is mapregions.js (data only).

import { landscapeOn } from './landscapeflag.js';

/** @type {typeof import('./mapregions.js') | null} */
let roads = null;
/** The road table is a lazy chunk (start-up must not grow): fetched once, and only when the switch is on. */
export const loadLandscapeRoads = () => import('./mapregions.js').then((m) => { roads = m; return m; });
if (landscapeOn()) loadLandscapeRoads().catch(() => {});

export const KEPT_OFFERS = Object.freeze({
  seaside: Object.freeze({ requires: Object.freeze({ area: 'park', walks: 2 }), price: 100 }),
});

const wholeNonNeg = (n) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0);

// The offer for area `id` on this save: { requires, price }, or null for an id
// the catalog does not have. Reads only state.keptOffers.
export function areaOffer(state, catalog, id) {
  const areas = catalog?.areas;
  if (typeof id !== 'string' || !areas || !Object.hasOwn(areas, id)) return null;
  const kept = Array.isArray(state?.keptOffers) && state.keptOffers.includes(id) && Object.hasOwn(KEPT_OFFERS, id);
  if (kept) {
    const k = KEPT_OFFERS[id];
    return { requires: { area: k.requires.area, walks: k.requires.walks }, price: k.price };
  }
  const item = areas[id];
  const r = item.requires;
  const today = r ? { area: r.area, walks: r.walks } : null;
  const price = wholeNonNeg(item.price);
  if (!landscapeOn() || !roads || price !== 0 || !today) return { requires: today, price };
  const near = roads.openFrom(id, (o) => Object.hasOwn(areas, o));
  const options = [today, ...near.filter((o) => o !== today.area).map((o) => ({ area: o, walks: today.walks }))];
  const walked = (/** @type {string} */ a) => wholeNonNeg(state?.walks?.[a]);
  const met = options.find((o) => walked(o.area) >= o.walks);
  if (met) return { requires: { ...met }, price, options };
  // the hint: the nearest neighbour she can already walk in (home, or one she has walked), else today's
  const named = options.filter((o) => !roads?.SECRET_IDS.includes(o.area));
  const hint = named.find((o) => o.area === 'neighborhood' || walked(o.area) > 0) ?? named[0] ?? options[0];
  return { requires: { ...hint }, price, options };
}

// state.keptOffers as loaded. An array is cleaned: kept ids only, once each,
// none she owns. Anything else is a save from before the field (or from an old
// cached build that dropped it): it keeps each old offer whose old gate it
// meets and whose place it does not own.
export function keptOffersOnLoad(raw, { walks, owned }) {
  const has = (id) => Array.isArray(owned) && owned.includes(id);
  if (Array.isArray(raw)) {
    const out = [];
    for (const id of raw) {
      if (typeof id === 'string' && Object.hasOwn(KEPT_OFFERS, id) && !has(id) && !out.includes(id)) out.push(id);
    }
    return out;
  }
  return Object.keys(KEPT_OFFERS).filter((id) => {
    const { area, walks: need } = KEPT_OFFERS[id].requires;
    return !has(id) && wholeNonNeg(walks?.[area]) >= need;
  });
}
