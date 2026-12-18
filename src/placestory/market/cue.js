// What the Market story's open step wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Pure: the rules say what is next.
import { FLAG, ITEMS, STALL_IDS, isKey, placeOf, offer, neededStalls } from './rules.js';
import { BOY, BASKET, HOMES, BALCONY, offerSpot, keySpot } from './layout.js';

/** @typedef {{ x: number, z: number }} Pt */
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {import('./rules.js').MarketState} st @param {Pt} cat @returns {import('../cuestory.js').Cue | null} */
export function marketCue(st, cat) {
  if (st.flags & FLAG.HOME) return null;
  const m = st.mouth;
  const key = `${st.step}.${st.stage}.${st.flags}.${m ?? ''}.${st.basket ?? ''}`;
  const nearest = (/** @type {string[]} */ ids) => ids.map((id) => offerSpot(id)).sort((a, b) => d2(a, cat) - d2(b, cat))[0];
  if (m === 'flag' || isKey(m)) return { key, goal: BOY, caller: BOY, cueText: 'The boy by the fountain' };
  if (m) {
    const want = STALL_IDS.filter((s) => { const r = offer(st, s); return r && r.result !== 'basket'; });
    const at = want.length ? nearest(want) : neededStalls(st)[0] ? offerSpot(neededStalls(st)[0]) : BASKET;
    return { key, goal: at, caller: at, cueText: 'A market stall' };
  }
  // his lunch is finished: lead her to the little brush (in its spot, or in the basket if she offered it at the wrong stall), not to his stall where an
  // empty mouth has nothing to do. Only that one thing is marked, and he calls her.
  const brush = st.flags & FLAG.LUNCH && !(st.flags & FLAG.BOARD_CHEESE) ? placeOf(st, 'brush') : null;
  if (brush === 'home' || brush === 'basket') {
    const at = brush === 'basket' ? BASKET : HOMES.brush;
    return { key, goal: at, caller: offerSpot('cheese'), take: [at], cueText: brush === 'basket' ? 'The basket' : 'The little brush' };
  }
  if (st.flags & FLAG.FITTED) {
    if (placeOf(st, 'flag') === 'home') return { key, goal: BALCONY, take: [BALCONY], cueText: 'The balcony' };
    const lying = ITEMS.filter((id) => Object.hasOwn(HOMES, id) && placeOf(st, id) === 'home').map((id) => HOMES[/** @type {keyof typeof HOMES} */ (id)]);
    const need = neededStalls(st)[0];
    return { key, goal: need ? offerSpot(need) : null, take: lying, cueText: need ? 'A market stall' : null };
  }
  if (st.stage === 0) return { key, goal: HOMES.button, take: [HOMES.button], caller: BOY, cueText: 'The lost button' };
  if (st.stage >= 5) return { key, goal: offerSpot('bric'), caller: offerSpot('bric'), take: [0, 1, 2].filter((i) => placeOf(st, ['keyother', 'keybig', 'keyright'][i]) === 'home').map((i) => keySpot(i)), cueText: 'The bric stall' };
  return { key, goal: BASKET, take: [BASKET], caller: BOY, cueText: 'The basket' };
}
