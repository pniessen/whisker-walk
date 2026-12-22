// The Zinc Quays: the far cards (out of bounds, in haze, never walked to): a skyline of eight zinc-roofed buildings to the north, and the tower far in the west, drawn as one flat iron-coloured cut-out with the arches
// cut through it. The tower is plain and UNLIT on purpose (spec section 4): an unlit material with no map, no emissive and no light near it, so night code can leave it as dark as the sky behind it. No random number.
import * as THREE from 'three';
import * as P from './parisplan.js';
import * as K from './hollowkit.js';
import { houseRow } from './parisrow.js';

const TOWER = 0xa89888; // iron in haze

/** The tower's outline (unit height, centred on x 0): a flared foot with its arch, three waists, a narrow top. A flat shape with two holes cut through it. */
export function towerShape() {
  const half = [[0.17, 0], [0.145, 0.1], [0.09, 0.25], [0.105, 0.265], [0.07, 0.3], [0.045, 0.5], [0.06, 0.525], [0.035, 0.55], [0.022, 0.8], [0.01, 0.95], [0.003, 1]];
  const pts = [...half.map(([x, y]) => new THREE.Vector2(x, y)), ...half.slice().reverse().map(([x, y]) => new THREE.Vector2(-x, y))];
  const shape = new THREE.Shape(pts);
  const arch = new THREE.Path();
  arch.moveTo(-0.1, 0); arch.lineTo(-0.1, 0.045);
  for (let i = 1; i < 6; i++) { const a = Math.PI - (i / 6) * Math.PI; arch.lineTo(Math.cos(a) * 0.1, 0.045 + Math.sin(a) * 0.075); }
  arch.lineTo(0.1, 0.045); arch.lineTo(0.1, 0);
  const gap = new THREE.Path();
  gap.moveTo(-0.045, 0.16); gap.lineTo(0.045, 0.16); gap.lineTo(0.03, 0.235); gap.lineTo(-0.03, 0.235);
  shape.holes.push(arch, gap);
  return shape;
}

export function drawFar(/** @type {K.Kit} */ kit, /** @type {import('./pariskit.js').PMats} */ M) {
  for (const g of houseRow()) kit.put('far', M.far, g, { noCast: true }); // the skyline: separate tall zinc-roofed houses of uneven height (parisrow.js)
  const T = P.HORIZON.tower;
  const g = new THREE.ShapeGeometry(towerShape());
  g.scale(T.h, T.h, 1);
  kit.put('tower', M.far, K.paint(K.place(g, T.x, 0, T.z, { yaw: Math.PI / 2 }), TOWER, 0), { noCast: true });
}
