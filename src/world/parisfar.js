// The Zinc Quays: the far cards (out of bounds, in haze, never walked to): a skyline of eight zinc-roofed buildings to the north, and the tower far in the west, drawn as one flat iron-coloured cut-out with the arches
// cut through it. The tower is plain and UNLIT on purpose (spec section 4): an unlit material with no map, no emissive and no light near it, so night code can leave it as dark as the sky behind it. No random number.
import * as THREE from 'three';
import * as P from './parisplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const HAZE = [0xdccdb2, 0xd6c9b3, 0xd2c8b4, 0xdacdb8]; // warm stone in golden haze: close to the horizon's own colour, so the skyline sits in the sky and does not cover it
const ROOF = [0xc9c3b4, 0xc4c1b6, 0xcbc4b4, 0xc6c2b6]; // zinc in haze
const _c = new THREE.Color(), _h = new THREE.Color(0xf3e0b8); // the horizon's own colour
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
  const S = P.HORIZON.skyline;
  for (let i = 0; i < S.count; i++) { // the skyline: a hazed block with a zinc mansard roof, its foot melting into the haze (no hard foot line), its roof a shade bluer
    const x = -105 + i * 30 + (hash01(i, 1, 90) - 0.5) * 8, z = S.minZ + hash01(i, 2, 91) * (S.maxZ - S.minZ), w = 40 + hash01(i, 3, 92) * 12, h = 5 + hash01(i, 4, 93) * 5; // overlapping, so the roofline runs on without an end
    const wall = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2 - 0.8, h), new THREE.Vector2(-w / 2 + 0.8, h)]));
    const roof = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, h), new THREE.Vector2(w / 2 + 0.4, h), new THREE.Vector2(w / 2 - 3.2, h + 3.6), new THREE.Vector2(w / 2 - 6, h + 4.6), new THREE.Vector2(-w / 2 + 6, h + 4.6), new THREE.Vector2(-w / 2 + 3.2, h + 3.6)]));
    for (const [g0, hex, lo] of /** @type {const} */ ([[wall, HAZE[i % HAZE.length], 0], [roof, ROOF[i % ROOF.length], 1]])) {
      const g = K.paint(K.place(g0, x, 0, z), hex, 0);
      const c = g.attributes.color, p = g.attributes.position;
      for (let k = 0; k < c.count; k++) { _c.setHex(hex).lerp(_h, lo ? 0 : 1 - Math.min(1, (p.getY(k) / h) * 1.6)); c.setXYZ(k, _c.r, _c.g, _c.b); } // the wall's lower half fades into the horizon's own colour
      kit.put('far', M.far, g, { noCast: true });
    }
  }
  const T = P.HORIZON.tower;
  const g = new THREE.ShapeGeometry(towerShape());
  g.scale(T.h, T.h, 1);
  kit.put('tower', M.far, K.paint(K.place(g, T.x, 0, T.z, { yaw: Math.PI / 2 }), TOWER, 0), { noCast: true });
}
