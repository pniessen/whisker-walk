// =============================================================================
// HARVEST HOLLOW (beauty pass: the first view). What a young reader sees when she arrives on the cart lane: a bare olive meadow and a smooth brown band. A farm lane in an
// unmown autumn hollow really grows a verge of tall dry grass either side (timothy and fescue gone straw-coloured, with green still at the root), thickest where the wheels
// do not go, and thinning out across the meadow; and the leaf heaps are skirted by the leaves they shed. So: one merged mesh of grass tufts (blades bent over, dark at the
// root, pale at the tip, a few with a seed head) in the verge and the near meadow, and fallen leaves round each heap's foot so the heaps sit in the grass instead of on it.
// One draw call, about 1,400 triangles, no collider, no light, no motion (reduced motion is the same still frame). Seeded only (hash01). Part of the lazy stage:
// hollowstageb.js calls draw; the life hook calls thin() with the tier (LOW keeps about half, LITE none).
// =============================================================================
import * as THREE from 'three';
import * as P from './hollowplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { tierLevel } from './hollowrockbark.js'; import { onCorner } from './hollowcorners.js'; // the nature corners keep the grass off their ground

export const FV = Object.freeze({ tufts: 120, blades: 9, leavesPerHeap: 9, name: 'hollow-fv:grass' });

const inBounds = (/** @type {number} */ x, /** @type {number} */ z, m = 1.5) => { const B = P.HOLLOW_BOUNDS; return x > B.minX + m && x < B.maxX - m && z > B.minZ + m && z < B.maxZ - m; };
const colliders = P.hollowColliders();
/** A spot is free when it is in the place, off every path (by `gap` metres) and outside every collider (by `m` metres). */
function free(/** @type {number} */ x, /** @type {number} */ z, gap = 0.3, m = 0.5) {
  if (!inBounds(x, z) || P.pathGap(x, z) < gap || onCorner(x, z)) return false;
  return !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + m);
}
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** The grass tufts: most hug the cart lane's two edges between the green and the arrival, the rest thin out across the near meadow. Seeded, so every walk is the same. */
export function tuftPlan() {
  /** @type {{ x: number, z: number, h: number, yaw: number, tone: number, seed: boolean }[]} */ const out = [];
  for (let i = 0; i < 1400 && out.length < FV.tufts; i++) {
    const verge = hash01(i, 1, 801) < 0.62;
    let x, z;
    if (verge) { // along the lane's edge: 0.35 to 1.4 m outside it
      const side = hash01(i, 2, 802) < 0.5 ? -1 : 1;
      x = side * (1.5 + 0.35 + hash01(i, 3, 803) ** 1.5 * 1.05);
      z = 2.6 + hash01(i, 4, 804) * 27;
    } else { // across the meadow either side, mostly near the lane
      x = (hash01(i, 5, 805) - 0.5) * 2 * (3 + hash01(i, 6, 806) * 11);
      z = 6 + hash01(i, 7, 807) * 23;
    }
    x = r2(x); z = r2(z);
    if (!free(x, z)) continue;
    const near = Math.max(0, 1 - Math.abs(z - 26) / 30); // taller and fuller near the arrival
    out.push({ x, z, h: r2(0.32 + hash01(i, 8, 808) * 0.22 + near * 0.06), yaw: r2(hash01(i, 9, 809) * 6.28), tone: r2(hash01(i, 10, 810)), seed: hash01(i, 11, 811) < 0.45 });
  }
  return out;
}

/** The fallen leaves round each heap's foot: [x, z, yaw, size, tone] flat on the grass, just outside the heap's solid circle. */
export function skirtPlan() {
  /** @type {{ x: number, z: number, yaw: number, s: number, tone: number }[]} */ const out = [];
  P.LEAF_PILES.forEach((p, h) => {
    for (let k = 0; k < FV.leavesPerHeap; k++) {
      const a = hash01(h, k, 820) * 6.28, d = p.r + 0.12 + hash01(h, k, 821) * 0.7;
      const x = r2(p.x + Math.cos(a) * d), z = r2(p.z + Math.sin(a) * d);
      if (!free(x, z, 0.2, 0.05)) continue;
      out.push({ x, z, yaw: r2(hash01(h, k, 822) * 6.28), s: r2(0.14 + hash01(h, k, 823) * 0.03), tone: r2(hash01(h, k, 824)) });
    }
  });
  return out;
}

