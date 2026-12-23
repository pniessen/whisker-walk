// What the Odd Sock Mystery's open step wants of her, for the cue marks (?cues=1; placestory/cuestory.js). Pure: the state says what is next.
import { FLAG, CLUES, SOCKS_HOME, HOOK_OF, STUB_OF } from './rules.js';
import { WOMAN, PEG, DRAG_FROM, TRAIL_END, WRONG_TRAILS, SUSPECTS, PATCHES, PORCH, NEST, CRACK, SOFT } from './layout.js';
import { homeOf } from './scene.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */
/** @typedef {(() => void) | null} Line */
// Far enough from all three patches that they change while she waits there (layout.js AWAY_R): where the "go away and wait" step points.
export const WAIT_AT = Object.freeze({ x: 31, z: 1 });

// Asked every frame, so a list is made only the first time the story's state asks for it. A step that never changes is one object; the others are
// reused and written to. The engine keeps a step's goal, caller and line, never the cue or its take list: no point here is ever written to.
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const onRoof = (/** @type {Pt} */ p) => Object.freeze({ x: p.x, z: p.z, level: PORCH.roof });
function nearest(/** @type {readonly Pt[]} */ list, /** @type {Pt} */ cat) {
  let best = list[0] ?? null;
  for (let i = 1; i < list.length; i++) if (d2(list[i], cat) < d2(best, cat)) best = list[i];
  return best;
}
// `make(k)` once per k
/** @template K, V @param {(k: K) => V} make @returns {(k: K) => V} */
function memo(make) {
  /** @type {Map<K, V>} */ const made = new Map();
  return (k) => {
    let v = made.get(k);
    if (v === undefined) made.set(k, (v = make(k)));
    return v;
  };
}
// the same for the lying list, which the scene replaces (never edits) when what lies out changes
/** @param {(id: string) => boolean} keep */
function picked(keep) {
  /** @type {WeakMap<readonly string[], Pt[]>} */ const made = new WeakMap();
  return (/** @type {readonly string[]} */ lying) => {
    let v = made.get(lying);
    if (!v) made.set(lying, (v = lying.filter(keep).map(homeOf)));
    return v;
  };
}
// A soft thing the mouse has handed back this walk is led to no more (index.js keeps the bits; nothing saves them). She still finds out by trying.
export const SOFT_BIT = Object.freeze({ pompom: 1, flannel: 2, towel: 4 });
const bit = (/** @type {string} */ id) => SOFT_BIT[/** @type {keyof typeof SOFT_BIT} */ (id)] ?? 0;
const softOf = memo((/** @type {number} */ refused) => picked((id) => Object.hasOwn(SOFT, id) && !(refused & bit(id))));
const socksOf = picked((id) => id.startsWith('sock'));
const stubsOf = picked((id) => id.startsWith('stub-'));
const unreadOf = memo((/** @type {number} */ read) => [...(read & FLAG.THREAD ? [] : [PEG]), ...(read & FLAG.DRAG ? [] : [DRAG_FROM])]);
const bareOf = memo((/** @type {number} */ hooked) => SUSPECTS.filter((s) => !(hooked & HOOK_OF[s])).map((s) => PATCHES[s]));
const HOOK_BITS = HOOK_OF.dog | HOOK_OF.squirrel | HOOK_OF.mouse;
const STUB_BITS = STUB_OF.dog | STUB_OF.squirrel | STUB_OF.mouse;

const roofCrack = onRoof(CRACK);
const SEW = { key: 'sew', cueText: 'Give the button to the woman by the washing line', goal: WOMAN, caller: WOMAN };
const BUTTON = { key: 'button', cueText: 'Fetch the button from the crack in the porch roof', goal: roofCrack, take: [roofCrack] };
const CRACK_GO = { key: 'crack', cueText: 'Go up on the porch roof and peek into the crack', goal: roofCrack };
const HELPER = { key: 'helper', cueText: 'Ask the mouse under the porch to help', goal: NEST, caller: NEST };
const NEST_FIND = { key: 'nest', cueText: 'Find the little nest under the porch', goal: NEST, caller: NEST };
const CASE = { key: 'case', cueText: 'Go to the woman by the washing line and see what is wrong', goal: WOMAN, caller: WOMAN };
const giveCue = memo((/** @type {string} */ held) => ({ key: `give-${held}`, cueText: 'Give the soft thing to the mouse under the porch', goal: NEST, caller: NEST }));
const showCue = memo((/** @type {string} */ held) => ({ key: `show-${held}`, cueText: 'Show the woman by the washing line the stub of wool', goal: WOMAN, caller: WOMAN }));
const homeCue = memo((/** @type {string} */ held) => ({ key: `home-${held}`, cueText: 'Give the sock back to the woman by the washing line', goal: WOMAN, caller: WOMAN }));
const trailCue = memo((/** @type {number} */ n) => ({ key: `trail${n}`, cueText: 'Follow the line in the dirt to its end', goal: WRONG_TRAILS[n - 1].to }));
const sockKey = memo((/** @type {number} */ n) => `sock-${n}`);
const clueKey = memo((/** @type {number} */ read) => `clue-${read}`);
const hookKey = memo((/** @type {number} */ n) => `hook-${n}`);
const NONE = /** @type {Pt[]} */ ([]);
const SOFT_STEP = { key: 'soft', cueText: 'Fetch something soft to warm the nest under the porch', goal: /** @type {Pt | null} */ (null), take: NONE, caller: NEST };
const SOCK_STEP = { key: '', cueText: 'Pick up a sock from the nest under the porch', goal: NEST, take: NONE };
const CLUE_STEP = { key: '', cueText: 'Sniff the clues: the thread on the peg, the line in the dirt', goal: /** @type {Pt} */ (TRAIL_END), take: NONE, caller: WOMAN, line: /** @type {Line} */ (null) };
const HOOK_STEP = { key: '', cueText: 'Hook a strand of wool by the next garden patch', goal: /** @type {Pt | null} */ (null), take: NONE, line: /** @type {Line} */ (null) };
const AWAY = { key: 'away', cueText: 'Walk away from the patches for a while, then come back', goal: WAIT_AT, line: /** @type {Line} */ (null), beat: false };
const STUB_STEP = { key: 'stub', cueText: 'Pick up a stub of wool that was pulled', goal: /** @type {Pt | null} */ (null), take: NONE };

