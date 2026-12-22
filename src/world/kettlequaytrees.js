// KETTLE QUAY beauty pass "big plants": the plane trees. The place drew each plane tree as a smooth grey stump under four faceted green lumps, three of them in the tea garden and none where the cat arrives.
// Here every plane tree is replaced WHOLE (never a new crown on an old trunk): a stout trunk of mottled bark (patches of cream, grey-green and tan, as a plane's peeling bark is), a short fork into four limbs
// that you can see, and a crown of many small leaf lumps with sky between them, light on top and dark underneath, with a dark mass inside. The trunk is half round one's (0.2 m radius at scale 1, TRUNK_R), so every
// trunk still stands on its collider circle, which is the same radius (istanbulcatsplan.js). Three more plane trees stand on the quay's landward side (the plan's PLANE_TREES, added with their colliders), so the arrival view has real trees in it.
// The kit's broadleaf crown is thin-trunked (0.27 m) and these trunks are 0.4 to 0.5 m wide, so the shape is our own, built with the kit's mesher and carried by the kit's own instancing and wind (natureplantbase.js).
// Two instanced meshes (the garden's older, broader trees; the quay's slimmer ones), no light, no new collider of its own, seeded by the plan's trees; no random number and no clock (the walk's time comes in
// through tickCrowns). HIGH draws the full shape, LOW the cheap one on every tree (so none is ever bare), LITE leaves the old drawing in place. Reduced motion holds the kit's still frame.
import * as P from './kettlequayplan.js';
import * as R from './istanbulcatsplan.js';
import { hash01 } from './hashmath.js';
import { assemble, tierName } from './natureplantbase.js';
import { createMesher, rgb, clamp, stream } from './natureplantgeo.js';

/** @typedef {{ x: number, z: number, scale: number, yaw: number, y: number, colour: number }} Crown */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */
/** @typedef {import('./natureplantgeo.js').V3} V3 */

export const GARDEN_SEED = 21, QUAY_SEED = 23;
const TAU = Math.PI * 2;
/** The mesh group stands LIFT metres up and every tree sits LIFT lower in it, so each tree is exactly where the plan says. test/solidprops.test.js reads an instanced mesh as one piece at the world's origin (the unit shape, before the instance matrices), which on this open quay would look like a big solid thing there; with the group lifted the unit shape hangs over the cat, as it should (every real trunk has its collider: kettlequay.contract.test.js). */
const LIFT = 1;
const BARK = [0xc2bba2, 0xa6a78c, 0xb3a384, 0x948f76]; // a plane's bark: cream where it has peeled, grey-green, tan and a darker olive
const LEAVES = [0x6f8f5e, 0x7fa35e, 0x74975a];

/** The trees, pure: the plan's plane trees (the tea garden's, then the quay's), each with the height of the ground it stands on. */
export function treePlan() {
  const ground = P.createKettlequayGround();
  const all = R.gardenTrees().map((t) => /** @type {Crown} */ ({ x: t.x, z: t.z, scale: t.s, yaw: hash01(t.x, t.z, 61) * TAU, y: ground.y(t.x, t.z), colour: t.colour }));
  return { garden: all.filter((c) => c.z < 20), quay: all.filter((c) => c.z >= 20) }; // (the garden is north of z 20, the quay south of it)
}

/** The trunk's radius at scale 1 (half of round one's 0.4 m, so the trunk reads as a tree's, not a pillar's); the collider is this radius too (istanbulcatsplan.js). */
export const TRUNK_R = 0.2;

