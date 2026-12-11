// What Pebble's chapter wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the lip where Biscuit watches, a coil, the posts, the
// blanket, the three pulls. Biscuit is the one who wants her.
import { TOP, NEAR_POST, FAR_POST, PEBBLE_AT, BISCUIT_AT, BLANKET_AT, LAY_AT, COILS, RIGHT, PULLS } from './spots.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */

// Asked every frame, so nothing is built here: the points and the still steps are made once, and the rope step is one reused cue. The engine keeps a
// step's goal and caller, never the cue or its take list, so no point here is ever written to.
const up = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z, level: TOP });
const near = up(NEAR_POST), far = up(FAR_POST), biscuit = up(BISCUIT_AT), pebble = up(PEBBLE_AT), lay = up(LAY_AT), rug = up(BLANKET_AT);
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

const SEE = { key: 'see', goal: pebble, take: COILS.map((c) => ({ x: c.x, z: c.z })), caller: biscuit }; // the mark sits on Pebble; the ropes twinkle from the start
const SEE_HELD = { key: 'see', goal: pebble, caller: biscuit }; // a coil in her mouth: no star left where it lay
const HOOK = { key: 'hook', goal: far, take: [far], caller: biscuit };
const LAY = { key: 'lay', goal: lay, take: [lay], caller: biscuit };
const WATCH = { key: 'watch', goal: near, caller: biscuit };
const PUT = { key: 'put', goal: near, take: [near], caller: biscuit };
const BLANKET = { key: 'blanket', goal: rug, take: [rug], caller: biscuit };
const PULL = Array.from({ length: PULLS }, (_, i) => ({ key: `pull${i}`, goal: near, take: [near], beat: false }));
/** @type {Map<string, Cue>} */ const tries = new Map();
const coilAt = COILS.map((c) => ({ x: c.x, z: c.z })), rightAt = coilAt[COILS.findIndex((c) => c.id === RIGHT)];
const lying = [...coilAt]; // the coils, nearest first
const ROPE = { key: 'rope0', goal: coilAt[0], take: lying, caller: biscuit };
let ropeWrong = 0;

/** @typedef {{ step: number, held: string | null, tied: boolean, wrong: number, leaps: boolean, phase: string, pulls: number }} PebbleNow */

function tryCue(/** @type {string} */ held) {
  let c = tries.get(held);
  if (!c) tries.set(held, (c = { key: `try-${held}`, goal: near, caller: biscuit }));
  return c;
}

// sorted in place; equal distances stay in COILS order
function sortCoils(/** @type {Pt} */ cat) {
  for (let i = 0; i < coilAt.length; i++) {
    const p = coilAt[i], d = d2(p, cat);
    let j = i;
    for (; j > 0 && d2(lying[j - 1], cat) > d; j--) lying[j] = lying[j - 1];
    lying[j] = p;
  }
}

// The line is not up yet: see her, find the right rope, tie it, take it across.
/** @param {PebbleNow} n @param {Pt} cat @returns {Cue | null} */
function ropeCue({ step, held, tied, wrong, leaps }, cat) {
  if (step < 1) return held ? SEE_HELD : SEE;
  if (tied && !leaps) return null; // no way across yet: the course has its own offer
  if (tied) return held === RIGHT ? HOOK : LAY;
  if (held) return tryCue(held);
  sortCoils(cat);
  if (wrong !== ropeWrong) { ropeWrong = wrong; ROPE.key = `rope${wrong}`; }
  ROPE.goal = wrong >= 2 ? rightAt : lying[0]; // (after two wrong ones, the right one)
  return ROPE;
}

/** @param {PebbleNow} n @param {Pt} cat @returns {Cue | null} */
export function pebbleCue(n, cat) {
  if (n.step >= 3) return null;
  if (n.step < 2) return ropeCue(n, cat);
  if (n.phase === 'wait' || n.phase === 'torock' || n.phase === 'sniff' || n.phase === 'back') return WATCH;
  if (n.phase === 'blanket') return n.held === 'blanket' ? PUT : BLANKET;
  return n.phase === 'ride' && n.pulls < PULLS ? PULL[n.pulls] : null;
}
