/** @import { Hex, Cover, BackAnchor, GridVert, LatheRow } from '../types/catfound.js' */ import * as THREE from 'three';
import { TORSO, deformTorso, shellInflate } from './torso.js';
import { CAPE } from './cape.js';

// THE BACK'S SURFACE AND THE LITTLE MESH BUILDERS shared by the back items
// (backitems.js) and the hood (hood.js): colours, the outer surface (fur, coat
// shell or cape) and an anchor on it, and the vertex-coloured grid and lathe.
// A leaf module, so neither of those two imports the other for them.

// How far an item's lowest vertex sits off the surface it rests on (m, in
// the body-scaled frame).
export const SEAT = 0.0025;

const colourCache = /** @type {Map<Hex, THREE.Color>} */ (new Map());
export function rgb(/** @type {Hex} */ hex) {
  if (hex instanceof THREE.Color) return hex;
  let c = colourCache.get(hex);
  if (!c) { c = new THREE.Color(hex); colourCache.set(hex, c); }
  return c;
}
export const mix = (/** @type {Hex} */ a, /** @type {Hex} */ b, /** @type {number} */ t) => rgb(a).clone().lerp(rgb(b), t);
export const shade = (/** @type {Hex} */ hex, /** @type {number} */ k) => rgb(hex).clone().multiplyScalar(k);

// --- the surface ----------------------------------------------------------

export const smooth = (/** @type {number} */ e0, /** @type {number} */ e1, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const coverK = (/** @type {number} */ uy, /** @type {Cover} */ cover) => (cover === 'fur' ? 1 : cover === 'shell' ? shellInflate(uy) : shellInflate(uy) * CAPE.inflate);

// The outer surface over the undeformed unit direction u, body-local (before
// the body's scale): the fur (torso.js torsoSurface), a coat shell (inflated
// by shellInflate, as model.js coatShell) or the cape's cloth (model.js
// capePoint: the shell's inflation, CAPE.inflate more, and its hem flared out
// sideways — nothing on the back, where the flare is 0).
export function coverLocal(/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz, /** @type {Cover} */ cover, /** @type {THREE.Vector3} */ out) {
  const [x, y, z] = deformTorso(ux, uy, uz);
  const k = TORSO.R * coverK(uy, cover);
  out.set(x * k, y * k, z * k);
  if (cover === 'cape') out.x += Math.sign(ux) * CAPE.flare * smooth(0.3, -0.2, uy);
  return out;
}
const _u = new THREE.Vector3();
export function coverScaled(/** @type {THREE.Vector3} */ u, /** @type {Cover} */ cover, /** @type {readonly number[]} */ bodyScale, out = new THREE.Vector3()) {
  _u.copy(u).normalize();
  return coverLocal(_u.x, _u.y, _u.z, cover, out).multiply(_v3(bodyScale));
}
const _sv = new THREE.Vector3();
export const _v3 = (/** @type {ArrayLike<number>} */ a) => _sv.set(a[0], a[1], a[2]);

// The point on the outer surface over the unit direction `dir`, in the
// body-SCALED frame (divide by bodyScale to enter the body's own frame), its
// outward normal, and the forward tangent there (toward the head, -z, made
// perpendicular to the normal). `lift` moves the point out along the normal.
export function backAnchor(/** @type {readonly number[]} */ dir, /** @type {{ bodyScale: readonly number[], cover?: Cover }} */ { bodyScale, cover = 'fur' }, lift = 0) {
  const u = new THREE.Vector3(...dir).normalize();
  const at = coverScaled(u, cover, bodyScale);
  const t1 = new THREE.Vector3().crossVectors(u, Math.abs(u.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  const t2 = new THREE.Vector3().crossVectors(u, t1).normalize();
  const e = 1e-3;
  const a = coverScaled(u.clone().addScaledVector(t1, e), cover, bodyScale).sub(at);
  const b = coverScaled(u.clone().addScaledVector(t2, e), cover, bodyScale).sub(at);
  const n = new THREE.Vector3().crossVectors(a, b).normalize();
  if (n.dot(at) < 0) n.negate();
  const fwd = new THREE.Vector3(0, 0, -1).addScaledVector(n, n.z).normalize();
  at.addScaledVector(n, lift);
  return { at, n, fwd };
}

// The item frame on an anchor: x to the side, y = n out of the back, z toward
// the tail.
export function frameOf(/** @type {BackAnchor} */ anchor) {
  const y = anchor.n.clone().normalize();
  const z = anchor.fwd.clone().negate().normalize();
  const x = new THREE.Vector3().crossVectors(y, z).normalize();
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(anchor.at);
}

// --- geometry builders ----------------------------------------------------

// A grid of nu × nv vertices: f(i, j) -> { p, c, out? }; `out` hints which
// way the faces point (the winding is flipped if the hints disagree).
/** @param {number} nu @param {number} nv @param {{ wrapU?: boolean }} opts @param {(i: number, j: number) => GridVert} f */ export function grid(nu, nv, { wrapU = false } = {}, f) {
  const pos = new Float32Array(nu * nv * 3), col = new Float32Array(nu * nv * 3);
  const hints = /** @type {[number, THREE.Vector3][]} */ ([]);
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const k = i * nv + j, v = f(i, j), c = rgb(v.c);
      pos[k * 3] = v.p.x; pos[k * 3 + 1] = v.p.y; pos[k * 3 + 2] = v.p.z;
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
      if (v.out) hints.push([k, v.out]);
    }
  }
  const idx = [];
  const iu = wrapU ? nu : nu - 1;
  for (let i = 0; i < iu; i++) {
    for (let j = 0; j < nv - 1; j++) {
      const a = i * nv + j, b = ((i + 1) % nu) * nv + j, c = ((i + 1) % nu) * nv + j + 1, d = i * nv + j + 1;
      idx.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return orient(geo, hints);
}
export function orient(/** @type {THREE.BufferGeometry} */ geo, /** @type {[number, THREE.Vector3][]} */ hints) {
  if (!hints.length) return geo;
  const n = geo.attributes.normal;
  let vote = 0;
  for (const [k, out] of hints) vote += n.getX(k) * out.x + n.getY(k) * out.y + n.getZ(k) * out.z;
  if (vote < 0) {
    const ix = /** @type {THREE.BufferAttribute} */ (geo.index).array;
    for (let t = 0; t < ix.length; t += 3) { const s = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = s; }
    geo.computeVertexNormals();
  }
  return geo;
}

// A lathe round `axis` from `base`: rows [t, r, colour] (t along the axis).
export function lathe(/** @type {LatheRow[]} */ rows, /** @type {number} */ sides, /** @type {THREE.Vector3} */ base, /** @type {THREE.Vector3} */ axis) {
  const a = axis.clone().normalize();
  const u = new THREE.Vector3().crossVectors(a, Math.abs(a.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
  const w = new THREE.Vector3().crossVectors(a, u);
  return grid(sides, rows.length, { wrapU: true }, (i, j) => {
    const th = (i / sides) * Math.PI * 2, [t, r, c] = rows[j];
    const out = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(w, Math.sin(th));
    return { p: base.clone().addScaledVector(a, t).addScaledVector(out, r), c, out: r > 1e-4 ? out : null };
  });
}
