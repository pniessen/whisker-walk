// =============================================================================
// DUNE OASIS: THE SAND. One heightfield (dunesplan.js duneY) drawn as one vertex-coloured mesh with the sand texture on it: ripples, a darker lee face, packed tracks and camp floor,
// damp sand at the pool. No extra meshes for the dunes. The colour is baked from the height function, so a dune reads as a dune even in flat light.
// =============================================================================

import * as THREE from 'three';
import { litMaterial, repeatFor } from '../render/materials.js';
import * as P from './dunesplan.js';
import { runDist } from './dunesboardplan.js';

const _a = new THREE.Color();
const _b = new THREE.Color();
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// The trodden tracks between the places (a line of packed sand, a little darker and pinker than the dune).
export const TRACKS = Object.freeze([
  [[0, 33], [-3, 28], [-9, 22], [-15, 19]], // the court to the camp
  [[0, 33], [5, 28], [12, 23], [17, 19]], // the court to the pool
  [[-15, 19], [-6, 21], [4, 22], [12, 20]], // the camp to the pool along the low swell
  [[25, 11], [27, 2], [29, -8], [30, -17]], // the pool up to the gate
]);
/** @param {number} x @param {number} z */
export function trackDist(x, z) {
  let best = 1e9;
  for (const line of TRACKS) {
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i]; const [bx, bz] = line[i + 1];
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)));
    }
  }
  return best;
}

/** The sand's colour at (x, z) into out[0..2]. */
/** @param {number} x @param {number} z @param {number[]} out */
export function sandColour(x, z, out) {
  const e = 0.6;
  const y = P.duneY(x, z);
  const gx = (P.duneY(x + e, z) - P.duneY(x - e, z)) / (2 * e); // rising towards +x is the windward back; falling is the lee face
  const gz = (P.duneY(x, z + e) - P.duneY(x, z - e)) / (2 * e);
  _a.setHex(P.LOOK.sand);
  const lee = smooth(0.06, 0.4, -gx); // the steeper face in the lee (east) takes the rose-ochre shade
  const back = smooth(0.04, 0.3, gx); // the sunny back is a little paler
  _a.lerp(_b.setHex(P.LOOK.lee), lee * 0.9);
  _a.lerp(_b.setHex(0xf0d298), back * 0.4);
  _a.multiplyScalar(1 + 0.22 * Math.max(-1, Math.min(1, gx * 2.4))); // the sun's side bright, the lee side dark, whatever the light
  _a.lerp(_b.setHex(0xb98a60), smooth(0.2, 0.5, Math.abs(gz)) * 0.25 * (1 - lee)); // the flanks of a ridge
  // wind ripples: crest lines run north-south across the wind, bending a little; strongest on the gentle sunny back, gone on the flats and tracks
  const warp = 1.4 * Math.sin(z * 0.23 + 0.6) + 0.7 * Math.sin(z * 0.07 + x * 0.05);
  const rip = Math.sin(x * 1.75 + warp);
  const slid = 1 - smooth(1.8, 3.8, runDist(x, z)); // the three slide runs (dunesboardplan.js): the board has smoothed the sand into a band, no ripples
  const ripMask = ((1 - smooth(0.25, 0.5, Math.hypot(gx, gz))) * smooth(0.02, 0.1, Math.hypot(gx, gz)) * 0.9 + 0.1) * (1 - 0.9 * slid);
  _a.multiplyScalar(1 + 0.11 * rip * ripMask + 0.02 * Math.sin(x * 0.5 + z * 0.37));
  // a slow patchwork: paler pans and warmer drifts
  _a.lerp(_b.setHex(0xf3e2b6), 0.18 * smooth(-0.2, 0.6, Math.sin(x * 0.083 + 1) * Math.sin(z * 0.071 - 0.5)));
  // the camp floor and the arrival court are trodden flat, the tracks too
  _a.lerp(_b.setHex(P.LOOK.packed), 0.7 * (1 - smooth(P.CAMP.r - 1, P.CAMP.r + 2, Math.hypot(x - P.CAMP.x, z - P.CAMP.z))));
  _a.lerp(_b.setHex(P.LOOK.packed), 0.45 * (1 - smooth(P.COURT.r - 2, P.COURT.r + 1, Math.hypot(x - P.COURT.x, z - P.COURT.z))));
  _a.lerp(_b.setHex(0x9a6c40), 0.8 * (1 - smooth(0.5, 1.9, trackDist(x, z)))); // (the caravan's way: trodden hard and dark, with a pale scuffed edge)
  _a.lerp(_b.setHex(0xefd9a6), 0.3 * smooth(1.5, 2.1, trackDist(x, z)) * (1 - smooth(2.1, 3.2, trackDist(x, z))));
  _a.lerp(_b.setHex(0x8f6d4c), 0.5 * smooth(0.5, 0.85, Math.sin(x * 0.19 + 1.3) * Math.sin(z * 0.23 + 0.4)) * (1 - lee) * (1 - slid)); // gravel lag: dark pebbly pans between the dunes
  _a.multiplyScalar(1 + 0.05 * Math.sin(z * 1.1 + x * 0.12 + Math.sin(x * 0.3)) * (1 - slid)); // long faint wind streaks
  _a.lerp(_b.setHex(0xe9cf98), 0.3 * slid); // (slid sand: pale, polished)
  // the gate's apron of flagstones' dust
  _a.lerp(_b.setHex(0xd8bd8e), 0.4 * (1 - smooth(5, 9, Math.hypot(x - P.GATE.x, z - P.GATE.z))));
  // the pool: damp sand round it, darker still at the water's edge, a green stain on the shore
  const pd = Math.min(8, Math.max(0, poolEdgeDist(x, z)));
  _a.lerp(_b.setHex(P.LOOK.wet), 0.8 * (1 - smooth(0.2, 2.8, pd)));
  _a.lerp(_b.setHex(0x8f9a58), 0.35 * (1 - smooth(0.6, 4.5, pd)) * smooth(0.3, 0.9, 0.5 + 0.5 * Math.sin(x * 0.9 + z * 0.7)));
  // the far dunes beyond the walk go rosier and paler, so distance reads as warm haze
  const out2 = Math.max(P.DUNES_BOUNDS.minX - x, 0, x - P.DUNES_BOUNDS.maxX, P.DUNES_BOUNDS.minZ - z, 0, z - P.DUNES_BOUNDS.maxZ);
  if (out2 > 0) _a.lerp(_b.setHex(0xd9a47a), 0.45 * smooth(0, 30, out2) * (0.6 + 0.4 * lee));
  if (y < -0.01) _a.multiplyScalar(0.9);
  out[0] = _a.r; out[1] = _a.g; out[2] = _a.b;
}
/** Distance from the pool's water edge (negative inside it), the cheap way: the ellipse's own scale. */
/** @param {number} x @param {number} z */
function poolEdgeDist(x, z) {
  const c = Math.cos(P.POOL.yaw); const s = Math.sin(P.POOL.yaw);
  const u = ((x - P.POOL.x) * c + (z - P.POOL.z) * s) / P.POOL.rx;
  const v = (-(x - P.POOL.x) * s + (z - P.POOL.z) * c) / P.POOL.rz;
  return (Math.hypot(u, v) - 1) * Math.min(P.POOL.rx, P.POOL.rz);
}

