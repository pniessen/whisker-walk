// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS "BIG PLANTS" (2026-12-22). The forest's trees were a six-sided trunk under three faceted lumps. Here every broad, tall, leaning and forked tree inside the walk is
// replaced WHOLE (never a new crown on an old trunk) by the nature kit's own drawing: one trunk that tapers and curves, buttress roots that run down into the ground, limbs that meet the trunk and each
// carry a cluster of leaf lumps, with sky between the clusters. The kit's builders have no rainforest tree this tall (its broadleaf is 4.2 m), so the three shapes here are made with the kit's own mesher and
// carried by the kit's own instancing (natureplantbase.js), so they sway like every kit crown: three instanced meshes (the tall emergent, the spreading broad tree, the leaning/forked tree).
// Palms and the dead snag are other plants and keep their drawing; the green wall beyond the walk's edge is not touched. The trunks keep the plan's collider circles, heights follow the plan's `top`
// (so the birds' perches, the nest and the vines still sit in leaves). Where the kit drops a tree (LOW keeps about half, LITE none) the old tree stays whole, so none is ever bare.
// Seeded by the plan's own trees, no random number and no clock of its own (the walk's seconds come in through tickCrowns). Reduced motion holds the kit's still frame. Lives in the lazy stage b.
// =============================================================================
import * as P from './jungleplan.js';
import { hash01 } from './hashmath.js';
import { assemble, tierName } from './natureplantbase.js';
import { createMesher, rgb, clamp, stream } from './natureplantgeo.js';

/** @typedef {{ x: number, z: number, scale: number, yaw: number, y: number }} Crown */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */
/** @typedef {[number, number, number]} V3 */

export const SEEDS = Object.freeze({ emergent: 31, broad: 37, lean: 41 });
export const LEAVES = [0x3f8a3e, 0x4f9a42, 0x6ab04a, 0x2f7438]; // the world's leaf, a lighter one, leafLight and a deeper one
const BARK = 0x7a5a3a;
const SHAPE_KIND = /** @type {Record<string, 'emergent' | 'broad' | 'lean'>} */ ({ emergent: 'emergent', broad: 'broad', lean: 'lean', fork: 'lean' });
const TAU = Math.PI * 2;

/** Which of the three drawings a plan tree takes, or null for the plants that keep theirs (palms, the dead snag, the green wall). */
export const kindOf = (/** @type {{ rim?: boolean, shape?: string }} */ k) => (k.rim || !k.shape ? null : SHAPE_KIND[k.shape] ?? null);

/** The crowns, pure: every plan tree of the three kinds with its scale (the plan's `s` times its height factor), turn and ground. @returns {Record<'emergent' | 'broad' | 'lean', Crown[]>} */
export function crownPlan() {
  /** @type {Record<'emergent' | 'broad' | 'lean', Crown[]>} */ const out = { emergent: [], broad: [], lean: [] };
  for (const k of P.scatterTrees()) {
    const kind = kindOf(k);
    if (kind) out[kind].push({ x: k.x, z: k.z, scale: k.s * (k.tall ?? 1), yaw: hash01(k.x, k.z, 61) * TAU, y: P.jungleY(k.x, k.z) - 0.04 });
  }
  return out;
}

