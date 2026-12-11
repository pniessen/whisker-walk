// THE LOAF'S PAW-TUCK (cat motion, look only; installed with the cat's life, catlife.js).
// A few seconds after she has lain down (after the kneading, knead.js) the two fore paws slide back under her chest, and her
// chin and nose settle after them. She stays so until she wakes; then the paws come out first and the nap's ease (napease.js)
// gets her up as ever. The paws are not slid as they are: the forearm is mixed from the loaf's fold into FOLDS.loafTuck, the
// elbow going back, so the leg never passes through the chest or the ground. Once a nap, and not every nap.
//
// loafTuck(s, seed, nth) is a pure function of the seconds since the loaf settled, the cat's seed and which nap this is.
// tuckLook measures those seconds itself (a frame gap counts at most KNEAD.gap) and runs after pose() and napEase (catlife.js
// bodyLook): it writes only the two fore legs' limb and paw (and what is worn on the paw) and the head's place. The next
// frame's pose writes the loaf again (the fold is left 'ease'), so nothing piles up. With nothing tucked it writes nothing.
// Cats with folds only (not Hagrid). Reduced motion: no slide, the paws are in after one short blend.
import * as THREE from 'three';
import { KNEAD } from './knead.js';
import { seedOf } from './idlelife.js';

export const TUCK = Object.freeze({
  wait: [4, 9], slide: 1.6, lag: 0.3, // s: settled before the paws move (each nap its own), their slide, the head behind them
  out: 0.2, soft: 0.18, // s: the paws coming out on waking; reduced motion's one blend in
  share: 0.8, // of naps that tuck
  headDown: 0.012, headBack: 0.012, // m
});

const clamp01 = (/** @type {number} */ x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const smooth = (/** @type {number} */ x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
/** 0..1 from (seed, nth nap, k). @param {number} seed @param {number} nth @param {number} k */
function unit(seed, nth, k) {
  let h = Math.imul((seed ^ Math.imul(nth, 0x9e3779b1) ^ k) | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** How long she lies before the tuck, s; Infinity if this nap has none. @param {number} seed @param {number} nth */
export function tuckWait(seed, nth) {
  if (unit(seed, nth, 0x2c1b) >= TUCK.share) return Infinity;
  return TUCK.wait[0] + (TUCK.wait[1] - TUCK.wait[0]) * unit(seed, nth, 0x6a09);
}

const SHARE = { u: 0, h: 0 };
/** The tuck at `s` seconds into the settled loaf: the paws' share u and the head's h, 0..1. (One shared record.)
 * @param {number} s @param {number} seed @param {number} nth */
export function loafTuck(s, seed, nth, reducedMotion = false) {
  const x = s - tuckWait(seed, nth);
  SHARE.u = !(x > 0) ? 0 : reducedMotion ? clamp01(x / TUCK.soft) : smooth(x / TUCK.slide);
  SHARE.h = reducedMotion ? SHARE.u : smooth((x - TUCK.lag) / TUCK.slide);
  return SHARE;
}

/** One fore leg `u` of the way from the loaf (as the pose has just left it) into the tuck. @param {import('three').Object3D} leg @param {number} u */
function tuckLeg(leg, u) {
  const ud = leg.userData, to = ud.folds.loafTuck, from = ud.folds.loaf;
  const geo = /** @type {import('three').Mesh} */ (leg.children[0]).geometry;
  const P = geo.attributes.position, N = geo.attributes.normal;
  for (let k = 0; k < P.array.length; k++) P.array[k] += (to.pos[k] - P.array[k]) * u;
  for (let k = 0; k < N.array.length; k += 3) {
    const x = N.array[k] + (to.nor[k] - N.array[k]) * u, y = N.array[k + 1] + (to.nor[k + 1] - N.array[k + 1]) * u, z = N.array[k + 2] + (to.nor[k + 2] - N.array[k + 2]) * u, L = Math.hypot(x, y, z) || 1;
    N.array[k] = x / L; N.array[k + 1] = y / L; N.array[k + 2] = z / L;
  }
  P.needsUpdate = N.needsUpdate = true;
  /** @type {THREE.Box3} */ (geo.boundingBox).union(to.box);
  // the paw, and whatever is worn on it, goes with the end of the forearm (both folds tip and lay it alike)
  for (let j = 1; j < leg.children.length; j++) {
    const at = leg.children[j].position;
    at.y += (to.paw.y - from.paw.y) * u; at.z += (to.paw.z - from.paw.z) * u;
  }
  ud.fold = 'ease'; // not the whole loaf any more: the next pose writes it again
}

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion */
export function tuckLook(cat, state, t, reducedMotion) {
  const ud = cat.userData, parts = ud.parts, nap = state === 'nap';
  if ((!nap && !ud.loafTuck) || !parts?.legs[0].userData.folds || ud.breed === 'hagrid') return;
  const rec = ud.loafTuck ??= { nth: 0, napping: false, s: NaN, last: NaN, u: 0, h: 0 };
  const gap = t - rec.last, dt = gap > 0 ? Math.min(gap, KNEAD.gap) : 0;
  rec.last = t;
  if (nap && !rec.napping) { rec.nth++; rec.s = NaN; }
  rec.napping = nap;
  const settled = nap && !(ud.napRec?.p < 1); // no record: nothing eases her in, so the loaf is whole
  rec.s = !settled ? NaN : rec.s >= 0 ? rec.s + dt : 0;
  const k = settled ? loafTuck(rec.s, ud.idleSeed ??= seedOf(cat), rec.nth, reducedMotion) : null;
  if (k && k.u > 0) { rec.u = k.u; rec.h = k.h; }
  // Waking: the paws come out while the front end still lies in the loaf (napease.js lifts it last, under p 0.5).
  // Any other way out of the pose (reduced motion, no ease) is one frame, and so is this.
  else if (nap || (!reducedMotion && ud.napRec?.p >= 0.5)) { rec.u = Math.max(0, rec.u - dt / TUCK.out); rec.h = Math.max(0, rec.h - dt / TUCK.out); }
  else rec.u = rec.h = 0;
  if (rec.u > 0) { tuckLeg(parts.legs[0], rec.u); tuckLeg(parts.legs[1], rec.u); }
  parts.head.position.y -= TUCK.headDown * rec.h;
  parts.head.position.z += TUCK.headBack * rec.h;
}
