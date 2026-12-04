// The Market story's rules, pure (no three.js, no save write, no clock): who swaps what, the lost-things basket, the keys at
// the boat, the two boards and the cheese seller's lunch. index.js carries them out in the world.
//
//   state  { step, flags, stage, mouth, basket }
//     step    0..5  one swap, two swaps, the keys out, the key fitted, the flag home (only forward)
//     stage   how far her route has got: 0 the button, 1 ribbon, 2 posy, 3 string, 4 mint, then the keys out: 5 by the
//             ribbon way, 6 by the string way (so the wants she mended stay mended)
//     mouth   the story thing she holds, or null;  basket  the one lying in the lost-things basket, or null
// Every other thing is where it came from (placeOf), so only these two are ever saved: slot [mouth, basket, stage].

/** @typedef {{ step: number, flags: number, stage: number, mouth: string | null, basket: string | null }} MarketState */

export const FLAG = Object.freeze({ FITTED: 1, BOARD_BUTCHER: 2, BOARD_CHEESE: 4, LUNCH: 8, HOME: 16 });

// (saved as 1-based numbers: only ever add at the end)
export const ITEMS = Object.freeze(['button', 'ribbon', 'posy', 'string', 'mint', 'keyright', 'keybig', 'keyother', 'flag', 'wedge', 'slat', 'jug', 'brush', 'broom']);
export const LABELS = Object.freeze({
  button: 'big red button', ribbon: 'short ribbon', posy: 'posy', string: 'long string', mint: 'pot of mint',
  keyright: 'key', keybig: 'key', keyother: 'key', flag: 'little flag', wedge: 'thick wedge', slat: 'thin slat', jug: 'jug',
  brush: 'little brush', broom: 'yard broom',
});
export const KEY_IDS = Object.freeze(['keyother', 'keybig', 'keyright']); // as they lie on the counter, left to right
export const STALL_IDS = Object.freeze(['fish', 'baker', 'cheese', 'milk', 'flowers', 'fruit', 'toys', 'plants', 'bric', 'butcher']);

export const codeOf = (/** @type {string | null} */ id) => (id ? ITEMS.indexOf(id) + 1 : 0);
export const idOf = (/** @type {number} */ code) => ITEMS[code - 1] ?? null;
export const isKey = (/** @type {string | null} */ id) => !!id && KEY_IDS.includes(id);

const CHAIN = [null, 'ribbon', 'posy', 'string', 'mint']; // the route's own thing, by stage
const SWAPS = Object.freeze({
  'button:toys': { stage: 1, step: 1 }, 'button:butcher': { stage: 3, step: 1 },
  'ribbon:flowers': { stage: 2, step: 2 }, 'string:plants': { stage: 4, step: 2 },
  'posy:bric': { stage: 5, step: 3 }, 'mint:bric': { stage: 6, step: 3 },
});

const has = (/** @type {MarketState} */ st, /** @type {number} */ bit) => (st.flags & bit) !== 0;
const second = (/** @type {MarketState} */ st, /** @type {number} */ board) => has(st, FLAG.FITTED) && !has(st, board);

// Is this thing still part of the story? (spent, swapped or not yet turned up: no)
function alive(/** @type {MarketState} */ st, /** @type {string} */ id) {
  if (id === 'button') return st.stage === 0;
  if (CHAIN.includes(id)) return CHAIN[st.stage] === id;
  if (isKey(id)) return st.stage >= 5 && !has(st, FLAG.FITTED);
  if (id === 'flag') return has(st, FLAG.FITTED) && !has(st, FLAG.HOME);
  if (id === 'wedge' || id === 'slat') return second(st, FLAG.BOARD_BUTCHER);
  return ITEMS.includes(id) && second(st, FLAG.BOARD_CHEESE);
}
const hasHome = (/** @type {string} */ id) => !CHAIN.includes(id); // a route's thing comes from a seller: no spot of its own

/** @returns {'mouth' | 'basket' | 'home' | 'gone'} */
export function placeOf(/** @type {MarketState} */ st, /** @type {string} */ id) {
  if (!alive(st, id)) return 'gone';
  if (st.mouth === id) return 'mouth';
  if (st.basket === id) return 'basket';
  return hasHome(id) ? 'home' : 'gone';
}

// Drops what is spent, never holds one thing twice, and never loses the route's own thing.
function tidy(/** @type {MarketState} */ st) {
  const out = { ...st };
  if (out.mouth && !alive(out, out.mouth)) out.mouth = null;
  if (out.basket && (!alive(out, out.basket) || out.basket === out.mouth)) out.basket = null;
  const own = CHAIN[out.stage];
  if (own && out.mouth !== own) out.basket = own;
  return out;
}

