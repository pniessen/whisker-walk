// THE PAW WIPE AFTER A SNEEZE (cat motion round 10, look only; called from idlelife.js's sneeze, past the sneeze's own
// second). Her feet stay where they are; she dips her head, lifts one fore paw to her nose, wipes across it twice and sets it
// down, 1.5 s. The leg is a straight rod (the standing pose has no elbow): it is aimed at the muzzle where the dipped head
// has it, and its shoulder slides a few cm along the aim (never stretched) so the paw lands on the nose on every build.
// Only the one fore leg, the head (turned about its own box's middle, turn.js) and the far ear are written, each on top of
// the pose, so nothing piles up. Allocates nothing.
import * as THREE from 'three';
import { turnHeadInPlace } from './turn.js';

export const WIPE = Object.freeze({
  p: 0.6,                      // the share of sneezes that end in a wipe: the coin's two ends, half with each paw
  up: 0.35, down: 1.05, dur: 1.5, // s: raised by `up`, two strokes until `down`, set down by `dur`
  dip: 0.38,                   // rad the nose comes down to meet the paw
  yaw: 0.08,                   // rad the head follows the strokes
  across: 0.035,               // m (head frame) the paw sweeps to each side
  ear: 0.25,                   // rad the far ear drops back
  at: Object.freeze([-0.09, -0.255]), // (head frame) y, z: just in front of the mouth line
  slide: Object.freeze([-0.08, 0.06]), // m: how far the shoulder may slide back or forward along the aim
});
/** @param {number} x */
const smooth = (x) => x * x * (3 - 2 * x);
const _to = new THREE.Vector3();

/**
 * @param {import('three').Object3D} cat
 * @param {number} q seconds since the sneeze ended
 * @param {number} coin the sneeze event's second random value: whether, and which paw
 * @param {number} w how still she is and how free her head, 0..1
 * @returns {boolean | undefined} true while the wipe has her paw
 */
export function pawWipe(cat, q, coin, w) {
  const S = WIPE;
  // the two ends of 0..1 (below 0.3 her left paw, 0.7 and up her right)
  if (!((coin < S.p / 2 || coin >= 1 - S.p / 2) && q >= 0 && q < S.dur)) return;
  const parts = cat.userData.parts, head = parts.head;
  const side = coin < 0.5 ? -1 : 1;// -1 her left (legs[0], earR drops), 1 her right
  const up = (q < S.up ? smooth(q / S.up) : q > S.down ? smooth((S.dur - q) / (S.dur - S.down)) : 1) * w;
  const stroke = q > S.up && q < S.down ? side * Math.sin(2 * Math.PI * (q - S.up) / (S.down - S.up)) * w : 0;
  turnHeadInPlace(cat, head, -S.dip * up, S.yaw * stroke, 0);
  (side < 0 ? parts.earR : parts.earL).rotation.x += S.ear * up;
  aim(parts.legs[side < 0 ? 0 : 1], head, S.across * stroke, up);
  return true;
}

// Swing the straight leg `up` of the way from where the pose has it to the muzzle (x across it, in the head's frame).
/** @param {import('three').Object3D} leg @param {import('three').Object3D} head @param {number} x @param {number} up */
function aim(leg, head, x, up) {
  head.updateMatrix();
  _to.set(x, WIPE.at[0], WIPE.at[1]).applyMatrix4(head.matrix).sub(leg.position);
  const paw = leg.userData.paw.position, h = -paw.y, length = Math.hypot(h, paw.z);
  const reach = _to.length(), over = reach - length;
  const slide = Math.min(WIPE.slide[1], Math.max(WIPE.slide[0], over)) * up / reach;
  const dx = _to.x, dy = _to.y, dz = _to.z;
  // the leg turns Rx·Rz: first inward (z), so the paw's x is the muzzle's, then forward and up (x)
  const inward = Math.asin(Math.max(-1, Math.min(1, dx / reach * length / h)));
  const swing = Math.atan2(dz, dy) - Math.atan2(paw.z, -h * Math.cos(inward));
  const turn = swing - 2 * Math.PI * Math.round(swing / (2 * Math.PI));
  leg.rotation.x += (turn - leg.rotation.x) * up;
  leg.rotation.z += (inward - leg.rotation.z) * up;
  leg.position.x += dx * slide; leg.position.y += dy * slide; leg.position.z += dz * slide;
}
