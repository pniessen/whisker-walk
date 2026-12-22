// =============================================================================
// THE REEF: THE FIRST VIEW (a finishing pass on what a child sees in the first ten seconds: the spawn, the return arch and the way north). ONE merged,
// vertex-coloured mesh 'reef:firstview' (one draw, no caster, no collider, no light, no motion: nothing of it ever moves, so reduced motion shows the same).
//   * THE ARCH GROWS: both pillars wear colonies of round coral lumps (pink, orange, violet, gold) climbing from the foot, each lump sunk into the stone;
//     the lintel has a crown of low lumps between the five crayons and a fringe of sea-lettuce hanging from its front face; rubble lies at each foot.
//   * THE WAY IS FRAMED: low reef outcrops (a rock sunk in the sand, coral lumps on it, a tuft of eelgrass from ONE root) stand to the sides of the way,
//     never on it; two anemones and a rock pile sit at the ladder's foot, so the ladder stands in something.
// Nature is true: a warm shallow sand-and-rock reef: brain and bubble corals, eelgrass and sea anemones all live together on a sunlit rocky sand rim.
// Placement is fixed numbers plus hash01 (no random draw, no clock). High: all pieces; low rung: every second piece; lite rung: nothing.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './reefplan.js';
import { hash01 } from './reefhash.js';
import { paint, shadePaint, COL, STONES } from './reefparts.js';

const SALT = 0x66697673;
export const FIRSTVIEW = Object.freeze({ maxTriangles: 1500, pillarLumps: 8, crown: 4, fringe: 18, wayClear: 2.6 });
/** The outcrops beside the way: [x, z, scale]. Every one is well off the middle line of the way (|x| >= 3.6) and away from the spawn, the ladder foot's landing and the arch's pillars. */
export const OUTCROPS = Object.freeze([
  [-4.4, 33.4, 1.25], [-4.2, 26.6, 1.45], [4.3, 27.0, 1.5], [-8.4, 20.2, 1.5], [7.6, 21.0, 1.4],
].map((k) => Object.freeze(k)));
export const ANEMONES = Object.freeze([[4.15, 33.0]].map((k) => Object.freeze(k)));
export const LADDER_ROCKS = Object.freeze([[4.3, 32.0, 0.34], [4.95, 32.5, 0.28]].map((k) => Object.freeze(k)));

const _c = new THREE.Color();
const gy = (/** @type {number} */ x, /** @type {number} */ z) => P.reefY(x, z);
const LUMP = [0xdc7a8c, 0xe08e5a, 0x9c70b4, 0xdcbc62, 0xdc7a8c, 0xe08e5a];

