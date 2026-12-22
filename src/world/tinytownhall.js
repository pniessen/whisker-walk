// Tiny Town's station halls, dressed on every wall (stage b): painted boards, a skirting and an eave band, framed windows with a
// cross bar on all four sides (the door's side keeps its door), and a sign board over the door and on the back with a painted
// engine on it (shapes only, no writing). Before this a hall was one plain box with its windows on the platform side alone,
// so the Depot showed a blank red wall to the arrival (the look pass, 2026-12-22).
import * as THREE from 'three';
import { paint, place, slab } from './tinytownkit.js';

const FRAME = 0xf6efdc, PANE = 0xbfe0ec, DARK = 0x3a2a22, BOARD = 0xf2ead6, BRASS = 0xd8b24a;
const HALF = 1.5, H = 2.9;

/** A colour `k` of the way to black (k 0..1): the boards' painted seams. */
export function shade(/** @type {number} */ hex, /** @type {number} */ k) {
  return new THREE.Color(hex).multiplyScalar(1 - k).getHex();
}

/**
 * Dress one hall at (hx, hz) of colour `col`, its door on the side `face` (+1 south, -1 north) points to.
 * Each wall is named by its outward normal (nx, nz); a piece on it is a thin slab `out` m proud of the wall.
 * @param {import('./tinytownkit.js').Kit} kit @param {import('three').Material} m @param {number} hx @param {number} hz @param {number} col @param {number} face
 */
export function dressHall(kit, m, hx, hz, col, face) {
  const seam = shade(col, 0.18), skirt = shade(col, 0.32);
  /** @param {number} nx @param {number} nz @param {number} along @param {number} y @param {number} w @param {number} h @param {number} out @param {number} hex */
  const on = (nx, nz, along, y, w, h, out, hex) => {
    const x = hx + nx * (HALF + out) + (nz !== 0 ? along : 0), z = hz + nz * (HALF + out) + (nx !== 0 ? along : 0);
    kit.put('trim', m, nx !== 0 ? slab(x, y, z, 0.05, h, w, hex) : slab(x, y, z, w, h, 0.05, hex));
  };
  const glazed = (/** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ along) => {
    on(nx, nz, along, 1.08, 0.7, 0.7, 0.02, FRAME); // the painted frame
    on(nx, nz, along, 1.16, 0.54, 0.54, 0.04, PANE);
    on(nx, nz, along, 1.16, 0.06, 0.54, 0.06, FRAME); // the cross bar, up and across
    on(nx, nz, along, 1.4, 0.54, 0.06, 0.06, FRAME);
  };
  const sign = (/** @type {number} */ nx, /** @type {number} */ nz) => { // a cream board with a painted engine: boiler, cab, chimney and two wheels
    const s = nx !== 0 ? -nx : nz; // which way "along" runs, seen from outside
    on(nx, nz, 0, 1.98, 1.7, 0.62, 0.03, col === BRASS ? DARK : BRASS); // its edge
    on(nx, nz, 0, 2.03, 1.58, 0.52, 0.05, BOARD);
    on(nx, nz, s * -0.12, 2.16, 0.62, 0.2, 0.07, col);
    on(nx, nz, s * 0.32, 2.16, 0.26, 0.32, 0.07, col);
    on(nx, nz, s * -0.3, 2.36, 0.09, 0.12, 0.07, DARK);
    on(nx, nz, s * -0.28, 2.08, 0.14, 0.14, 0.08, DARK);
    on(nx, nz, s * 0.12, 2.08, 0.14, 0.14, 0.08, DARK);
  };
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) on(nx, nz, a, 0, 0.05, H, 0.01, seam); // the boards' seams
    on(nx, nz, 0, 0, 3.08, 0.26, 0.015, skirt); // the skirting
    on(nx, nz, 0, H - 0.2, 3.08, 0.2, 0.015, FRAME); // the eave band under the roof
    const front = nz === face;
    if (front) { glazed(nx, nz, -1.0); glazed(nx, nz, 1.0); sign(nx, nz); continue; }
    if (nz !== 0) { glazed(nx, nz, -0.75); glazed(nx, nz, 0.75); sign(nx, nz); } // the back: two windows and the sign again
    else glazed(nx, nz, 0); // each end: one window
  }
  kit.put('trim', m, paint(place(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 10).rotateX(Math.PI / 2), hx + 0.33, 1.52, hz + face * (HALF + 0.05)), BRASS)); // the door's brass knob plate
}
