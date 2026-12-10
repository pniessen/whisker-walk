// What the Odd Sock Mystery's open step wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Pure: the state says what is next.
import { FLAG, CLUES, SOCKS_HOME, HOOK_OF, STUB_OF } from './rules.js';
import { WOMAN, PEG, DRAG_FROM, TRAIL_END, WRONG_TRAILS, SUSPECTS, PATCHES, PORCH, NEST, CRACK, SOFT } from './layout.js';
import { homeOf } from './scene.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */
// Far enough from all three patches that they change while she waits there (layout.js AWAY_R): where the "go away and wait" step points.
export const WAIT_AT = Object.freeze({ x: 31, z: 1 });

const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const nearest = (/** @type {readonly Pt[]} */ list, /** @type {Pt} */ cat) => [...list].sort((a, b) => d2(a, cat) - d2(b, cat))[0] ?? null;
const onRoof = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z, level: PORCH.roof });

// The squirrel's case, on a later walk.
/** @returns {Cue | null} */
function caseCue(/** @type {import('./rules.js').SockState} */ st, /** @type {string[]} */ lying, /** @type {boolean} */ fetched, /** @type {boolean} */ following) {
  if (st.mouth === 'button') return { key: 'sew', goal: WOMAN, caller: WOMAN };
  if (lying.includes('button')) return { key: 'button', goal: onRoof(CRACK), take: [onRoof(CRACK)] };
  if (fetched) return null;
  return following ? { key: 'crack', goal: onRoof(CRACK) } : { key: 'helper', goal: NEST, caller: NEST };
}

// The nest under the porch: find it, warm it, take the socks home.
/** @returns {Cue} */
function nestCue(/** @type {import('./rules.js').SockState} */ st, /** @type {string[]} */ lying, /** @type {Pt} */ cat) {
  const f = st.flags;
  if (!(f & FLAG.NEST)) return { key: 'nest', goal: NEST, caller: NEST };
  if (!(f & FLAG.WARM)) {
    if (st.mouth) return { key: `give-${st.mouth}`, goal: NEST, caller: NEST };
    const soft = lying.filter((id) => Object.hasOwn(SOFT, id)).map(homeOf);
    return { key: 'soft', goal: nearest(soft, cat), take: soft, caller: NEST };
  }
  const socks = lying.filter((id) => id.startsWith('sock')).map(homeOf);
  return { key: `sock-${socks.length}`, goal: NEST, take: socks };
}

// The two clues, then the wool traps.
/** @param {import('./rules.js').SockState} st @param {string[]} lying @param {Pt} cat @param {{ watching: () => void, everybody: () => void }} say @returns {Cue} */
function trapCue(st, lying, cat, say) {
  const f = st.flags;
  if (st.trail) return { key: `trail${st.trail}`, goal: WRONG_TRAILS[st.trail - 1].to };
  if ((f & CLUES) !== CLUES) {
    const unread = [...(f & FLAG.THREAD ? [] : [PEG]), ...(f & FLAG.DRAG ? [] : [DRAG_FROM])];
    return { key: `clue-${f & CLUES}`, goal: unread[0] ?? TRAIL_END, take: unread, caller: WOMAN, line: say.everybody };
  }
  const bare = SUSPECTS.filter((s) => !(f & HOOK_OF[s])).map((s) => PATCHES[s]);
  if (bare.length) return { key: `hook-${bare.length}`, goal: nearest(bare, cat), take: bare, line: say.watching };
  const stubs = lying.filter((id) => id.startsWith('stub-')).map(homeOf);
  const waiting = SUSPECTS.some((s) => !(f & STUB_OF[s]));
  if (!stubs.length || (waiting && stubs.every((p) => d2(p, cat) > 3))) return { key: 'away', goal: WAIT_AT, line: say.watching, beat: false };
  return { key: 'stub', goal: nearest(stubs, cat), take: stubs, caller: nearest(stubs, cat) }; // (the new trail calls her back)
}

/**
 * @param {{ st: import('./rules.js').SockState, lying: string[], fetched: boolean, following: boolean, canOpen: boolean }} s
 * @param {Pt} cat @param {{ watching: () => void, everybody: () => void }} say @returns {Cue | null}
 */
export function sockCue({ st, lying, fetched, following, canOpen }, cat, say) {
  const f = st.flags, held = st.mouth;
  if ((f & SOCKS_HOME) === SOCKS_HOME) {
    if (canOpen) return { key: 'case', goal: WOMAN, caller: WOMAN };
    return st.open && !(f & FLAG.BUTTON) ? caseCue(st, lying, fetched, following) : null;
  }
  if (held.startsWith('stub-') && !st.trail) return { key: `show-${held}`, goal: WOMAN, caller: WOMAN };
  if (held.startsWith('sock')) return { key: `home-${held}`, goal: WOMAN, caller: WOMAN };
  return f & FLAG.NAMED ? nestCue(st, lying, cat) : trapCue(st, lying, cat, say);
}
