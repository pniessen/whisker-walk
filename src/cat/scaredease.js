// THE STARTLED CAT FLINCHES, CROUCHES AND TREMBLES (cat motion, look only; installed with the cat's life, catlife.js).
// animator.js draws the 'scared' state as one static crouch (body 6 cm down, tail down-back, tail tucked, ears pinned).
// Her own cat is told how long she has been scared (cat.userData.scaredT, seconds, 0 on the first frame) and how long
// the freeze has left (scaredLeft; game/avatar.js). This blends the crouch from standing: a 0.15 s flinch in (the body
// dips a little below the crouch, the shoulders hunch, the head ducks and draws back, the ears flatten past the pin and
// settle), the held crouch with a small fast shiver in the legs and a ripple down the tucked tail that dies away, a slow
// wary look to one side (toward cat.userData.scaredSide, -1..1, when the pose was given one) and a gentle ease out in the
// last 0.3 s of the freeze (the ears come up first, then the body). At full share it is exactly today's crouch. The body's x
// and z, and the head's place by more than 1.5 cm, are never moved. A cat with no scaredT (a remote, a test), Hagrid (no
// folds) and reduced motion keep today's still crouch. Deterministic: a pure function of (idleSeed, age, time left).
// Runs right after the pose is written. Allocates nothing.
import * as THREE from 'three';

export const SCARED_EASE = Object.freeze({ flinch: 0.15, out: 0.3, earsOut: 0.1, dip: 0.02, hunch: 0.05, duck: 0.012, hz: 16, leg: 0.015, bodyShiver: 0.002, tail: 0.05, decay: 0.9, look: 0.12 });
const smooth = (/** @type {number} */ x) => { const c = x <= 0 ? 0 : x >= 1 ? 1 : x; return c * c * (3 - 2 * c); };
// Today's crouch, as the animator writes it, and standing (what the crouch is blended from).
const CROUCH = Object.freeze({ drop: 0.06, tailX: -1.35, pivotY: 0.35, ear: 0.6, standEar: 0.22 });

/** @param {THREE.Object3D} cat @param {string} state @param {number} _bt @param {boolean} reducedMotion */
export function scaredEase(cat, state, _bt, reducedMotion) {
  const age = cat.userData.scaredT;
  const { body, head, tail, legs, earL, earR, tailPivots } = cat.userData.parts;
  if (state !== 'scared' || age === undefined || reducedMotion || !legs[0].userData.folds) return;
  const { flinch, out, earsOut, dip, hunch, duck, hz, leg, bodyShiver, tail: ripple, decay, look } = SCARED_EASE;
  const left = cat.userData.scaredLeft ?? Infinity, base = cat.userData.base;
  const inn = smooth(age / flinch), e = inn * smooth(left / out), ears = inn * smooth((left - earsOut) / (out - earsOut));
  // standing -> crouch: the pose already wrote the crouch, so take the rest of it away by (1 - share)
  body.position.y += CROUCH.drop * (1 - e);
  tail.rotation.x -= (CROUCH.tailX - base.tailRotX) * (1 - e);
  for (const p of tailPivots) p.rotation.y -= CROUCH.pivotY * (1 - e);
  earL.rotation.z -= (CROUCH.ear - CROUCH.standEar) * (1 - ears);
  earR.rotation.z += (CROUCH.ear - CROUCH.standEar) * (1 - ears);
  // the flinch: a bump that is nothing at 0 and at the end of 0.15 s
  const bump = age < flinch ? Math.sin(Math.PI * age / flinch) * smooth(left / out) : 0;
  body.position.y -= dip * bump;
  body.rotation.x += hunch * bump;
  head.position.y -= duck * bump;
  head.position.z -= duck * bump;
  head.rotation.x += 0.15 * bump;
  earL.rotation.z += 0.12 * bump * ears;
  earR.rotation.z -= 0.12 * bump * ears;
  // the look: toward the sound's side if there is one, else slowly to one side and back
  const side = cat.userData.scaredSide;
  const dir = side !== undefined ? side : (cat.userData.idleSeed ?? 0) % 2 ? 1 : -1;
  head.rotation.y += look * dir * (side !== undefined ? e * 0.75 : Math.sin(Math.PI * Math.min(1, Math.max(0, (age - 0.3) / 1))) * e);
  // the shiver of the hold: nothing at the flinch, damped through the freeze, nothing at the end
  const env = smooth((age - flinch) / 0.1) * smooth(left / out) * Math.exp(-decay * Math.max(0, age - flinch));
  if (env <= 0) return;
  const w = 2 * Math.PI * hz * age;
  for (let i = 0; i < legs.length; i++) legs[i].rotation.x += leg * env * Math.sin(w + i * 1.7);
  body.position.y += bodyShiver * env * Math.sin(w * 1.3);
  for (let i = 0; i < tailPivots.length; i++) tailPivots[i].rotation.y += ripple * env * Math.sin(w - i * 0.8);
}
