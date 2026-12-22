// =============================================================================
// CENOTE PUEBLO beauty pass: WATER AND WEATHER (lazy, joined to the life's chunk: cenotestageb.js; nothing here runs at start-up). Built from the shared nature kit (docs/nature-kit/water.md), two draw calls:
//   1) the shoreline (`makeShoreline`): the limestone apron darkens where the pool wets it, fading out over half a metre with an uneven edge, and a few short, broken wisps of foam ride the water along the
//      rim (a still, sheltered sinkhole: calm strength, never a line);
//   2) the water plants (`makeWaterPlants`): lily pads, one in four in flower, on the far (south) half of the pool under the rim where the water is stillest and the shade falls, with a few ribbons of
//      pondweed trailing along the surface in the shallow band.
//   WHY THESE: real karst sinkholes in the warm lowlands hold still, clear, cool water; the lime-rich stone is wet at the edge and stained dark by it; water lilies (Nymphaea) and pondweed (Potamogeton)
//   grow in exactly such pools, in the shallows where the light reaches, away from where people step in. Nothing sacred, no sign, no figure (the design's care rules).
// WEATHER: the place is always a bright still noon (`evening: true`, no weather), so the weather here is the water's own: the wet apron, the breathing foam, the pads' bob and drift.
// Seeded only (the kit's streams, hash01); no collider, no light, no Points; the clock is the walk's own (summed from `dt`, held still in reduced motion). Pads and weed stay on the south half of the pool and off
// the north apron where the lane arrives, so the way in is clear. LOW draws about half, LITE nothing.
// =============================================================================

import { makeShoreline, makeWaterPlants, shallowSpots } from './naturewater.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';

export const WATER_SEED = 0x5ce7;
/** The most this layer ever draws (a test reads it): 2,500 triangles in two draw calls on the top rung. */
export const WATERWEATHER = Object.freeze({ maxTriangles: 2500, drawCalls: 2, pads: 14, weed: 8 });
const WATERS = Object.freeze([P.CENOTE_WATER]);
const WATER_Y = 0.02, APRON_Y = 0.14; // the pool's surface; the top of the apron's flagstones (cenoteground.js lays them at 0.04 and they bulge a little)

/** The pool's seeded places: lily pads on the south half (z beyond the centre), 0.5 to 3 m in from the bank; pondweed clumps in the band's first metre-and-a-half, anywhere but the north. */
export function waterSpots() {
  const south = (/** @type {{ z: number }} */ s) => s.z > Q.CENOTE.z - 1;
  const padSpots = shallowSpots({ waters: WATERS, count: 60, seed: WATER_SEED, near: 0.6, far: 3.0, clump: 1 }).filter(south);
  /** @type {{ x: number, z: number, r: number, flower: boolean, yaw: number }[]} */ const pads = [];
  for (const s of padSpots) {
    if (pads.length >= WATERWEATHER.pads) break;
    if (pads.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 1.3)) continue;
    pads.push({ x: s.x, z: s.z, r: 0.5 * s.scale, flower: pads.length % 4 === 1, yaw: s.yaw });
  }
  const weed = shallowSpots({ waters: WATERS, count: 40, seed: WATER_SEED + 1, near: 0.3, far: 1.6, clump: 2 }).filter((s) => s.z > Q.CENOTE.z - 2).slice(0, WATERWEATHER.weed);
  return { pads, weed };
}

/** The layer: `ctx` is the life's own { scene, reducedMotion, tier }. `ctx.water === false` leaves it out (the "before" pictures). */
export function createCenoteWater(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null, water?: boolean }} */ ctx) {
  const base = { seed: WATER_SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const { pads, weed } = waterSpots();
  const shore = makeShoreline({ ...base, waters: WATERS, y: WATER_Y, ground: APRON_Y, water: Q.LOOK.water, light: 0xe3edf2, wet: 0x2c2a22, wetWidth: 1.1, strength: 0.9 }); // damp limestone: a darker, greyer stone, not a stain
  const plants = makeWaterPlants({ ...base, weed, pads, y: WATER_Y, bed: -0.2, weedColor: 0x4f8a50, padColor: 0x59a04e, flowerColor: 0xf7ecf0 });
  const pieces = ctx.water === false ? [] : [shore, plants];
  for (const p of pieces) { if (!(/** @type {import('three').Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); }
  let S = 0, disposed = false;
  return {
    pieces, pads, weed,
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | undefined} */ cat) {
      if (disposed) return;
      if (!ctx.reducedMotion) S += Math.min(dt, 0.1);
      for (const p of pieces) p.update(S, cat);
    },
    dispose() { if (disposed) return; disposed = true; for (const p of pieces) { ctx.scene.remove(p.object); p.dispose(); } },
  };
}

/** Joins the layer to the village's own life: one update, one dispose. */
export function withWater(/** @type {(ctx: Parameters<typeof createCenoteWater>[0] & Record<string, any>) => any} */ createLife) {
  return (/** @type {Parameters<typeof createCenoteWater>[0] & Record<string, any>} */ ctx) => {
    const life = createLife(ctx), water = createCenoteWater(ctx);
    return { ...life, water, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); water.update(dt, cat); }, dispose() { water.dispose(); life.dispose(); } };
  };
}
