// GEYSER BASIN: THE BIG GEYSER'S MOUND (the beauty pass). A sinter cone built of stepped, uneven terraces: each step is a ring whose edge wanders (hash01 of its own place, no random
// number), banded in the colours real geyser mounds wear (a dark wet apron at the foot, cream silica, rust where iron stains it, ochre, a green-teal film of heat-loving algae
// near the water), with a broken rim on every step and a few fallen chunks of crust at the foot. It stands where the plan's cone stands (the one collider circle holds it); everything
// is merged into the stage's shadow-casting bucket, so it costs no draw call of its own. A pure drawing: nothing here moves.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

/** The crater's water level over the ground, metres: where the plume (kettleplume.js) begins. */
export const CRATER_Y = 2.3;
const SEG = 14;
/** How far a step's top edge rises or sinks at angle index `i` (metres): the same number for the wall's top, the tread, the rim lip and the next wall's foot, so the rings stay shut; the crown (flat, at the crater) has none. */
const jit = (/** @type {number} */ i, /** @type {number} */ salt, /** @type {boolean} */ on) => (on ? (hash01(i % SEG, salt, 33) - 0.5) * 0.2 : 0);

/** @typedef {{ put: (part: string, mat: THREE.Material, geo: THREE.BufferGeometry, o?: { noCast?: boolean }) => void }} Kit */

/** The wandering edge: the ring's radius at angle index `i` of a step, 1 +/- a wobble (the same step is the same step every walk). */
const wob = (/** @type {number} */ i, /** @type {number} */ salt, /** @type {number} */ amt) => 1 + (hash01(i % SEG, salt, 31) - 0.5) * 2 * amt;

/** One open ring of side (a cone frustum) whose top and bottom edges wander, painted `hex`; `rx`, `rz` the foot's half-width and half-depth. */
function wall(/** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ k0, /** @type {number} */ k1, /** @type {number} */ salt, /** @type {number} */ amt, /** @type {number} */ hex, /** @type {{ jb?: number, jt?: number, sb?: number }} */ o = {}) {
  const g = new THREE.CylinderGeometry(1, 1, 1, SEG, 1, true, Math.PI / 2);
  const p = g.attributes.position;
  for (let v = 0; v < p.count; v++) {
    const top = p.getY(v) > 0, ang = Math.round(((Math.atan2(p.getZ(v), p.getX(v)) / (Math.PI * 2) + 1) % 1) * SEG) % SEG;
    const k = (top ? k1 : k0) * wob(ang, top ? salt + 7 : o.sb ?? salt, amt);
    p.setXYZ(v, p.getX(v) * k, top ? y1 + jit(ang, o.jt ?? 0, !!o.jt) : y0 + jit(ang, o.jb ?? 0, !!o.jb), p.getZ(v) * k);
  }
  g.scale(rx, 1, rz);
  g.computeVertexNormals();
  return K.paint(g, hex, hash01(salt, y0 * 9, 3) * 2 - 1);
}
/** The flat top of a step: a ring from `ki` to `ko` (fractions of the step's radius) at height y. */
function tread(/** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ y, /** @type {number} */ ki, /** @type {number} */ ko, /** @type {number} */ salt, /** @type {number} */ saltIn, /** @type {number} */ amt, /** @type {number} */ hex, /** @type {number} */ jsalt = 0) {
  const g = new THREE.RingGeometry(ki, ko, SEG, 1);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let v = 0; v < p.count; v++) {
    const ang = Math.round(((Math.atan2(p.getZ(v), p.getX(v)) / (Math.PI * 2) + 1) % 1) * SEG) % SEG;
    const w = wob(ang, Math.hypot(p.getX(v), p.getZ(v)) < (ki + ko) / 2 ? saltIn : salt, amt);
    p.setXYZ(v, p.getX(v) * w, y + jit(ang, jsalt, !!jsalt), p.getZ(v) * w);
  }
  g.scale(rx, 1, rz);
  g.computeVertexNormals();
  return K.paint(g, hex, hash01(salt, y * 9, 4) * 2 - 1);
}

