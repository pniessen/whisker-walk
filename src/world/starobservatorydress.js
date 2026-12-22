// Star Observatory, stage b: the hill's dressing (look pass 2). Small round shrubs with a few pale night blossoms, low wind-bent trees leaning east, grey stones half in the grass,
// and the astronomer's corner beside the chart table: a small telescope on a tripod, a rug and three cushions. All in one lit bucket that casts no shadow (the caster budget is full),
// the blossoms in the kit's glow bucket; nothing new is solid. Every spot is seeded and checked: off the paths, clear of the solid things, the pond, the hedgehog's loop, the lanterns
// and the story's own places (the gate, the dome and its ring walk, the hut, the table, the pond), so the story's views stay clear.
import * as THREE from 'three';
import * as P from './starobservatoryplan.js';
import { HEDGEHOG } from './starobservatorylifeplan.js';
import { place } from './starobservatorykit.js';
import { mulberry32 } from '../rng.js';

/** @typedef {ReturnType<typeof import('./starobservatorykit.js').createKit>} Kit */
/** @typedef {{ x: number, z: number }} XZ */

const SHRUB = [0x355a48, 0x3f6650, 0x2f5242], CROWN = [0x2e4e40, 0x37584a], TRUNK = 0x6e5868, ROCK = [0x8f88a8, 0x7e7898, 0x9a94b2], BLOSSOM = [0xb8aee0, 0xd8d0f0, 0xa8c0e8];
const RUG = 0x8a4a5a, RUG_EDGE = 0xd9b25f, CUSHION = [0x5a6aa8, 0xa86a5a, 0x7a5a98], TUBE = 0xd4cfe6, BRASS = 0xd9b25f, LEG = 0x7a5a3a;
const SOLID = P.starobservatoryColliders();
const ROUTE = HEDGEHOG.route;
const SOLIDS = /** @type {{ x: number, z: number, r: number }[]} */ ([]); // filled by drawDressing, read by dressColliders

/** Distance from (x, z) to the hedgehog's closed loop. */
function routeGap(/** @type {number} */ x, /** @type {number} */ z) {
  let best = Infinity;
  ROUTE.forEach((a, i) => {
    const b = ROUTE[(i + 1) % ROUTE.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  });
  return best;
}
const KEEP = ['gate', 'dome', 'ring-walk', 'hut', 'chart-table', 'pond'];
const inStory = (/** @type {number} */ x, /** @type {number} */ z) => P.ZONES.some((k) => KEEP.includes(k.id) && Math.hypot(x - k.x, z - k.z) <= k.r + 0.5);

/** True when a thing of radius `r` may stand at (x, z): off the paths, clear of the solids, the pond, the loop, the story's places and the spots already `taken`. */
export function dressFree(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {XZ[]} */ taken) {
  return P.pathGap(x, z) > 1.2 + r && !SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4) && !P.inWater(x, z)
    && Math.hypot(Math.max(Math.abs(x - P.POND.x) - P.POND.w / 2, 0), Math.max(Math.abs(z - P.POND.z) - P.POND.h / 2, 0)) > 1.5 + r
    && routeGap(x, z) > 1.4 + r && !inStory(x, z) && Math.abs(x) < 33.4 - r && Math.abs(z) < 33.4 - r && !taken.some((t) => Math.hypot(x - t.x, z - t.z) < r + 1.4);
}

/** `n` seeded spots for things of radius `r`, between `inner` and `outer` metres from the hill's middle; each is added to `taken`. */
function spots(/** @type {number} */ n, /** @type {number} */ seed, /** @type {number} */ r, /** @type {number} */ inner, /** @type {number} */ outer, /** @type {XZ[]} */ taken) {
  const rnd = mulberry32(seed), out = /** @type {XZ[]} */ ([]);
  for (let k = 0; k < n * 40 && out.length < n; k++) {
    const a = rnd() * Math.PI * 2, d = inner + rnd() * (outer - inner), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (dressFree(x, z, r, taken)) { const s = { x, z }; out.push(s); taken.push(s); }
  }
  return out;
}

function drawShrubs(/** @type {Kit} */ kit, /** @type {XZ[]} */ taken) {
  const rnd = mulberry32(0x5b1);
  spots(16, 0x5b2, 0.7, 12, 33, taken).forEach((s, i) => {
    const k = 0.75 + rnd() * 0.5;
    kit.add('dress', place(new THREE.IcosahedronGeometry(0.7 * k, 0), s.x, 0.45 * k, s.z, { sy: 0.75, yaw: i }), SHRUB[i % 3], { noCast: true }); SOLIDS.push({ x: s.x + 0.2 * k, z: s.z + 0.1 * k, r: 0.85 * k });
    kit.add('dress', place(new THREE.IcosahedronGeometry(0.5 * k, 0), s.x + 0.45 * k, 0.32 * k, s.z + 0.25 * k, { sy: 0.8, yaw: i * 2 }), SHRUB[(i + 1) % 3], { noCast: true });
    for (let b = 0; b < 2; b++) { const a = rnd() * 6.283; kit.add('glow', place(new THREE.OctahedronGeometry(0.07, 0), s.x + Math.cos(a) * 0.5 * k, 0.7 * k, s.z + Math.sin(a) * 0.5 * k), BLOSSOM[(i + b) % 3], { glow: true, noCast: true }); }
  });
}

