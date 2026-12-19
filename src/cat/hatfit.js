import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { SKULL } from './torso.js';

// What a hat is fitted to the head with (out of hats.js, so hatwreath.js can
// share it): the skull ellipsoid and its surface, the vertex-coloured geometry
// builders, and finish(), which merges a hat's parts into its one mesh.
/** @import { GridVertex, TubeOpts } from '../types/catwear.js' */

// The skull ellipsoid (model.js buildCat: ball(SKULL.R) scaled by SKULL.SCALE).
export const SA = SKULL.R * SKULL.SCALE[0];
export const SB = SKULL.R * SKULL.SCALE[1];
export const SC = SKULL.R * SKULL.SCALE[2];

/** @type {Map<THREE.ColorRepresentation, THREE.Color>} */ const colourCache = new Map();
export function rgb(/** @type {THREE.ColorRepresentation} */ hex) {
  if (hex instanceof THREE.Color) return hex;
  let c = colourCache.get(hex);
  if (!c) { c = new THREE.Color(hex); colourCache.set(hex, c); }
  return c;
}
export const mix = (/** @type {THREE.ColorRepresentation} */ a, /** @type {THREE.ColorRepresentation} */ b, /** @type {number} */ t) => rgb(a).clone().lerp(rgb(b), t);
export const shade = (/** @type {THREE.ColorRepresentation} */ hex, /** @type {number} */ k) => rgb(hex).clone().multiplyScalar(k);

// --- the skull ------------------------------------------------------------

const skullRho = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => Math.hypot(x / SA, y / SB, z / SC);
export function skullNormal(/** @type {THREE.Vector3} */ p) {
  return new THREE.Vector3(p.x / (SA * SA), p.y / (SB * SB), p.z / (SC * SC)).normalize();
}
// The skull's height over (x, z) (0 off the skull).
export const skullY = (/** @type {number} */ x, /** @type {number} */ z) => SB * Math.sqrt(Math.max(0, 1 - (x / SA) ** 2 - (z / SC) ** 2));
// A point near the skull carried radially onto it, then `d` out along the
// surface normal there. Returns [point, normal].
export function drape(/** @type {THREE.Vector3} */ q, d = 0) {
  const r = skullRho(q.x, q.y, q.z);
  const p = q.clone().divideScalar(r);
  const n = skullNormal(p);
  return [p.addScaledVector(n, d), n];
}
// The skull's ring at height y: azimuth phi 0 is the front (-z), +pi/2 is +x.
export function ringPoint(/** @type {number} */ phi, /** @type {number} */ y) {
  const s = Math.sqrt(Math.max(0, 1 - (y / SB) ** 2));
  return new THREE.Vector3(SA * s * Math.sin(phi), y, -SC * s * Math.cos(phi));
}
// The surface direction up the skull (toward the crown) at a point.
export function upSkull(/** @type {THREE.Vector3} */ p, /** @type {THREE.Vector3} */ n) {
  return new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
}

// --- geometry builders ----------------------------------------------------

