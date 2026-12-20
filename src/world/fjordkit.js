// Fjord Harbour: the drawing kit's small parts (materials, a rock wedge under a ramp, a painted flat sheet). The painting itself is hollowkit.js's (one colour a piece, merged by bucket). No random number.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';

/** The place's materials: lit painted, unlit painted (the windows), the two see-through ones for the falls and their spray, and the far one (no fog: the ridges carry their own haze). */
export function fjordMaterials() {
  const far = new THREE.MeshBasicMaterial({ vertexColors: true });
  far.fog = false;
  return {
    paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    far,
    falls: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.86, depthWrite: false, side: THREE.DoubleSide }),
    mist: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false }),
  };
}

/** Adds the kit's merged meshes to the scene; the ones that cast nothing are tagged `noCast` (the walk's shadow sweep, render/rig.js, leaves them out). */
export function addKit(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit) {
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
}

/** A wedge of rock under a strip of the walk's ground: its top runs from (x0, z0) at y0 to (x1, z1) at y1, `w` wide, its foot `bot` under it. Non-indexed, every quad faced outward. */
export function wedge(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y1, /** @type {number} */ w, bot = -0.05) {
  const len = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / len) * (w / 2), nz = ((x1 - x0) / len) * (w / 2);
  const V = [[x0 + nx, y0, z0 + nz], [x0 - nx, y0, z0 - nz], [x1 - nx, y1, z1 - nz], [x1 + nx, y1, z1 + nz]];
  const B = V.map(([x, , z]) => [x, bot, z]);
  const c = [(x0 + x1) / 2, (y0 + y1) / 4 + bot / 2, (z0 + z1) / 2]; // an inside point, to face every quad outward
  /** @type {number[]} */ const pos = [];
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const out = n[0] * (a[0] - c[0]) + n[1] * (a[1] - c[1]) + n[2] * (a[2] - c[2]) >= 0;
    pos.push(...a, ...(out ? b : d), ...(out ? d : b));
  };
  const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number[]} */ e) => { tri(a, b, d); tri(a, d, e); };
  quad(V[0], V[1], V[2], V[3]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(V[i], V[j], B[j], B[i]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A flat sheet laid on the ground (y) between the points of a left and a right edge, as triangles: the water's channel. `edges` is [[z, halfWidth], ...] from south to north. */
export function channelGeometry(/** @type {number[][]} */ edges, /** @type {number} */ y) {
  /** @type {number[]} */ const pos = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const [za, wa] = edges[i], [zb, wb] = edges[i + 1];
    pos.push(-wa, y, za, wb, y, zb, -wb, y, zb, -wa, y, za, wa, y, za, wb, y, zb); // up-facing (counter-clockwise from above)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
