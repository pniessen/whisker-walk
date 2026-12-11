// The Blackbirds' Tree: the help, in the order the design gives it (docs/superpowers/specs/2026-12-07-next-arcs-design.md B.3).
//   asking  a meow near the oak: the hen chinks (1st); a picture thought over her (2nd within a minute); one line on the story card (3rd).
//   idle    30 s with nothing done: her cat's ears turn to the next thing, again every 6 s; 75 s: she trots 3.5 m that way, once, by herself
//           (session.autoTrot, walked by game/avatar.js, which stops it on any touch of the controls).
// Nothing here speaks except that one card line, and nothing is saved.
import { MOVING } from './rules.js';
import { OAK } from './spots.js';

/** @typedef {{ x: number, z: number, h?: number }} Mark */
export const EARS_S = 30;
export const TROT_S = 75;
export const PERK_EVERY = 6;
export const PERK_FOR = 1.5;
export const TROT_M = 3.5;
export const THIRD_ASK = 3;
/** Where she sits to be still near the pair and where she waits for the magpie: close enough to count, far enough not to scare. */
const SIT_BY = Object.freeze({ x: 4.5, z: 32.5 });
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The one line for the story card on a third meow, by the stage that is open (plain words, the same in both word sets). */
export const HINT = Object.freeze([
  'Sit very still near the oak, and watch the pair.',
  'Carry the soft things to the oak, slowly and softly.',
  'When the magpie hops toward the nest, rush at it.',
  'Climb to the branch to see in, while both parents are away.',
  'Walk softly up to the fledgling, from the open side.',
  'Sit near the family and wait.',
]);
/** What the card is to add the next time it opens (set by a third meow, cleared as soon as the card has read it). */
export const cardHint = { text: '' };

/** Where "the next thing" is for stage `no`: the stage's own mark nearest the cat, else the place she should be. */
/** @returns {Mark} */
export function aimFor(/** @type {number} */ no, /** @type {Mark[]} */ marks, /** @type {{ x: number, z: number }} */ p) {
  if (marks.length) return marks.reduce((a, b) => (dist(a, p) <= dist(b, p) ? a : b));
  return no === 0 || no === 2 ? SIT_BY : OAK;
}

/** Idle seconds, restarted by anything she does. */
export function createIdle() {
  let idle = 0, perkAt = EARS_S, trotted = false;
  return {
    /** @returns {'none' | 'perk' | 'trot'} what to do this frame */
    step(/** @type {number} */ dt, /** @type {boolean} */ active, /** @type {number} */ speed, /** @type {boolean} */ input) {
      if (!active || input || speed > MOVING) { idle = 0; perkAt = EARS_S; trotted = false; return 'none'; }
      idle += dt;
      if (idle >= TROT_S && !trotted) { trotted = true; return 'trot'; }
      if (idle >= perkAt) { perkAt += PERK_EVERY; return 'perk'; }
      return 'none';
    },
    get seconds() { return idle; },
  };
}

/** Is a meow the one that gets the card line (the third within the window; a fourth or fifth is not)? */
export const thirdAsk = (/** @type {number[]} */ asks) => asks.length === THIRD_ASK;