// A grid of nu × nv vertices: f(i, j) -> { p: Vector3, c: colour, out?: Vector3 }.
// `out` hints which way that vertex's face should point; the winding is
// flipped if the hints disagree with it. Indexed, with position/normal/color.
/** @param {number} nu @param {number} nv @param {{ wrapU?: boolean, wrapV?: boolean }} opts @param {(i: number, j: number) => GridVertex} f */ export function grid(nu, nv, { wrapU = false, wrapV = false } = {}, f) {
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
  const iu = wrapU ? nu : nu - 1, jv = wrapV ? nv : nv - 1;
  for (let i = 0; i < iu; i++) {
    for (let j = 0; j < jv; j++) {
      const a = i * nv + j, b = ((i + 1) % nu) * nv + j;
      const c = ((i + 1) % nu) * nv + ((j + 1) % nv), d = i * nv + ((j + 1) % nv);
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
  if (vote < 0) flip(geo);
  return geo;
}
export function flip(/** @type {THREE.BufferGeometry} */ geo) {
  const ix = /** @type {THREE.BufferAttribute} */ (geo.index).array;
  for (let t = 0; t < ix.length; t += 3) { const s = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = s; }
  /** @type {THREE.BufferAttribute} */ (geo.index).needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// The same surface facing the other way (separate vertices, so each side
// keeps its own normals): a thin band that is seen from inside and out.
export function backFace(/** @type {THREE.BufferGeometry} */ geo) {
  const g = geo.clone();
  g.index = /** @type {THREE.BufferAttribute} */ (geo.index).clone();
  return flip(g);
}

// A tube through `centres` (Vector3[]), its section turned by `normals` (the
// skull normal under each centre): radius(i, a) and colour(i, a) per vertex.
/** @param {THREE.Vector3[]} centres @param {THREE.Vector3[]} normals @param {TubeOpts} opts */ export function tube(centres, normals, { closed = false, sides, radius, colour }) {
  const n = centres.length;
  const T = /** @type {THREE.Vector3[]} */ ([]), N = /** @type {THREE.Vector3[]} */ ([]), Bn = /** @type {THREE.Vector3[]} */ ([]);
  for (let i = 0; i < n; i++) {
    const a = centres[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = centres[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t = b.clone().sub(a).normalize();
    const bn = new THREE.Vector3().crossVectors(t, normals[i]).normalize();
    T.push(t); Bn.push(bn); N.push(new THREE.Vector3().crossVectors(bn, t).normalize());
  }
  return grid(n, sides, { wrapU: closed, wrapV: true }, (i, j) => {
    const a = (j / sides) * Math.PI * 2;
    const dir = N[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(Bn[i], Math.sin(a));
    return { p: centres[i].clone().addScaledVector(dir, radius(i, a)), c: colour(i, a), out: dir };
  });
}

// A small ball (any part with no seam to hide): SphereGeometry, its uv
// dropped, scaled, placed, and painted colour(y) by its unit-sphere height.
/** @param {number} r @param {number} w @param {number} h @param {THREE.Vector3} at @param {number[]} scale @param {THREE.ColorRepresentation | ((uy: number) => THREE.ColorRepresentation)} colour @param {(x: number, y: number, z: number) => number[]} [shape] */ export function blob(r, w, h, at, scale, colour, shape) {
  const geo = new THREE.SphereGeometry(r, w, h);
  geo.deleteAttribute('uv');
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const uy = p.getY(i) / r;
    if (shape) { const v = shape(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v[0], v[1], v[2]); }
    const c = rgb(typeof colour === 'function' ? colour(uy) : colour);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.scale(.../** @type {[number, number, number]} */ (scale));
  geo.translate(at.x, at.y, at.z);
  geo.computeVertexNormals();
  return geo;
}

export function finish(/** @type {string} */ id, /** @type {THREE.BufferGeometry[]} */ parts) {
  const geo = mergeGeometries(parts);
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true }));
  mesh.userData.hat = id;
  mesh.name = `hat:${id}`;
  return mesh;
}

// A ribbon bow at `at` facing out along `n`, `up` its up: two flattened
// loops either side, a knot, two short tails. Blobs, so it is round from
// every side; built along the axes, then turned into place.
/** @param {THREE.Vector3} at @param {THREE.Vector3} n @param {THREE.Vector3} up @param {THREE.ColorRepresentation} hex @param {number} size @param {boolean} simple */ export function bow(at, n, up, hex, size, simple) {
  const [w, h] = simple ? [5, 3] : [6, 4];
  const parts = [-1, 1].map((s) => blob(size, w, h, new THREE.Vector3(size * 0.2, size * 0.15, s * size * 0.95), [0.38, 0.62, 1.05],
    (uy) => mix(hex, shade(hex, 0.7), Math.max(0, -uy) * 0.8)));
  parts.push(blob(size * 0.42, w - 1, h - 1, new THREE.Vector3(size * 0.35, 0, 0), [0.7, 0.9, 0.9], shade(hex, 0.85)));
  if (!simple) for (const s of [-1, 1]) {
    parts.push(blob(size * 0.5, 4, 3, new THREE.Vector3(size * 0.25, -size * 0.75, s * size * 0.45), [0.3, 1.3, 0.55], shade(hex, 0.92)));
  }
  const z = new THREE.Vector3().crossVectors(n, up).normalize(), y = new THREE.Vector3().crossVectors(z, n).normalize();
  const m = new THREE.Matrix4().makeBasis(n.clone().normalize(), y, z).setPosition(at);
  for (const g of parts) { g.applyMatrix4(m); g.computeVertexNormals(); }
  return parts;
}

