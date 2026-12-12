// THE CAT THAT ASKS TO BE PETTED (cat motion, look only; installed with the cat's life, catlife.js).
// The 'requestPet' sit (animator.js) holds one fixed head tip and a still foreleg: nothing says "pet me". Here, now and then,
// she looks up and to one side with her head tilted, and now and then lifts one forepaw a few centimetres off the ground as if
// about to reach, then sets it down. Both are seeded slots of the idle life (idlelife.js slotEvent), eased to nothing at each
// end, slow and small. The 'perch' sit, Hagrid (no folds) and reduced motion keep today's sit. The body, hips and tail root
// are never touched; the head turns about the middle of its own box (turn.js), and gives way to a glance at something
// (headlife.js). The slow blink is the idle life's own (idlelife.js slowBlink); this adds none. Allocates nothing.
import { turnHeadInPlace, primeHeadMid } from './turn.js';
import { slotEvent, eventValues, seedOf } from './idlelife.js';
import { SALTS } from './salts.js';
import { nodHush } from './sleepnod.js';

export const ASK = Object.freeze({
  tilt: Object.freeze({ every: 6.2, p: 0.75, dur: Object.freeze([2.4, 3.8]), roll: 0.16, yaw: 0.12, up: 0.07 }), // rad at the most
  paw: Object.freeze({ every: 7.7, p: 0.7, dur: Object.freeze([1.8, 2.6]), lift: 0.04, swing: 0.22 }), // m off the ground, rad forward
});
/** @param {number} u */
const bell = (u) => Math.sin(Math.PI * u) ** 2; // 0 -> 1 -> 0 over an event

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion */
export function askPet(cat, state, t, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (reducedMotion || !parts?.legs?.[0]?.userData.folds) return;
  primeHeadMid(cat, parts.head); // the head's middle is measured once: in the pose she walks in, never part-way down a sit (sitdown.js)
  if (state !== 'requestPet') return;
  const seed = (ud.idleSeed ??= seedOf(cat));
  const tilt = ASK.tilt, paw = ASK.paw;
  const awake = 1 - nodHush(cat, state); // dozing off before a nap (cat/sleepnod.js): no tilt, no paw
  const give = (1 - Math.min(1, ud.headLife?.w ?? 0)) * awake; // she is looking at something: her head is not hers to tilt
  let u = slotEvent(seed, SALTS.askTilt, tilt.every, tilt.p, /** @type {number[]} */ (tilt.dur), t);
  if (u >= 0 && give > 0) {
    const e = bell(u) * give, side = eventValues()[0] < 0.5 ? -1 : 1;
    turnHeadInPlace(cat, parts.head, -tilt.up * e, side * tilt.yaw * e, side * tilt.roll * e);
  }
  u = slotEvent(seed, SALTS.askPaw, paw.every, paw.p, /** @type {number[]} */ (paw.dur), t);
  if (u >= 0) {
    const e = bell(u) * awake * (1 - Math.min(1, 4 * (ud.tailWrap?.p ?? 0))), leg = // no paw is lifted from under her tail (tailwrap.js)
      parts.legs[eventValues()[1] < 0.5 ? 0 : 1];
    leg.position.y += paw.lift * e;
    leg.rotation.x -= paw.swing * e;
  }
}
