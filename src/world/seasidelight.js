import * as THREE from 'three';
import { footY } from './seasideplan.js';

// SEASIDE LIGHT AND COLOUR (beauty pass): the near world looks sunlit and solid.
// Two things only, both of the biggest solid things near the path:
//   1. the boulders are painted in their own vertex colours: darker toward the
//      foot (where they sit in the sand, dusted warm by it), a touch lighter on
//      top, a little deeper on the sides turned from the low west-north-west sun.
//      Shade is the SAME factor in red, green and blue, so grey stays grey. 0 new
//      triangles, 0 draw calls (one shared material for the seven).
//   2. one soft shade mesh (1 draw call, at most 36 triangles a pool): a faint,
//      round, soft-edged pool at the foot of each thing that really stands
//      there (boulders, the billboard's two legs, the three crates) so they
//      sit in the sand and do not hover on it. About 20% darker at the very
//      foot, gone within a metre. Black with a vertex alpha, so every channel
//      is multiplied alike (dusk and rain carry it along). Static: reduced
//      motion needs nothing. It draws from no random stream: the spots are the
//      beach's own props (seaside.js).
// LOW draws half the pools, LITE none (the rung, as seasidelife.js reads it).

const SIDES = 12;
const PEAK = 0.22; // darkest alpha, at the foot
const MID = 0.19; // at 55% of the radius
const LIFT = 0.012; // above the sand (the tide paint is at 0.011), below nothing that moves

/** @typedef {{ x: number, z: number, r: number, on?: number }} Pool */

/**
 * The pools, from the props' own positions.
 * @param {number[][]} rocks @param {number[][]} boxes @param {{ x: number, z: number, yaw: number }} billboard
 * @returns {Pool[]}
 */
export function seasidePools(rocks, boxes, billboard) {
  /** @type {Pool[]} */
  const out = [];
  for (const [x, z] of rocks) out.push({ x, z, r: 1.15 });
  const c = Math.cos(billboard.yaw), s = Math.sin(billboard.yaw);
  for (const lx of [-1.7, 1.7]) out.push({ x: billboard.x + lx * c, z: billboard.z - lx * s, r: 0.75 }); // a leg's local x, turned by the board's yaw
  for (const [x, z] of boxes) out.push({ x, z, r: 1.0 });
  return out;
}

/** How many pools a rung draws: all on the upper rungs, half on LOW, none on LITE. @param {number} rung @param {number} n */
export const poolsForRung = (rung, n) => (rung >= 5 ? 0 : rung >= 3 ? Math.ceil(n / 2) : n);

/**
 * One mesh of soft round pools. Each is a 12-sided fan and one ring (36 triangles).
 * @param {Pool[]} pools
 * @returns {THREE.Mesh | null}
 */
export function seasideShadeMesh(pools) {
  if (!pools.length) return null;
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ a) => { pos.push(x, y, z); col.push(0, 0, 0, a); };
  for (const p of pools) {
    const y = footY(p.x, p.z) + LIFT;
    const at = (/** @type {number} */ k, /** @type {number} */ f) => [p.x + Math.cos((k / SIDES) * Math.PI * 2) * p.r * f, p.z + Math.sin((k / SIDES) * Math.PI * 2) * p.r * f];
    for (let k = 0; k < SIDES; k++) {
      const [ax, az] = at(k, 0.55), [bx, bz] = at(k + 1, 0.55), [cx, cz] = at(k, 1), [dx, dz] = at(k + 1, 1);
      vert(p.x, y, p.z, PEAK); vert(bx, y, bz, MID); vert(ax, y, az, MID); // centre fan (counter-clockwise from above)
      vert(ax, y, az, MID); vert(bx, y, bz, MID); vert(dx, y, dz, 0);
      vert(ax, y, az, MID); vert(dx, y, dz, 0); vert(cx, y, cz, 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'seasideShade';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.renderOrder = 2;
  return mesh;
}

/**
 * Adds the shade mesh for a rung and returns its undo.
 * @param {THREE.Object3D} scene @param {number} rung @param {Pool[]} pools
 */
export function addSeasideShade(scene, rung, pools) {
  const mesh = seasideShadeMesh(pools.slice(0, poolsForRung(rung, pools.length)));
  if (!mesh) return () => {};
  scene.add(mesh);
  return () => { scene.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); };
}

const SUN = new THREE.Vector3(-36, 15, -24).normalize();
const DUST = [0.86, 0.78, 0.6]; // the sand's own warm colour, at the foot
/**
 * Paints the boulders the beach already has (the dodecahedra at `spots`).
 * @param {THREE.Object3D} scene @param {number[][]} spots @returns {number} how many were painted
 */
export function paintSeasideRocks(scene, spots) {
  const rocks = /** @type {THREE.Mesh[]} */ (scene.children.filter((o) => /** @type {THREE.Mesh} */ (o).isMesh && /** @type {THREE.Mesh} */ (o).geometry?.type === 'DodecahedronGeometry'
    && spots.some(([x, z]) => Math.hypot(o.position.x - x, o.position.z - z) < 0.01)));
  if (!rocks.length) return 0;
  const mat = /** @type {THREE.MeshStandardMaterial} */ (rocks[0].material).clone();
  mat.vertexColors = true;
  const n = new THREE.Vector3();
  for (const r of rocks) {
    const pos = r.geometry.attributes.position;
    const nor = r.geometry.attributes.normal;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const h = Math.max(0, (r.position.y + pos.getY(i)) / 0.8); // 0 at the sand, 1 near the top
      n.fromBufferAttribute(nor, i);
      const side = 0.9 + 0.1 * THREE.MathUtils.clamp(n.dot(SUN) * 1.6 + 0.4, 0, 1); // the sides turned from the sun, a little deeper
      const foot = THREE.MathUtils.smoothstep(h, 0, 0.9); // 0 at the foot, 1 above it
      const k = side * (0.74 + 0.34 * foot); // the same factor in red, green and blue
      const dust = 0.38 * (1 - foot); // sand blown up the foot of the stone
      for (let c = 0; c < 3; c++) col[i * 3 + c] = k * (1 + (DUST[c] - 1) * dust);
    }
    r.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    r.material = mat;
  }
  return rocks.length;
}
