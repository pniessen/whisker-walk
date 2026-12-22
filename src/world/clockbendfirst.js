// CLOCKBEND, beauty pass "first view": what a child sees in the first ten seconds, on the embankment walk. The biggest thing in every one of those views is the paving: one flat grey sheet 88 m long.
// It becomes real paving: 2.2 x 1.1 m flagstones laid in a running bond, each a shade of its own (warm, cool, pale, worn: never stripes), with the dark joints showing between them. On it lie
// a few fallen plane leaves (14 cm, in drifts at the wall's foot and the kerb, where the wind from the park's trees would leave them), and each of the four lamp posts on the walk carries a hanging basket
// of pelargoniums (a bowl, a green mound, a few blooms: London's own lamp-post flowers, 2.5 m up, over a cat's head). Beyond the two end hedges stand a lombardy poplar each (a tall slim tree the
// Thames-side parks really have), so the path leads to a tree and not to a flat dark wall. All of the near things are ONE merged mesh (one draw call), the poplars the nature kit's own instanced mesh (one
// draw call): two in all, about 1,300 triangles. No light, no collider (the baskets hang on posts that have one; the poplars stand past the bounds), no random number, no clock of its own (the poplars take
// the life's time, which is still under reduced motion). LOW draws the middle three rows of flagstones, two baskets, half the leaves and one poplar (under half of FULL); LITE draws none of it.
import * as THREE from 'three';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import { makeTreeCrown } from './natureplant.js';
import { rockLevel } from './clockbendrock.js';

/** @typedef {{ x: number, z: number, w: number, d: number, hex: number }} Slab */
/** @typedef {{ x: number, z: number, yaw: number, s: number, hex: number }} Leaf */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

export const SLAB_Y = 0.04, JOINT_Y = 0.036, LEAF_Y = 0.047;
export const MAX_TRIANGLES = 1500;
/** The paved strip the slabs lie on: the embankment walk between the river wall and the street kerb. The Landing steps and the foreshore ramp are left bare of slabs. */
export const WALK = Object.freeze({ minX: -43, maxX: 43, minZ: 8.55, maxZ: 15.05 });
const ROWS = 6, ROW_D = (WALK.maxZ - WALK.minZ) / ROWS, SLAB_W = 2.2, GAP = 0.03;
const TONES = [0xc2bdae, 0xbab5a7, 0xc6c1b2, 0xb4afa1, 0xbeb9aa, 0xb7b2a4, 0xc0bbac];
const JOINT = 0x8c887d;
const LEAVES = [0xb98a3a, 0x9c6a2e, 0xc4a048, 0x8a5a2a, 0xa87a34];
const FLOWERS = [0xd04e78, 0xf0eee8, 0x9a5fb0, 0xc83a32];
const POPLARS = Object.freeze([{ x: 47.2, z: 12.4, k: 2.0 }, { x: -47.4, z: 11.6, k: 2.1 }]);
const POPLAR_GREENS = [0x58803f, 0x6e9650, 0x4a7138];
const BARK = 0x8a8470;

const clear = (/** @type {number} */ x, /** @type {number} */ z) => {
  const L = P.LANDING, r = P.FORESHORE.ramp;
  if (x > L.x - L.w / 2 - 0.1 && x < L.x + L.w / 2 + 0.1 && z < L.z + L.d / 2 + 0.2) return false; // the Landing steps
  if (x > r.x - 1.5 && x < r.x + 1.5 && z < r.fromZ + 0.1) return false; // the ramp
  return true;
};

