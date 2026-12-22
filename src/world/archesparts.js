// ARCHES: the drawing pieces (stage b's helpers). Every number comes from archesplan.js or a hash01 of the piece's own place: no Math.random, no clock.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './archesplan.js';
import { weather, chipRock } from './archesrock.js';

const _c = new THREE.Color();
const _d = new THREE.Color();

/** Paints a geometry in `hex` with sandstone strata: the colour eases toward `shade` in thin bands up the height (a bed of rock every ~0.55 m). */
export function strata(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, /** @type {number} */ shade, /** @type {number} */ salt, band = 0.55) {
  const g = K.paint(geo, hex, 0);
  const pos = g.attributes.position, col = g.attributes.color;
  _c.setHex(hex);
  _d.setHex(shade);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const k = 0.5 + 0.5 * Math.sin(y / band * 2.2 + salt) * 0.9 + (hash01(Math.round(y / band), salt, 3) - 0.5) * 0.5;
    const t = Math.min(1, Math.max(0, k)) * 0.75;
    col.setXYZ(i, _c.r + (_d.r - _c.r) * t, _c.g + (_d.g - _c.g) * t, _c.b + (_d.b - _c.b) * t);
  }
  return g;
}

/** A round-topped sandstone fin: a half cylinder along z (z0..z1, half-width `r`, height `h`) with a rounded half dome at each end, standing on the ground. */
export function finGeometries(/** @type {number} */ x, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ salt) {
  const body = new THREE.CylinderGeometry(1, 1, z1 - z0, 14, 4, true, 0, Math.PI); // the x >= 0 half, axis y
  body.rotateZ(Math.PI / 2); // the half now points up, the axis lies along -x
  body.rotateY(Math.PI / 2); // the axis lies along z
  K.place(body, x, 0, (z0 + z1) / 2, { sx: r, sy: h });
  const mkCap = (/** @type {number} */ z) => K.place(new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), x, 0, z, { sx: r, sy: h, sz: r });
  return [body, mkCap(z0), mkCap(z1)].map((g) => g.toNonIndexed());
}

/** A sweep along a half-ellipse (span `span`, height `h`) with a round section of radius `tube`, standing with both feet on the ground at (cx, cz); `depth` squashes it sideways into a slab; `yaw` turns it.
 *  Returned as three pieces (a foot, the crown, a foot) so the crown's underside is clear overhead (she walks under it) and each foot is its own solid thing with its collider. */
export function archGeometry(/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ span, /** @type {number} */ h, /** @type {number} */ tube, { depth = 1.4, yaw = 0 } = {}) {
  const N = 24, pts = [];
  for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI; pts.push(new THREE.Vector3(Math.cos(t) * span / 2, Math.max(-0.2, Math.sin(t) * h - (i === 0 || i === N ? 0.2 : 0)), 0)); }
  const k = pts.findIndex((p) => p.y >= 0.55 + tube); // the first point whose tube clears 0.55 m of air
  const cuts = k > 0 && k < N / 2 ? [pts.slice(0, k + 1), pts.slice(k, N - k + 1), pts.slice(N - k)] : [pts];
  return cuts.map((c, i) => K.place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), c.length * 2, i === 1 && cuts.length === 3 ? tube * 1.04 : tube, 10, false), cx, 0, cz, { sz: depth, yaw }).toNonIndexed()); // the crown a hair fatter: it caps the feet and shares no vertex with them
}

/** A lumpy rock sitting on the ground at (x, z): radius `r`, flattened to `squash`. */
export function rockBlob(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, squash = 0.7, lift = 0.6) {
  return K.blob(x, r * squash * lift, z, r, salt, { detail: 1, squash });
}

/** A flat painted disc on the ground (a dish, a patch). */
export function disc(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ y, seg = 18) {
  return K.place(new THREE.CircleGeometry(r, seg), x, y, z, { pitch: -Math.PI / 2 });
}

/** The ring of low stones round a crust garden (the plan's ring: a soft wall of cairns), as small stacks of two or three stones. */
export function cairn(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ salt, /** @type {number} */ hex) {
  const n = s > 0.4 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const r = s * (0.78 - i * 0.2), y = i * s * 0.42;
    kit.put('rocks', M.paint, weather(chipRock(K.blob(x + (hash01(x, z, salt + i) - 0.5) * 0.12, y + r * 0.36, z + (hash01(z, x, salt + i) - 0.5) * 0.12, r, salt + i, { squash: 0.7 }), x, z, salt + i, { band: 0.14 }), hex, P.LOOK.rockShade, salt + i, { band: 0.14, foot: 0.2 }));
  }
}

/** Where a drawn rim rock may stand (not on a path). */
export const offPath = (/** @type {number} */ x, /** @type {number} */ z, m = 1.2) => P.pathGap(x, z) > m;