/** The terraces, outside in: [half-width fraction, bottom y, top y, wall colour, tread colour]. The foot (a dark wet apron) comes first, the crown last. */
const STEPS = [
  [1.0, 0.0, 0.34, 0xa28b68, 0xcfc2a4], // the wet foot, dark where the run-off keeps it damp
  [0.9, 0.34, 0.74, 0xe3d3ac, 0xeadfc2], // pale cream silica
  [0.78, 0.74, 1.12, 0xc9794a, 0xe2cfa4], // rust, where iron stains the stone
  [0.62, 1.12, 1.55, 0xe6d9b4, 0xd9b97e], // cream again, an ochre tread
  [0.46, 1.55, 1.95, 0xd8a24e, 0xe6d9b4], // ochre
  [0.3, 1.95, CRATER_Y, 0xb9c8a0, 0xe8dcb8], // a green film of algae at the crown's lip
];

/** The big geyser's mound at (x, z), half-width `rx` and half-depth `rz` at the foot, put into the stage's kit. */
export function drawMound(/** @type {Kit} */ kit, /** @type {import('./hollowkit.js').Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz) {
  const put = (/** @type {THREE.BufferGeometry} */ g, noCast = false) => kit.put(noCast ? 'f' : 'b', M.paint, K.place(g, x, 0, z), { noCast });
  STEPS.forEach(([f, y0, y1, wallHex, treadHex], i) => {
    const next = STEPS[i + 1]?.[0] ?? 0.2, salt = 100 + i * 13;
    const last = i === STEPS.length - 1, jb = i ? 100 + (i - 1) * 13 : 0, jt = last ? 0 : salt, h = y1 - y0;
    put(wall(rx * f, rz * f, y0, y1, 1.0, 0.94, salt, 0.07, wallHex, { jb, jt }));
    // the rim lip hugs the wall (the same wobble, the same rise and sink, 1.4 % proud of it), so the ring is shut all the way round and never hides the colour below it
    put(wall(rx * f, rz * f, y1 - 0.07, y1 + 0.05, 0.94 + 0.06 * (0.07 / h) + 0.014, 0.954, salt, 0.07, 0xf1e8cd, { jb: jt, jt, sb: salt + 7 }));
    put(tread(rx * f, rz * f, y1, next / f * 1.0, 0.94, salt + 7, salt + 13, 0.07, treadHex, jt));
  });
  // the crater: a teal pool and a pale heart, and the dark throat under the plume
  const crater = (/** @type {number} */ s, /** @type {number} */ y, /** @type {number} */ hex) => put(K.paint(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2).scale(rx * 0.17 * s, 1, rz * 0.17 * s).translate(0, y, 0), hex, 0));
  crater(1, CRATER_Y + 0.02, 0x4f9a96);
  crater(0.62, CRATER_Y + 0.04, 0xb7e6dc);
  crater(0.3, CRATER_Y + 0.06, 0xf4fbf6);
  // fallen crust at the foot: a few chunks of broken sinter, each a different size, lying on the wet apron (shadows only fall on the cone itself)
  for (let i = 0; i < 4; i++) {
    const a = 0.5 + i * 1.6 + hash01(i, 1, 70) * 0.5, r = 1.02 + hash01(i, 2, 70) * 0.12, s = 0.3 + hash01(i, 3, 70) * 0.35;
    const g = new THREE.DodecahedronGeometry(s, 0).scale(1, 0.6, 1).rotateY(i * 1.7).translate(Math.cos(a) * rx * r, s * 0.3, Math.sin(a) * rz * r);
    put(K.paint(g, i % 2 ? 0xc6b48c : 0xd9c9a8, hash01(i, 4, 70)));
  }
}
