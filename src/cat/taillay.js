/** @import { Object3D } from 'three' */ /** @import { TailCurve, CatNode } from '../types/catmodel.js' */ import { TAIL } from './torso.js';

// The lying tail's links (cat look, round 2, 2026-12-06). The napping tail
// reaches round to the nose (torso.js NAP_TAIL.stretch): each link is
// lengthened along the tail, not thickened, by its mesh's own scale, and the
// next link's pivot moves out to its end. Nothing is uploaded, no vertex
// changes, and no other state sees it: the pose's reset puts every link back
// to its built length (exactly TAIL.LINK, scale 1).

// The pose's reset: every pivot straight but for the resting curl c, every link its own length.
/** @param {Object3D} tail @param {Object3D[]} pivots @param {number} c */ export function resetTail(tail, pivots, c) {
  for (const p of pivots) p.rotation.set(c ? -c : 0, 0, 0); // never -0 (Hagrid)
  if (tail.userData.stretch) stretchTail(tail, pivots, 1);
}

// A lying curve written outright (torso.js NAP_TAIL): each pivot's bend down
// (pivotX) and turn to `side` (pivotY), and the links `curve.stretch` long.
/** @param {Object3D} tail @param {Object3D[]} pivots @param {TailCurve} curve @param {number} side */ export function layTail(tail, pivots, curve, side) {
  for (let i = 0; i < pivots.length; i++) pivots[i].rotation.set(curve.pivotX[i], side * curve.pivotY[i], 0);
  stretchTail(tail, pivots, curve.stretch ?? 1);
}

/** @param {Object3D} tail @param {Object3D[]} pivots @param {number} k */ export function stretchTail(tail, pivots, k) {
  if ((tail.userData.stretch || 1) === k) return;
  tail.userData.stretch = k === 1 ? 0 : k;
  for (let i = 0; i < pivots.length; i++) {
    const seg = /** @type {CatNode | undefined} */ (pivots[i].children[0]);
    if (seg?.isMesh) seg.scale.z = k;
    if (i > 0) pivots[i].position.z = TAIL.LINK * k;
  }
}