/** The trunk at scale 1: a faceted column (0.2 m at the foot, tapering to 0.14 at the fork), its foot sunk 0.3 m into the ground and flared, every facet a patch of bark of its own tone. @param {ReturnType<typeof createMesher>} m @param {boolean} hi @param {number} height @param {number} lean */
function trunk(m, hi, height, lean) {
  const sides = hi ? 9 : 6, rows = hi ? 8 : 4, ys = Array.from({ length: rows + 1 }, (_, i) => -0.3 + (i / rows) * (height + 0.3));
  /** @type {V3[][]} */ const rings = ys.map((y, i) => {
    const t = Math.max(0, y) / height, r = TRUNK_R * (1 - 0.3 * t) + 0.05 * Math.max(0, 1 - Math.max(0, y) / 0.35) + 0.0075 * Math.sin(i * 2.1);
    return Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * TAU + (i % 2) * 0.17, rr = r * (0.92 + 0.16 * hash01(k, i, 81));
      return /** @type {V3} */ ([lean * t * t + Math.cos(a) * rr, y, Math.sin(a) * rr]);
    });
  });
  for (let i = 0; i < rows; i++) {
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides, a = rings[i][k], b = rings[i][k2], c = rings[i + 1][k], d = rings[i + 1][k2];
      const tone = BARK[Math.floor(hash01(k * 1.7, i * 2.3, 83) * BARK.length) % BARK.length], col = rgb(tone, 0.92 + 0.14 * hash01(i, k, 85));
      m.tri(a, b, c, col, col, col, 0); m.tri(b, d, c, col, col, col, 0);
    }
  }
}

/**
 * One plane tree at scale 1: about 5.2 m tall, 5 m across. `variant` 'garden' (an older tree: a lower fork, wide limbs, a broad crown) or 'quay' (a younger one: a higher fork, a taller crown). `hi` the full shape,
 * else the cheap one (about a third of the triangles: every limb still carries its leaves).
 * @param {'garden' | 'quay'} variant @param {boolean} hi
 */
function planeGeometry(variant, hi) {
  const old = variant === 'garden', m = createMesher(), rnd = stream((old ? GARDEN_SEED : QUAY_SEED) * 31 + 7), bark = rgb(0xa6a78c), barkTip = rgb(0x8f8a70);
  const fork = old ? 2.2 : 2.6, lean = old ? 0.12 : 0.05, limbs = 4, lumpsEach = hi ? 6 : 3;
  const crownBend = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => clamp(((y - fork) / 2.6) * 0.6 + Math.hypot(x, z) * 0.12, 0, 1);
  trunk(m, hi, fork + 0.05, lean);
  const a0 = rnd() * TAU, spreadK = old ? 1.15 : 0.85, rise = old ? 0.9 : 1.3;
  for (let i = 0; i < limbs; i++) {
    const a = a0 + (i / limbs) * TAU + (rnd() - 0.5) * 0.55, reach = (1.0 + rnd() * 0.6) * spreadK, h = fork + rise + rnd() * 0.7, dx = Math.cos(a), dz = Math.sin(a);
    m.tint = 0;
    m.tube([[lean * 0.9, fork - 0.05, 0], [dx * reach * 0.45 + lean, fork + rise * 0.55, dz * reach * 0.45], [dx * reach + lean, h, dz * reach]], (t) => TRUNK_R * 0.5 * (1 - 0.88 * t), hi ? 5 : 3, bark, barkTip, 0); // (the limbs halved with the trunk, so the fork keeps its proportion)
    m.tint = 1; // the leaves take the instance's own colour
    for (let k = 0; k < lumpsEach; k++) {
      // lumps round the limb's end: the first on it, the rest spread outward, upward and below, so the crown has holes and a ragged edge
      const r = (0.36 + rnd() * 0.26) * (k === 0 ? 1.25 : 1) * (hi ? 1 : 1.45), ang = a + (rnd() - 0.5) * 2.4, out = k === 0 ? 0.1 : 0.3 + rnd() * 0.85;
      const lx = dx * reach + lean + Math.cos(ang) * out, lz = dz * reach + Math.sin(ang) * out, ly = h + (k === 0 ? 0.2 : (rnd() - 0.4) * 1.3);
      const lum = 0.95 + 0.4 * rnd();
      if (k > 0) { m.tint = 0; m.tube([[dx * reach * 0.8 + lean, fork + rise * 0.8 + (h - fork - rise) * 0.7, dz * reach * 0.8], [lx, ly, lz]], (t) => 0.05 * (1 - 0.7 * t), 3, bark, barkTip, 0); m.tint = 1; } // a twig from the limb to the lump: every leaf mass hangs on wood
      m.blob([lx, ly, lz], [r, r * 0.9, r], 100 + i * 9 + k, rgb(0xffffff, lum * 1.18), rgb(0xffffff, 0.5 + 0.16 * rnd()), crownBend, { detail: 0, jitter: 0.4, lowest: 0.72 });
    }
  }
  for (let k = 0; k < (hi ? 4 : 1); k++) { // the top of the crown, over the fork
    const ang = rnd() * TAU, out = k ? 0.5 : 0, r = 0.5 + rnd() * 0.2;
    m.blob([lean + Math.cos(ang) * out, fork + rise + 1.15 + k * 0.1, Math.sin(ang) * out], [r, r * 0.8, r], 140 + k, rgb(0xffffff, 1.32), rgb(0xffffff, 0.6), crownBend, { detail: 0, jitter: 0.36, lowest: 0.72 });
  }
  if (hi) for (let k = 0; k < 2; k++) m.blob([lean + (k ? 0.35 : -0.3), fork + 0.95 + k * 0.2, k ? -0.2 : 0.25], [0.6, 0.5, 0.6], 150 + k, rgb(0xffffff, 0.7), rgb(0xffffff, 0.4), crownBend, { detail: 0, jitter: 0.3, lowest: 0.6 }); // a dark mass inside, so the crown has depth
  return m.build();
}

