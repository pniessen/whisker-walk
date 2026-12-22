// The Zinc Quays: the far cards (out of bounds, in haze, never walked to): a skyline of eight zinc-roofed buildings to the north, and the tower far in the west, drawn as one flat iron-coloured cut-out with the arches
// cut through it. The tower is plain and UNLIT on purpose (spec section 4): an unlit material with no map, no emissive and no light near it, so night code can leave it as dark as the sky behind it. No random number.
import * as THREE from 'three';
import * as P from './parisplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

const HAZE = [0xdccdb2, 0xd6c9b3, 0xd2c8b4, 0xdacdb8]; // warm stone in golden haze: close to the horizon's own colour, so the skyline sits in the sky and does not cover it
const TOWER = 0xa89888, TOWER_DARK = 0x8d7d6e; // iron in haze, and its darker cross-bars

const HALF = [[0.17, 0], [0.145, 0.1], [0.09, 0.25], [0.105, 0.265], [0.07, 0.3], [0.045, 0.5], [0.06, 0.525], [0.035, 0.55], [0.022, 0.8], [0.01, 0.95], [0.003, 1]];
/** The outline's half width at height y (unit height). */
const widthAt = (/** @type {number} */ y) => { for (let i = 1; i < HALF.length; i++) if (y <= HALF[i][1]) { const [x0, y0] = HALF[i - 1], [x1, y1] = HALF[i]; return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0); } return 0.003; };
/** A lozenge hole on the centre line between heights y0 and y1, `f` of the local half width across: the open lattice between two cross-bars. */
function lozenge(/** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ f) {
  const ym = (y0 + y1) / 2, w = widthAt(ym) * f, p = new THREE.Path();
  p.moveTo(0, y0); p.lineTo(w, ym); p.lineTo(0, y1); p.lineTo(-w, ym); p.lineTo(0, y0);
  return p;
}

/** The tower's outline (unit height, centred on x 0): a flared foot with its great arch, three waists and a narrow top. A flat shape with its iron lattice cut through it: the arch and a window over it, rows of lozenges between the cross-bars of the two shafts and a stack of slits to the spire. */
export function towerShape() {
  const pts = [...HALF.map(([x, y]) => new THREE.Vector2(x, y)), ...HALF.slice().reverse().map(([x, y]) => new THREE.Vector2(-x, y))];
  const shape = new THREE.Shape(pts);
  const arch = new THREE.Path();
  arch.moveTo(-0.1, 0); arch.lineTo(-0.1, 0.045);
  for (let i = 1; i < 6; i++) { const a = Math.PI - (i / 6) * Math.PI; arch.lineTo(Math.cos(a) * 0.1, 0.045 + Math.sin(a) * 0.075); }
  arch.lineTo(0.1, 0.045); arch.lineTo(0.1, 0);
  const gap = new THREE.Path();
  gap.moveTo(-0.045, 0.16); gap.lineTo(0.045, 0.16); gap.lineTo(0.03, 0.235); gap.lineTo(-0.03, 0.235);
  shape.holes.push(arch, gap);
  for (const [y0, y1, f] of [[0.305, 0.37, 0.55], [0.375, 0.44, 0.5], [0.445, 0.495, 0.42], [0.56, 0.63, 0.5], [0.635, 0.71, 0.5], [0.715, 0.79, 0.45], [0.82, 0.87, 0.4], [0.875, 0.92, 0.35]]) shape.holes.push(lozenge(y0, y1, f));
  return shape;
}

/** The cross-bars (the platforms) and the lantern: flat darker strips a little in front of the card, one geometry. Unit height, centred on x 0. */
export function towerBands() {
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (const [y, h, e] of [[0.255, 0.016, 0.022], [0.52, 0.014, 0.018], [0.795, 0.01, 0.014], [0.93, 0.008, 0.01]]) {
    const w = widthAt(y) + e;
    out.push(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-w, y), new THREE.Vector2(w, y), new THREE.Vector2(w, y + h), new THREE.Vector2(-w, y + h)])));
  }
  return out;
}

export function drawFar(/** @type {K.Kit} */ kit, /** @type {import('./pariskit.js').PMats} */ M) {
  const S = P.HORIZON.skyline;
  for (let i = 0; i < S.count; i++) { // the skyline: flat cards with a zinc mansard top, in fog
    const x = -105 + i * 30 + (hash01(i, 1, 90) - 0.5) * 8, z = S.minZ + hash01(i, 2, 91) * (S.maxZ - S.minZ), w = 24 + hash01(i, 3, 92) * 10, h = 9 + hash01(i, 4, 93) * 7;
    const sh = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(w / 2 - 3, h + 4), new THREE.Vector2(-w / 2 + 3, h + 4), new THREE.Vector2(-w / 2, h)]);
    kit.put('far', M.far, K.paint(K.place(new THREE.ShapeGeometry(sh), x, 0, z), HAZE[i % HAZE.length], 0), { noCast: true });
  }
  const T = P.HORIZON.tower;
  const g = new THREE.ShapeGeometry(towerShape());
  g.scale(T.h, T.h, 1);
  kit.put('tower', M.far, K.paint(K.place(g, T.x, 0, T.z, { yaw: Math.PI / 2 }), TOWER, 0), { noCast: true });
  for (const band of towerBands()) { band.scale(T.h, T.h, 1); kit.put('tower', M.far, K.paint(K.place(band, T.x + 0.5, 0, T.z, { yaw: Math.PI / 2 }), TOWER_DARK, 0), { noCast: true }); } // the platforms, a half metre toward the walker
}