/** A rounded lump (an icosahedron), centred where given, squashed to `flat` of its height. @param {number} x @param {number} y @param {number} z @param {number} r @param {number} hex @param {number} [flat] */
function lump(x, y, z, r, hex, flat = 0.85) {
  const g = new THREE.IcosahedronGeometry(r, 0).scale(1, flat, 1).rotateY(hash01(Math.round(x * 100 + z * 37), SALT) * 6.28).translate(x, y, z);
  return paint(g, hex);
}
/** A low dome of coral (a brain or a bubble head). With `ph` it grows out of a pillar's side (its crown pointing along the heading `ph`, 0 = the path's way), else up from the sand; its rim is sunk into what it grows on. */
function dome(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number | null} */ ph = null) {
  const g = new THREE.SphereGeometry(r, 7, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1);
  const p = paint(g, hex);
  const pos = p.attributes.position; const col = p.attributes.color; // the rim runs darker and the crown paler, like a living head
  for (let v = 0; v < pos.count; v++) { const k = 0.78 + 0.34 * Math.min(1, pos.getY(v) / (r * 0.8)); col.setXYZ(v, Math.min(1, col.getX(v) * k), Math.min(1, col.getY(v) * k), Math.min(1, col.getZ(v) * k)); }
  if (ph === null) p.rotateY(hash01(Math.round(x * 100 + z * 37), SALT) * 6.28).translate(x, y - r * 0.12, z);
  else p.rotateX(Math.PI / 2).rotateY(ph).translate(x - Math.sin(ph) * r * 0.15, y, z - Math.cos(ph) * r * 0.15);
  return p;
}
/** A rock sunk in the sand. @param {number} x @param {number} z @param {number} r @param {number} k */
function rock(x, z, r, k) {
  const g = new THREE.IcosahedronGeometry(r, 0).scale(1, 0.62, 0.9 + 0.2 * hash01(k, SALT + 1)).rotateY(hash01(k, SALT + 2) * 6.28).translate(x, gy(x, z) + r * 0.2, z);
  return paint(g, STONES[k % STONES.length]);
}
/** One blade of eelgrass or sea-lettuce: a tapered ribbon of `segs` segments that leans and curves, dark at the root and bright at the tip (two-sided material). */
function ribbon(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ w, /** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ base, /** @type {number} */ tip, segs = 3) {
  const pos = []; const col = []; const idx = [];
  const a = new THREE.Color(base); const b = new THREE.Color(tip);
  // the ribbon lies across the lean's side, so it is seen from the front
  const px = -az; const pz = ax; const pl = Math.hypot(px, pz) || 1;
  for (let s = 0; s <= segs; s++) {
    const u = s / segs;
    const half = (w / 2) * (s === segs ? 0 : 1 - 0.6 * u);
    const cx = x + ax * h * u * u; const cz = z + az * h * u * u; const cy = y + h * (1 - 0.25 * u * u) * u;
    _c.copy(a).lerp(b, u);
    for (const sgn of s === segs ? [0] : [-1, 1]) { pos.push(cx + (px / pl) * half * sgn, cy, cz + (pz / pl) * half * sgn); col.push(_c.r, _c.g, _c.b); }
    if (s < segs - 1) { const i = s * 2; idx.push(i, i + 1, i + 3, i, i + 3, i + 2); } else if (s === segs - 1) { const i = s * 2; idx.push(i, i + 1, i + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const n = g.toNonIndexed(); g.dispose(); n.computeVertexNormals();
  n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
  return n;
}
/** A tuft of eelgrass: `n` blades from ONE root a few centimetres wide, fanned out. @param {number} x @param {number} z @param {number} n @param {number} k @param {number} [s] */
function tuft(x, z, n, k, s = 1) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + hash01(k * 31 + i, SALT + 3) * 0.8;
    const r = 0.035;
    const h = (0.7 + 0.5 * hash01(k * 17 + i, SALT + 4)) * (0.5 + 0.5 * s);
    const lean = 0.18 + 0.22 * hash01(k * 13 + i, SALT + 5);
    out.push(ribbon(x + Math.cos(a) * r, gy(x, z) - 0.02, z + Math.sin(a) * r, h, 0.1 * s + 0.02, Math.cos(a) * lean, Math.sin(a) * lean, 0x1f6a3a, 0x8fd470));
  }
  return out;
}
/** A sea anemone: a short column with a crown of tentacles. @param {number} x @param {number} z @param {number} k */
function anemone(x, z, k) {
  const y = gy(x, z);
  const out = [paint(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 7, 1).translate(x, y + 0.13, z), 0xd8708a)];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + hash01(k + i, SALT + 6) * 0.3;
    const tx = Math.cos(a) * 0.12; const tz = Math.sin(a) * 0.12;
    out.push(paint(new THREE.ConeGeometry(0.05, 0.32, 3, 1).translate(0, 0.15, 0).rotateZ(-Math.cos(a) * 0.5).rotateX(Math.sin(a) * 0.5).translate(x + tx, y + 0.27, z + tz), i % 3 ? 0xf2a0b0 : 0xf8dcc8));
  }
  return out;
}

