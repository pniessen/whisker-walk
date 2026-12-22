// =============================================================================
// MARRAKECH SOUK, beauty pass "light and color": the soft touch of shade where things meet the paving, and a few warm patches of sun. Loaded with the lazy stage (soukstageb.js calls addSoukShade), never at start-up.
// WHY THESE: the sun is low (render/rig.js SUN_POSITION is -36, 15, -24), so everything that stands on the paving throws its shade to the south-east, long and soft, and the lane's cool floor stays warm. What casts here:
//   * the four potted orange trees (the biggest: a long soft shade across the flags, a darker touch at the pot, and warm flecks of sun through the leaves);
//   * the fountain's basin (a shade on the tiles on its far side and a close contact at its foot);
//   * the shop counters in the lane, the courtyard's jars, the crate, the jar rack and the awning beside the stair, the gate's two posts and the arcade's nearest posts.
// Shade keeps the paving's own colour: a warm deeper tan on the cream flags, never grey, mauve or olive, and at most about a tenth darker. Nothing is drawn where nothing casts it; no band runs along a wall.
// ONE merged vertex-colour mesh (one draw call), round fans of 12 rim points with a soft rim (alpha 0 at the edge), no light, no shadow map, no collider, no clock, no random number (hash01 of the place), nothing moves,
// so reduced motion holds the same still frame. LOW draws every other decal, LITE none.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './soukplan.js';
import { groundRung } from './soukground.js';

export const SH = Object.freeze({ maxTris: 500, sides: 12, y: 0.058 });
const TOWARD = Object.freeze({ x: 36 / Math.hypot(36, 24), z: 24 / Math.hypot(36, 24) }); // away from the sun
const SHADE = 0xb98a54, WARM = 0xffe9b0; // the deeper tan of the same paving, and the sun's own warm light

/** @typedef {{ g: number, x: number, z: number, rx: number, rz: number, yaw: number, a: number, hex: number, core?: number }} Decal */

/** The plan: every decal, most visible first, in groups of one (so the lower rung keeps every other one). */
export function shadePlan() {
  /** @type {Decal[]} */ const out = [];
  const put = (/** @type {Omit<Decal, 'g' | 'hex'> & { hex?: number }} */ d) => { if (shadeTris([...out, { hex: SHADE, ...d, g: out.length }]) <= SH.maxTris) out.push({ hex: SHADE, ...d, g: out.length }); };
  const yaw = Math.atan2(TOWARD.x, TOWARD.z);
  /** A long shade thrown to the south-east from something of radius r and height h, starting at its foot. */
  const cast = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ a, /** @type {number} */ k = 1) => {
    const len = (r + Math.min(h * 1.3, 3.2)) * k;
    put({ x: x + TOWARD.x * len * 0.5, z: z + TOWARD.z * len * 0.5, rx: len * 0.85 + 0.2, rz: r * 1.15 + 0.15, yaw, a, core: r > 0.8 ? 0.55 : 0 });
  };
  const contact = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ a) => put({ x: x + TOWARD.x * r * 0.25, z: z + TOWARD.z * r * 0.25, rx: r * 1.3, rz: r * 1.15, yaw, a });
  const trees = P.orangeTrees();
  for (const t of trees) cast(t.x, t.z, 0.95 * t.s, 2.1 * t.s, 0.56); // the crowns' shade
  for (const t of trees) contact(t.x, t.z, 0.55 * t.s, 0.42); // the pot's own touch
  const F = P.FOUNTAIN;
  cast(F.x, F.z, F.r + 0.2, 1.2, 0.5, 0.9);
  put({ x: F.x - TOWARD.x * 0.1, z: F.z - TOWARD.z * 0.1, rx: F.r + 0.95, rz: F.r + 0.95, yaw, a: 0.2 }); // the basin's foot, all round, soft
  for (const s of P.SHOPS) { const sd = s.side === 'W' ? -1 : 1; cast(sd * 2.8, s.z, 0.5, 0.9, 0.28, 0.9); } // the counters in the shop mouths
  for (const j of P.jars().slice(0, 5)) cast(j.x, j.z, j.s * 0.9, j.s * 2, 0.3, 0.9);
  for (const c of P.CLIMB) contact(-12.6, c.z, 0.6, 0.28); // the crate, the jar rack and the awning's post beside the stair
  cast(-12.6, P.CLIMB[2].z, 0.9, 2.9, 0.22, 0.9); // the striped cloth over the stair's foot
  for (const sd of [-1, 1]) contact(P.GATE.x + sd * P.GATE.wide / 2, P.GATE.z, 0.5, 0.26); // the gate's posts
  for (const t of trees.slice(0, 3)) for (let k = 0; k < 2; k++) { // flecks of sun through the leaves, inside the shade
    const ang = hash01(t.x, t.z, 60 + k) * 6.28, d = (0.9 + 0.9 * hash01(t.x, t.z, 70 + k)) * t.s;
    put({ x: t.x + TOWARD.x * 1.2 * t.s + Math.cos(ang) * d * 0.5, z: t.z + TOWARD.z * 1.2 * t.s + Math.sin(ang) * d * 0.5, rx: 0.3 * t.s, rz: 0.22 * t.s, yaw: ang, a: 0.26, hex: WARM });
  }
  for (const z of [-12, -18, -24]) contact(10.8, z, 0.3, 0.2); // the arcade's nearest posts
  return Object.freeze(out.map((d) => Object.freeze(d)));
}

