// THE SITTING CAT WRAPS HER TAIL ROUND HER FRONT PAWS (cat motion, round 4; look only). The sit's tail lies beside the
// left haunch (torso.js SIT_TAIL). Now and then, after she has sat a couple of seconds, it runs forward along her left flank and
// lies across her front paws, the tip over the toes, and later goes back the way it came, tip first.
//
// WHEN. A slot of `every` s holds an armed window with chance p (idlelife.js slotEvent: seeded, no clock, no Math.random). She
// wraps at the first moment inside it that she may, once per window at the most, and has unwrapped when it closes. Her own cat
// only (userData.walkOf), cats with folds only (not Hagrid), the floor sit only: not 'perch', not on a seat, a ride or a mount.
// It never starts within `lead` s of a paw lift (cat/askpet.js, which lifts no paw while the tail lies over them), and gives
// way (over `quit` s) to the scratch, to anything she is busy with and to a step. It does not start while her tail tip swings
// at something she watches (cat/watchtip.js), and no swing starts while it is wrapped. When she stands or the pose changes this
// writes nothing from that frame on: the tail's mood and the sit-down move carry it on from where it was drawn.
//
// Only the tail's links turn and lengthen (taillay.js); the root stays where the sit has it. Reduced motion: a slower, smaller
// settle that lies quite still. Allocates nothing per frame (one record per cat, userData.tailWrap).
import { stretchTail } from './taillay.js';
import { sitTail, TAIL_HOOK_SIDE } from './posestates.js';
import { lyingTail } from './torso.js';
import { slotEvent, slotIndex, seedOf, rnd, IDLE } from './idlelife.js';
import { drawnTail } from './taillife.js';
import { busy } from './headlife.js';
import { ASK } from './askpet.js';
import { SCRATCH } from './sitscratch.js';
import { SALTS } from './salts.js';

export const WRAP = Object.freeze({
  every: 75, p: 0.7, window: Object.freeze([25, 40]), // s
  wait: Object.freeze([2, 2.6]), // s of sitting first (a cat sits 6 s before she naps: avatar.js sitAt, napAt)
  in: 2.2, out: 1.6, quit: 0.4, // s
  soft: Object.freeze({ in: 3.2, out: 2.4, most: 0.85 }), // reduced motion: slower, and not the whole way
  lead: 2, // s clear of a paw lift before it starts
  keep: 0.3, // of the sit's flick and swish, left while wrapped
  delay: 0.1, span: 0.6, // each link's own share of the move: from delay x its number, span long (root first; back, tip first)
});

// The wrapped curve: each link's bend down (pivotX) and turn to the hook side (pivotY), how long the links are, and `lift`,
// the extra rise of each link half way (so the tail goes over the hind foot and the paws, not through them). Fitted by a
// search over all of them, on tabby, Digit and d2: at every step of the way no deeper in her than today's sit tail, nothing
// in the ground, and at the end the tip over her right front toes.
export const SIT_WRAP = Object.freeze({
  pivotX: Object.freeze([-0.265, 0.799, 0.544, 0.317, 0.592]),
  pivotY: Object.freeze([1.167, 1.372, 0.46, 0.403, 0.214]),
  stretch: 1.81,
  lift: Object.freeze([0, 0, 0.258, 1.055, -0.873]),
});
// The same for a plumed tail (up to 5 cm fatter, and rooted a little higher: SIT_TAIL_PLUME), on the persian and the Maine Coon.
export const SIT_WRAP_PLUME = Object.freeze({
  pivotX: Object.freeze([-0.415, 0.077, 0.172, 0.185, 0.013]),
  pivotY: Object.freeze([1.095, 1.372, 0.539, 1.031, 0.245]),
  stretch: 1.95,
  lift: Object.freeze([0, 0, 0.127, 0.288, -0.255]),
});
const WINDOW = /** @type {number[]} */ (WRAP.window), SCRATCH_DUR = [SCRATCH.dur, SCRATCH.dur];
/** @param {number} x */
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** @typedef {{ t: number, sat: number, p: number, on: boolean, fast: boolean, slot: number, curve: { pivotX: readonly number[], pivotY: readonly number[], stretch: number, lift: readonly number[] } }} WrapRecord */

/** @param {number} seed @param {number} t is the window open at t */
export const armed = (seed, t) => slotEvent(seed, SALTS.tailWrap, WRAP.every, WRAP.p, WINDOW, t) >= 0;