/** Every piece of the first view, as a list of geometry lists (each piece stands on its own; the low rung keeps every second one). */
export function firstViewPieces() {
  /** @type {THREE.BufferGeometry[][]} */ const pieces = [];
  const A = P.ARCH; const px = A.w / 2 - 0.35;
  // ---- the pillars: colonies of lumps climbing the front and the outer side, sunk into the stone
  for (const sx of [-1, 1]) {
    const cx = A.x + sx * px;
    const base = gy(cx, A.z);
    const rad = (/** @type {number} */ y) => 0.65 - 0.15 * (y / A.h); // the pillar's radius at a height (it tapers)
    // moss sleeves: ragged bands of green round the pillar's front and outer side (a partly open ring, a hair outside the stone)
    for (let i = 0; i < 3; i++) { // three long, overlapping, different-greens bands (so there are no even stripes), high ones thinner
      const y0 = 0.05 + i * 1.0 + hash01(i + sx * 7, SALT + 16) * 0.25; const hgt = 0.95 - 0.1 * i + 0.3 * hash01(i + sx * 3, SALT + 17);
      const mid = (hash01(i * 5 + sx, SALT + 18) - 0.5) * 0.9 + sx * 0.8; // from straight at the path (+z) toward the outer side
      const arc = 2.6 + 1.0 * hash01(i + 60, SALT + 19);
      const g = new THREE.CylinderGeometry(rad(y0 + hgt) * 1.01 + 0.01, rad(y0) * 1.01 + 0.01, hgt, 7, 1, true, mid - arc / 2, arc);
      pieces.push([paint(g.translate(cx, base + y0 + hgt / 2, A.z), [0x4a7a50, 0x6a8f5a, 0x3f7048][i])]);
    }
    // the colonies: low domes of coral that grow out of the stone and the moss, big low down and smaller up, each colour in a pair
    for (let i = 0; i < FIRSTVIEW.pillarLumps; i++) {
      const y = 0.35 + (i / (FIRSTVIEW.pillarLumps - 1)) * 2.45 + (hash01(i + sx * 2, SALT + 7) - 0.5) * 0.2;
      const ph = (hash01(i * 3 + sx, SALT + 8) - 0.5) * 1.5 + sx * 0.6; // from straight at the path (+z) out toward the outer side
      const r = (0.34 - 0.14 * (y / 3.0)) * (0.8 + 0.4 * hash01(i + 40, SALT + 9));
      const R = rad(y) * 0.92;
      const pick = LUMP[(Math.floor(i / 2) + (sx > 0 ? 2 : 0)) % LUMP.length];
      pieces.push([dome(cx + Math.sin(ph) * R, base + y, A.z + Math.cos(ph) * R, r, pick, ph)]);
    }
    // rubble at the foot (the pillar's collider is r 0.5: these are small, and lie just outside it)
    for (let j = 0; j < 2; j++) {
      const a = 0.3 + j * 0.9;
      const x = cx + Math.sin(a * sx) * 0.8; const z = A.z + Math.cos(a) * 0.8;
      pieces.push([rock(x, z, 0.2 + 0.1 * hash01(j + sx * 5, SALT + 10), j + (sx > 0 ? 4 : 0))]);
    }
  }
  // ---- the lintel: a crown of low lumps on its top, and sea-lettuce hanging from its front face
  const top = gy(A.x, A.z) + A.h + 0.1 + 0.3;
  for (let i = 0; i < FIRSTVIEW.crown; i++) {
    const x = A.x - 2.35 + (i + 0.5) * (4.7 / FIRSTVIEW.crown);
    const z = A.z + (hash01(i, SALT + 11) - 0.5) * 0.5;
    pieces.push([dome(x, top, z, 0.14 + 0.1 * hash01(i, SALT + 12), LUMP[(i + 2) % LUMP.length])]);
  }
  for (let i = 0; i < FIRSTVIEW.fringe; i++) {
    const x = A.x - 2.35 + (i + 0.5) * (4.7 / FIRSTVIEW.fringe);
    const h = 0.6 + 0.9 * hash01(i, SALT + 13);
    pieces.push([ribbon(x, top - 0.5, A.z + A.depth / 2 + 0.02, -h, 0.11, 0.05 * Math.sin(i * 2.1), -0.2, 0x2f7a46, 0x7fc070, 2)]);
  }
  // ---- the outcrops beside the way
  OUTCROPS.forEach(([x, z, s], k) => {
    pieces.push([rock(x, z, 0.36 * s, k)]);
    for (let i = 0; i < 4; i++) { // domes of two colours growing from the rock's foot, the big ones first (each rim sunk in the sand)
      const a = k * 1.3 + i * 1.6;
      const d = (0.3 + 0.1 * i) * s;
      const lx = x + Math.cos(a) * d; const lz = z + Math.sin(a) * d;
      pieces.push([dome(lx, gy(lx, lz), lz, (0.3 - 0.04 * i) * s, LUMP[(k + (i >> 1) * 2) % LUMP.length])]);
    }
    pieces.push(tuft(x - 0.55 * s, z + 0.4 * s, 7, k, s));
  });
  // ---- the ladder's foot
  for (const [x, z, r] of LADDER_ROCKS) pieces.push([rock(x, z, r, Math.round(x * 10))]);
  ANEMONES.forEach(([x, z], k) => pieces.push(anemone(x, z, k + 1)));
  return pieces;
}

/** @param {{ scene: THREE.Scene, rung?: 'high' | 'low' | 'lite', reducedMotion?: boolean }} ctx */
export function createReefFirstView({ scene, rung = 'high' }) {
  if (rung === 'lite') return { mesh: null, triangles: 0, dispose() {} };
  const pieces = firstViewPieces().filter((_, i) => rung !== 'low' || i % 2 === 0);
  const merged = mergeGeometries(pieces.flat().map((g) => { g.deleteAttribute('uv'); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
  shadePaint(merged);
  const mesh = new THREE.Mesh(merged, litMaterial(0xffffff, { vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }));
  mesh.name = 'reef:firstview'; mesh.userData.noCast = true; mesh.userData.noMerge = true; mesh.userData.noContactShadow = true;
  mesh.castShadow = false; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.updateMatrix();
  scene.add(mesh);
  return { mesh, triangles: merged.attributes.position.count / 3, dispose() { scene.remove(mesh); merged.dispose(); mesh.material.dispose(); } };
}
