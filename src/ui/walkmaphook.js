// The door to the walkable world map (src/worldwalk/, a lazy chunk): is it on, the loader, and the small keeper homebase.js holds
// so the sheet can be drawn again without the map being lost. It is the default Change place; ?map=old keeps the pannable map until
// the owner has tried the new one, and a device with no WebGL has no picture to walk, so it keeps the old map too. Nothing here
// imports the chunk statically.
export const walkMapOn = (search = globalThis.location?.search ?? '') => !/[?&]map=old\b/.test(search) && typeof globalThis.WebGLRenderingContext !== 'undefined';

let loading = /** @type {Promise<typeof import('../worldwalk/index.js')> | null} */ (null);
export const loadWalkMap = () => (loading ??= import('../worldwalk/index.js').catch((err) => { loading = null; throw err; }));

/**
 * One map for the life of the Change place sheet. The home screen draws its whole page again on every change, which drops the
 * frame the map stands in; the map itself is kept and put into the fresh frame (`mount`), and thrown away when the sheet is left (`drop`).
 * @param {{ root: ParentNode, catalog: unknown, getState: () => unknown, getIsTouch: () => boolean, reduced: () => boolean, makeCat: () => unknown, picture: (id: string) => string, note: (e: unknown) => void, live: () => boolean }} o
 */
export function createWalkMapDoor({ root, catalog, getState, getIsTouch, reduced, makeCat, picture, note, live }) {
  let map = /** @type {ReturnType<typeof import('../worldwalk/index.js').createWalkMap> | null} */ (null);
  let pending = /** @type {Promise<unknown> | null} */ (null);
  let gen = 0; // bumped when the sheet is left, so a chunk that arrives late builds nothing
  const host = () => root.querySelector('[data-wwm-host]');
  return {
    on: walkMapOn,
    /** What the frame holds until the chunk arrives. */
    html: '<span class="wwm-loading" aria-hidden="true">🗺️</span>',
    /** The sheet was drawn: put the map into its new frame (loading it the first time). */
    mount() {
      const h = host();
      if (!h) return;
      if (map) { map.update(getState()); map.attach(h); return; }
      const mine = gen;
      pending ??= loadWalkMap().then((m) => { if (mine === gen) map = m.createWalkMap({ state: getState(), catalog, getIsTouch, reduced, makeCat, picture }); });
      pending.then(() => { const f = host(); if (map && f && live()) map.attach(f); }).catch((err) => { pending = null; note(err); });
    },
    /** The page is being drawn over: keep the map for the new frame, or (the sheet was left) let it go. */
    drop(keep) {
      if (!keep) gen++;
      if (!map) { if (!keep) pending = null; return; }
      if (keep) { map.detach(); return; }
      map.dispose(); map = null; pending = null;
    },
    depth: () => map?.depth() ?? 0,
    back: () => map?.back() ?? false,
  };
}
