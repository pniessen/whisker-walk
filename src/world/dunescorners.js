// =============================================================================
// DUNE OASIS beauty pass: NATURE CORNERS. Three small natural scenes at the cat's height, close beside the tracks the cat takes from the arrival court, each one composed group (a big thing, middle things, tiny finds):
//   1. a fallen date palm 2.5 m off the left track (its diamond leaf scars, the drift of sand on its lee, dates spilled at the broken top, white desert snails on the bark, dry grass at both ends),
//   2. a wind-cut sandstone slab off the right track with a sandgrouse's bare scrape in its shade: a ring of pebbles and three speckled eggs, dry grass seeding over its back,
//   3. a dead, bleached tamarisk stump beside the pool track, fluted and twisted, forking into two bare limbs, snail shells on its limb.
// One painted mesh (dunescornerparts.js: vertex colours, smooth normals, no texture) and one grass draw (the shared nature kit's dry grass at its own size, in twos), in the stage's lazy chunk. Seeded (hash01 of each
// piece's place), no random number, no clock of its own (the kit's grass sways on the walk's clock; reduced motion holds a still frame), no collider, no light. LOW draws the first corner (the palm) and the kit's half
// of the grass; LITE none. Nature: Sahara oasis edges, where date palms drop old trunks, snails glue themselves to dead stems and ground-nesting birds lay in bare scrapes beside stones.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './dunesplan.js';
import { meshY, trackDist } from './dunesground.js';
import { createMeshBuilder, fallenPalm, slabAndNest, deadStump } from './dunescornerparts.js';
import { makeGrassClump, tierName } from './natureplant.js';

/** The three corners' places (all on or beside the arrival court's flat sand, 1.5 to 3 m from a track). */
export const CORNER_PLAN = Object.freeze({
  palm: Object.freeze({ from: /** @type {[number, number]} */ ([-1.7, 29.7]), to: /** @type {[number, number]} */ ([1.0, 28.4]) }),
  slab: Object.freeze({ x: 1.9, z: 27.3, yaw: 0.3 }),
  stump: Object.freeze({ x: 9.0, z: 27.6, yaw: 0.5 }),
  /** Dry grass at kit size: the palm's two ends, the slab's back. */
  grass: Object.freeze([[-2.1, 30.15], [1.4, 27.9], [2.55, 26.35], [9.55, 28.45]].map(([x, z]) => Object.freeze({ x, z }))),
});
/** Where the pictures stand: [from] looking at [to]; `cam` (optional) puts the camera at eye height by hand, [x, y, z]. */
export const CORNER_VIEWS = Object.freeze([
  { name: 'close-palm', from: [1.6, 32.0], to: [-0.35, 29.05], cam: [1.9, 0.55, 31.4] },
  { name: 'close-slab', from: [5.5, 32.5], to: [1.9, 27.3], cam: [3.4, 0.45, 29.6] },
  { name: 'close-stump', from: [6.5, 30.5], to: [9.0, 27.6], cam: [7.6, 0.7, 29.6] },
  { name: 'cat-palm', from: [1.5, 33.0], to: [-0.35, 29.05] },
]);

const GRASS = Object.freeze({ blade: 0xa89a56, dry: 0.9, seed: 29 }); // straw and olive on the gold sand, never a lawn green

/** The footprints of everything drawn, as circles (x, z, r), for the tests and the clear-of checks. */
export function cornerFootprints() {
  const { palm, slab, stump, grass } = CORNER_PLAN;
  /** @type {{ x: number, z: number, r: number }[]} */ const out = [];
  const len = Math.hypot(palm.to[0] - palm.from[0], palm.to[1] - palm.from[1]);
  for (let k = 0; k <= 4; k++) out.push({ x: palm.from[0] + ((palm.to[0] - palm.from[0]) * k) / 4, z: palm.from[1] + ((palm.to[1] - palm.from[1]) * k) / 4, r: 0.35 + len * 0.02 });
  out.push({ x: slab.x, z: slab.z, r: 0.95 }, { x: stump.x, z: stump.z, r: 1.1 });
  for (const g of grass) out.push({ x: g.x, z: g.z, r: 0.25 });
  return out;
}