const SEEDS = /** @type {Record<string, number>} */ ({ garden: GARDEN_SEED, quay: QUAY_SEED });

/** @type {Plant[]} */ let live = [];
/**
 * Builds the trees into `scene`. Returns the set of "x,z" keys of the trees that now have a new drawing, so the stage leaves the old stump and lumps off exactly those.
 * @param {import('three').Scene} scene @param {unknown} quality @param {boolean} [reducedMotion]
 */
export function drawCrowns(scene, quality, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  const done = new Set(/** @type {string[]} */ ([]));
  const tier = tierName(/** @type {never} */ (quality));
  if (tier === 'lite') return done;
  const plan = treePlan();
  for (const [kind, list] of /** @type {[('garden' | 'quay'), Crown[]][]} */ ([['garden', plan.garden], ['quay', plan.quay]])) {
    if (!list.length) continue;
    const plant = assemble({ kind: `crown-plane-${kind}`, geometry: planeGeometry(kind, tier === 'high'), placements: list.map((c) => ({ ...c, y: c.y - LIFT })), colours: LEAVES, seed: SEEDS[kind], tier, reducedMotion, keep: 'all', amp: 0.16, push: 0, reach: 0 });
    plant.object.position.y = LIFT; // (see LIFT)
    if (tier === 'high') plant.object.traverse((o) => { o.castShadow = true; }); // the old lumps cast: so does the tree (HIGH only; a handful of trees)
    scene.add(plant.object); live.push(plant);
    for (const c of list) done.add(`${c.x},${c.z}`);
  }
  return done;
}

/** True where the plan's tree at (x, z) has a new drawing. */
export const crowned = (/** @type {Set<string>} */ done, /** @type {{ x: number, z: number }} */ t) => done.has(`${t.x},${t.z}`);

/** The walk's clock and the cat's spot, once a frame (kettlequaylife.js calls it). */
export function tickCrowns(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat); }

/** Triangles the live trees draw now (a test and the picture sheet read it). */
export function crownTriangles() { return live.reduce((n, p) => n + (p.object.children[0] ? /** @type {import('three').InstancedMesh} */ (p.object.children[0]).count * p.stats.trianglesEach : 0), 0); }

/** The clock each live tree mesh shows (a test reads it: reduced motion holds one value). */
export function liveClocks() { return live.map((p) => /** @type {{ plantUniforms: { uTime: { value: number } } }} */ (/** @type {import('three').Material} */ (/** @type {import('three').Mesh} */ (p.object.children[0]).material).userData).plantUniforms.uTime.value); }
