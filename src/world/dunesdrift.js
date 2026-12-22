// =============================================================================
// DUNE OASIS beauty pass: wind and motion, the drifting leaflets. A date palm sheds its old leaflets all year, and a breeze carries them off: a few narrow folded blades, 12 to 15 cm long, the
// green of a young leaflet or the straw of a dry one, lift from the palms' crowns, tumble slowly down the wind (east, as the dunes' backs run and the blown sand goes) and settle on the sand,
// each in its own time. One InstancedMesh (one draw call, 4 triangles a leaflet). LOW draws half, LITE none; reduced motion draws none (a leaflet would hang in mid-air).
// Seeded by hash01 of the leaflet's number and its round; clock-driven (the walk's own second), no random number, no collider, no light. `driftAt` is pure.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';
import { boardColliders } from './dunesboardplan.js';

export const LEAFLETS = Object.freeze({ high: 22, low: 11, lite: 0 });
export const LEAFLET_TRIS = 4;
const WIND = Object.freeze({ x: Math.cos(0.12), z: Math.sin(0.12) }); // the lee: the same way the blown sand goes (duneslife.js)
const TONES = Object.freeze([0xb9a85a, 0xc9b873, 0x8ea24c, 0xa89452, 0xd3c28a]); // dry straw and young green

/** @type {{ x: number, z: number, r: number }[] | null} */ let SOLIDS = null;
/** The crown of palm k: where its fronds spring (the stem's top, leaning as the palm leans). */
function crownOf(/** @type {number} */ k) {
  const p = P.PALMS[k % P.PALMS.length];
  const off = p.lean * p.h * P.LEAN_K;
  const x = p.x + Math.cos(p.dir) * off; const z = p.z + Math.sin(p.dir) * off;
  return { x, z, y: P.duneY(x, z) - 0.1 + p.h * 0.92 };
}

/** Leaflet i at walk second t: where it is, how big (0 while unseen), and how it is turned. Pure. Each round it springs from another palm and falls 6 to 13 m downwind over 9 to 16 seconds. */
export function driftAt(/** @type {number} */ i, /** @type {number} */ t) {
  const len = 9 + 7 * hash01(i, 1, 41);
  const q = t / len + hash01(i, 2, 41);
  const round = Math.floor(q); const u = q - round;
  const from = crownOf(Math.floor(hash01(i, round, 43) * P.PALMS.length));
  const run = 6 + 7 * hash01(i, round, 47);
  const sx = from.x + (hash01(i, round, 53) - 0.5) * 1.4; const sz = from.z + (hash01(i, round, 59) - 0.5) * 1.4;
  const at = (/** @type {number} */ k) => { const side = Math.sin(k * 6.5 + i) * 0.9 * k; return { x: sx + WIND.x * run * k - WIND.z * side, z: sz + WIND.z * run * k + WIND.x * side }; }; // (it wanders across the wind as it comes down)
  const { x, z } = at(u);
  const ground = P.inPool(x, z) ? 0.08 : P.duneY(x, z) + 0.05; // (on the pool it floats on the water, whose top is 0.062)
  const y = ground + Math.max(0, from.y - ground) * (1 - u) ** 1.6 + 0.12 * Math.sin(u * 17 + i * 1.7) * (1 - u); // a slow fall with a little lift in the puffs
  const solids = SOLIDS ??= [...P.dunesColliders(), ...boardColliders()];
  const lands = [0.7, 0.8, 0.9, 1].every((k) => { const e = at(k); return solids.every((c) => Math.hypot(e.x - c.x, e.z - c.z) > c.r + 0.25) && Math.abs(e.x) < 46 && Math.abs(e.z) < 40; }); // (a round whose last stretch would cross a rock, a tent or the edge is not shown)
  const grow = lands ? Math.min(1, u / 0.06, (1 - u) / 0.1) : 0;
  const size = (0.12 + 0.03 * hash01(i, 3, 61)) * grow;
  return { x, y, z, size, yaw: u * (4 + 5 * hash01(i, 4, 67)) + hash01(i, 5, 71) * 6.28, roll: 1.1 * Math.sin(u * 9 + i * 2.3), pitch: 0.7 * Math.sin(u * 7.3 + i) };
}

/** The leaflet: a lanceolate blade folded along its midrib, one unit long, pointing along +z, lying flat (two faces: the material draws both). */
export function leafletGeometry() {
  const B = [0, 0, -0.5]; const T = [0, 0.012, 0.5]; const M = [0, -0.03, 0.02]; const L = [-0.2, 0.05, -0.06]; const R = [0.2, 0.05, -0.06];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...B, ...L, ...M, ...M, ...L, ...T, ...B, ...M, ...R, ...M, ...T, ...R]), 3));
  g.computeVertexNormals();
  return g;
}

/** The leaflets of one walk: `object` is null where none are drawn (LITE, reduced motion). */
export function createDrift(/** @type {{ quality: 'high' | 'low' | 'lite', reducedMotion?: boolean }} */ o) {
  const n = o.reducedMotion ? 0 : LEAFLETS[o.quality];
  if (n === 0) return { object: /** @type {THREE.InstancedMesh | null} */ (null), count: 0, triangles: 0, drawCalls: 0, update(/** @type {number} */ _t) {}, dispose() {} };
  const geo = leafletGeometry();
  const mat = litMaterial(0xffffff, { roughness: 0.8, side: THREE.DoubleSide, emissive: 0x5a5230 }) // (a leaflet seen from below against the sky is lit through, never black);
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = 'dunes:drift';
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) mesh.setColorAt(i, c.setHex(TONES[Math.floor(hash01(i, 6, 73) * TONES.length)]));
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(0, 0, 0, 'YXZ'); const sc = new THREE.Vector3(); const ps = new THREE.Vector3();
  const paint = (/** @type {number} */ t) => {
    for (let i = 0; i < n; i++) {
      const d = driftAt(i, t);
      e.set(d.pitch, d.yaw, d.roll);
      mesh.setMatrixAt(i, m4.compose(ps.set(d.x, d.y, d.z), q.setFromEuler(e), sc.set(d.size, d.size, d.size)));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  paint(0);
  return { object: mesh, count: n, triangles: n * LEAFLET_TRIS, drawCalls: 1, update: paint, dispose() { geo.dispose(); mat.dispose(); mesh.dispose(); } };
}
