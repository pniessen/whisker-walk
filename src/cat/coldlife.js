// THE COLD PAW (cat motion, look only; installed with the cat's life, catlife.js;
// docs/superpowers/specs/2026-12-10-cat-motion-snow-paws-design.md). In Snowville's cold, when she has stood still a few
// seconds, she now and then lifts one fore paw off the snow, holds it and sets it down. The signal is
// userData.coldShare (0 warm .. 1 cold), published by world/snowvillelight.js beside the cheeks' tint; no other place sets
// it, so everywhere else she is exactly as before. Only that one leg is written (its swing, and a little out from the
// chest), on top of the pose, which rewrites both every frame. Reduced motion lifts 0.6 as far.
//
// A lift starts only at the start of its seeded slot, with her cold and still and nothing else holding her legs (a glance,
// the sneeze and its paw wipe); once started it finishes even if she warms up, and a step, a sit or anything busy drops it.
// Her one record: userData.coldPaw = { t: last frame, since: still from, at: the running lift's start }. Allocates nothing.
import { busy } from './headlife.js';
import { IDLE, slotEvent, eventValues, seedOf, sneezing } from './idlelife.js';
import { SALTS } from './salts.js';

export const COLD_PAW = Object.freeze({
  from: 0.25, // the cold share at which a lift may start (where the cheeks start to go pink, snowvillewarmth.js tintFrom)
  still: 3, // s she has stood still first
  every: 48, win: 40, p: 0.85, // a window of `win` s in each slot of `every` s, the lift its first `dur` s: two are never nearer than `win`
  dur: 1.8, ease: 0.35, // s: the whole lift, and its way up (and down)
  swing: 0.75, out: 0.3, // rad: the leg folds back and a little out from the chest; the paw clears the snow by 3 to 9 cm
  reduced: 0.6, // the share of the lift under reduced motion
});
const WIN = [COLD_PAW.win, COLD_PAW.win];

/** @param {number} x */
const smooth = (x) => x * x * (3 - 2 * x);
/** How far up the paw is, 0..1, `q` seconds into a lift. @param {number} q */
export const pawUp = (q) => (q > 0 && q < COLD_PAW.dur ? smooth(Math.min(1, q / COLD_PAW.ease, (COLD_PAW.dur - q) / COLD_PAW.ease)) : 0);

/**
 * The cat's lift at t: seconds into it, or -1. A pure function of (seed, t, coldShare); the paw is eventValues()[0]'s side.
 * @param {number} seed @param {number} t @param {number} coldShare
 */
export function coldPawAt(seed, t, coldShare) {
  if (!(coldShare >= COLD_PAW.from)) return -1;
  const q = slotEvent(seed, SALTS.coldPaw, COLD_PAW.every, COLD_PAW.p, WIN, t) * COLD_PAW.win;
  return q >= 0 && q < COLD_PAW.dur ? q : -1;
}

// May a lift that starts now run its length without meeting the sneeze or the paw wipe after it?
/** @param {number} seed @param {number} t */
const noSneeze = (seed, t) => !(sneezing(seed, t) || sneezing(seed, t + COLD_PAW.dur / 2) || sneezing(seed, t + COLD_PAW.dur));

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function coldLife(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, cold = /** @type {number | undefined} */ (ud.coldShare);
  if (cold === undefined) return; // not in the cold's place
  const parts = ud.parts, s = ud.walkOf?.(); // only her own cat is marked
  if (!s || ud.breed === 'hagrid' || !parts?.legs?.[0]?.userData.folds) return;
  const r = (ud.coldPaw ??= { t, since: t, at: NaN });
  const gap = !(t - r.t >= 0 && t - r.t <= 0.25);
  r.t = t;
  if (gap || state !== 'follow' || !(moveSpeed <= IDLE.still) || ud.rideDo || busy(s)) { r.since = t; r.at = NaN; return; }
  const seed = (ud.idleSeed ??= seedOf(cat));
  let q = t - r.at;
  if (!(q >= 0 && q < COLD_PAW.dur)) {
    q = coldPawAt(seed, t, cold);
    // only from its very start (never part-way up), still long enough then, and her head not on anything
    if (!(q >= 0 && q < 0.1) || t - q - r.since < COLD_PAW.still || ud.headLife?.w > 0.01 || !noSneeze(seed, t)) return;
    r.at = t - q;
  }
  slotEvent(seed, SALTS.coldPaw, COLD_PAW.every, COLD_PAW.p, WIN, r.at); // this lift's own values (which paw)
  const side = eventValues()[0] < 0.5 ? 0 : 1, leg = parts.legs[side];
  const up = pawUp(q) * (reducedMotion ? COLD_PAW.reduced : 1);
  leg.rotation.x -= COLD_PAW.swing * up;
  leg.rotation.z += (side ? 1 : -1) * COLD_PAW.out * up;
}