/** A paw lifted now, or in the last `lead` s. @param {number} seed @param {number} t */
function lifting(seed, t) {
  const A = ASK.paw;
  for (let back = 0; back <= WRAP.lead; back++) if (slotEvent(seed, SALTS.askPaw, A.every, A.p, /** @type {number[]} */ (A.dur), t - back) >= 0) return true;
  return false;
}
/** The scratch, on now or about to start. @param {number} seed @param {number} t */
const scratching = (seed, t) => slotEvent(seed, SALTS.scratch, SCRATCH.every, SCRATCH.p, SCRATCH_DUR, t) >= 0 || slotEvent(seed, SALTS.scratch, SCRATCH.every, SCRATCH.p, SCRATCH_DUR, t + WRAP.quit) >= 0;

// The tail part-way (p 0..1) from what is drawn to the wrapped curve.
/** @param {import('three').Object3D} cat @param {WrapRecord} r @param {boolean} reducedMotion */
function lay(cat, r, reducedMotion) {
  const { tail, tailPivots } = cat.userData.parts;
  const sit = sitTail(cat), c = r.curve, p = r.p, still = reducedMotion ? Math.min(1, p * 5) : 0;
  for (let i = 0; i < tailPivots.length; i++) {
    const q = tailPivots[i].rotation, w = smooth((p - WRAP.delay * i) / WRAP.span);
    let x = q.x, y = q.y, z = q.z;
    const sx = sit.pivotX[i], sy = TAIL_HOOK_SIDE * sit.pivotY[i];
    x += (sx - x) * still; y += (sy - y) * still; z -= z * still; // reduced motion: no flick, no swish
    const keep = reducedMotion ? 1 : WRAP.keep; // of what moves on top of the sit's own curve
    const dx = x - sx, dy = y - sy;
    x += w * (c.pivotX[i] - sx - (1 - keep) * dx) - c.lift[i] * Math.sin(Math.PI * w);
    y += w * (TAIL_HOOK_SIDE * c.pivotY[i] - sy - (1 - keep) * dy);
    z -= w * (1 - keep) * z;
    q.set(x, y, z);
  }
  stretchTail(tail, tailPivots, 1 + (c.stretch - 1) * smooth(p));
}

/** The wrap, after the tail's mood and before the sit-down move. @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function tailWrap(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  const s = /** @type {import('./headlife.js').Walk | undefined} */ (ud.walkOf?.()); // only her own cat is marked
  if (!s || ud.breed === 'hagrid' || !parts?.legs?.[0]?.userData.folds || !(parts.tailPivots?.length >= 5)) return;
  const r = /** @type {WrapRecord} */ (ud.tailWrap ??= { t, sat: 0, p: 0, on: false, fast: false, slot: NaN, curve: lyingTail(SIT_WRAP, SIT_WRAP_PLUME, ud.base?.tailPlume ?? 0) });
  const dt = t - r.t;
  r.t = t;
  if (state !== 'requestPet' || s.perched || !(dt >= 0 && dt <= 0.25)) { r.sat = 0; r.p = 0; r.on = false; return; }
  const seed = (ud.idleSeed ??= seedOf(cat));
  r.sat += dt;
  const blocked = moveSpeed > IDLE.still || busy(s) || scratching(seed, t);
  const T = reducedMotion ? WRAP.soft : WRAP;
  if (r.on) {
    if (blocked) { r.on = false; r.fast = true; }
    else if (!armed(seed, t + T.out)) r.on = false;
  } else if (!blocked && r.p === 0 && !(ud.tailLife?.watch > 0) && r.sat >= WRAP.wait[0] + (WRAP.wait[1] - WRAP.wait[0]) * rnd(seed, SALTS.tailWrap, 7)) {
    const slot = slotIndex(seed, SALTS.tailWrap, WRAP.every, t), end = t + WRAP.soft.in + WRAP.soft.out;
    if (slot !== r.slot && armed(seed, t) && armed(seed, end) && slotIndex(seed, SALTS.tailWrap, WRAP.every, end) === slot && !lifting(seed, t)) { r.on = true; r.fast = false; r.slot = slot; }
  }
  const most = reducedMotion ? WRAP.soft.most : 1;
  r.p = r.on ? Math.min(most, r.p + dt / T.in) : Math.max(0, r.p - dt / (r.fast ? WRAP.quit : T.out));
  if (!(r.p > 0)) return;
  lay(cat, r, reducedMotion);
  drawnTail(cat); // so a change of pose is carried on from here (taillife.js)
}