// The squirrel's case, on a later walk.
/** @returns {Cue | null} */
function caseCue(/** @type {import('./rules.js').SockState} */ st, /** @type {string[]} */ lying, /** @type {boolean} */ fetched, /** @type {boolean} */ following) {
  if (st.mouth === 'button') return SEW;
  if (lying.includes('button')) return BUTTON;
  if (fetched) return null;
  return following ? CRACK_GO : HELPER;
}

// The nest under the porch: find it, warm it, take the socks home.
/** @returns {Cue} */
function nestCue(/** @type {import('./rules.js').SockState} */ st, /** @type {string[]} */ lying, /** @type {Pt} */ cat, /** @type {number} */ refused) {
  const f = st.flags;
  if (!(f & FLAG.NEST)) return NEST_FIND;
  if (!(f & FLAG.WARM)) {
    if (st.mouth && !(refused & bit(st.mouth))) return giveCue(st.mouth);
    SOFT_STEP.take = softOf(refused)(lying); // (with a refused one in her mouth again: to another, to take instead)
    SOFT_STEP.goal = nearest(SOFT_STEP.take, cat);
    return SOFT_STEP;
  }
  SOCK_STEP.take = socksOf(lying);
  SOCK_STEP.key = sockKey(SOCK_STEP.take.length);
  return SOCK_STEP;
}

// is she out of reach of every stub? (a closure here would be a new one each frame)
function allFar(/** @type {readonly Pt[]} */ stubs, /** @type {Pt} */ cat) {
  for (const p of stubs) if (!(d2(p, cat) > 3)) return false;
  return true;
}

// The two clues, then the wool traps.
/** @param {import('./rules.js').SockState} st @param {string[]} lying @param {Pt} cat @param {{ watching: () => void, everybody: () => void }} say @returns {Cue} */
function trapCue(st, lying, cat, say) {
  const f = st.flags;
  if (st.trail) return trailCue(st.trail);
  if ((f & CLUES) !== CLUES) {
    const unread = unreadOf(f & (FLAG.THREAD | FLAG.DRAG));
    CLUE_STEP.key = clueKey(f & CLUES); CLUE_STEP.goal = unread[0] ?? TRAIL_END; CLUE_STEP.take = unread; CLUE_STEP.line = say.everybody;
    return CLUE_STEP;
  }
  const bare = bareOf(f & HOOK_BITS);
  if (bare.length) {
    HOOK_STEP.key = hookKey(bare.length); HOOK_STEP.goal = nearest(bare, cat); HOOK_STEP.take = bare; HOOK_STEP.line = say.watching;
    return HOOK_STEP;
  }
  const stubs = stubsOf(lying);
  const waiting = (f & STUB_BITS) !== STUB_BITS;
  if (!stubs.length || (waiting && allFar(stubs, cat))) { AWAY.line = say.watching; return AWAY; }
  STUB_STEP.goal = nearest(stubs, cat); STUB_STEP.take = stubs; // (no caller: nobody is at the wool. The goal's Pillar and paw trail lead her back)
  return STUB_STEP;
}

/**
 * @param {{ st: import('./rules.js').SockState, lying: string[], fetched: boolean, following: boolean, canOpen: boolean, refused?: number }} s
 * @param {Pt} cat @param {{ watching: () => void, everybody: () => void }} say @returns {Cue | null}
 */
export function sockCue({ st, lying, fetched, following, canOpen, refused = 0 }, cat, say) {
  const f = st.flags, held = st.mouth;
  if ((f & SOCKS_HOME) === SOCKS_HOME) {
    if (canOpen) return CASE;
    return st.open && !(f & FLAG.BUTTON) ? caseCue(st, lying, fetched, following) : null;
  }
  if (held.startsWith('stub-') && !st.trail) return showCue(held);
  if (held.startsWith('sock')) return homeCue(held);
  return f & FLAG.NAMED ? nestCue(st, lying, cat, refused) : trapCue(st, lying, cat, say);
}
