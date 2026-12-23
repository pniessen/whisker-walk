// What the Magpie's Stash wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Everything stands at its own roof's height. No camera
// beat while she sneaks the bell home. Nothing during the theft: that is hers to watch.
import { FLAG, released } from './rules.js';
import { HIGH_Y, NEST, THEFT_LAND, PILE, FOIL_AT, FOIL_SPOTS, SUN, TELESCOPE_AT, SPIKE_AT } from './spots.js';

/** @typedef {import('../cuestory.js').Cue} Cue */

const on = (/** @type {{ x: number, y: number, z: number }} */ p) => ({ x: p.x, z: p.z, level: p.y });
const LOFT_AT = { x: -33, z: -43.4, level: HIGH_Y };
const CRATE_AT = { x: 35.85, z: 8.15, level: 9.6 }; // the telescope's crate (world/roofsplan.js)

// Asked every frame, so every step is one object made here, and the pile's take lists are made once (a pile step has its list set on it each time).
const sunAt = on(FOIL_SPOTS[SUN]), nestAt = on(NEST), foilAt = on(FOIL_AT), spikeAt = on(SPIKE_AT);
const bell = on(PILE.bell), eyepiece = on(PILE.eyepiece), cock = on(PILE.cock);
const SUNNY = { key: 'sun', cueText: 'Put the foil down in the sunny spot, where it will flash', goal: sunAt, take: [sunAt] };
const COURSE = { key: 'course', cueText: 'Run the rooftops over to the lantern roof', goal: on(THEFT_LAND) };
const LEAP = { key: 'leap', cueText: 'Take the long leap to the magpie’s nest on the lantern roof', goal: nestAt, take: [nestAt] };
const FOIL = { key: 'foil', cueText: 'Pick up the bright scrap of foil', goal: foilAt, take: [foilAt] };
const HOME_BELL = { key: 'bell-home', cueText: 'Carry the bell home to the pigeon loft', goal: LOFT_AT, caller: LOFT_AT, beat: false };
const FIT = { key: 'fit', cueText: 'Put the eyepiece back in the telescope', goal: on(TELESCOPE_AT) };
const SPIKE = { key: 'spike', cueText: 'Set the weathercock on the empty spike of the clock tower', goal: spikeAt, take: [spikeAt] };
const LOOK = { key: 'look', cueText: 'Look through the telescope on its crate', goal: CRATE_AT, take: [CRATE_AT] };
// what still lies on the pile, by which of the three it is: 1 the bell, 2 the eyepiece, 4 the weathercock
const PILES = Array.from({ length: 8 }, (_, m) => [bell, eyepiece, cock].filter((_p, i) => m & (1 << i)));
const BELL = { key: 'bell', cueText: 'Take the pigeons’ bell from the tipped nest', goal: bell, take: PILES[0] };
const EYE = { key: 'eyepiece', cueText: 'Take the telescope’s eyepiece from the tipped nest', goal: eyepiece, take: PILES[0] };
const COCK = { key: 'cock', cueText: 'Take the little weathercock from the tipped nest', goal: cock, take: PILES[0] };

// Before the nest is down.
/** @returns {Cue} */
function nestCue(/** @type {import('./rules.js').MagpieState} */ st, /** @type {boolean} */ leaps) {
  if (st.mouth === 'foil') return SUNNY;
  if (!leaps) return COURSE;
  return st.flags & FLAG.LURED ? LEAP : FOIL;
}

/** @param {import('./rules.js').MagpieState} st @param {boolean} leaps @returns {Cue | null} */
export function magpieCue(st, leaps) {
  if (st.step === 0) return null;
  const f = st.flags;
  if (!(f & FLAG.DOWN)) return nestCue(st, leaps);
  if (st.mouth === 'bell') return HOME_BELL;
  if (st.mouth === 'eyepiece') return FIT;
  if (st.mouth === 'cock') return SPIKE;
  const take = PILES[(f & FLAG.BELL ? 0 : 1) | (f & FLAG.EYE ? 0 : 2) | (released(st) && !(f & FLAG.COCK) ? 4 : 0)];
  if (!(f & FLAG.BELL)) { BELL.take = take; return BELL; }
  if (!(f & FLAG.EYE)) { EYE.take = take; return EYE; }
  if (!(f & FLAG.LOOKED)) return LOOK;
  if (f & FLAG.COCK) return null;
  COCK.take = take;
  return COCK;
}
