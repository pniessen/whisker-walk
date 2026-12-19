// =============================================================================
// THE MOON'S SHUT PLACES, WHAT MUST NOT DEPEND ON THE LATE FILE. world/moonlate.js (a lazy file) normally shuts the places that are not in yet and fetches
// them. When that file itself cannot be fetched (offline, a bad network) nothing late can arrive on this walk, so the life shuts those places with the same
// rings and says the same line near them. It lives in the Moon's own chunk for that reason. No THREE, no clock, no random number.
// =============================================================================
import { addPhrases } from '../clanphrases.js';
import { note } from '../diagnostics.js';
import { REGIONS, ringFor, nearRegion, WAIT_NEAR } from './moonregions.js';

// the one line for a place whose stage is still arriving (or did not come): both word sets read the same (the base life says it: moonbaselive.js notice)
export const STAGE_LINES = Object.freeze({ 'moon.stage.wait': 'The path ahead is still waking up.' });
addPhrases(STAGE_LINES);

// the Old Relay Station's disc (wing E): equals world/moonstationplan.js GATE (the plan is in the stage, which is not in yet)
export const STATION_GATE = Object.freeze({ x: 44, z: 36, r: 8.2 });

/** noteLate(err): the late file did not come: noted as a place that did not load (moonlife.js asks here: the Moon's files import no module of the game's but their own and a short list). */
export const noteLate = (/** @type {unknown} */ err) => note('area', err);

/** shutWithoutLate({ closed, colliders, notice }) -> { waiting(catPos), open() }. closed: the landing's stages not drawn; the station is always shut (only the late file draws it). */
export function shutWithoutLate(/** @type {{ closed: Set<string>, colliders: unknown[], notice: (id: string) => void }} */ { closed, colliders, notice }) {
  const table = /** @type {Record<string, readonly { x: number, z: number, r: number }[]>} */ ({ ...REGIONS, station: [STATION_GATE] });
  const ids = [...closed, 'station'];
  const rings = ids.flatMap((id) => table[id].flatMap(ringFor));
  colliders.push(...rings);
  const said = new Set();
  return {
    /** Once for each shut place a cat reaches. */
    waiting(/** @type {{ x: number, z: number } | null | undefined} */ catPos) {
      const id = catPos ? nearRegion(catPos.x, catPos.z, ids, WAIT_NEAR, /** @type {typeof REGIONS} */ (/** @type {unknown} */ (table))) : null;
      if (id && !said.has(id)) { said.add(id); notice(id); }
    },
    /** The walk is over: the rings come out. */
    open() {
      for (const c of rings.splice(0)) { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); }
    },
  };
}
