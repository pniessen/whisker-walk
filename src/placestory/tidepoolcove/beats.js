// BUTTON'S NEW HOUSE (Tidepool Cove's story; design section 6 of docs/superpowers/specs/2026-12-10-tidepool-cove-design.md): the beats and every number, as pure functions (no THREE, no clock, no saved field: the story lives for one walk).
//   0 MEET    stand still at the rim of Button's pool (or press E there): a squeeze, a squeak, his shell is too tight
//   1 SHELLS  three shells lie on whatever is dry today (the tide picks the spots); she carries each back to Button, one at a time: too big, too wobbly, just right
//   2 FIT     Button steps into the shell that fits; his old shell stays in the pool and a tiny young crab moves in
//   3 TOLD    the story is told
// Nobody talks, nothing is chased or lost, and every beat waits for ever (the nudge sees to it that none can stall). Nothing is saved, so it plays again on every walk.
import * as P from '../../world/tidepoolcoveplan.js';
import * as L from '../../world/tidepoolcovelifeplan.js';

export const BEAT = Object.freeze({ MEET: 0, SHELLS: 1, FIT: 2, TOLD: 3 });
export const SHELLS = 3; // the shells the tide leaves out each walk
export const BUTTON_POOL = P.POOLS.find((p) => p.id === 'button') ?? { x: 0, z: -12, r: 2 };
export const BUTTON_STAND = Object.freeze({ x: L.BUTTON_SPOT.x, z: L.BUTTON_SPOT.z, yaw: 0 }); // where he waits for her, at the dry rim of his pool (open at every tide)
export const PEER_R = 3.6; // metres from the middle of Button's pool: near enough to look in
export const PEER_S = 1; // seconds of standing still there
export const STILL_MPS = 0.25; // slower than this is standing still
export const REACH = 3; // metres from Button: near enough to show him a shell
export const TRY_S = 2.6; // one try-on
export const FIT_S = 3; // the last shell goes on, the old one is left, the tiny crab moves in
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself (Button squeaks on his own; he fetches a shell's verdict himself)
export const TRIES = Object.freeze(['big', 'wobbly', 'right']); // the verdicts, in the order she brings the shells
/** The shells' colours, one each (the third one she brings is the one Button wears). */
export const SHELL_TINTS = Object.freeze([0xf0d6c4, 0xcfe0ea, 0xf3c9d2]);

const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The spots a shell may lie on at this tide: the plan's list, keeping those dry with a metre to spare (`z < shore - 1`). Low water spreads them south, high water keeps them near the top. */
export const dryShellSpots = (/** @type {number} */ shore) => L.SHELL_SPOTS.filter((s) => s.z < shore - 1);

/**
 * The three spots for this walk: from the dry ones, chosen by `rand` (the walk's own seeded number, so a friend's walk may differ and a test can fix it). A tide that left fewer than three
 * (none does: the lowest high water still keeps three) would be filled up from the northernmost spots, so there are always three.
 * @param {number} shore @param {() => number} rand
 */
export function pickShellSpots(shore, rand) {
  const dry = [...dryShellSpots(shore)];
  for (let i = dry.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [dry[i], dry[j]] = [dry[j], dry[i]]; }
  const out = dry.slice(0, SHELLS);
  for (const s of [...L.SHELL_SPOTS].sort((a, b) => a.z - b.z)) if (out.length < SHELLS && !out.includes(s)) out.push(s);
  return out.map((s) => ({ x: s.x, z: s.z }));
}

/** Is she near the rim of Button's pool? */
export const atPool = (/** @type {{ x: number, z: number }} */ p) => dist(p, BUTTON_POOL) <= PEER_R;
/** One frame of peering: seconds spent standing still at the rim so far. Moving, or away from the pool, starts it again. */
export const peerStep = (/** @type {number} */ t, /** @type {boolean} */ near, /** @type {number} */ speed, /** @type {number} */ dt) => (near && speed < STILL_MPS ? t + dt : 0);

/** Which verdict the n-th shell brought gets (0 first): 'big', 'wobbly', then 'right'. */
export const verdictOf = (/** @type {number} */ n) => /** @type {'big' | 'wobbly' | 'right'} */ (TRIES[Math.min(Math.max(n, 0), TRIES.length - 1)]);

/**
 * The shell Button tries on, `t` seconds into a try: its size next to his own (1 is a fit), its tilt and its lift. 'big' swallows him, 'wobbly' rocks from side to side, 'right' sits snug and he hops once.
 * Reduced motion: no rocking and no hop (the wobbly shell sits tilted, so it still reads).
 * @param {string} kind @param {number} t @param {boolean} [reduced]
 */
export function tryPose(kind, t, reduced = false) {
  const k = Math.min(1, Math.max(0, t / TRY_S));
  if (kind === 'big') return { scale: 1.7, tilt: 0, lift: 0 };
  if (kind === 'wobbly') return { scale: 0.8, tilt: reduced ? 0.3 : Math.sin(t * 8) * 0.35 * (1 - 0.4 * k), lift: 0 };
  return { scale: 1, tilt: 0, lift: reduced ? 0 : Math.abs(Math.sin(k * Math.PI * 2)) * 0.12 };
}

/** Which beat comes next, given the facts: pure, so a test can step the whole story. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ peered: boolean, brought: boolean, fitted: boolean }} */ f) {
  if (beat === BEAT.MEET && f.peered) return BEAT.SHELLS;
  if (beat === BEAT.SHELLS && f.brought) return BEAT.FIT;
  if (beat === BEAT.FIT && f.fitted) return BEAT.TOLD;
  return beat;
}
