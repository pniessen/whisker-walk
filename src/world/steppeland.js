// =============================================================================
// STEPPE: THE LAND (the landing's drawing). One vertex-coloured heightfield for the grass (steppeground.js steppeY: flat but for the rise), a 5 m grid through the walk and coarse
// lines out to the edge of the drawn ground; the plan's three tints (the pale dry rise, the green river flat, the yellow-grey fold) and the dry tall-grass band at the edge are baked
// into the vertex colours. Then the river as one ribbon along the plan's S-bend. The tracks are the trail mesh (pathribbon.js) laid over the grass on the plan's paths.
// Seeded, no clock, no random number.
// =============================================================================

import * as THREE from 'three';
import { litMaterial, repeatFor } from '../render/materials.js';
import * as P from './steppeplan.js';
import * as G from './steppeground.js';

const _a = new THREE.Color();
const _b = new THREE.Color();
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const CELL = 5;
const camp = P.ZONES.find((z) => z.id === 'camp') ?? P.ZONES[0];

/** The grass's colour at (x, z) into out[0..2]: the base dry gold-green, drifted to the plan's tints. */
export function grassColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ out) {
  const L = P.LOOK;
  _a.setHex(L.grass);
  const drift = 0.5 + 0.5 * Math.sin(x * 0.045 + Math.sin(z * 0.031) * 2.2) * Math.cos(z * 0.052 - x * 0.019); // broad pale and golden drifts
  _a.lerp(_b.setHex(0xc4b868), 0.35 * drift);
  _a.multiplyScalar(1 + 0.05 * Math.sin(x * 0.31 + z * 0.23) * Math.sin(z * 0.27 - x * 0.13)); // a faint mottle
  const river = G.riverNearest(x, z).d;
  _a.lerp(_b.setHex(L.flatTint), 0.85 * (1 - smooth(P.RIVER.w * 0.5, P.RIVER.w * 2.6, river))); // the green river flat
  _a.lerp(_b.setHex(L.foldTint), 0.8 * (1 - smooth(camp.r * 0.8, camp.r * 1.9, Math.hypot(x - camp.x, z - camp.z)))); // the yellow-grey fold
  _a.lerp(_b.setHex(L.riseTint), 0.7 * smooth(0, P.RISE.h * 0.9, G.riseY(x, z))); // the pale dry rise
  const out2 = G.outside(x, z);
  if (out2 > 0) _a.lerp(_b.setHex(0xb59f5a), 0.7 * smooth(0, 20, out2)); // the edge's band of taller dry grass
  out[0] = _a.r; out[1] = _a.g; out[2] = _a.b;
}

/** The grid lines of one axis: 5 m through the walk, coarser lines out to the drawn ground's edge. */
function lines(/** @type {number} */ min, /** @type {number} */ max) {
  const m = G.GROUND_MARGIN;
  const out = [min - m, min - m * 0.7, min - m * 0.45, min - m * 0.25, min - m * 0.1];
  const n = Math.round((max - min) / CELL);
  for (let i = 0; i <= n; i++) out.push(min + ((max - min) * i) / n);
  out.push(max + m * 0.1, max + m * 0.25, max + m * 0.45, max + m * 0.7, max + m);
  return out;
}

export function groundGeometry() {
  const B = P.STEPPE_BOUNDS;
  const xs = lines(B.minX, B.maxX);
  const zs = lines(B.minZ, B.maxZ);
  const nx = xs.length; const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const rgb = [0, 0, 0];
  const w = B.maxX - B.minX + 2 * G.GROUND_MARGIN;
  const d = B.maxZ - B.minZ + 2 * G.GROUND_MARGIN;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      pos[k * 3] = xs[i]; pos[k * 3 + 1] = G.steppeY(xs[i], zs[j]); pos[k * 3 + 2] = zs[j];
      grassColour(xs[i], zs[j], rgb);
      col[k * 3] = rgb[0]; col[k * 3 + 1] = rgb[1]; col[k * 3 + 2] = rgb[2];
      uv[k * 2] = (xs[i] - B.minX + G.GROUND_MARGIN) / w; uv[k * 2 + 1] = 1 - (zs[j] - B.minZ + G.GROUND_MARGIN) / d;
    }
  }
  const index = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i; const b = a + 1; const c = a + nx; const e = c + 1;
      if ((i + j) % 2 === 0) index.push(a, c, b, b, c, e); else index.push(a, c, e, a, e, b);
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
  const B = P.STEPPE_BOUNDS;
  const w = B.maxX - B.minX + 2 * G.GROUND_MARGIN;
  const d = B.maxZ - B.minZ + 2 * G.GROUND_MARGIN;
  const m = new THREE.Mesh(groundGeometry(), litMaterial(0xffffff, { vertexColors: true, roughness: 0.96, surface: 'grass', repeat: repeatFor('grass', w, d) }));
  m.name = 'steppe:ground';
  m.receiveShadow = true;
  Object.assign(m.userData, { ground: true, noCast: true, noContactShadow: true, noMerge: true });
  return m;
}

// The river's five lanes across: a damp muddy lip just past the water's edge, a pale shallow edge and a deeper middle (vertex colours), so the bank is soft and the water has depth.
const RIVER_TONES = Object.freeze({ lip: 0x7e8758, shallow: 0xa3b8b4, deep: 0x5f8299 });
/** The river as one flat ribbon along the plan's S-bend (its middle line, its width), a hair over the grass, left open where the ford's flat stones and track cross it (the track is drawn on the grass). */
export function drawRiver() {
  const pts = G.riverSpine(2.5);
  const ford = G.fordDeck();
  const fx = ford.x2 - ford.x1;
  const fz = ford.z2 - ford.z1;
  const atFord = (/** @type {{ x: number, z: number }} */ p) => {
    const t = clamp01(((p.x - ford.x1) * fx + (p.z - ford.z1) * fz) / (fx * fx + fz * fz));
    return Math.hypot(p.x - (ford.x1 + fx * t), p.z - (ford.z1 + fz * t)) < ford.halfW + 0.8;
  };
  const half = P.RIVER.w / 2;
  const lanes = [[half + 0.7, 0.025, RIVER_TONES.lip], [half, 0.03, RIVER_TONES.shallow], [0, 0.03, RIVER_TONES.deep], [-half, 0.03, RIVER_TONES.shallow], [-half - 0.7, 0.025, RIVER_TONES.lip]];
  const tone = lanes.map(([, , hex]) => new THREE.Color(hex));
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  const index = [];
  const L = lanes.length;
  const norm = (/** @type {number} */ dx, /** @type {number} */ dz) => { const l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const [nx, nz] = norm(b.x - a.x, b.z - a.z);
    const sway = Math.sin(i * 0.7) * 0.25 + Math.sin(i * 0.23) * 0.2; // the bank wanders a little, never inside the walk's water band
    lanes.forEach(([off, y], k) => {
      const o = k === 0 || k === L - 1 ? off + Math.sign(off) * Math.max(0, sway) : off;
      pos.push(pts[i].x + nx * o, y, pts[i].z + nz * o);
      col.push(tone[k].r, tone[k].g, tone[k].b);
    });
    if (i > 0 && !atFord(pts[i]) && !atFord(pts[i - 1])) for (let k = 0; k < L - 1; k++) { const p0 = (i - 1) * L + k, p1 = i * L + k; index.push(p0, p1, p0 + 1, p0 + 1, p1, p1 + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, litMaterial(0xffffff, { vertexColors: true, roughness: 0.22, metalness: 0 }));
  mesh.name = 'steppe:river';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return mesh;
}