const crownBend = (/** @type {number} */ y0, /** @type {number} */ y1) => (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => clamp(((y - y0) / (y1 - y0)) * 0.55 + Math.hypot(x, z) * 0.12, 0, 1);

/** One cluster of leaf lumps: a main lump and a lower, smaller one beside it (a clump with a ragged edge, not one ball). Leaves take the instance's colour, light on top, dark underneath. */
function cluster(/** @type {ReturnType<typeof createMesher>} */ m, /** @type {V3} */ at, /** @type {number} */ r, /** @type {number} */ salt, /** @type {number} */ bright, /** @type {(x: number, y: number, z: number) => number} */ bend) {
  r *= 1.35; // (the lumps overlap their neighbours: a full crown with the sky showing only between clusters)
  const a = hash01(at[0], at[2], salt) * TAU, ca = Math.cos(a), sa = Math.sin(a);
  m.tint = 1;
  const lump = (/** @type {V3} */ p, /** @type {number} */ k, /** @type {number} */ j) => m.blob(p, [k, k * 0.8, k], salt + j, rgb(0xffffff, 1.22 * bright), rgb(0xffffff, 0.4 * bright), bend, { detail: 0, jitter: 0.34, lowest: 0.5 });
  lump(at, r, 0);
  lump([at[0] + ca * r * 0.75, at[1] - r * 0.3, at[2] + sa * r * 0.75], r * 0.7, 1);
  m.tint = 0;
}

/** A limb (a tube that thins) from the trunk to a point. */
function limbTo(/** @type {ReturnType<typeof createMesher>} */ m, /** @type {V3} */ from, /** @type {V3} */ to, /** @type {number} */ r0, /** @type {number} */ sides, /** @type {V3} */ bark, /** @type {V3} */ tip) {
  const mid = /** @type {V3} */ ([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.25, (from[2] + to[2]) / 2]);
  m.tube([from, mid, to], (t) => r0 * (1 - 0.7 * t), sides, bark, tip, 0);
}

/** The tall emergent at scale 1: 10.4 m, a straight trunk with three buttress roots that run down into the ground and a wide crown of four clusters on limbs, sky between. */
function emergentGeometry() {
  const m = createMesher(), rnd = stream(SEEDS.emergent * 29 + 3), bark = rgb(BARK), tip = rgb(BARK, 0.7), dark = rgb(BARK, 0.55);
  const bend = crownBend(7, 10.6);
  m.tube([[0, -0.1, 0], [0.05, 1.8, 0.02], [0.0, 4.4, 0.06], [-0.05, 6.9, 0.0], [0, 8.1, 0]], (t) => 0.4 * (1 - 0.5 * t) + 0.34 * Math.max(0, 1 - t * 9), 5, bark, tip, 0);
  const a0 = rnd() * TAU;
  for (let i = 0; i < 3; i++) { // the buttresses: each starts in the trunk and ends in the ground, widest where it leaves the trunk
    const a = a0 + (i / 3) * TAU + (rnd() - 0.5) * 0.5, dx = Math.cos(a), dz = Math.sin(a);
    m.tube([[dx * 0.12, 2.5, dz * 0.12], [dx * 0.55, 1.35, dz * 0.55], [dx * 1.1, 0.42, dz * 1.1], [dx * 1.75, -0.12, dz * 1.75]], (t) => 0.22 * (1 - 0.4 * t) + 0.04, 4, bark, dark, 0);
  }
  const b0 = rnd() * TAU, spots = /** @type {V3[]} */ ([]);
  for (let i = 0; i < 4; i++) {
    const a = b0 + (i / 4) * TAU + (rnd() - 0.5) * 0.4, reach = 2.1 + rnd() * 0.7, h = 9.4 + rnd() * 0.8, dx = Math.cos(a), dz = Math.sin(a);
    limbTo(m, [0, 7.5 + i * 0.18, 0], [dx * reach, h - 0.45, dz * reach], 0.13, 4, bark, tip);
    spots.push([dx * reach, h, dz * reach]);
  }
  spots.forEach((p, i) => cluster(m, p, 1.35 + 0.15 * (i % 2), 70 + i * 4, [1.08, 0.92, 1.0, 0.84][i], bend));
  m.tube([[0, 7.8, 0], [0.04, 9.0, 0.02], [0, 9.9, 0]], (t) => 0.13 * (1 - 0.7 * t), 4, bark, tip, 0);
  cluster(m, [0, 10.0, 0], 1.45, 90, 1.18, bend);
  return m.build();
}

/** The spreading broad tree at scale 1: 7.5 m, a stout trunk with three small roots in the ground, three limbs each carrying a cluster, and a cluster on top. */
function broadGeometry() {
  const m = createMesher(), rnd = stream(SEEDS.broad * 29 + 3), bark = rgb(BARK), tip = rgb(BARK, 0.7), dark = rgb(BARK, 0.55);
  const bend = crownBend(4, 7.6);
  m.tube([[0, -0.1, 0], [0.04, 1.4, 0.03], [-0.03, 3.4, 0.02], [0.0, 5.0, 0]], (t) => 0.34 * (1 - 0.45 * t) + 0.22 * Math.max(0, 1 - t * 8), 5, bark, tip, 0);
  const a0 = rnd() * TAU;
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i / 3) * TAU + (rnd() - 0.5) * 0.6, dx = Math.cos(a), dz = Math.sin(a);
    m.tube([[dx * 0.1, 1.2, dz * 0.1], [dx * 0.42, 0.55, dz * 0.42], [dx * 0.85, -0.1, dz * 0.85]], (t) => 0.17 * (1 - 0.4 * t) + 0.03, 4, bark, dark, 0);
  }
  const b0 = rnd() * TAU;
  for (let i = 0; i < 3; i++) {
    const a = b0 + (i / 3) * TAU + (rnd() - 0.5) * 0.5, reach = 1.5 + rnd() * 0.5, h = 6.2 + rnd() * 0.5, dx = Math.cos(a), dz = Math.sin(a);
    limbTo(m, [0, 4.4 + i * 0.2, 0], [dx * reach, h - 0.35, dz * reach], 0.12, 4, bark, tip);
    cluster(m, [dx * (reach + 0.1), h, dz * (reach + 0.1)], 1.5 - 0.15 * i, 100 + i * 5, [1.04, 0.9, 0.82][i], bend);
  }
  cluster(m, [0, 6.9, 0], 1.55, 110, 1.18, bend);
  return m.build();
}

