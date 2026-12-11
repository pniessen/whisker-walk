// Drives a cat through her sploot (src/cat/sploot.js) for the rows in test/catpose.test.js and test/idlelife.test.js.
import * as THREE from 'three';
import { animateCat } from '../../src/cat/animator.js';
import { restOpen } from '../../src/cat/sploot.js';

/** The walk session her own cat reads: nothing going on. @param {object} [extra] */
export const calm = (extra = {}) => ({ started: true, ...extra });

/** A cat that is her own (userData.walkOf), with her own seed. */
export function ownCat(build, seed = 7, session = calm()) {
  const cat = build();
  cat.userData.idleSeed = seed;
  cat.userData.walkOf = () => session;
  return cat;
}

/** The first moment of the shared rest event's window (the sploot's pick of it) at or after `from`. */
export function windowStart(seed, from = 20) {
  let t = from;
  while (!(restOpen(seed, t) && !restOpen(seed, t - 0.25))) t += 0.25;
  return t;
}

/** Frames of `state` for `span` s, from 2 s before the window opens: each({ cat, t, r, k }) after every one. */
export function drive(cat, { seed = 7, dt = 1 / 30, span = 32, state = 'follow', speed = 0, rm = false, from = windowStart(seed) - 2 } = {}, each = () => {}) {
  const n = Math.round(span / dt);
  for (let k = 0; k < n; k++) {
    const t = from + k * dt;
    animateCat(cat, state, t, speed, rm);
    each({ cat, t, k, r: cat.userData.sploot });
  }
}

const v = new THREE.Vector3();
/** The lowest vertex of everything she shows, in her own frame (so a cat on a hill or scaled reads alike). */
export function lowestY(cat) {
  cat.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(cat.matrixWorld).invert(), m = new THREE.Matrix4();
  let low = Infinity;
  cat.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q && q !== cat; q = q.parent) if (!q.visible) return;
    m.multiplyMatrices(inv, o.matrixWorld);
    const a = o.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) low = Math.min(low, v.fromBufferAttribute(a, i).applyMatrix4(m).y);
  });
  return low;
}
