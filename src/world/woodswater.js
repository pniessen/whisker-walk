import { hash01 } from './builder.js';
import { waterClearance } from './water.js';
import { makeShoreline, makeWaterPlants, tierOf } from './naturewater.js';
/** @import * as THREE from 'three' */

// The Woods beauty pass: water and weather (the shared nature kit, docs/nature-kit/water.md). Part of the Woods' lazy
// world chunk, drawn through two meshes and nothing else (no light, no collider, no Points, no new texture):
//   * the shore: a soft damp darkening of the bank along the river's two banks (the stretch the paths and the log
//     bridge look onto) and round the pond, with a few short wisps of foam. Only a window of the shore is drawn
//     (WINDOW below): the lake and the river's far reaches run on past the map and are not dressed.
//   * the plants: white water lilies on the pond, a few along the quiet river margins, and ribbon weed trailing the
//     surface in the shallows. A pond in an English oak wood has exactly these (Nymphaea alba; pondweed), and the
//     slow, peaty river carries the same at its edges.
// Every place comes from hash01 of its slot (no Math.random). The kit's meshes are made under withLocalUuids by the caller.

const SEED = 0x57a9;
// The shore pass drops a shore piece lying strictly inside another water, so a "mask" water (its own id, never drawn: `ids` leaves it out) hides the
// stretches of the river we do not dress: its far reaches west and east, and (LOW only) the far bank. The masks are taller than the river on purpose.
const MASKS = Object.freeze({
  west: Object.freeze({ id: 'mask', kind: 'rect', minX: -400, maxX: -52, minZ: -15, maxZ: -8 }),
  east: Object.freeze({ id: 'mask', kind: 'rect', minX: 11, maxX: 400, minZ: -15, maxZ: -8 }),
  farBank: Object.freeze({ id: 'mask', kind: 'rect', minX: -52, maxX: 11, minZ: -15, maxZ: -11.5 }),
});
const PAD_CLEAR = 0.7; // a lily sits at least this far inside the water's edge
const BRIDGE = Object.freeze({ minX: -7.2, maxX: -1.8 }); // the log bridge's x span, plus a margin: nothing floats beside its logs
const STONES = Object.freeze({ minX: 14.5, maxX: 26.5, minZ: -32, maxZ: -26 }); // the river-north stepping stones' margin
const POND = Object.freeze({ x: -44, z: -6, r: 6 });

/** @param {number} x @param {number} z */
const onDeckMargin = (x, z) => (x > BRIDGE.minX && x < BRIDGE.maxX && z > -17 && z < -6) || (x > STONES.minX && x < STONES.maxX && z > STONES.minZ && z < STONES.maxZ);

/**
 * Seeded places for the lilies and the weed: clusters in the pond, singles along the river's quiet margins.
 * @param {readonly unknown[]} waters @param {readonly { x: number, z: number, r: number }[]} colliders
 */
