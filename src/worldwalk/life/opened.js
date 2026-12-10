// Which places this device has already seen open on the world map, and the gate reveal for the ones that are new since then.
// The record is one local storage key, the cat's own (savekeys.js: per player, cleared by a fresh cat), never part of the save.
// It is written BEFORE anything is shown, so a reveal that is skipped, or a page closed half way, is not shown again. Only the
// map's first look can reveal: a place opened while the map is up already swings its gate open (scene.js).
export const MAP_OPEN_KEY = 'whisker-walk-map-open';
export const REVEAL_MAX = 2; // places shown at once; the rest are only remembered

/**
 * Remember these open places. Returns the ones the record did not hold: none when there was no record yet (it is written
 * without a word) or when it could not be written. The record never forgets a place.
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage @param {string[]} open
 */
export function noteOpen(storage, open) {
  let seen = /** @type {string[] | null} */ (null);
  try {
    const v = JSON.parse(storage.getItem(MAP_OPEN_KEY) ?? 'null');
    if (Array.isArray(v)) seen = v.filter((id) => typeof id === 'string').slice(0, 64);
  } catch { /* unreadable: as if there were none */ }
  const fresh = open.filter((id) => !seen?.includes(id));
  if (seen && !fresh.length) return [];
  try { storage.setItem(MAP_OPEN_KEY, JSON.stringify([...(seen ?? []), ...fresh])); } catch { return []; }
  return seen ? fresh : [];
}

/**
 * @param {import('../features.js').FeatureCtx} ctx
 * @param {() => Promise<typeof import('../reveal.js')>} load the reveal's own chunk, fetched only when there is a place to show
 * @returns {import('../features.js').Feature}
 */
export function createOpened(ctx, load) {
  let show = /** @type {import('../features.js').Feature | null} */ (null);
  let looked = false, gone = false;
  return {
    update(model) {
      if (!model || !ctx.storage) return;
      const fresh = noteOpen(ctx.storage, model.stops.filter((s) => s.open).map((s) => s.id));
      const first = !looked;
      looked = true;
      if (!first || !fresh.length) return;
      load().then((m) => { if (!gone) { show = m.createReveal(ctx, fresh.slice(0, REVEAL_MAX)); ctx.redraw(); } })
        .catch((err) => console.warn('Whisker Walk: the gate reveal could not start', err));
    },
    tick: (dt, t) => !!show?.tick?.(dt, t),
    intents: (list) => show?.intents?.(list),
    dispose() { gone = true; show?.dispose?.(); show = null; },
  };
}
