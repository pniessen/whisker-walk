// CASTLE HILL: WHERE THE BRIDGE MEETS THE CASTLE. The drawbridge's planks lie on stone at both ends, flush with them: a paved way from the gate's mouth
// (a worn threshold stone under the arch) to a stone sill the planks start on, a coursed abutment under the beams at the castle end, and a tall coursed
// pier under them at the meadow end, with the stone landing (castlehillplan.js BRIDGE_LANDING) that fills the corner the slanting path leaves. Iron hinge
// straps and pins at the castle end (the chains are castlehilllandmark.js's). Nothing here is solid: the walk ground is the plan's.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as P from './castlehillplan.js';
import { STONE, stoneHex, coursed } from './castlehillstone.js';

/** @typedef {import('./castlehillstone.js').Kit} Kit */
/** @typedef {import('./castlehillstone.js').Mats} Mats */
const IRON = 0x3b3631, FLAG_TOP = 0.025, BEAM_FOOT = 0.32; // the hinge iron; how far the paving's top stands over the ground (the planks' top is y + 0.02); how far below y the bridge's beams end
/** Where the stone is: the gate's paved way (from inside the passage to the sill), the sill under the planks' castle end, the threshold in the gate's mouth. */
export const BRIDGE_STONE = Object.freeze({ paveZ0: 0.95, paveZ1: 6.6, paveHalf: 1.45, sillZ0: 6.6, sillZ1: 7.05, sillHalf: 1.85, thresholdZ: 3.15, abutZ0: 7.15, abutZ1: 8.7, abutFoot: 4.5, pierZ0: 11.4, pierZ1: 12.1, pierFoot: -0.3, half: 1.9 });
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
/** A solid running across the bridge (along x) at z, `d` deep, its top at `top`: the shape coursed() lays its blocks on. */
const across = (/** @type {number} */ z, /** @type {number} */ d, /** @type {number} */ top) => /** @type {P.CHSolid} */ ({ x0: -BRIDGE_STONE.half, z0: z, x1: BRIDGE_STONE.half, z1: z, width: d, y0: top, y1: top, kind: 'end' });

/** Flagstones over a joint-coloured bed, three across, from z0 to z1, their tops at y + FLAG_TOP. */
function paving(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ half) {
  const y = P.HILL.y, top = y + FLAG_TOP, w = (half * 2) / 3;
  kit.put('stone', M.paint, paint(place(box(half * 2 + 0.04, 0.1, z1 - z0), 0, top - 0.063, (z0 + z1) / 2), STONE.joint, 0), { noCast: true });
  for (let c = 0; c < 3; c++) {
    for (let z = z0, n = 0; z < z1 - 0.12 && n < 20; n++) {
      const l = Math.min((n === 0 ? 0.25 : 0.55) + 0.45 * hash01(c, n, 61), z1 - z), k = 900 + c * 31 + n; // the first flag of each row a different length, so the joints are staggered
      kit.put('stone', M.paint, paint(place(box(w - 0.05, 0.03, l - 0.05), -half + w * (c + 0.5), top - 0.015, z + l / 2), stoneHex(n % 2 ? STONE.flag : STONE.walk, k, hash01(k, 2, 62) > 0.86 ? 0.22 : 0, 0.15), 0), { noCast: true });
      z += l;
    }
  }
}

/** The hinge: an iron strap on each outer plank, bolted down, round a pin that runs through a stone knuckle on the sill. */
function hinges(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const D = P.DRAWBRIDGE, y = D.y, z0 = D.z - D.d / 2;
  for (const s of [-1, 1]) {
    const x = D.x + s * 0.95;
    kit.put('wood', M.paint, paint(place(box(0.13, 0.014, 0.85), x, y + 0.027, z0 + 0.45), IRON, 0), { noCast: true });
    for (const dz of [0.25, 0.55, 0.8]) kit.put('wood', M.paint, paint(place(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 6), x, y + 0.04, z0 + dz), IRON, 0.3), { noCast: true });
    kit.put('wood', M.paint, paint(place(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8).rotateZ(Math.PI / 2), x, y - 0.01, z0 + 0.0), IRON, 0.2));
  }
}

/** All of the bridge's stone and iron, at the places BRIDGE_STONE and BRIDGE_LANDING keep. */
export function bridgeStone(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = BRIDGE_STONE, y = P.HILL.y, beam = y - BEAM_FOOT;
  paving(kit, M, B.paveZ0, B.paveZ1, B.paveHalf);
  kit.put('stonelight', M.paint, paint(place(box(3.0, 0.3, 0.36), 0, y + FLAG_TOP + 0.005 - 0.15, B.thresholdZ), stoneHex(STONE.foot, 811, 0.1), 0)); // the threshold: one long stone, worn darker
  kit.put('stonelight', M.paint, paint(place(box(B.sillHalf * 2, 0.42, B.sillZ1 - B.sillZ0), 0, y + FLAG_TOP - 0.21, (B.sillZ0 + B.sillZ1) / 2), stoneHex(STONE.parapet, 812, 0.12), 0)); // the sill the planks start on
  coursed(kit, M, across((B.abutZ0 + B.abutZ1) / 2, B.abutZ1 - B.abutZ0, beam), 0, beam - B.abutFoot, 3, 820); // the castle abutment under the beams, its face over the ditch
  coursed(kit, M, across((B.pierZ0 + B.pierZ1) / 2, B.pierZ1 - B.pierZ0, beam), 0, beam - B.pierFoot, 13, 840); // the meadow pier under the beams' far end
  const L = P.BRIDGE_LANDING;
  coursed(kit, M, /** @type {P.CHSolid} */ ({ ...L, y0: L.y + FLAG_TOP, y1: L.y + FLAG_TOP, kind: 'end' }), 0, L.y + FLAG_TOP - B.pierFoot, 14, 860); // the landing, its top level with the planks' end and the path's
  hinges(kit, M);
}
