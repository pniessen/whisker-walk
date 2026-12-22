// SUNSET SAVANNA beauty pass "first view": the fallen log at the arrival was a plain six-sided pipe with flat ends. Here every fallen log is a weathered trunk with a sun-bleached top, a dark underside,
// cut ends of pale heartwood and two snapped branch stubs, sunk into the ground. (A first round also drew grass clumps along the track; HQ took them out and main's tufts are back.)
// Pure and seeded (hash01 of the place), no clock, no platform random number, nothing moves (so reduced motion is the same still frame), no collider, no light.
// The pieces go into the kit's own 'decor' bucket, so no new draw call. Tiers: HIGH all of it, LOW plainer logs (6 sides, one piece, no stubs), LITE none (main's logs stay). Loaded with the lazy stage (savannastageb.js).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import { SAVANNA_DECOR, SAVANNA_DECOR_PALETTE as C } from './savannadecor2plan.js';

/** @typedef {import('./savannakit.js').Kit} Kit */
/** @typedef {import('./savannakit.js').Mats} Mats */

/** A fallen log of `s` (size) lying along `yaw`: a weathered trunk (8 round sides in 3 pieces, wobbled; bleached on top, dark underneath), cut ends of pale heartwood, two branch stubs. LOW: 6 sides, 1 piece, no stubs. */
function logParts(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ yaw, /** @type {boolean} */ low) {
  const sides = low ? 6 : 8, L = 1.7 * s, rb = 0.16 * s, rt = 0.12 * s;
  const g = new THREE.CylinderGeometry(rt, rb, L, sides, low ? 1 : 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { // the wobble belongs to the place on the trunk, so a seam and a cap corner move together
    const k = 0.9 + 0.2 * hash01(Math.round(p.getX(i) * 50) + Math.round(p.getZ(i) * 50) * 7, Math.round(p.getY(i) * 20), 140 + Math.round(x * 3 + z));
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  const cyl = place(g, x, rb * 0.72, z, { roll: Math.PI / 2, yaw });
  const trunk = paint(cyl, C.dryBark, 0);
  trunk.computeVertexNormals();
  const n = trunk.attributes.normal, q = trunk.attributes.position, col = trunk.attributes.color;
  const top = new THREE.Color(0x9a8a74), under = new THREE.Color(0x4a3a2c), heart = new THREE.Color(0xc0a07a), ring = new THREE.Color(0x7d6248), tmp = new THREE.Color();
  const ax = Math.cos(yaw), az = -Math.sin(yaw); // the trunk's axis on the ground (roll puts it along x, then the yaw turns it)
  for (let i = 0; i < q.count; i++) {
    const along = Math.abs(n.getX(i) * ax + n.getZ(i) * az);
    if (along > 0.85) { // a cut end: pale at the middle of the end, a darker ring at its rim
      const d = Math.hypot(q.getX(i) - (x + ax * Math.sign(n.getX(i) * ax + n.getZ(i) * az) * L / 2), q.getZ(i) - (z + az * Math.sign(n.getX(i) * ax + n.getZ(i) * az) * L / 2));
      tmp.copy(heart).lerp(ring, Math.min(1, d / (rb * 0.9)));
    } else tmp.copy(under).lerp(top, Math.max(0, Math.min(1, n.getY(i) * 0.5 + 0.5 + (hash01(Math.round(q.getX(i) * 9), Math.round(q.getZ(i) * 9), 150) - 0.5) * 0.25)));
    col.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  /** @type {THREE.BufferGeometry[]} */ const parts = [trunk];
  if (!low) {
    for (let k = 0; k < 2; k++) { // two broken-off limb stubs, fat and short, leaning up and out, rooted inside the trunk
      const along = (k ? 0.22 : -0.3) * L, side = k ? 1 : -1;
      const stub = new THREE.CylinderGeometry(rt * 0.5, rt * 0.7, rt * 2.2, 5, 1);
      stub.translate(0, rt * 0.9, 0);
      parts.push(paint(place(stub, x + ax * along, rb * 0.72 + rb * 0.4, z + az * along, { pitch: 0.75 * side, yaw }), 0x6a5540, k));
    }
  }
  return parts;
}

/** True for a decoration item the first-view pass redraws itself: every fallen log. LITE never asks. */
export const skipDecor = (/** @type {string} */ kind) => kind === 'dry-log';

/** Draws the rebuilt logs into the kit's own bucket. Returns the triangles added. */
export function drawFirstView(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ tier) {
  if (tier === 'lite') return 0;
  let tris = 0;
  for (const d of SAVANNA_DECOR) {
    if (d.kind !== 'dry-log') continue;
    for (const g of logParts(d.x, d.z, d.size, hash01(d.x, d.z, 21) * 6.28, tier === 'low')) {
      tris += g.attributes.position.count / 3;
      kit.put('decor', M.paint, g);
    }
  }
  return tris;
}
