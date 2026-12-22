// Tulip Polder, water and weather (a beauty pass): the shared nature kit's water builders (docs/nature-kit/water.md), coloured and placed for the polder. The canal gets a damp, dark margin on
// its banks with short broken wisps of foam at the edge (makeShoreline: one draw); the canal's shallows get ribbon weed that streams along the surface, and the field ditches get yellow-flowered
// pond lilies and frogbit pads (makeWaterPlants: one draw). Real polder water: lowland canals and ditches carry yellow water-lily, frogbit and pondweed, and their banks stay wet and dark.
// The two kit meshes are the only new draws, no light, no collider. Seeded; the clock is the walk's own; reduced motion holds a still frame; LOW draws about half, LITE none.
import * as THREE from 'three';
import * as P from './polderplan.js';
import { makeShoreline, makeWaterPlants, shallowSpots } from './naturewater.js';
import { tierOf } from './naturewatercore.js';

const SEED = 0x70d3;
const WATER_Y = 0.03; // the water planes' height (polder.js)
const WATERS = Object.freeze(P.WATERS.filter((w) => w.id !== 'river')); // the river is seen from the dyke top only
const DITCHES = Object.freeze(P.WATERS.filter((w) => w.id !== 'river' && w.id !== 'canal').map((w) => w.id));
const NEAR_FIELDS = Object.freeze(DITCHES.filter((id) => id.startsWith('F3') || id.startsWith('F4') || id.startsWith('F2'))); // the ditches the walk meets first, from the entry track and the canal path
const LOOK = Object.freeze({ wet: 0x3f4a2c, light: 0xeef2e2, weed: 0x5e8c46, pad: 0x6f9c4a, flower: 0xf0d24a });

/** The shoreline's water records: the whole canal, or on LOW its southern half (the half the walk starts by), so the damp and the wisps draw about half. */
function shoreWaters(/** @type {boolean} */ half) {
  return half ? WATERS.map((w) => (w.id === 'canal' ? { ...w, minZ: 0 } : w)) : WATERS;
}

/** The polder's water dressing as one object: `{ object, update(t, cat), dispose(), info }`. */
export function createPolderWater(/** @type {{ tier?: { name?: string, bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} */ ctx = {}) {
  const tier = tierOf({ tier: ctx.tier }), reducedMotion = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'polder:water';
  if (tier === 'lite') return { object: group, parts: /** @type {{ update: (t: number, cat?: { x: number, z: number } | null) => void, dispose: () => void }[]} */ ([]), info: { shore: 0, pads: 0, weed: 0 }, update() {}, dispose() { group.removeFromParent(); } };
  const base = { seed: SEED, reducedMotion };
  // the canal's two banks, sampled a metre apart (the kit's own LOW density: the whole canal is 208 m of bank); only the canal: a 1.5 m ditch is too narrow for a damp margin
  const shore = makeShoreline({ ...base, tier: 'low', waters: shoreWaters(tier === 'low'), ids: ['canal'], minAcross: 0, y: WATER_Y, ground: 0.029, water: P.LOOK.water, light: LOOK.light, wet: LOOK.wet, strength: 0.6, width: 1.1, wetWidth: 1.3 });
  const clearOfWorks = (/** @type {{ x: number, z: number }} */ s) => P.pathGap(s.x, s.z) > 0.3 && Math.abs(s.z - P.LIFT_BRIDGE.z) > 3 && !(s.z > P.QUAY.deck.minZ - 2 && s.z < P.QUAY.deck.maxZ + 2) && Math.abs(s.z - P.BARGE.z) > 6;
  const canalSpots = shallowSpots({ waters: WATERS, ids: ['canal'], count: 40, seed: SEED, near: 0.3, far: 1.0, clump: 2 }).filter(clearOfWorks);
  const ditchSpots = shallowSpots({ waters: WATERS, ids: [...NEAR_FIELDS], count: 12, seed: SEED + 1, near: 0.4, far: 0.75, clump: 2 });
  const padSpots = [...canalSpots.filter((_, i) => i % 2 === 0).slice(0, 5), ...ditchSpots.slice(0, 4)];
  const plants = makeWaterPlants({ ...base, tier, weed: canalSpots.filter((_, i) => i % 2 === 1).slice(0, 4), pads: padSpots.map((s, i) => ({ x: s.x, z: s.z, r: 0.3 + 0.1 * ((s.scale ?? 1) - 0.7), flower: i % 4 === 1, yaw: s.yaw })), y: WATER_Y, bed: 0, weedColor: LOOK.weed, padColor: LOOK.pad, flowerColor: LOOK.flower });
  const parts = [shore, plants];
  for (const p of parts) { p.object.userData.noMerge = true; group.add(p.object); }
  const info = { shore: shore.info.samples, pads: plants.counts.pads, weed: plants.counts.weed };
  return {
    object: group, parts, info,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) p.dispose(); group.removeFromParent(); },
  };
}