/** Low trees bent by the west wind: a trunk in two leaning pieces, the crown blown out flat to the east. */
function drawBentTrees(/** @type {Kit} */ kit, /** @type {XZ[]} */ taken) {
  const rnd = mulberry32(0xbe7);
  spots(5, 0xbe8, 1.4, 22, 32, taken).forEach((s, i) => {
    const h = 1.6 + rnd() * 0.6;
    kit.add('dress', place(new THREE.CylinderGeometry(0.12, 0.2, h, 5, 1, true), s.x + h * 0.12, h / 2, s.z, { roll: -0.25 }), TRUNK, { noCast: true }); SOLIDS.push({ x: s.x + h * 0.12, z: s.z, r: 0.45 });
    kit.add('dress', place(new THREE.CylinderGeometry(0.08, 0.12, h * 0.7, 5, 1, true), s.x + h * 0.45, h * 1.12, s.z, { roll: -0.7 }), TRUNK, { noCast: true });
    for (let c = 0; c < 3; c++) kit.add('dress', place(new THREE.IcosahedronGeometry(0.95 - c * 0.15, 0), s.x + h * 0.55 + c * 0.7, h * 1.35 - c * 0.18, s.z + (c - 1) * 0.35, { sy: 0.45, sx: 1.35, yaw: i + c }), CROWN[(i + c) % 2], { noCast: true });
  });
}

function drawRocks(/** @type {Kit} */ kit, /** @type {XZ[]} */ taken) {
  const rnd = mulberry32(0x70c);
  spots(10, 0x70d, 0.5, 8, 33, taken).forEach((s, i) => {
    const k = 0.35 + rnd() * 0.4;
    kit.add('dress', place(new THREE.DodecahedronGeometry(k, 0), s.x, k * 0.25, s.z, { sy: 0.55, yaw: rnd() * 3, roll: rnd() * 0.3 }), ROCK[i % 3], { noCast: true }); SOLIDS.push({ x: s.x, z: s.z, r: k });
  });
}

/** The astronomer's corner: the first free spot 6 to 9 m out from the chart table. */
export function astronomerSpot(/** @type {XZ[]} */ taken = []) {
  for (let d = 6.5; d < 9.5; d += 0.5) for (let k = 0; k < 24; k++) {
    const a = Math.PI * 0.25 + (k / 24) * Math.PI * 2, x = P.CHART_TABLE.x + Math.cos(a) * d, z = P.CHART_TABLE.z + Math.sin(a) * d;
    if (dressFree(x, z, 1.6, taken)) return { x, z };
  }
  return null;
}

function drawCorner(/** @type {Kit} */ kit, /** @type {XZ[]} */ taken) {
  const s = astronomerSpot(taken);
  if (!s) return;
  taken.push(s);
  const yaw = Math.atan2(P.CHART_TABLE.x - s.x, P.CHART_TABLE.z - s.z);
  kit.add('dress', place(new THREE.BoxGeometry(2.2, 0.03, 1.5), s.x, 0.02, s.z, { yaw }), RUG, { noCast: true });
  kit.add('dress', place(new THREE.BoxGeometry(2.36, 0.02, 1.66), s.x, 0.01, s.z, { yaw }), RUG_EDGE, { noCast: true });
  const fx = Math.cos(yaw), fz = -Math.sin(yaw); // along the rug's long side
  [-0.6, 0.05, 0.65].forEach((t, i) => kit.add('dress', place(new THREE.SphereGeometry(0.3, 7, 4), s.x + fx * t, 0.12, s.z + fz * t + 0.25 * (i - 1) * fx, { sy: 0.4, yaw: yaw + i }), CUSHION[i], { noCast: true }));
  // the small telescope on its tripod at the rug's end, looking up at the southern sky
  const tx = s.x - fx * 1.6, tz = s.z - fz * 1.6, top = 1.15;
  for (let l = 0; l < 3; l++) { const a = (l / 3) * Math.PI * 2; kit.add('dress', place(new THREE.CylinderGeometry(0.025, 0.035, 1.22, 4, 1, true), tx + Math.cos(a) * 0.22, top / 2, tz + Math.sin(a) * 0.22, { pitch: Math.sin(a) * 0.2, roll: -Math.cos(a) * 0.2 }), LEG, { noCast: true }); }
  kit.add('dress', place(new THREE.CylinderGeometry(0.09, 0.07, 1.1, 8, 1, true), tx, top + 0.22, tz + 0.1, { pitch: 0.9 }), TUBE, { noCast: true });
  kit.add('dress', place(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 8), tx, top + 0.56, tz + 0.53, { pitch: 0.9 }), BRASS, { noCast: true });
  kit.add('dress', place(new THREE.SphereGeometry(0.07, 6, 3), tx, top, tz), BRASS, { noCast: true }); SOLIDS.push({ x: tx, z: tz, r: 0.35 });
}

/** Dresses the hill: the corner first (it chooses its spot), then the trees, the shrubs and the stones. `taken` holds the lanterns' spots, so nothing stands in them. */
export function drawDressing(/** @type {Kit} */ kit, /** @type {XZ[]} */ taken) {
  const t = [...taken];
  SOLIDS.length = 0;
  drawCorner(kit, t); drawBentTrees(kit, t); drawShrubs(kit, t); drawRocks(kit, t);
}

/** The colliders of the last dressing drawn: the shrubs, the bent trunks, the stones and the telescope's tripod (test/solidprops.test.js: nothing big the cat can stand inside). */
export function dressColliders() { return SOLIDS.map((c) => ({ ...c })); }
