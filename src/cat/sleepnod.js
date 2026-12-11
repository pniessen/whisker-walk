// THE SLEEPY NOD (cat motion, round 5; look only; installed with the cat's life, catlife.js).
// In the last seconds of the idle sit, before she curls up, her head sinks slowly with the eyes closing, jerks back up
// once, and settles. It is a function of her seed, which sit this is and userData.napIn, the seconds until the nap
// (game/avatar.js writes it; -1 for a sit that is not about to nap: a box). Everything it lays on the sit is back at rest
// before the nap begins, so the nap's own settle (napease.js) starts from the plain sit. Reduced motion: one smaller,
// slower sink, no jerk, held into the nap (which switches in one frame there).
// Not for Hagrid, a cat that is not her own (no walkOf), or while something is going on (headlife.js busy, a job's
// look); a glance at something takes the nod's place as it eases in. It writes the head, the lids (userData.lidLift,
// animator.js lids) and the ears (userData.earShare, idlelife.js). While it plays the ask-pet tilt and paw lift are off
// (askpet.js asks nodHush). One record per cat, made once.
import { turnHeadInPlace } from './turn.js';
import { rnd, seedOf } from './idlelife.js';
import { busy } from './headlife.js';
import { SALTS } from './salts.js';

// Times are napIn, s: the sink runs from `sink` to `jerk`, the jerk to `settle`, the settle to `rest`.
export const NOD = Object.freeze({
  p: 0.8, // the share of sits that nod
  hush: 3, sink: 2.6, jerk: 1, settle: 0.8, rest: 0.5, lidsBack: 0.2,
  tip: Object.freeze([0.3, -0.08]), // rad nose down: at the bottom of the sink, at the top of the jerk
  drop: Object.freeze([0.027, -0.01]), // m on the head's own place; the tip lowers its box a little more (3.1 cm in all)
  lid: Object.freeze([0.25, 0.95, 0.4]), // open: bottom of the sink, top of the jerk, settled
  ear: Object.freeze([0.05, -0.1]), // rad on the ears' x: back as she sinks, a flick forward on the jerk
  soft: Object.freeze({ end: 0.6, tip: 0.12, drop: 0.012, lid: 0.5 }), // reduced motion
});

const smooth = (/** @type {number} */ x) => { const c = x <= 0 ? 0 : x >= 1 ? 1 : x; return c * c * (3 - 2 * c); };
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ s) => a + (b - a) * s;
const OUT = { tip: 0, drop: 0, lid: 1, ear: 0 }; // the nod at one moment (one cat is drawn at a time)

/** The nod's offsets at `napIn` seconds before the nap. @param {number} napIn @param {boolean} reducedMotion */
export function nodAt(napIn, reducedMotion) {
  OUT.tip = OUT.drop = OUT.ear = 0; OUT.lid = 1;
  if (!(napIn >= 0 && napIn < NOD.sink)) return OUT;
  if (reducedMotion) {
    const S = NOD.soft, k = smooth((NOD.sink - napIn) / (NOD.sink - S.end));
    OUT.tip = S.tip * k; OUT.drop = S.drop * k; OUT.lid = lerp(1, S.lid, k);
  } else if (napIn >= NOD.jerk) {
    const u = (NOD.sink - napIn) / (NOD.sink - NOD.jerk), k = u * u; // slow to start: she is dropping off
    OUT.tip = NOD.tip[0] * k; OUT.drop = NOD.drop[0] * k; OUT.lid = lerp(1, NOD.lid[0], k); OUT.ear = NOD.ear[0] * k;
  } else if (napIn >= NOD.settle) {
    const k = smooth((NOD.jerk - napIn) / (NOD.jerk - NOD.settle));
    OUT.tip = lerp(NOD.tip[0], NOD.tip[1], k); OUT.drop = lerp(NOD.drop[0], NOD.drop[1], k);
    OUT.lid = lerp(NOD.lid[0], NOD.lid[1], k); OUT.ear = lerp(NOD.ear[0], NOD.ear[1], k);
  } else if (napIn >= NOD.rest) {
    const k = smooth((NOD.settle - napIn) / (NOD.settle - NOD.rest));
    OUT.tip = lerp(NOD.tip[1], 0, k); OUT.drop = lerp(NOD.drop[1], 0, k);
    OUT.lid = lerp(NOD.lid[1], NOD.lid[2], k); OUT.ear = lerp(NOD.ear[1], 0, k);
  } else OUT.lid = lerp(NOD.lid[2], 1, smooth((NOD.rest - napIn) / (NOD.rest - NOD.lidsBack)));
  return OUT;
}

/** @typedef {{ sits: number, on: boolean, ears: boolean }} NodRec */

// How much of the nod this frame is hers: 0 none .. 1. Counts the sits that lead to a nap (each tosses its own coin).
/** @param {import('three').Object3D} cat @param {string} state */
function share(cat, state) {
  const ud = cat.userData, s = ud.walkOf?.();
  if (!s || ud.breed === 'hagrid' || !ud.parts?.head || !ud.parts.legs?.[0]?.userData.folds) return 0;
  const r = /** @type {NodRec} */ (ud.sleepNod ??= { sits: 0, on: false, ears: false });
  const on = state === 'requestPet' && ud.napIn >= 0;
  if (on && !r.on) r.sits++;
  r.on = on;
  if (!on || !(ud.napIn < NOD.hush)) return 0;
  if (rnd((ud.idleSeed ??= seedOf(cat)), SALTS.sleepNod, r.sits) >= NOD.p) return 0;
  if (busy(s) || ud.headAim?.w > 0 || ud.noticeAim?.w > 0) return 0;
  return 1 - Math.min(1, ud.headLife?.w ?? 0); // a glance takes over as it eases in, never in one frame
}

/** How far the ask-pet's tilt and paw lift are hushed (0..1): eased out ahead of the nod, off until the nap. @param {import('three').Object3D} cat @param {string} state */
export function nodHush(cat, state) {
  const w = share(cat, state);
  return w ? w * smooth((NOD.hush - cat.userData.napIn) / (NOD.hush - NOD.sink)) : 0;
}

/** After pose() and the ask-pet's tilt, before idle life. @param {import('three').Object3D} cat @param {string} state @param {boolean} reducedMotion */
export function sleepNod(cat, state, reducedMotion) {
  const ud = cat.userData, w = share(cat, state);
  const r = /** @type {NodRec | undefined} */ (ud.sleepNod);
  if (!r) return;
  const n = w ? nodAt(ud.napIn, reducedMotion) : null;
  const ear = n ? n.ear * w : 0;
  if (ear || r.ears) { (ud.earShare ??= { x: 0, y: 0 }).x = ear; r.ears = !!ear; }
  if (!n) return;
  if (n.tip || n.drop) {
    turnHeadInPlace(cat, ud.parts.head, -n.tip * w, 0, 0); // + rx lifts the nose
    ud.parts.head.position.y -= n.drop * w;
  }
  if (n.lid < 1) ud.lidLift = (n.lid - 1) * w;
}
