// THE WAKE-UP STRETCH EASES IN AND OUT (cat motion, look only; installed with the cat's life, catlife.js).
// animator.js draws the 'stretch' state as the full play bow (torso.js BOW). Her own cat is told how far through the
// second she is (cat.userData.stretchT, 0..1, set by game/avatar.js from the time left); this blends the bow from standing
// by an envelope e: the front legs reach and the chest sinks as the rump lifts (0 .. REACH), the bow holds with a small
// quiver (to LET_GO), then it eases back to standing with a little shoulder shake. At e = 1 it is exactly the bow, so the
// peak is today's pose and never beyond it. A cat with no stretchT (a remote, a test) and Hagrid (no folds) keep the bow.
// Runs right after the pose is written, before anything rides the body. Allocates nothing.
import * as THREE from 'three';
import { placePaw } from './limbs.js';
import { oldCatOn } from '../oldcatflag.js';

export const STRETCH_EASE = Object.freeze({ reach: 0.33, letGo: 0.68, quiver: 9, shake: 3 });
const smooth = (/** @type {number} */ x) => x * x * (3 - 2 * x);
/** The bow's share at progress T (0..1): 0 standing, 1 the full bow. @param {number} T */
export const stretchShare = (T) => T >= 1 || T <= 0 ? 0 : T < STRETCH_EASE.reach ? smooth(T / STRETCH_EASE.reach) : T <= STRETCH_EASE.letGo ? 1 : smooth((1 - T) / (1 - STRETCH_EASE.letGo));

// The tail chain's standing look (animator.js: resetTail's resting curl, then the idle sway 0.16 at 2.6 rad/s): each link
// takes e of the bow's (straight) and 1 - e of that.
/** @param {THREE.Object3D} cat @param {number} bt @param {number} e @param {number} k @param {number} curl */
function tailChain(cat, bt, e, k, curl) {
  const { tailPivots } = cat.userData.parts;
  for (let i = 0; i < tailPivots.length; i++) {
    tailPivots[i].rotation.x = (curl ? -curl : 0) * k + tailPivots[i].rotation.x * e;
    tailPivots[i].rotation.y = Math.sin(bt * 2.6 - i * 0.65) * 0.16 * k + tailPivots[i].rotation.y * e;
  }
}

/** @param {THREE.Object3D} cat @param {string} state @param {number} bt the cat's own clock @param {boolean} reducedMotion */
export function stretchEase(cat, state, bt, reducedMotion) {
  const T = cat.userData.stretchT;
  const { body, head, tail, legs } = cat.userData.parts;
  if (state !== 'stretch' || T === undefined || !legs[0].userData.folds) return;
  const { reach, letGo, quiver, shake } = STRETCH_EASE;
  let e = stretchShare(T);
  const elder = cat.userData.elder === true && oldCatOn(); // ?oldcat=1 only (oldcatflag.js)
  if (elder) e *= 0.55; // elders do a half bow
  const base = cat.userData.base;
  if (e < 1) {
    const [hx, hy, hz] = base.headPos, frontZ = legs[0].userData.hipZ, hindZ = legs[2].userData.hipZ, span = hindZ - frontZ;
    const p = -body.rotation.x * e, cp = Math.cos(p), sp = Math.sin(p), hy0 = base.hipY - base.bodyY;
    body.rotation.x = -p; // the same turn about the hind hips as the bow's, by a smaller pitch
    body.position.y = base.hipY - (hy0 * cp + hindZ * sp);
    body.position.z = hindZ - (-hy0 * sp + hindZ * cp);
    legs[0].position.z = legs[1].position.z = hindZ - span * cp;
    head.position.set(hx + (head.position.x - hx) * e, hy + (head.position.y - hy) * e, hz + (head.position.z - hz) * e);
    head.rotation.x *= e;
    // the standing cat's tail (its sway and resting curl), which the bow does not have. (Not her breath: scaling the torso
    // would move the tail's root, which rides it just after; the idle life breathes her anyway.)
    const k = 1 - e, curl = base.tailCurl ?? 0;
    tail.rotation.x = (base.tailRotX + Math.sin(bt * 2.1) * 0.08) * k + tail.rotation.x * e;
    tailChain(cat, bt, e, k, curl);
    for (let i = 0; i < 2; i++) blendLeg(legs[i], e);
  }
  if (reducedMotion) return;
  if (!elder) {
    // the quiver of the hold, and the shoulder shake as she rises: both nothing at their ends (and at the middle)
    const held = T > reach && T < letGo ? Math.sin(Math.PI * (T - reach) / (letGo - reach)) * Math.sin(2 * Math.PI * quiver * (T - 0.5)) : 0;
    body.rotation.x += held * 0.012;
    head.rotation.x += held * 0.02;
    tail.rotation.x += held * 0.04;
    if (T > letGo && T < 1) head.rotation.z += Math.sin(Math.PI * (T - letGo) / (1 - letGo)) * Math.sin(2 * Math.PI * shake * (T - letGo) / (1 - letGo)) * 0.06;
  }
}

// A front leg part-way from standing to the bow: its limb's own vertices, as landgive.js writes a give. The paw (and what
// hangs after it) moves by the same share. applyFold writes the whole fold again next frame (the fold is 'ease' here).
/** @param {import('three').Object3D} leg @param {number} e */
function blendLeg(leg, e) {
  const ud = leg.userData, st = ud.folds.stand, bw = ud.folds.bow;
  if (!bw) return;
  const geo = /** @type {import('three').Mesh} */ (leg.children[0]).geometry;
  const P = geo.attributes.position, N = geo.attributes.normal;
  for (let i = 0; i < P.array.length; i++) P.array[i] = st.pos[i] + (bw.pos[i] - st.pos[i]) * e;
  for (let i = 0; i < N.array.length; i += 3) {
    const x = st.nor[i] + (bw.nor[i] - st.nor[i]) * e, y = st.nor[i + 1] + (bw.nor[i + 1] - st.nor[i + 1]) * e, z = st.nor[i + 2] + (bw.nor[i + 2] - st.nor[i + 2]) * e, L = Math.sqrt(x * x + y * y + z * z) || 1;
    N.array[i] = x / L; N.array[i + 1] = y / L; N.array[i + 2] = z / L;
  }
  P.needsUpdate = N.needsUpdate = true;
  /** @type {import('three').Box3} */ (geo.boundingBox).copy(st.box).union(bw.box);
  placePaw(leg, _move.subVectors(bw.paw, st.paw).multiplyScalar(e), bw.pawRotX * e, e > 0.5 && !!bw.lie);
  ud.fold = 'ease';
  if (ud.stride) ud.stride.w = 0;
}
const _move = new THREE.Vector3();
