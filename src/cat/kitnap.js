// SLEEPY TOPPLE (cat motion, round 7, kitten motion part 3; look only; installed with the cat's life, catlife.js).
// A kitten sitting still for 20+ seconds with nothing to look at nods, sways, then slowly tips onto her side and
// falls asleep in one smooth move (the nap pose, eyes closed). No waking and resettling. Form (b): no pitch wrapper
// — the body and head part-way into the nap pose, the legs tuck, and the tip is done with part-wise rotations about
// the torso centre, the group staying level.
//
// Triggered only: flagged kitten `userData.kitten`, in `requestPet` state, after 20 s sitting still, no glance or
// job in progress, no hat/cape/backpack (they hide for the move). Never in reduced motion or for Hagrid. Pure
// function of (seed, t). One record per cat (userData.kitNap). The nap's own wake-up (napEase) starts from the
// nap pose this reaches.

import { slotEvent, rnd } from './idlelife.js';
import { SALTS } from './salts.js';
import { busy } from './headlife.js';

const smooth = (/** @type {number} */ x) => x * x * (3 - 2 * x);
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ s) => a + (b - a) * s;

export const TOPPLE = Object.freeze({
  holdMin: 20, // s: sitting still at least this long before the topple can start
  p: 0.5, // event probability per 3-minute slot
  dur: 3.8, // s: total duration from first nod to settled
  droop: 1.6, earSink: 2.2, tipStart: 2.2, tipEnd: 3.0, settle: 3.8,
  headNod: [-0.3, -0.15], // rad: nose down at droop min/max
  earX: [-0.15, -0.05], // rad: ears back
  nod: 0.015, // m: head drops
  sway: 0.08, // rad: body sway pitch
  swayAt: [2.2, 3.0], // s window for body sway
  tipRoll: 1.22, // rad: 70 degrees, the side-tip angle
  rollDir: 1, // 1 or -1: roll toward the cat's left or right (from the event seed's random pick)
});

/** @typedef {{ on: boolean, t0: number, el: number, roll: number }} KitNapRec */

/** @param {import('three').Object3D} cat @param {string} state */
function share(cat, state) {
  const ud = cat.userData;
  if (!ud.kitten || state !== 'requestPet' || ud.breed === 'hagrid' || !ud.parts?.head || !ud.parts.legs?.[0]?.userData.folds) return 0;
  const s = ud.walkOf?.();
  if (!s || busy(s) || ud.headAim?.w > 0 || ud.noticeAim?.w > 0 || ud.headLife?.w > 0 || ud.jobHeld) return 0;
  return 1;
}

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion */
export function kitnap(cat, state, t, reducedMotion) {
  const ud = cat.userData;
  if (reducedMotion) return;
  const w = share(cat, state);
  if (!w) { if (ud.kitNap?.on) { ud.kitNap.on = false; } return; }

  const r = /** @type {KitNapRec} */ (ud.kitNap ??= { on: false, t0: 0, seat: false, el: 0, roll: 0, sitBlend: 0 });
  if (!r.on) {
    // Check if still seated for long enough
    if (ud.napIn === undefined || ud.napIn < 0 || ud.napIn > TOPPLE.holdMin) return;
    if (ud.napIn > TOPPLE.holdMin - 0.5) {
      // In the window where the topple can start: check the seeded event
      const seed = ud.idleSeed ??= seedOf(cat);
      const ev = slotEvent(seed, SALTS.kitNap, 180, TOPPLE.p, [TOPPLE.dur, TOPPLE.dur], t);
      if (ev < 0) return;
      if (ev === 0) {
        // Event starts now
        r.on = true;
        r.t0 = t;
        r.el = 0;
        r.roll = rnd(seed, SALTS.kitNap, Math.floor(t / 180) * 2 + 1) < 0.5 ? -1 : 1;
      }
    }
    return;
  }

  const { body, head, legs, tail, tailPivots, underside } = ud.parts;
  r.el = t - r.t0;
  if (r.el >= TOPPLE.dur) { r.on = false; return; }

  // Head and ears: droop and sink
  if (r.el < TOPPLE.droop) {
    const k = smooth((TOPPLE.droop - r.el) / TOPPLE.droop);
    head.rotation.x = lerp(TOPPLE.headNod[0], TOPPLE.headNod[1], k);
    head.position.y -= TOPPLE.nod * k;
    if (head.userData.earL && head.userData.earR) {
      head.userData.earL.rotation.x = TOPPLE.earX[0] * k;
      head.userData.earR.rotation.x = TOPPLE.earX[0] * k;
    }
  } else if (r.el < TOPPLE.earSink) {
    const k = smooth((TOPPLE.earSink - r.el) / (TOPPLE.earSink - TOPPLE.droop));
    head.rotation.x = TOPPLE.headNod[1];
    head.position.y -= TOPPLE.nod;
    if (head.userData.earL && head.userData.earR) {
      head.userData.earL.rotation.x = TOPPLE.earX[0] + (TOPPLE.earX[1] - TOPPLE.earX[0]) * k;
      head.userData.earR.rotation.x = TOPPLE.earX[0] + (TOPPLE.earX[1] - TOPPLE.earX[0]) * k;
    }
  }

  // Body sway as it tips
  if (r.el >= TOPPLE.swayAt[0] && r.el < TOPPLE.swayAt[1]) {
    const k = smooth((r.el - TOPPLE.swayAt[0]) / (TOPPLE.swayAt[1] - TOPPLE.swayAt[0]));
    body.rotation.x += TOPPLE.sway * k * r.roll;
  }

  // The side tip: form (b) rotates the parts' own z-axis (not a whole-body roll)
  if (r.el >= TOPPLE.tipStart && r.el < TOPPLE.tipEnd) {
    const k = smooth((r.el - TOPPLE.tipStart) / (TOPPLE.tipEnd - TOPPLE.tipStart));
    const roll = TOPPLE.tipRoll * k * r.roll;
    body.rotation.z = roll;
    head.rotation.z += roll;
    for (const leg of legs) leg.rotation.z = roll;
    tail.rotation.z = roll;
  }
}

/** @param {import('three').Object3D} cat */
function seedOf(cat) {
  const ud = cat.userData;
  let h = cat.id ^ (ud.blinkSeed ?? 0);
  for (const ch of String(ud.breed ?? '')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h | 0;
}
