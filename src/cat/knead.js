// MAKING BISCUITS (cat motion, look only; installed with the cat's life, catlife.js).
// A cat that has just lain down for a nap kneads first: for KNEAD.cycle seconds a press (3 or 4 cycles, her own, from the
// idle life's seed) the left and right fore paws take turns, half a cycle apart. In the loaf the paws are tucked under
// the chest, so a press is not a leg swing: seen from the side the paw slides a little forward along the ground and dips,
// the toes spread (the paw widens), and the shoulder on that side rocks down with it. The head nods once over the whole
// spell and the lids, shut in the nap, come half up and sink again. Every share is zero at 0 s and after the last cycle,
// so the loaf is exactly today's pose at both ends.
//
// knead(s, seed) is a pure function of the seconds since the nap began. kneadLook measures those seconds itself (the
// nap's first frame; a frame gap counts at most KNEAD.gap) and writes absolute paw places from the loaf fold, so nothing
// piles up from frame to frame. It runs after pose() (cat/catlife.js bodyLook) and never touches the group's place, turn
// or scale, nor the body's size and place: only the shoulders' roll, the head's tilt, the paws and the lids.
// Cats with folds only (not Hagrid). Reduced motion: none (today's pose). A record per cat (userData.knead).
import * as THREE from 'three';
import { placePaw } from './limbs.js';
import { seedOf } from './idlelife.js';

export const KNEAD = Object.freeze({
  cycle: 0.9, wobble: 0.06, // s a press, and each cat's share of change to it
  cycles: [3, 4], ease: 0.45, // how many cycles; s to ease the spell in and out
  slide: 0.022, dip: 0.012, tilt: 0.25, splay: 0.14, // paw: forward (m), down (m), toe-down (rad), toes spread (share of its width)
  rock: 0.035, nod: 0.07, lid: 0.4, // rad of shoulder roll, rad of head nod, how far the lids come up (0..1)
  gap: 0.1, // s: a longer frame gap counts as this much
});

const clamp01 = (/** @type {number} */ x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
const smooth = (/** @type {number} */ x) => x * x * (3 - 2 * x);
const unit = (/** @type {number} */ seed, /** @type {number} */ k) => (Math.imul(seed ^ k, 0x2545f491) >>> 0) / 4294967296;

/** How long the spell lasts for this seed, s. @param {number} seed */
export const kneadLength = (seed) => (KNEAD.cycles[0] + Math.floor(unit(seed, 0x51ed) * (KNEAD.cycles[1] - KNEAD.cycles[0] + 1))) * KNEAD.cycle * (1 + KNEAD.wobble * (unit(seed, 0x7a3b) - 0.5));

const OUT = { left: 0, right: 0, rock: 0, nod: 0, lid: 0 };
/** The kneading at `s` seconds into a nap: each paw's press 0..1, the shoulder roll, the head nod, the lids' rise. (One shared record.)
 * @param {number} s @param {number} seed */
export function knead(s, seed) {
  const T = kneadLength(seed), o = OUT;
  o.left = o.right = o.rock = o.nod = o.lid = 0;
  if (!(s > 0) || s >= T) return o;
  const env = smooth(clamp01(s / KNEAD.ease)) * smooth(clamp01((T - s) / KNEAD.ease));
  const u = s / (T / Math.round(T / KNEAD.cycle)), first = unit(seed, 0x1f2d) < 0.5 ? 0 : 0.5; // the paw that starts: her own
  o.left = env * Math.sin(Math.PI * (u + first)) ** 2;
  o.right = env * Math.sin(Math.PI * (u + first + 0.5)) ** 2;
  o.rock = KNEAD.rock * (o.left - o.right); // down on the pressing side
  o.nod = KNEAD.nod * Math.sin(Math.PI * s / T) ** 2; // once, over the whole spell
  o.lid = KNEAD.lid * smooth(clamp01(s / 0.3)) * (1 - smooth(clamp01((s - 0.3 * T) / (0.7 * T)))) * env ** 0.25;
  return o;
}

const _move = new THREE.Vector3();
/** One fore paw at press `k` (0 = the loaf's own place). @param {import('three').Object3D} leg @param {number} k */
function pressPaw(leg, k) {
  const ud = leg.userData, loaf = ud.folds.loaf ?? ud.folds.stand, stand = ud.folds.stand;
  _move.subVectors(loaf.paw, stand.paw);
  _move.y -= KNEAD.dip * k; _move.z += KNEAD.slide * k;
  placePaw(leg, _move, loaf.pawRotX + KNEAD.tilt * k, !!loaf.lie);
  const paw = leg.children[ud.rest.paw], built = ud.rest.pawScale;
  paw.scale.set(built.x * (1 + KNEAD.splay * k), built.y, built.z);
}

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion */
export function kneadLook(cat, state, t, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  const rec = ud.knead ??= { s: 0, last: NaN, on: false };
  const folds = parts?.legs[0].userData.folds && ud.breed !== 'hagrid';
  if (state !== 'nap' || reducedMotion || !folds) {
    rec.last = NaN;
    if (rec.on) { // put away what it drew: another pose writes its own fold, but not the toes' width
      rec.on = false;
      if (state === 'nap' && folds) { pressPaw(parts.legs[0], 0); pressPaw(parts.legs[1], 0); } // still the loaf (reduced motion came on)
      else for (let i = 0; i < 2; i++) parts.legs[i].children[parts.legs[i].userData.rest.paw].scale.copy(parts.legs[i].userData.rest.pawScale);
    }
    return;
  }
  const dt = t - rec.last; // NaN on the nap's first frame, negative if the clock went back: both start again
  rec.s = dt >= 0 ? rec.s + Math.min(dt, KNEAD.gap) : 0;
  rec.last = t;
  const k = knead(rec.s, ud.idleSeed ??= seedOf(cat));
  if (k.left <= 0 && k.right <= 0 && !rec.on) return;
  const { legs, body, head } = parts;
  pressPaw(legs[0], k.left); pressPaw(legs[1], k.right);
  body.rotation.z += k.rock;
  head.rotation.x += k.nod;
  setLids(parts, k.lid);
  rec.on = k.left > 0 || k.right > 0 || k.lid > 0;
}

// The lids come up to `open` (0..1): the eye and its pupil are scaled the way animator.js lids() scales them, never smaller.
/** @param {{ head: import('three').Object3D }} parts @param {number} open */
function setLids(parts, open) {
  const set = parts.head.userData.eyes;
  if (!set || open <= 0) return; // shut: lids() has just written them shut
  for (const e of set.eyes) { const b = e.userData.lidScale; if (b) e.scale.y = Math.max(e.scale.y, b.y * open); }
  for (const p of set.pupils) { const b = p.userData.lidScale; if (b) p.scale.y = Math.max(p.scale.y, b.y * open); }
}