/** The state a saved record holds, put right if two devices' halves disagree. @param {{ step: number, flags: number, slot: number[] }} rec @returns {MarketState} */
export function readState(rec) {
  let { flags } = rec;
  if (flags & FLAG.HOME) flags |= FLAG.FITTED;
  const step = Math.max(rec.step, flags & FLAG.HOME ? 5 : flags & FLAG.FITTED ? 4 : 0);
  const mouth = idOf(rec.slot[0] ?? 0);
  const basket = idOf(rec.slot[1] ?? 0);
  const saved = rec.slot[2] ?? 0;
  let stage = step >= 3 ? (saved === 6 ? 6 : 5) : 0;
  if (step === 1 || step === 2) {
    const [a, b] = step === 1 ? [1, 3] : [2, 4]; // the ribbon way or the string way
    stage = saved === a || saved === b ? saved : mouth === CHAIN[b] || basket === CHAIN[b] ? b : a;
  }
  return tidy({ step, flags, stage, mouth, basket });
}
export const slotsOf = (/** @type {MarketState} */ st) => [codeOf(st.mouth), codeOf(st.basket), st.stage];

/** Into her mouth, from the basket or from where it lies; what she held goes back where it came from. @returns {MarketState | null} */
export function take(/** @type {MarketState} */ st, /** @type {string} */ id) {
  const at = placeOf(st, id);
  if (at !== 'basket' && at !== 'home') return null;
  const out = { ...st, mouth: id, basket: at === 'basket' ? null : st.basket };
  if (st.mouth && !hasHome(st.mouth)) out.basket = st.mouth;
  return tidy(out);
}
/** A key put back on the counter. @returns {MarketState | null} */
export const putBack = (/** @type {MarketState} */ st) => (isKey(st.mouth) ? { ...st, mouth: null } : null);

/** What happens when she offers what she holds at a stall; null: nothing to offer. */
export function offer(/** @type {MarketState} */ st, /** @type {string} */ stall) {
  const gave = st.mouth;
  if (!gave || (isKey(gave) && stall === 'bric')) return null;
  const key = `${gave}:${stall}`;
  if (Object.hasOwn(SWAPS, key)) {
    const to = SWAPS[/** @type {keyof typeof SWAPS} */ (key)];
    const got = CHAIN[to.stage] ?? null;
    const next = tidy({ ...st, stage: to.stage, step: Math.max(st.step, to.step), mouth: got, basket: null });
    // (no other thing is about while a route is being swapped, so the basket is empty here)
    return { result: /** @type {const} */ ('swap'), gave, got, st: next };
  }
  const lunch = has(st, FLAG.LUNCH);
  const board = key === 'wedge:butcher' ? 'butcher' : key === (lunch ? 'brush:cheese' : 'jug:cheese') ? 'cheese' : null;
  if (board) {
    const flags = st.flags | (board === 'butcher' ? FLAG.BOARD_BUTCHER : FLAG.BOARD_CHEESE);
    return { result: /** @type {const} */ ('board'), board, gave, st: tidy({ ...st, flags, mouth: null }) };
  }
  return { result: /** @type {const} */ ('basket'), gave, st: tidy({ ...st, mouth: null, basket: gave }) };
}

/** Interact beside the boy with a key or the flag in her mouth; null: nothing for him. */
export function atBoy(/** @type {MarketState} */ st) {
  if (st.mouth === 'keyright') return { result: /** @type {const} */ ('fitted'), st: tidy({ ...st, flags: st.flags | FLAG.FITTED, step: Math.max(st.step, 4), mouth: null }) };
  if (isKey(st.mouth)) return { result: /** @type {const} */ ('wrongkey'), st };
  if (st.mouth === 'flag') return { result: /** @type {const} */ ('home'), st: tidy({ ...st, flags: st.flags | FLAG.HOME, step: 5, mouth: null }) };
  return null;
}

/** The cheese seller finishes his lunch (once). @returns {MarketState | null} */
export const finishLunch = (/** @type {MarketState} */ st) => (second(st, FLAG.BOARD_CHEESE) && !has(st, FLAG.LUNCH) ? { ...st, flags: st.flags | FLAG.LUNCH } : null);

/** The stalls that are next, for a seller who sighs when she is stuck. @returns {string[]} */
export function neededStalls(/** @type {MarketState} */ st) {
  if (has(st, FLAG.HOME)) return [];
  if (!has(st, FLAG.FITTED)) return [['toys', 'butcher'], ['flowers'], ['bric'], ['plants'], ['bric'], [], []][st.stage];
  return [has(st, FLAG.BOARD_BUTCHER) ? '' : 'butcher', has(st, FLAG.BOARD_CHEESE) ? '' : 'cheese'].filter(Boolean);
}