export function waterSpots(waters, colliders) {
  /** @type {{ x: number, z: number, r: number, flower?: boolean }[]} */ const pads = [];
  /** @type {{ x: number, z: number, scale: number }[]} */ const weed = [];
  const ok = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ clear) => waterClearance(waters, x, z) < -clear && !onDeckMargin(x, z) && !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.4);
  for (let c = 0; c < 3; c++) { // three clumps of lilies on the pond, three or four each, bigger pads in the middle of a clump
    const a = hash01(c, 1, SEED) * 6.2832, d = (0.2 + 0.45 * hash01(c, 2, SEED)) * POND.r, cx = POND.x + Math.cos(a) * d, cz = POND.z + Math.sin(a) * d;
    const n = 3 + Math.floor(hash01(c, 3, SEED) * 2);
    for (let k = 0; k < n; k++) {
      const ka = hash01(c, 10 + k, SEED) * 6.2832, kd = (k ? 0.45 + 0.9 * hash01(c, 20 + k, SEED) : 0), x = cx + Math.cos(ka) * kd, z = cz + Math.sin(ka) * kd;
      if (ok(x, z, PAD_CLEAR)) pads.push({ x, z, r: (k ? 0.5 : 0.68) * (0.8 + 0.4 * hash01(c, 30 + k, SEED)), flower: k === 0 || hash01(c, 40 + k, SEED) < 0.18 });
    }
  }
  for (let i = 0; i < 24 && pads.length < 18; i++) { // the river's margins: singles and pairs, west of the bridge and east of it
    const x = -34 + 52 * hash01(i, 50, SEED), north = hash01(i, 51, SEED) < 0.5, z = north ? -13.1 - 0.3 * hash01(i, 52, SEED) : -9.9 + 0.3 * hash01(i, 52, SEED);
    if (!ok(x, z, 0.5)) continue;
    pads.push({ x, z, r: 0.42 + 0.16 * hash01(i, 53, SEED), flower: hash01(i, 54, SEED) < 0.12 });
  }
  for (let i = 0; i < 26 && weed.length < 4; i++) { // weed in the shallows: along the river's two banks and the pond's rim
    const pond = i % 3 === 0, a = hash01(i, 60, SEED) * 6.2832;
    const x = pond ? POND.x + Math.cos(a) * (POND.r - 1.1) : -40 + 60 * hash01(i, 61, SEED), z = pond ? POND.z + Math.sin(a) * (POND.r - 1.1) : (hash01(i, 62, SEED) < 0.5 ? -13.0 : -10.0);
    if (ok(x, z, 0.4)) weed.push({ x, z, scale: 0.7 + 0.5 * hash01(i, 63, SEED) });
  }
  return { pads, weed };
}

/**
 * @param {THREE.Object3D} scene
 * @param {{ waters: readonly unknown[], colliders: { x: number, z: number, r: number }[], quality?: unknown, reducedMotion?: boolean }} o
 */
export function addWoodsWater(scene, { waters, colliders, quality = 'high', reducedMotion = false }) {
  const base = { seed: SEED, tier: /** @type {any} */ (quality), reducedMotion };
  if (tierOf(base) === 'lite') return { parts: [], meshes: [], pads: [], weed: [], update() {}, dispose() {} };
  const { pads, weed } = waterSpots(waters, colliders);
  const low = tierOf(base) === 'low'; // the shore always uses the kit's coarse 1 m spacing (a sample is 8 triangles); LOW also drops the far bank and the pond's rim
  const shore = makeShoreline({ ...base, tier: 'low', waters: [...waters, MASKS.west, MASKS.east, ...(low ? [MASKS.farBank] : [])], ids: low ? ['river-west'] : ['river-west', 'pond'], y: 0.03, ground: 0.012, water: 0x5f98a8, light: 0xd0ead8, wet: 0x1a2814, wetWidth: 1.1, strength: 0.4, minAcross: 0 });
  const plants = makeWaterPlants({ ...base, pads, weed, y: 0.03, bed: 0, padColor: 0x6cae4e, weedColor: 0x5a8a45, flowerColor: 0xf6f1e8 });
  const parts = [shore, plants];
  const meshes = [];
  for (const p of parts) {
    const m = /** @type {THREE.Mesh} */ (p.object);
    if (!m.isMesh) continue;
    m.userData.noMerge = true; m.userData.noCast = true; m.userData.woodsWater = true;
    scene.add(m); meshes.push(m);
  }
  const update = (/** @type {number} */ t) => { for (const p of parts) p.update(t); };
  // self-driven while drawn, like the fireflies (no life stage in the Woods): the walk's clock is the page's clock
  if (!reducedMotion && meshes[0]) meshes[0].onBeforeRender = () => update(performance.now() / 1000);
  return { parts, meshes, pads, weed, update, dispose() { for (const p of parts) p.dispose(); } };
}