/** The painted geometry, in three groups in drawing order (palm, slab and nest, stump): { geometry, groups: [triangles...], triangles }. Pure. */
export function buildCornerGeometry() {
  const { palm, slab, stump } = CORNER_PLAN;
  const bp = createMeshBuilder(); fallenPalm(bp, { from: [...palm.from], to: [...palm.to], ground: meshY, salt: 11 });
  const bs = createMeshBuilder(); const sl = slabAndNest(bs, { x: slab.x, z: slab.z, ground: meshY, salt: 23, yaw: slab.yaw });
  const bt = createMeshBuilder(); deadStump(bt, { x: stump.x, z: stump.z, ground: meshY, salt: 37, yaw: stump.yaw });
  const gp = bp.geometry(); const gs = mergeGeometries([bs.geometry(), ...sl.geos]); const gt = bt.geometry();
  const groups = [gp, gs, gt].map((g) => g.attributes.position.count / 3);
  return { geometry: mergeGeometries([gp, gs, gt]), groups, triangles: groups[0] + groups[1] + groups[2] };
}

/** The grass placements (the kit lifts none: y is the sand's own height). */
export function cornerGrass() { return CORNER_PLAN.grass.map((g, i) => ({ x: g.x, z: g.z, y: meshY(g.x, g.z) - 0.02, scale: 1, yaw: i * 2.1 })); }

/** A small clear check for the tests: is every footprint on dry sand, clear of the pool, every collider and every place of interest, and the right distance off a track? */
export function cornerClear() {
  const solids = P.dunesColliders();
  return cornerFootprints().every((f) => !P.inPool(f.x, f.z, 2) && solids.every((c) => Math.hypot(f.x - c.x, f.z - c.z) > c.r + f.r + 0.2) && P.DUNES_POIS.every((q) => Math.hypot(f.x - q.x, f.z - q.z) > 3));
}
/** How far each corner's middle is off the nearest track. */
export const cornerTrackDist = () => [[(CORNER_PLAN.palm.from[0] + CORNER_PLAN.palm.to[0]) / 2, (CORNER_PLAN.palm.from[1] + CORNER_PLAN.palm.to[1]) / 2], [CORNER_PLAN.slab.x, CORNER_PLAN.slab.z], [CORNER_PLAN.stump.x, CORNER_PLAN.stump.z]].map(([x, z]) => trackDist(x, z));

/** The corners for this walk: { object, update(t, cat), dispose(), triangles, drawCalls }. `tier`: the walk's tier; `reducedMotion` holds the grass still. */
export function createCorners(/** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} */ o = {}) {
  const rung = tierName(o.tier);
  const { geometry, groups, triangles } = buildCornerGeometry();
  const shown = rung === 'lite' ? 0 : rung === 'low' ? groups[0] : triangles; // LOW: the palm alone (at most half of what is drawn)
  geometry.setDrawRange(0, shown * 3);
  const mesh = new THREE.Mesh(geometry, litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 }));
  mesh.name = 'dunes:cornermesh';
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = shown > 0;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  const grass = makeGrassClump({ placements: cornerGrass(), blade: GRASS.blade, dry: GRASS.dry, seed: GRASS.seed, tier: o.tier, reducedMotion: o.reducedMotion });
  const object = new THREE.Group();
  object.name = 'dunes:corners';
  object.add(mesh, grass.object);
  return {
    object,
    mesh,
    triangles: shown + grass.stats.count * grass.stats.trianglesEach,
    drawCalls: (shown > 0 ? 1 : 0) + (grass.stats.count > 0 ? 1 : 0),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { grass.update(t, cat); },
    dispose() { grass.dispose(); geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); object.clear(); },
  };
}