/** The decals a tier draws: all, every other one on the low rung, none on the bare one. */
export function shadeFor(/** @type {readonly Decal[]} */ plan, /** @type {unknown} */ tier) {
  const rung = groundRung(tier);
  if (rung === 'lite') return [];
  if (rung === 'low') return plan.filter((d) => d.g % 2 === 0);
  return plan;
}

export const shadeTris = (/** @type {readonly Decal[]} */ plan) => plan.reduce((n, d) => n + (d.core ? 3 : 1) * SH.sides, 0); // a fan is 12 triangles; one with a flat core is 36

const _c = new THREE.Color();
/** Round fans with a soft rim, vertex colour with alpha, in one geometry. */
export function shadeGeometry(/** @type {readonly Decal[]} */ decals) {
  /** @type {number[]} */ const pos = [], col = [];
  for (const d of decals) {
    const cs = Math.cos(d.yaw), sn = Math.sin(d.yaw);
    _c.setHex(d.hex);
    /** @type {number[][]} */ const rim = [];
    for (let i = 0; i < SH.sides; i++) {
      const a = (i / SH.sides) * Math.PI * 2, wob = 0.94 + 0.12 * hash01(i, d.g, 311), lx = Math.cos(a) * d.rx * wob, lz = Math.sin(a) * d.rz * wob;
      rim.push([d.x + lx * sn + lz * cs, d.z + lx * cs - lz * sn]);
    }
    const k = d.core ?? 0;
    for (let i = 0; i < SH.sides; i++) {
      const p = rim[i], q = rim[(i + 1) % SH.sides];
      if (!k) { pos.push(d.x, SH.y, d.z, p[0], SH.y, p[1], q[0], SH.y, q[1]); col.push(_c.r, _c.g, _c.b, d.a, _c.r, _c.g, _c.b, 0, _c.r, _c.g, _c.b, 0); continue; }
      const pm = [d.x + (p[0] - d.x) * k, d.z + (p[1] - d.z) * k], qm = [d.x + (q[0] - d.x) * k, d.z + (q[1] - d.z) * k]; // a flat core out to k of the radius, then the soft fall to the rim
      pos.push(d.x, SH.y, d.z, pm[0], SH.y, pm[1], qm[0], SH.y, qm[1], pm[0], SH.y, pm[1], p[0], SH.y, p[1], q[0], SH.y, q[1], pm[0], SH.y, pm[1], q[0], SH.y, q[1], qm[0], SH.y, qm[1]);
      const A = [_c.r, _c.g, _c.b, d.a], Z = [_c.r, _c.g, _c.b, 0];
      col.push(...A, ...A, ...A, ...A, ...Z, ...Z, ...A, ...Z, ...A);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** Adds the one mesh to the scene (none on the bare rung) and returns it (or null). `tier` is the walk's tier or a rung name.
 * @param {THREE.Scene} scene @param {unknown} tier */
export function addSoukShade(scene, tier) {
  const decals = shadeFor(shadePlan(), tier);
  if (!decals.length) return null;
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(shadeGeometry(decals), material);
  mesh.name = 'soukshade:decals';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(mesh);
  return mesh;
}
