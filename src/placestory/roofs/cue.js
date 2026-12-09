// What the Magpie's Stash wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Everything stands at its own roof's height. No camera
// beat while she sneaks the bell home. Nothing during the theft: that is hers to watch.
import { FLAG, released } from './rules.js';
import { HIGH_Y, NEST, THEFT_LAND, PILE, FOIL_AT, FOIL_SPOTS, SUN, TELESCOPE_AT, SPIKE_AT } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

const on = (/** @type {{ x: number, y: number, z: number }} */ p) => ({ x: p.x, z: p.z, level: p.y });
const LOFT_AT = { x: -33, z: -43.4, level: HIGH_Y };
const CRATE_AT = { x: 35.85, z: 8.15, level: 9.6 }; // the telescope's crate (world/roofsplan.js)

// Before the nest is down.
/** @returns {Cue} */
function nestCue(/** @type {import('./rules.js').MagpieState} */ st, /** @type {boolean} */ leaps) {
  if (st.mouth === 'foil') return { key: 'sun', goal: on(FOIL_SPOTS[SUN]), take: [on(FOIL_SPOTS[SUN])] };
  if (!leaps) return { key: 'course', goal: on(THEFT_LAND) };
  if (st.flags & FLAG.LURED) return { key: 'leap', goal: on(NEST), take: [on(NEST)] };
  return { key: 'foil', goal: on(FOIL_AT), take: [on(FOIL_AT)] };
}

/** @param {import('./rules.js').MagpieState} st @param {boolean} leaps @returns {Cue | null} */
export function magpieCue(st, leaps) {
  if (st.step === 0) return null;
  const has = (/** @type {number} */ bit) => (st.flags & bit) !== 0;
  if (!has(FLAG.DOWN)) return nestCue(st, leaps);
  if (st.mouth === 'bell') return { key: 'bell-home', goal: LOFT_AT, caller: LOFT_AT, beat: false };
  if (st.mouth === 'eyepiece') return { key: 'fit', goal: on(TELESCOPE_AT) };
  if (st.mouth === 'cock') return { key: 'spike', goal: on(SPIKE_AT), take: [on(SPIKE_AT)] };
  const take = [...(has(FLAG.BELL) ? [] : [on(PILE.bell)]), ...(has(FLAG.EYE) ? [] : [on(PILE.eyepiece)]), ...(released(st) && !has(FLAG.COCK) ? [on(PILE.cock)] : [])];
  if (!has(FLAG.BELL)) return { key: 'bell', goal: on(PILE.bell), take };
  if (!has(FLAG.EYE)) return { key: 'eyepiece', goal: on(PILE.eyepiece), take };
  if (!has(FLAG.LOOKED)) return { key: 'look', goal: CRATE_AT, take: [CRATE_AT] };
  return has(FLAG.COCK) ? null : { key: 'cock', goal: on(PILE.cock), take };
}
