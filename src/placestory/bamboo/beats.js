// THE QUIET CHIMES (Bamboo Mist's story, design section 5): where each thing stands, and the beats as pure functions (no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone, nothing is lost,
// and every step waits for ever (the nudge sees to it that none can stall). The three finds, in any order (the design's stages, one by the stream, one at the heron's post, one in the tabby's basket):
//   0 FROG  step close to the reeds by the bridge: the frog hops to a lily pad     1 HERON  step close to the heron's post: it glides to the pond      2 TABBY  sit by the basket: she stretches and steps out
//   each uncovers a chime to carry to a free post and hang; with all three hung the wind plays the three-note figure (TOLD).
import { HERON_POST, CHIME_POSTS, POND, HUT, BOARD_Y } from '../../world/bamboomistplan.js';
import { BASKET } from '../../world/bamboomistlifeplan.js';

export const FIND = Object.freeze({ FROG: 0, HERON: 1, TABBY: 2 });
export const FINDS = 3;
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const HOP_S = 0.7; // the frog's hop to its pad
export const GLIDE_S = 3.2; // the heron's glide to the pond (and back)
export const STRETCH_S = 1.4; // the tabby's stretch
export const STEP_S = 1.8; // her walk out of the basket to the rail
export const NOTE_GAP_S = 0.55; // the figure's three notes
export const GUST_S = 24; // the finished figure plays again on every gust
export const TOLD_S = 7; // the figure and the glide home, before the story is told

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const REEDS = pt(-12.2, 6.9); // the first chime lies half in the reeds on the bridge's south bank, a frog sitting on it
export const FROG_SPOT = pt(REEDS.x + 0.35, REEDS.z - 0.25);
export const FROG_PAD = pt(-10.3, 6.2); // the lily pad it hops to, at the water's edge
export const FROG_NEAR = 3; // she steps this close and the frog hops
export const HERON_FOOT = pt(HERON_POST.x, HERON_POST.z); // the heron's post, in the stream
export const HERON_NEAR = 4.5;
export const HERON_CHIME = pt(HERON_POST.x + 0.9, HERON_POST.z + 1.6); // the chime that hung from the post's top, now lying at its foot on the boards
export const POND_SPOT = pt(POND.x - 3.5, POND.z - 3.5); // where the heron wades in
export const BASKET_AT = pt(BASKET.x, BASKET.z);
export const BASKET_REACH = 2.4;
export const RAIL = pt(HUT.x - 2.1, HUT.z + 0.9); // the veranda's rail, where the tabby curls up
export const HOOK_REACH = 3; // how near a post she must be to hang a chime
export const HEIGHT = Object.freeze({ post: HERON_POST.h, floor: BOARD_Y + 0.06 });
/** The chime that lies at each find, as the world's item ids. */
export const CHIME_ID = Object.freeze(['chime0', 'chime1', 'chime2']);
export const CHIME_AT = Object.freeze([pt(REEDS.x, REEDS.z), HERON_CHIME, pt(BASKET.x, BASKET.z)]);

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The free post nearest `p`: its index in CHIME_POSTS, or -1 when all are hung. `hung` is a three-slot array of booleans. */
export function freePost(/** @type {{ x: number, z: number }} */ p, /** @type {boolean[]} */ hung) {
  let best = -1;
  CHIME_POSTS.forEach((q, i) => { if (!hung[i] && (best < 0 || dist(p, q) < dist(p, CHIME_POSTS[best]))) best = i; });
  return best;
}
/** How many notes sound at once when `n` chimes are hung: one soft note, a pair, the three-note figure. */
export const notesFor = (/** @type {number} */ n) => Math.max(0, Math.min(FINDS, n));
/** 0..1 of a change that takes `over` seconds, `t` seconds in; reduced motion is at once. */
export const ramp = (/** @type {number} */ t, /** @type {number} */ over, reduced = false) => (reduced ? (t > 0 ? 1 : 0) : Math.max(0, Math.min(1, t / over)));
/** The story's phase from what is done: 0 nothing hung .. 3 all hung (the story told once the figure has played). */
export const phaseOf = (/** @type {boolean[]} */ hung) => hung.filter(Boolean).length;
/** A point part-way from a to b. */
export const lerp2 = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b, /** @type {number} */ k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
