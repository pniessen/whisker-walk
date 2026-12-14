// Which of the four secret tunnels she has found (src/tunnelpairs.js). Its own file: only the journal and the tests count them,
// and the world map, which downloads the pairs, does not have to carry the counting.
import { TUNNEL_PAIRS } from './tunnelpairs.js';

export const TUNNEL_IDS = Object.freeze(TUNNEL_PAIRS.map((p) => p.id));
/** How many of the four she has found (a trip made through each). @param {unknown} journal */
export function tunnelsFound(journal) {
  const j = /** @type {Record<string, unknown>} */ (journal && typeof journal === 'object' ? journal : {});
  return TUNNEL_IDS.filter((id) => Number(j[id]) > 0).length;
}
