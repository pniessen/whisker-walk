// =============================================================================
// TUMBLEFORD, LOOK PASS: THE PLAIN'S PLANTS. Grey-green sagebrush and dry bunch grass on the flats (in place of the old round scrub blobs), and a ragged mesquite
// hedge beyond the east, west and south rails (in place of a row of identical green balls), all from the shared nature kit's own modules (makeShrub, makeGrassClump;
// never the barrel). Seeded, never on a path, a collider, a building's footprint, the corral, the Depot, the spawn, a burrow or a point of interest. Soft (no collider:
// knee-high brush the cat brushes through; the hedge stands past the rails, out of reach). Three draws (sage, hedge, grass), wind and the cat's push from the kit,
// a still frame in reduced motion, thinned on LOW and LITE by the kit.
// =============================================================================
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import * as P from './tumblefordplan.js';
import { PRAIRIE_DOG_SPOTS, SOUND_SPOTS } from './tumblefordlifeplan.js';
import { makeShrub } from './natureplantwoody.js';
import { makeGrassClump } from './natureplantflora.js';

const B = P.TUMBLEFORD_BOUNDS;
export const SAGE = Object.freeze([0x8f9c74, 0x9daa84, 0x7f8c68]);
export const MESQUITE = Object.freeze([0x667d4c, 0x73884f, 0x5a6f43]);
const GRASS = 0xa8964c;

/** Clear of everything the walk needs: in the plain, off paths, colliders, buildings, the Depot, the corral, the burrows, the calf and every point of interest. @param {number} x @param {number} z @param {number} r @param {{ x: number, z: number, r: number }[]} [solid] */
export function clearForPlant(x, z, r, solid = P.tumblefordColliders()) {
  const homes = [...PRAIRIE_DOG_SPOTS, ...SOUND_SPOTS.filter((s) => s.id === 'calf-bleat')], C = P.CORRAL;
  return x > B.minX + 2 && x < B.maxX - 2 && z > B.minZ + 3 && z < B.maxZ - 2 && P.pathGap(x, z) > r + 0.5
    && !homes.some((h) => Math.hypot(x - h.x, z - h.z) < r * 1.6 + 1.2) && !solid.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + r + 0.5)
    && P.BUILDINGS.every((b) => Math.abs(x - b.x) > b.w / 2 + 1 || Math.abs(z - b.z) > b.d / 2 + 2.5) && Math.hypot(x - P.DEPOT.x, z - P.DEPOT.z) > 5.5
    && !P.TUMBLEFORD_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < r + 1.8) && Math.hypot(x - P.TUMBLEFORD_SPAWN.x, z - P.TUMBLEFORD_SPAWN.z) > 4
    && !(Math.abs(x - C.x) < C.w / 2 + 1.2 && Math.abs(z - C.z) < C.d / 2 + 1.2) && Math.abs(z - 31) > 1.6;
}

/** The plants' places: { sage, grass, hedge }, each a list of { x, z, scale, yaw }. Pure and seeded. */
export function plantPlan() {
  const rng = mulberry32(0x7b1f), solid = P.tumblefordColliders(), clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => clearForPlant(x, z, r, solid);
  /** @type {{ x: number, z: number, scale: number, yaw: number }[]} */ const sage = [], grass = [], hedge = [];
  const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
  for (let i = 0; i < 900 && sage.length < 36; i++) { // sagebrush in loose clumps of one to three
    const x = B.minX + rng() * (B.maxX - B.minX), z = B.minZ + rng() * (B.maxZ - B.minZ), s = 0.75 + rng() * 0.5;
    if (!clear(x, z, s) || sage.some((o) => Math.hypot(x - o.x, z - o.z) < 1.4)) continue;
    sage.push({ x: r2(x), z: r2(z), scale: r2(s), yaw: r2(rng() * 6.28) });
    for (let k = Math.floor(rng() * 2.4); k > 0; k--) {
      const qx = x + (rng() - 0.5) * 2.4, qz = z + (rng() - 0.5) * 2.4, qs = s * (0.55 + rng() * 0.3);
      if (clear(qx, qz, qs) && !sage.some((o) => Math.hypot(qx - o.x, qz - o.z) < 0.9)) sage.push({ x: r2(qx), z: r2(qz), scale: r2(qs), yaw: r2(rng() * 6.28) });
    }
  }
  for (let i = 0; i < 1400 && grass.length < 50; i++) { // dry bunch grass, often at a sage's foot
    const near = sage.length && rng() < 0.45 ? sage[Math.floor(rng() * sage.length)] : null;
    const x = near ? near.x + (rng() - 0.5) * 2.2 : B.minX + rng() * (B.maxX - B.minX), z = near ? near.z + (rng() - 0.5) * 2.2 : B.minZ + rng() * (B.maxZ - B.minZ);
    if (!clear(x, z, 0.25)) continue;
    grass.push({ x: r2(x), z: r2(z), scale: r2(1.5 + rng() * 1.1), yaw: r2(rng() * 6.28) });
  }
  const x0 = B.minX - 0.6, x1 = B.maxX + 0.6, z0 = B.minZ - 0.6, z1 = B.maxZ + 0.6;
  for (const x of [x0, x1]) for (let z = z0 + 1; z < z1; z += 2.8 + rng() * 1.6) { // beyond the east and west rails, ragged in and out
    if (rng() < 0.4) continue;
    hedge.push({ x: r2(x + Math.sign(x) * (1.3 + rng() * 1.6)), z: r2(z), scale: r2(1.5 + rng() * 0.9), yaw: r2(rng() * 6.28) });
  }
  for (let x = x0 + 1; x < x1; x += 3 + rng() * 1.6) { // and beyond the south rail
    if (rng() < 0.4) continue;
    hedge.push({ x: r2(x), z: r2(z1 + 1.3 + rng() * 1.6), scale: r2(1.5 + rng() * 0.9), yaw: r2(rng() * 6.28) });
  }
  return { sage, grass, hedge };
}

/** All three plant meshes in one group: { object, update(t, cat), dispose(), plan }. `tier` is the walk's tier, `reducedMotion` holds the still frame. */
export function createTumblefordPlants(/** @type {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} */ o = {}) {
  const plan = plantPlan(), tier = o.tier, reducedMotion = !!o.reducedMotion;
  const parts = [
    makeShrub({ placements: plan.sage, colours: [...SAGE], seed: 23, tier, reducedMotion, twig: 0x6b5a44, near: 30 }),
    makeShrub({ placements: plan.hedge, colours: [...MESQUITE], seed: 29, tier, reducedMotion, twig: 0x4e3d2c }),
    makeGrassClump({ placements: plan.grass, seed: 31, tier, reducedMotion, blade: GRASS, dry: 0.7, near: 20 }),
  ];
  const object = new THREE.Group();
  object.name = 'tumbleford:plants';
  for (const p of parts) object.add(p.object);
  return {
    object,
    plan,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) p.dispose(); },
  };
}