/** The leaning, forking tree at scale 1: 7 m, a trunk that leans a metre and a half, splits near the top into two limbs, each with a cluster, and a root on the downhill side. */
function leanGeometry() {
  const m = createMesher(), rnd = stream(SEEDS.lean * 29 + 3), bark = rgb(BARK), tip = rgb(BARK, 0.7), dark = rgb(BARK, 0.55);
  const bend = crownBend(3.5, 7.2), lx = 1.3, lz = 0.45;
  m.tube([[0, -0.1, 0], [lx * 0.08, 1.2, lz * 0.08], [lx * 0.36, 2.6, lz * 0.36], [lx * 0.72, 3.8, lz * 0.72], [lx, 4.5, lz]], (t) => 0.32 * (1 - 0.5 * t) + 0.2 * Math.max(0, 1 - t * 8), 5, bark, tip, 0);
  for (let i = 0; i < 2; i++) {
    const a = -0.6 + i * 2.4 + rnd() * 0.4, dx = Math.cos(a), dz = Math.sin(a);
    m.tube([[dx * 0.1, 1.0, dz * 0.1], [dx * 0.45, 0.45, dz * 0.45], [dx * 0.9, -0.1, dz * 0.9]], (t) => 0.16 * (1 - 0.4 * t) + 0.03, 4, bark, dark, 0);
  }
  const reach = [1.5, 1.7];
  for (let i = 0; i < 2; i++) {
    const a = 0.5 + i * 2.7 + rnd() * 0.4, dx = Math.cos(a), dz = Math.sin(a), h = 6.1 + i * 0.5, ex = lx + dx * reach[i], ez = lz + dz * reach[i];
    limbTo(m, [lx, 4.2, lz], [ex, h - 0.4, ez], 0.12, 4, bark, tip);
    cluster(m, [ex, h, ez], 1.6 - 0.15 * i, 120 + i * 5, [1.0, 0.86][i], bend);
  }
  cluster(m, [lx + 0.1, 6.9, lz], 1.3, 130, 1.16, bend);
  return m.build();
}

const GEOMETRY = { emergent: emergentGeometry, broad: broadGeometry, lean: leanGeometry };

/** Whether the kit keeps this place on LOW (natureplantbase.js's own rule, checked against its count when built). */
const keptOnLow = (/** @type {Crown} */ c, /** @type {keyof typeof SEEDS} */ kind) => hash01(c.x, c.z, SEEDS[kind] + 91) < 0.5;

/** @type {Plant[]} */ let live = [];
/** @type {Set<string>} */ let drawn = new Set();
/** True where the tree at (x, z) has a kit tree right now (the old loose buttress cones of junglepolish.js are left off exactly there: the new trees have their own roots). */
export const hasBigPlant = (/** @type {number} */ x, /** @type {number} */ z) => drawn.has(`${x},${z}`);
/**
 * Builds the trees into `scene`. Returns the set of "x,z" keys of the plan's trees that now have a new tree, so jungleparts.js leaves the old drawing off exactly those.
 * @param {import('three').Scene} scene @param {unknown} quality a tier name or quality.js's tier object
 */
export function drawBigPlants(scene, quality, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  const done = new Set(/** @type {string[]} */ ([]));
  const tier = tierName(/** @type {never} */ (quality));
  drawn = done;
  if (tier === 'lite') return done;
  const plan = crownPlan();
  for (const kind of /** @type {(keyof typeof SEEDS)[]} */ (['emergent', 'broad', 'lean'])) {
    const list = plan[kind];
    if (!list.length) continue;
    const plant = assemble({ kind: `jungle-${kind}`, geometry: GEOMETRY[kind](), placements: list, colours: LEAVES, seed: SEEDS[kind], tier, reducedMotion, amp: 0.2, push: 0, reach: 0 });
    const want = tier === 'high' ? list.length : list.filter((c) => keptOnLow(c, kind)).length;
    if (plant.stats.count !== want) { plant.dispose(); continue; } // the kit's rule moved: keep the old trees rather than leave one bare
    scene.add(plant.object); live.push(plant);
    for (const c of list) if (tier === 'high' || keptOnLow(c, kind)) done.add(`${c.x},${c.z}`);
  }
  drawn = done;
  return done;
}

/** The walk's clock and the cat's spot, once a frame. */
export function tickBigPlants(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat); }

/** Triangles the live trees draw now (a test and the picture sheet read it). */
export function bigPlantTriangles() { return live.reduce((n, p) => n + (p.object.children[0] ? /** @type {import('three').InstancedMesh} */ (p.object.children[0]).count * p.stats.trianglesEach : 0), 0); }

/** Draw calls the live trees take. */
export const bigPlantDraws = () => live.reduce((n, p) => n + p.stats.draws, 0);
