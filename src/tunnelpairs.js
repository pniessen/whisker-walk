// The four secret tunnels' ids, and nothing else: which two places each joins and the journal page id that remembers it
// (state.journal[id] is the trips made through it, so "found" is 1 or more; no save field of its own). Start-up code (the
// journal's one line reads it), so it stays tiny; the ends' spots, looks and words are in the lazy src/tunnel.js.
export const TUNNEL_PAIRS = Object.freeze([
  Object.freeze({ id: 'tnriverseaside', a: 'river', b: 'seaside' }),
  Object.freeze({ id: 'tnpinesfarm', a: 'pines', b: 'farm' }),
  Object.freeze({ id: 'tnmoorlight', a: 'moor', b: 'lighthouse' }),
  Object.freeze({ id: 'tngorgepark', a: 'gorge', b: 'park' }),
]);
export const TUNNEL_IDS = Object.freeze(TUNNEL_PAIRS.map((p) => p.id));
/** How many of the four she has found (a trip made through each). @param {unknown} journal */
export function tunnelsFound(journal) {
  const j = /** @type {Record<string, unknown>} */ (journal && typeof journal === 'object' ? journal : {});
  return TUNNEL_IDS.filter((id) => Number(j[id]) > 0).length;
}