/** The grid lines of one axis: a fine 1.2 m grid through the walk, coarser lines out to the edge of the drawn sand. */
/** @param {number} min @param {number} max */
function lines(min, max) {
  const half = P.GROUND_SIZE / 2;
  const out = [-half, -half * 0.82, -half * 0.67, -half * 0.55, min - 6, min - 3];
  const n = Math.round((max - min) / 1.2);
  for (let i = 0; i <= n; i++) out.push(min + ((max - min) * i) / n);
  out.push(max + 3, max + 6, half * 0.55, half * 0.67, half * 0.82, half);
  return out;
}

/** The drawn sand's own height at (x, z): the mesh is a grid split along alternating diagonals, so a ribbon laid flat on it follows the cell's two triangles, not the smooth function the cat walks on. */
const grid = /** @type {{ x: number[] | null, z: number[] | null }} */ ({ x: null, z: null });
/** @param {number} x @param {number} z */
export function meshY(x, z) {
  const gridX = grid.x ??= lines(P.DUNES_BOUNDS.minX, P.DUNES_BOUNDS.maxX);
  const gridZ = grid.z ??= lines(P.DUNES_BOUNDS.minZ, P.DUNES_BOUNDS.maxZ);
  const at = (/** @type {number[]} */ a, /** @type {number} */ v) => { let i = 0; while (i < a.length - 2 && a[i + 1] <= v) i++; return i; };
  const i = at(gridX, x); const j = at(gridZ, z);
  const x0 = gridX[i]; const x1 = gridX[i + 1]; const z0 = gridZ[j]; const z1 = gridZ[j + 1];
  const u = (x - x0) / (x1 - x0); const v = (z - z0) / (z1 - z0);
  const ya = P.duneY(x0, z0); const yb = P.duneY(x1, z0); const yc = P.duneY(x0, z1); const yd = P.duneY(x1, z1);
  if ((i + j) % 2 === 0) return u + v <= 1 ? ya + u * (yb - ya) + v * (yc - ya) : yd + (1 - u) * (yc - yd) + (1 - v) * (yb - yd); // diagonal b-c
  return u >= v ? ya + u * (yb - ya) + v * (yd - yb) : ya + u * (yd - yc) + v * (yc - ya); // diagonal a-d
}

export function groundGeometry() {
  const xs = lines(P.DUNES_BOUNDS.minX, P.DUNES_BOUNDS.maxX);
  const zs = lines(P.DUNES_BOUNDS.minZ, P.DUNES_BOUNDS.maxZ);
  const nx = xs.length; const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const rgb = [0, 0, 0];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      pos[k * 3] = xs[i]; pos[k * 3 + 1] = P.duneY(xs[i], zs[j]); pos[k * 3 + 2] = zs[j];
      sandColour(xs[i], zs[j], rgb);
      col[k * 3] = rgb[0]; col[k * 3 + 1] = rgb[1]; col[k * 3 + 2] = rgb[2];
      uv[k * 2] = xs[i] / P.GROUND_SIZE + 0.5; uv[k * 2 + 1] = 0.5 - zs[j] / P.GROUND_SIZE;
    }
  }
  const index = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i; const b = a + 1; const c = a + nx; const d = c + 1;
      // the diagonal runs the way the ridge does (north-south), so a crest line is not sawn across
      if ((i + j) % 2 === 0) index.push(a, c, b, b, c, d); else index.push(a, c, d, a, d, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function drawGround() {
  const m = new THREE.Mesh(groundGeometry(), litMaterial(0xffffff, { vertexColors: true, roughness: 0.96, surface: 'sand', repeat: repeatFor('sand', P.GROUND_SIZE, P.GROUND_SIZE) }));
  m.name = 'dunes:ground';
  m.receiveShadow = true;
  Object.assign(m.userData, { ground: true, noCast: true, noContactShadow: true, noMerge: true });
  return m;
}
