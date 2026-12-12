// The loading screen's wave (owner 2026-12-10: the stiff leg swinging from the shoulder looked odd): a cat's wave, splash only.
// She is sitting; her weight goes onto the other front leg, the near paw comes up close beside her chin with the leg BENT, dips
// twice from the wrist, soft and curled, and goes down again; her head tilts a little toward it. The rig has no elbow joint (a leg
// is one tube), so the bend is the limb's own points, rebuilt here each frame the way the walk's stride bakes its bent leg
// (cat/stride.js). Nothing of the game's cat changes: the next animateCat draws the standing leg back (stride.w = -1).
import * as THREE from 'three';
import { tubeArrays, placePaw, LEG_SHAPE, LIMB_SEG, FOLD_BEND } from '../cat/limbs.js';
import { turnHeadInPlace } from '../cat/turn.js';

/** s into the ending: when each part of the wave starts and ends */
export const WAVE = Object.freeze({
  shift: Object.freeze([0.05, 0.55]), lift: Object.freeze([0.15, 1.05]), dip: 0.55, dips: 2,
  lower: Object.freeze([2.15, 2.9]), back: Object.freeze([2.4, 2.95]),
});

// The raised leg's curve, leg-local (hip 0, -y down, -z forward): the shoulder stays in the chest, the upper arm goes down and
// forward to the elbow, the forearm comes up to the wrist beside her chin.
const RAISED = [[0, -0.045, 0.06], [0.002, -0.11, -0.05], [0.006, -0.088, -0.155], [0.016, 0.03, -0.222], [0.03, 0.128, -0.245]];
const PAW_OFF = new THREE.Vector3(0, 0.014, -0.036); // the paw's middle from the wrist, curled forward
const CURL = -0.55, HANG = -0.6, FLICK = -0.75; // the paw's tip at the top, how much more as it travels, and in a dip (rad; - is toes down)
const SHIFT = 0.018; // m: her chest and head over the other front paw
const _x = new THREE.Vector3(1, 0, 0), _at = new THREE.Vector3(), _off = new THREE.Vector3(), _v = new THREE.Vector3();

const ramp = (/** @type {number} */ s, /** @type {readonly number[]} */ [a, b]) => { const u = Math.min(1, Math.max(0, (s - a) / (b - a))); return u * u * (3 - 2 * u); };
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;

/** Takes last frame's weight shift off again (the sit pose does not write every part's x). @param {THREE.Object3D} cat */
export function unshift(cat) {
  const { body, head, underside, legs } = cat.userData.parts, dx = cat.userData.splashShift ?? 0;
  for (const part of [body, underside, head, legs[0], legs[1]]) if (part) part.position.x -= dx;
  cat.userData.splashShift = 0;
}

/** The near leg bent by w (0 standing, 1 raised), the paw dipped by d (0..1). @param {THREE.Object3D} leg @param {number} w @param {number} d */
function bendLeg(leg, w, d) {
  const stand = leg.userData.folds.stand, geo = /** @type {THREE.Mesh} */ (leg.children[0]).geometry;
  const shape = LEG_SHAPE.front, out = Math.sin(Math.PI * w); // out: on the way up and down it swings clear of the chest
  const points = shape.points.map((p, i) => [mix(p[0], RAISED[i][0], w), mix(p[1], RAISED[i][1], w) - (i === 4 ? 0.008 * d : 0), mix(p[2], RAISED[i][2], w) - (i > 2 ? 0.05 * out : 0)]);
  const tube = tubeArrays(points, shape.radii, LIMB_SEG.full, FOLD_BEND);
  const pos = geo.attributes.position, nor = geo.attributes.normal, t = geo.userData.t;
  const into = Math.min(1, w / 0.2); // ease out of the standing tube itself, so the first frame is no step
  for (let i = 0; i < pos.count; i++) {
    const k = i * 3, seam = Math.min(1, Math.max(0, (t[i] - 0.2) / 0.25)); // the shoulder keeps its standing normals, flowed into the chest
    for (let j = 0; j < 3; j++) {
      pos.array[k + j] = mix(stand.pos[k + j], tube.pos[k + j], into);
      nor.array[k + j] = mix(stand.nor[k + j], tube.nor[k + j], into * seam);
    }
    _v.fromBufferAttribute(nor, i).normalize(); nor.setXYZ(i, _v.x, _v.y, _v.z);
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  // the paw rides the wrist, curled; a dip turns it about the wrist
  const wrist = points[4], rest = leg.userData.rest.pos[leg.userData.rest.paw];
  const tip = CURL + FLICK * d;
  const end = shape.points[4]; // standing, the paw sits (rest - end) from the wrist; raised, PAW_OFF
  _at.set(end[0], end[1], end[2]).sub(rest).multiplyScalar(w - 1).addScaledVector(_off.copy(PAW_OFF).applyAxisAngle(_x, tip - CURL), w)
    .add(_v.set(wrist[0], wrist[1], wrist[2])).sub(rest);
  placePaw(leg, _at, mix(0, tip, w) + HANG * out, false);
  leg.userData.stride.w = -1; // so the next animateCat writes the standing leg back
}

/**
 * The wave, s seconds into the ending, on top of the sit animateCat has just drawn. `near` is the front leg on the camera's side.
 * @param {THREE.Object3D} cat @param {THREE.Object3D} near @param {number} s
 */
export function wavePose(cat, near, s) {
  const { body, head, underside, legs } = cat.userData.parts;
  if (!near.userData.folds || !near.userData.stride) return;
  const side = Math.sign(near.userData.hipX); // +1: the waving leg is on her +x side
  const lean = ramp(s, WAVE.shift) * (1 - ramp(s, WAVE.back));
  if (lean > 0) {
    const dx = -side * SHIFT * lean;
    cat.userData.splashShift = dx;
    for (const part of [body, underside, head, legs[0], legs[1]]) if (part) part.position.x += dx;
    for (const leg of legs.slice(0, 2)) {
      if (leg !== near) leg.rotation.z = Math.asin(-dx / -leg.userData.rest.pos[leg.userData.rest.paw].y); // its paw stays where it was
    }
    turnHeadInPlace(cat, head, 0.04 * lean, -side * 0.22 * lean, -side * 0.14 * lean);
  }
  const w = ramp(s, WAVE.lift) * (1 - ramp(s, WAVE.lower));
  if (w <= 0) return;
  const u = (s - WAVE.lift[1]) / WAVE.dip;
  bendLeg(near, w, u > 0 && u < WAVE.dips ? (1 - Math.cos(2 * Math.PI * u)) / 2 : 0);
}