const STRAW = [0xe6d27e, 0xdcc874, 0xd2cc78, 0xe8d58a], ROOT = [0x9a9440, 0x8f9440, 0x9c9242], SEED = 0xd9b45a;
const LEAVES = [0xe0a830, 0xeab640, 0xd8782c, 0xe0a830, 0xcf6a2a];
const _c = new THREE.Color();

/** Pushes one triangle (a, b, c are [x, y, z]) with its own colour at each corner and an upward normal (so both faces are lit like the ground). */
function tri(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number[]} */ nrm, /** @type {number[][]} */ v, /** @type {number[][]} */ cc) {
  for (let i = 0; i < 3; i++) { pos.push(...v[i]); col.push(...cc[i]); nrm.push(0, 1, 0); }
}
const rgb = (/** @type {number} */ hex, k = 1) => { _c.setHex(hex); return [_c.r * k, _c.g * k, _c.b * k]; };

/** The whole mesh's geometry for a level (1 all, 0.5 every other tuft and heap). */
function geometry(/** @type {number} */ level) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nrm = [];
  tuftPlan().forEach((t, i) => {
    if (level < 1 && i % 2) return;
    const tip = STRAW[Math.floor(t.tone * STRAW.length) % STRAW.length], root = ROOT[Math.floor(t.tone * 7) % ROOT.length];
    for (let b = 0; b < FV.blades; b++) {
      const a = t.yaw + (b / FV.blades) * 6.28 + (hash01(i, b, 830) - 0.5) * 0.8;
      const h = t.h * (0.65 + hash01(i, b, 831) * 0.55), out = 0.04 + hash01(i, b, 832) * 0.12 + h * 0.18; // each blade leans outward and over
      const ox = Math.cos(a), oz = Math.sin(a), w = 0.034 + hash01(i, b, 833) * 0.02;
      const bx = t.x + ox * 0.03, bz = t.z + oz * 0.03;
      const px = -oz * w, pz = ox * w; // across the blade's base
      tri(pos, col, nrm, [[bx - px, 0, bz - pz], [bx + px, 0, bz + pz], [bx + ox * out, h, bz + oz * out]], [rgb(root), rgb(root), rgb(tip, 0.92 + hash01(i, b, 834) * 0.16)]);
    }
    if (t.seed) { // one tall stalk with a seed head (a thin brown wedge) standing clear of the blades
      const a = t.yaw + 0.7, ox = Math.cos(a), oz = Math.sin(a), h = t.h * 1.45, out = 0.06;
      const bx = t.x, bz = t.z, px = -oz * 0.008, pz = ox * 0.008, tx = bx + ox * out, tz = bz + oz * out;
      tri(pos, col, nrm, [[bx - px, 0, bz - pz], [bx + px, 0, bz + pz], [tx, h, tz]], [rgb(ROOT[0]), rgb(ROOT[0]), rgb(0xe0cc7c)]);
      tri(pos, col, nrm, [[tx - px * 3, h * 0.82, tz - pz * 3], [tx + px * 3, h * 0.82, tz + pz * 3], [tx + ox * 0.03, h * 1.14, tz + oz * 0.03]], [rgb(SEED), rgb(SEED), rgb(SEED, 1.1)]);
    }
  });
  skirtPlan().forEach((l, i) => {
    if (level < 1 && i % 2) return;
    const c = LEAVES[Math.floor(l.tone * LEAVES.length) % LEAVES.length], cy = Math.cos(l.yaw), sy = Math.sin(l.yaw);
    const pt = (/** @type {number} */ u, /** @type {number} */ v) => [l.x + (u * cy - v * sy) * l.s, 0.035 + hash01(i, 1, 840) * 0.012, l.z + (u * sy + v * cy) * l.s]; // a leaf: a pointed oval, 2 x 1 across
    const mid = rgb(c, 1.7), edge = rgb(c, 1.45);
    tri(pos, col, nrm, [pt(0, 1.1), pt(-0.6, 0), pt(0.6, 0)], [edge, mid, mid]);
    tri(pos, col, nrm, [pt(-0.6, 0), pt(0, -1.1), pt(0.6, 0)], [mid, edge, mid]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const mat = /** @type {THREE.MeshStandardMaterial} */ (K.hollowMaterials().paint).clone();
  mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(geometry(level), mat);
  m.name = FV.name;
  m.castShadow = false; m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: true });
  return [m];
}

/** Adds the first-view mesh to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** Re-draws the mesh for the tier (the life hook calls it once, when the walk starts): LOW about half, LITE none. */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === FV.name) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
