// What Pebble's chapter wants of her, for the cue marks (?cues=1; placestory/cuestory.js): the lip where Biscuit watches, a coil, the posts, the
// blanket, the three pulls. Biscuit is the one who wants her.
import { TOP, NEAR_POST, FAR_POST, PEBBLE_AT, BISCUIT_AT, BLANKET_AT, LAY_AT, COILS, RIGHT, PULLS } from './spots.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../cuestory.js').Cue} Cue */

const up = (/** @type {Pt} */ p) => ({ x: p.x, z: p.z, level: TOP });
const near = up(NEAR_POST), far = up(FAR_POST), biscuit = up(BISCUIT_AT), pebble = up(PEBBLE_AT);
const d2 = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @typedef {{ step: number, held: string | null, tied: boolean, wrong: number, leaps: boolean, phase: string, pulls: number }} PebbleNow */

// The line is not up yet: see her, find the right rope, tie it, take it across.
/** @param {PebbleNow} n @param {Pt} cat @returns {Cue | null} */
function ropeCue({ step, held, tied, wrong, leaps }, cat) {
  if (step < 1) return { key: 'see', goal: pebble, take: COILS.map((c) => ({ x: c.x, z: c.z })), caller: biscuit }; // the mark sits on Pebble; the ropes twinkle from the start
  if (tied && !leaps) return null; // no way across yet: the course has its own offer
  if (tied) return held === RIGHT ? { key: 'hook', goal: far, take: [far], caller: biscuit } : { key: 'lay', goal: up(LAY_AT), take: [up(LAY_AT)], caller: biscuit };
  if (held) return { key: `try-${held}`, goal: near, caller: biscuit };
  const lying = [...COILS].sort((a, b) => d2(a, cat) - d2(b, cat));
  const aim = wrong >= 2 ? /** @type {typeof COILS[number]} */ (COILS.find((c) => c.id === RIGHT)) : lying[0]; // (after two wrong ones, the right one)
  return { key: `rope${wrong}`, goal: { x: aim.x, z: aim.z }, take: lying.map((c) => ({ x: c.x, z: c.z })), caller: biscuit };
}

/** @param {PebbleNow} n @param {Pt} cat @returns {Cue | null} */
export function pebbleCue(n, cat) {
  if (n.step >= 3) return null;
  if (n.step < 2) return ropeCue(n, cat);
  if (n.phase === 'wait' || n.phase === 'torock' || n.phase === 'sniff' || n.phase === 'back') return { key: 'watch', goal: near, caller: biscuit };
  if (n.phase === 'blanket') {
    return n.held === 'blanket' ? { key: 'put', goal: near, take: [near], caller: biscuit } : { key: 'blanket', goal: up(BLANKET_AT), take: [up(BLANKET_AT)], caller: biscuit };
  }
  return n.phase === 'ride' && n.pulls < PULLS ? { key: `pull${n.pulls}`, goal: near, take: [near], beat: false } : null;
}