/** The flagstones, pure: rows along the walk, every second row shifted half a slab (a running bond), a tone of its own each. `rows` picks which rows (LOW: the middle three). */
export function slabPlan(rows = [0, 1, 2, 3, 4, 5]) {
  /** @type {Slab[]} */ const out = [];
  for (const r of rows) {
    const z0 = WALK.minZ + r * ROW_D, shift = (r % 2) * SLAB_W * 0.5;
    for (let i = -1; WALK.minX + shift + i * SLAB_W < WALK.maxX; i++) {
      const x0 = Math.max(WALK.minX, WALK.minX + shift + i * SLAB_W), x1 = Math.min(WALK.maxX, WALK.minX + shift + (i + 1) * SLAB_W);
      if (x1 - x0 < 0.4) continue;
      const cx = (x0 + x1) / 2, cz = z0 + ROW_D / 2;
      if (!clear(cx, cz) || !clear(x0 + 0.1, cz) || !clear(x1 - 0.1, cz)) continue;
      out.push({ x: cx, z: cz, w: x1 - x0 - GAP, d: ROW_D - GAP, hex: TONES[Math.floor(hash01(r, i, 770) * TONES.length)] });
    }
  }
  return out;
}

/** The fallen leaves, pure: drifts at the wall's foot, along the kerb and round each lamp's foot, clear of the Landing. `n` of them (LOW: every second). */
export function leafPlan(every = 1) {
  /** @type {Leaf[]} */ const out = [];
  const drifts = [[-34, 8.9], [-26, 14.7], [-16, 8.9], [-9, 14.7], [6, 14.7], [12, 8.9], [20, 14.7], [30, 8.9]];
  const per = 3;
  drifts.forEach(([cx, cz], d) => {
    for (let i = 0; i < per; i++) {
      const a = hash01(d, i, 771) * 6.283, rr = 0.15 + hash01(d, i, 772) * 0.6;
      const x = cx + Math.cos(a) * rr * 1.6, z = cz + Math.sin(a) * rr * 0.5;
      if (clear(x, z) && (d * per + i) % every === 0) out.push({ x, z, yaw: hash01(d, i, 773) * 6.283, s: 0.12 + hash01(d, i, 774) * 0.03, hex: LEAVES[Math.floor(hash01(d, i, 775) * LEAVES.length)] });
    }
  });
  return out;
}

/** The hanging baskets: on the walk's lamp posts (the plan's own, which have a collider). LOW keeps the first and the third. */
export function basketPlan(every = 1) {
  return P.LAMPS.filter((l) => l.z > 0).filter((_l, i) => i % every === 0).map((l, i) => ({ x: l.x, z: l.z, y: 2.5, hex: FLOWERS[(i * every) % FLOWERS.length] }));
}

/** The poplars, pure: beyond each end hedge, on the walk's line, so the path ends at a tree. */
export function poplarPlan(count = POPLARS.length) {
  return POPLARS.slice(0, count).map((p, i) => ({ x: p.x, z: p.z, scale: p.k, yaw: hash01(p.x, p.z, 776) * 6.283, y: 0, i }));
}

