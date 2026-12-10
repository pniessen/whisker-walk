// The dressing room's pictures: her cats' portraits, the Wearing slots and the saved outfits, each snapped once per key
// (split out of dressingroomview.js; createDressingRoom calls these during html()).
import { lookKey } from '../customcats.js';
import { accessoryFraming } from '../thumbnails.js';

/** @param {object | null | undefined} obj @param {unknown} k */
export const has = (obj, k) => !!obj && typeof k === 'string' && Object.prototype.hasOwnProperty.call(obj, k);

/** @typedef {{ key: string, breed: string, look?: unknown, wear?: Record<string, string | null>, closeUp?: boolean }} SnapEntry */
/** @typedef {Record<string, string>} Pics */
/** @typedef {ReturnType<typeof import('./dressingroom.js').buildDressingModel>} DressingModel */
/** @typedef {{ mine: Pics, worn: Pics, outfits: Pics }} Thumbs */
/** @param {{ progression: ReturnType<typeof import('../progression.js').createProgression>, snapCustom: (entries: SnapEntry[]) => Record<string, string> | null | undefined, failedSnaps: Set<string> }} ctx */
export function createSnaps({ progression, snapCustom, failedSnaps }) {
  // Her cats' portraits: snapped once per key (one throwaway WebGL per batch).
  /** @param {DressingModel} m @param {Thumbs} t */
  function snapMine(/** @type {import('../types/ui-dressing.js').DressModel} */ m, /** @type {import('../types/ui-dressing.js').SnapThumbs} */ t) {
    const missing = m.mine.filter((c) => !has(t.mine, c.key) && !failedSnaps.has(c.key));
    if (!missing.length) return;
    /** @type {SnapEntry[]} */
    const entries = /** @type {{ key: string, breed: string, look: unknown }[]} */ ([]);
    for (const c of missing) {
      const cat = progression.state.customCats.find((/** @type {import('../types/save.js').CustomCat} */ x) => x.id === c.id);
      if (cat && !entries.some((e) => e.key === c.key)) entries.push({ key: c.key, breed: c.key.slice(0, c.key.indexOf('|')), look: cat.look });
    }
    /** @type {Record<string, string>} */ let got = {};
    try { got = snapCustom(entries) || {}; } catch { got = {}; }
    for (const e of entries) {
      if (typeof got[e.key] === 'string' && got[e.key]) t.mine[e.key] = got[e.key];
      else failedSnaps.add(e.key);
    }
  }

  // The Wearing slots' pictures: each worn accessory on the cat on show
  // (Polish 3: they were the menu's, on a tabby). Snapped once per look and
  // item, the way her portraits are; a plain tabby keeps the menu's own.
  // slot -> data URL, for the slots that have one.
  /** @param {DressingModel} m @param {Thumbs} t */
  function snapWorn(/** @type {import('../types/ui-dressing.js').DressModel} */ m, /** @type {import('../types/ui-dressing.js').SnapThumbs} */ t) {
    const h = m.hero;
    /** @type {Pics} */
    const out = /** @type {Record<string, string>} */ ({});
    if (h.breed === 'tabby' && !h.look) return out;
    const look = h.look ? lookKey(h.look) : '';
    // Worn items only: a try-on keeps the menu's picture, so browsing the
    // picker never builds a WebGL context on a tap.
    const want = m.slots.filter((s) => s.itemId && !s.trying).map((s) => ({ slot: s.slot, id: s.itemId, key: `worn|${h.breed}|${look}|${s.itemId}` }));
    const missing = want.filter((w) => !has(t.worn, w.key) && !failedSnaps.has(w.key));
    if (missing.length) {
      const entries = missing.map((w) => ({ key: w.key, breed: h.breed, look: h.look, wear: { [w.slot]: w.id }, ...accessoryFraming(w.id) }));
      /** @type {Record<string, string>} */ let got = {};
      try { got = snapCustom(entries) || {}; } catch { got = {}; }
      for (const e of entries) {
        if (typeof got[e.key] === 'string' && got[e.key]) t.worn[e.key] = got[e.key];
        else failedSnaps.add(e.key);
      }
    }
    for (const w of want) if (has(t.worn, w.key)) out[w.slot] = t.worn[w.key];
    return out;
  }

  // Saved outfits' pictures: the cat on show wearing each whole outfit (only
  // what she still owns, as a tap would put on). Snapped once per look and
  // outfit, the way the Wearing pictures are; without one (no WebGL) the row
  // falls back to its items' menu pictures. outfit id -> data URL.
  /** @param {DressingModel} m @param {Thumbs} t */
  function snapOutfits(/** @type {import('../types/ui-dressing.js').DressModel} */ m, /** @type {import('../types/ui-dressing.js').SnapThumbs} */ t) {
    const h = m.hero;
    /** @type {Pics} */
    const out = /** @type {Record<string, string>} */ ({});
    const look = h.look ? lookKey(h.look) : '';
    const state = progression.state;
    const want = m.outfits.map((o) => {
      const saved = state.outfits.find((/** @type {import('../types/save.js').Outfit} */ x) => x.id === o.id)?.wear ?? {};
      const wear = Object.fromEntries(Object.entries(saved).filter(([, id]) => progression.isUnlocked('accessories', id)));
      return { id: o.id, wear, key: `outfit|whole|${h.breed}|${look}|${JSON.stringify(wear)}` };
    });
    const missing = want.filter((w) => !has(t.outfits, w.key) && !failedSnaps.has(w.key));
    if (missing.length) {
      const entries = missing.map((w) => ({ key: w.key, breed: h.breed, look: h.look, wear: w.wear, closeUp: false })); // whole cat, so a cape or boots show
      /** @type {Record<string, string>} */ let got = {};
      try { got = snapCustom(entries) || {}; } catch { got = {}; }
      for (const e of entries) {
        if (typeof got[e.key] === 'string' && got[e.key]) t.outfits[e.key] = got[e.key];
        else failedSnaps.add(e.key);
      }
    }
    for (const w of want) if (has(t.outfits, w.key)) out[w.id] = t.outfits[w.key];
    return out;
  }
  return { snapMine, snapWorn, snapOutfits };
}
