// The Island beauty pass: water and weather (docs/nature-kit/water.md). The meeting island in the Pines' lake gets lily pads in drifts (some in flower) and a little ribbon weed in the water round it and
// beside the bridge, and a fish that now and then rises among them and leaves a double ring, all from the shared nature kit. The bank itself is left to the walk's own water dressing (render/waterdress.js:
// wet lip, foam line, stones); the kit's shoreline was tried and doubled it for 800 triangles with no visible gain. Two draw calls (the plants, the rings), seeded, no light, no collider; LOW draws about
// half, LITE nothing, reduced motion holds one still frame. The waters are rebuilt here from the same boxes pines.js builds its lake and bay from (island.js), so the two cannot disagree; a third,
// synthetic "ring" water over the island's north-west and north rim only gives shallowSpots the arc the cat can see (a rim outside its own rect is not its shore).
import { ISLAND_LAND, BRIDGE_DECK, LAKE_BOX, BAY_BOX } from './island.js';
import { makeWaterPlants, shallowSpots } from './naturewaterbed.js';
import { makeRipples } from './naturewaterripples.js';
import { waterClearance } from './water.js';
import { hash01 } from './builder.js';
import { segDist } from '../segdist.js';
/** @import * as THREE from 'three' */

const SEED = 0x15a1d;
const Y = 0.03; // the lake's surface (the bay's is 0.025: a 5 mm step)
const ISLANDS = Object.freeze([ISLAND_LAND]);
/** The arc of the rim the bridge and the north shore look at: a box over the island's northern two thirds, whose own edges all lie inside the lake or the bay (so none is a shore). */
const RING_BOX = Object.freeze({ minX: ISLAND_LAND.x - 14, maxX: ISLAND_LAND.x + 14, minZ: ISLAND_LAND.z - 14, maxZ: ISLAND_LAND.z + 3.5 });
/** The Pines' own bridge (the deck belongs to pines.js, and is swept there): here it only tells the plants where not to float. */
const BAY_DECKS = Object.freeze([BRIDGE_DECK]);
const WATERS = Object.freeze([
  Object.freeze({ id: 'lake', kind: 'rect', ...LAKE_BOX, islands: ISLANDS, shallow: 1 }),
  Object.freeze({ id: 'lake-bay', kind: 'rect', ...BAY_BOX, islands: ISLANDS, shallow: 1, decks: BAY_DECKS }),
  Object.freeze({ id: 'isle-ring', kind: 'rect', ...RING_BOX, islands: ISLANDS, shallow: 1 }),
]);
const awayFromTheBridge = (/** @type {{ x: number, z: number }} */ s) => segDist(s.x, s.z, BRIDGE_DECK.x1, BRIDGE_DECK.z1, BRIDGE_DECK.x2, BRIDGE_DECK.z2) > 3;
const PADS_PER_PATCH = 4; // lily pads grow in drifts, not one by one
const FLANKS = Object.freeze([[0.3, 1], [0.52, -1], [0.74, 1]]); // [how far along the bridge from the island end, which side]: three drifts a few metres off the planks, where the bridge's walker looks

/** Seeded weed clumps, lily pad drifts and the drifts' centres (where a fish rises) for the island's water and the bay beside the bridge (pure: the same lists every time). */
export function islandNatureSpots() {
  const weed = shallowSpots({ waters: WATERS, ids: ['isle-ring'], count: 4, seed: SEED, near: 0.5, far: 1.6, clump: 2 }).filter(awayFromTheBridge).slice(0, 2);
  const rim = shallowSpots({ waters: WATERS, ids: ['isle-ring'], count: 6, seed: SEED + 1, near: 1.6, far: 3.2, clump: 1 }).filter(awayFromTheBridge).slice(0, 3);
  const L = Math.hypot(BRIDGE_DECK.x2 - BRIDGE_DECK.x1, BRIDGE_DECK.z2 - BRIDGE_DECK.z1), dx = (BRIDGE_DECK.x2 - BRIDGE_DECK.x1) / L, dz = (BRIDGE_DECK.z2 - BRIDGE_DECK.z1) / L;
  const at = (/** @type {number} */ u, /** @type {number} */ off) => ({ x: BRIDGE_DECK.x1 + dx * L * u - dz * off, z: BRIDGE_DECK.z1 + dz * L * u + dx * off });
  const wet = (/** @type {{ x: number, z: number }} */ s) => waterClearance(WATERS, s.x, s.z) < -2.5; // well out in the water, not on the shore the bridge starts from
  const flank = FLANKS.map(([u, side], i) => { const off = 4 + 2 * hash01(i, 9, 310), a = at(u, side * off); return wet(a) ? a : at(u, -side * off); }).filter(wet);
  const heads = [...rim, ...flank].map(({ x, z }) => ({ x, z }));
  /** @type {{ x: number, z: number, r: number, yaw: number, flower: boolean }[]} */ const pads = [];
  heads.forEach((h, p) => {
    for (let k = 0; k < PADS_PER_PATCH; k++) {
      const a = hash01(p, k, 301) * Math.PI * 2, d = k ? 0.5 + 0.8 * hash01(p, k, 302) : 0, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d;
      if (waterClearance(WATERS, x, z) > -1.2 || !awayFromTheBridge({ x, z })) continue; // in the water, 1.2 m off the bank, clear of the bridge
      pads.push({ x, z, r: 0.34 + 0.12 * hash01(p, k, 303), yaw: hash01(p, k, 304) * 6.2832, flower: k === 0 && p % 2 === 0 });
    }
  });
  return { weed, pads, heads };
}

export function createIslandNature(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const { weed, pads, heads } = islandNatureSpots();
  const plants = makeWaterPlants({ ...base, weed, pads, y: Y, bed: 0, weedColor: 0x5f8a45, padColor: 0x86b85a });
  const rings = makeRipples({ ...base, ambient: heads.map((h) => ({ x: h.x + 0.9, z: h.z - 0.7 })), every: 3.4, max: 4, y: Y, color: 0xd5e6ec }); // a fish rising beside a drift of pads: the only thing that touches this water
  const pieces = [plants, rings];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); } // (a LITE tier gives an empty group: nothing to add)
  return {
    pieces,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of pieces) p.update(t, cat); },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}
