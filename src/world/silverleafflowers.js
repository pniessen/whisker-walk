// =============================================================================
// SILVERLEAF, BIRDS AND INSECTS (1 of 2): THE FLOWERS the bees and butterflies work, and the places everything alive may stand. Lazy stage only; nothing here runs at start-up.
// Wild flowers of a dry Aegean hillside in spring: red poppies, corn marigolds (yellow) and white chamomile daisies, in loose clumps along the olive grove's margins and the hill below it, a hand's
// breadth to a stride off the paths. One merged, vertex-coloured mesh (a stem, two lance leaves, a poppy's bowl or a daisy's ray-disc with its eye): no collider, no light, no shadow, nothing see-through.
// Seeded placement only (mulberry32), the same clumps every walk; the clumps' flower heads are the `sites` makeInsects visits. LOW draws every second clump, LITE none. Nothing moves here.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../rng.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as P from './silverleafplan.js';
import { greeceY } from './silverleafheight.js';
import { isPaved } from './silverleafgroundtex.js';
import { SPOTS } from '../placestory/silverleaf/beats.js';

export const LIFE_SEED = 0x51e7a1f;
export const FLOWER_SPEC = Object.freeze({ clumps: 8, perClump: 8, triCap: 1600, draws: 1, name: 'silverleaf:flowers' });
const POPPY = 0xd2342a, MARIGOLD = 0xf0b81c, DAISY = 0xf6f2e4, EYE_DARK = 0x2c1d1a, EYE_GOLD = 0xe7a812, STEM = 0x6f8a4a, LEAF = 0x7e9a6a;

const SPOT_LIST = Object.values(SPOTS).flatMap((p) => (Array.isArray(p) ? p.map((q) => (Array.isArray(q) ? { x: q[0], z: q[1] } : q)) : [p])).filter((p) => p && typeof p.x === 'number');
const OLIVES = P.oliveTrees();
const COLLIDERS = P.greeceColliders();

/** May something stand at (x, z)? Inside the hill, off every collider, olive trunk and story spot, and (unless `paths`) off the paths by `gap` metres. Pure. */
export function clearAt(/** @type {number} */ x, /** @type {number} */ z, gap = 0.5, paths = true) {
  const B = P.GREECE_BOUNDS;
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (paths && P.pathGap(x, z) < gap) return false;
  if (COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6)) return false;
  if (OLIVES.some((o) => Math.hypot(x - o.x, z - o.z) < o.s + 0.6)) return false;
  return SPOT_LIST.every((q) => Math.hypot(x - q.x, z - q.z) > 1.5);
}

/** The flower clumps: where, and which two kinds. Pure and seeded; every clump on open hill 1.4 to 6 m off a path, 5 m from its neighbour. */
export function flowerClumps(count = FLOWER_SPEC.clumps) {
  const rnd = mulberry32(LIFE_SEED);
  /** @type {{ x: number, z: number, kinds: number[] }[]} */ const out = [];
  for (let i = 0; i < 900 && out.length < count; i++) {
    const x = -14 + rnd() * 28, z = 1 + rnd() * 29, kinds = [Math.floor(rnd() * 3), Math.floor(rnd() * 3)];
    const gap = P.pathGap(x, z);
    if (gap < 1.4 || gap > 4.5 || isPaved(x, z) || !clearAt(x, z, 1.4)) continue;
    if (out.some((c) => Math.hypot(x - c.x, z - c.z) < 5)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, kinds });
  }
  return out;
}

/** The flowers of a clump: [x, z, kind, height, lean, yaw], a loose bunch round the centre. Pure. */
export function clumpFlowers(/** @type {{ x: number, z: number, kinds: number[] }} */ c, /** @type {number} */ index) {
  const rnd = mulberry32(LIFE_SEED + 101 * (index + 1));
  return Array.from({ length: FLOWER_SPEC.perClump }, (_, k) => {
    const a = rnd() * 6.283, r = 0.1 + rnd() * 0.9;
    return { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, kind: c.kinds[k % 2], h: 0.55 + rnd() * 0.4, lean: (rnd() - 0.5) * 0.35, yaw: rnd() * 6.283 };
  });
}

/** The flower heads' places [x, y, z] (the bees' and butterflies' sites). */
export function flowerSites(/** @type {{ x: number, z: number, kinds: number[] }[]} */ clumps) {
  return clumps.flatMap((c, i) => clumpFlowers(c, i).map((f) => [f.x, greeceY(f.x, f.z) + f.h * 0.95, f.z]));
}

function oneFlower(/** @type {ReturnType<typeof clumpFlowers>[number]} */ f) {
  const y0 = greeceY(f.x, f.z) - 0.02, top = f.h, parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  const at = (/** @type {THREE.BufferGeometry} */ g) => { g.rotateZ(f.lean); g.rotateY(f.yaw); g.translate(f.x, y0, f.z); return g; };
  parts.push(at(K.paint(new THREE.CylinderGeometry(0.012, 0.018, top, 3, 1, true).translate(0, top / 2, 0), STEM, 0.4)));
  for (const s of [-1, 1]) parts.push(at(K.paint(new THREE.ConeGeometry(0.045, 0.4, 3, 1, true).rotateZ(s * 1.0).translate(s * 0.14, 0.12, 0), LEAF, 0.6)));
  const r = f.kind === 0 ? 0.17 : f.kind === 1 ? 0.14 : 0.12; // (a child-noticeable bloom: wider than the real thing, which is the size of a coin)
  if (f.kind === 0) { // a poppy: a round red cup with a dark eye on top
    parts.push(at(K.paint(new THREE.IcosahedronGeometry(r * 0.75, 0).scale(1, 0.8, 1).translate(0, top + 0.02, 0), POPPY, 0.5)));
    parts.push(at(K.paint(new THREE.TetrahedronGeometry(0.04, 0).translate(0, top + 0.1, 0), EYE_DARK, 0)));
  } else { // a marigold or a daisy: a flat ray-disc and a gold eye
    parts.push(at(K.paint(new THREE.ConeGeometry(r, 0.04, 8, 1, true).translate(0, top + 0.01, 0), f.kind === 1 ? MARIGOLD : DAISY, 0.4)));
    parts.push(at(K.paint(new THREE.TetrahedronGeometry(0.045, 0).translate(0, top + 0.03, 0), f.kind === 1 ? EYE_DARK : EYE_GOLD, 0)));
  }
  return parts;
}

/** The flowers' geometry for a list of clumps (merged, or null with none). */
export function flowerGeometry(/** @type {{ x: number, z: number, kinds: number[] }[]} */ clumps) {
  const parts = clumps.flatMap((c, i) => clumpFlowers(c, i).flatMap(oneFlower));
  if (!parts.length) return null;
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return g;
}

/** Draws the flowers (or nothing); returns { object, clumps, triangles, drawCalls }. `share`: 1 all clumps, 0.5 every second, 0 none. */
export function makeFlowers(/** @type {number} */ share = 1) {
  const all = flowerClumps(), clumps = share >= 1 ? all : share > 0 ? all.filter((_, i) => i % 2 === 0) : [];
  const geo = flowerGeometry(clumps);
  const group = new THREE.Group();
  group.name = FLOWER_SPEC.name;
  if (!geo) return { object: group, clumps, triangles: 0, drawCalls: 0, geo: null };
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  mesh.name = `${FLOWER_SPEC.name}:mesh`;
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(mesh);
  return { object: group, clumps, triangles: geo.attributes.position.count / 3, drawCalls: 1, geo };
}