/** One mesh: a dark joint sheet, the flagstones, the leaves and the baskets. Vertex colours, normals up for the flat parts. */
export function buildFirst(/** @type {{ slabs: Slab[], leaves: Leaf[], baskets: ReturnType<typeof basketPlan> }} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, j = 0) => { c.setHex(hex); pos.push(x, y, z); col.push(c.r * (1 + j), c.g * (1 + j), c.b * (1 + j)); return pos.length / 3 - 1; };
  const quad = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number} */ hex, j = 0) => {
    const a = vert(x0, y, z0, hex, j), b = vert(x1, y, z0, hex, j), d = vert(x1, y, z1, hex, j), e = vert(x0, y, z1, hex, j);
    idx.push(a, e, d, a, d, b);
  };
  /** @type {Map<number, Slab[]>} */ const byRow = new Map();
  for (const s of plan.slabs) { const k = Math.round(s.z * 100); byRow.set(k, [...(byRow.get(k) ?? []), s]); }
  for (const row of byRow.values()) { // the dark joints: one strip under each unbroken run of slabs in a row (so the Landing and the ramp stay bare)
    let from = row[0];
    row.forEach((s, i) => {
      const next = row[i + 1];
      if (next && next.x - next.w / 2 - (s.x + s.w / 2) < 0.1) return;
      quad(from.x - from.w / 2 - GAP / 2, s.x + s.w / 2 + GAP / 2, s.z - s.d / 2 - GAP / 2, s.z + s.d / 2 + GAP / 2, JOINT_Y, JOINT);
      if (next) from = next;
    });
  }
  for (const s of plan.slabs) quad(s.x - s.w / 2, s.x + s.w / 2, s.z - s.d / 2, s.z + s.d / 2, SLAB_Y, s.hex, (hash01(s.x, s.z, 777) - 0.5) * 0.05);
  for (const l of plan.leaves) { // a plane leaf: three pointed lobes, a notch between each, a stem end; six triangles
    const cs = Math.cos(l.yaw), sn = Math.sin(l.yaw), S = l.s;
    const tip = [[0, 0.5], [-0.5, 0.25], [-0.2, 0.1], [-0.12, -0.5], [0.12, -0.5], [0.2, 0.1], [0.5, 0.25]]; // top lobe, left lobe, left notch, stem base (two), right notch, right lobe
    const ids = tip.map(([lx, lz]) => vert(l.x + (lx * cs + lz * sn) * S * 2, LEAF_Y + (Math.abs(lx) > 0.4 ? 0.004 : 0), l.z + (-lx * sn + lz * cs) * S * 2, l.hex, (hash01(lx, lz, 778) - 0.5) * 0.12));
    const m = vert(l.x, LEAF_Y, l.z, l.hex, -0.05);
    for (let k = 0; k < tip.length; k++) idx.push(m, ids[k], ids[(k + 1) % tip.length]);
  }
  for (const b of plan.baskets) { // a bowl (open cone), a green mound, and five blooms; hangs on the lamp post
    const add = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, j = 0) => {
      const p = g.attributes.position, base = pos.length / 3;
      for (let i = 0; i < p.count; i++) vert(p.getX(i) + b.x, p.getY(i) + b.y, p.getZ(i) + b.z, hex, j);
      const gi = g.index;
      if (gi) for (let i = 0; i < gi.count; i++) idx.push(base + gi.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(base + i);
    };
    add(new THREE.CylinderGeometry(0.31, 0.15, 0.22, 8, 1, true).translate(0, -0.11, 0), 0x3d4a50);
    add(new THREE.SphereGeometry(0.36, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1), 0x4a6b3c, -0.05);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283 + hash01(b.x, k, 779), r = k === 4 ? 0 : 0.2; add(new THREE.OctahedronGeometry(0.12, 0).scale(1, 0.75, 1).translate(Math.cos(a) * r, 0.22 + (k === 4 ? 0.04 : 0), Math.sin(a) * r), b.hex, (hash01(k, b.x, 780) - 0.5) * 0.2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'clockbend-first';
  mesh.castShadow = false; mesh.receiveShadow = true;
  return mesh;
}

/** What each tier draws: FULL all of it; LOW the middle three rows, half the leaves, two baskets and one poplar; LITE none. */
export function firstPlan(/** @type {number} */ level) {
  if (level <= 0) return { slabs: [], leaves: [], baskets: [], poplars: [] };
  if (level < 1) return { slabs: slabPlan([1, 2, 3]), leaves: leafPlan(2), baskets: basketPlan(2), poplars: poplarPlan(1) };
  return { slabs: slabPlan(), leaves: leafPlan(), baskets: basketPlan(), poplars: poplarPlan() };
}

/** @type {Plant | null} */ let live = null;
/** Adds the pass to `scene` for the quality the world was built at. Returns the triangles drawn (the test reads it). */
export function drawFirst(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality) {
  if (live) { scene.remove(live.object); live.dispose(); live = null; }
  const plan = firstPlan(rockLevel(quality));
  if (!plan.slabs.length && !plan.poplars.length) return null;
  const mesh = buildFirst(plan);
  scene.add(mesh);
  if (plan.poplars.length) {
    live = makeTreeCrown({ kind: 'poplar', placements: plan.poplars, colours: POPLAR_GREENS, trunk: BARK, seed: 9, tier: 'high', reducedMotion: false });
    scene.add(live.object);
  }
  return mesh;
}

/** The life's time, once a frame (still under reduced motion, because the life's clock is). */
export function tickFirst(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { live?.update(t, cat); }
/** Triangles the poplars draw now. */
export function poplarTriangles() { return live ? live.stats.count * live.stats.trianglesEach : 0; }
