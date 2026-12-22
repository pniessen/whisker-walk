// Venice's water and weather marks (stage b, part of the place's life): the nature kit's ripple builder (naturewater.js), placed for this canal town.
//   - ripples: the water lapping round the mooring poles at the jetty and the grand canal (a ring now and then at one of them, warm with the evening light), and a ring where the cat wades.
// Not drawn, on purpose: weed (none near a quay), makeShoreline, makeStones, lily pads, mist. One draw call.
// Same seed, same place; clock-driven (the life's own seconds); reduced motion holds a still frame; LITE draws nothing. No collider, no light, no Points. Nothing here touches the cat.
import { makeRipples } from './naturewater.js';
import { waterClearance } from './water.js';
import * as P from './veniceplan.js';

export const WATER_Y = 0.03; // the canals' surface (venice.js createWater y)
export const SEED = 17;
export const RING_COLOR = 0xf4e2c6; // foam in a golden evening: cream, never pure white
export const RING_SLOTS = 6;

/** The poles the water laps round: the ones standing in open water within sight of the jetty, the lane and the hump bridge. */
export function ringSpots() {
  return P.POLES.filter((p) => waterClearance(P.WATERS, p.x, p.z) < -0.2 && Math.abs(p.x) < 12 && p.z > 3 && p.z < 33).map((p) => ({ x: p.x, z: p.z + 0.15 }));
}

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createVeniceWaterLife(ctx) {
  const tier = ctx.tier ?? 'high', reducedMotion = !!ctx.reducedMotion;
  const base = { seed: SEED, tier, reducedMotion, y: WATER_Y };
  const rings = makeRipples({ ...base, max: RING_SLOTS, ambient: ringSpots(), every: 1.6, color: RING_COLOR });
  ctx.scene.add(rings.object);
  let T = 0, gone = false, lastWade = -9, lx = NaN, lz = NaN;
  return {
    rings,
    info: { drawCalls: 1, triangles: () => { const tris = (/** @type {import('three').Object3D} */ o) => { const m = /** @type {import('three').Mesh} */ (o); const g = m.geometry; return g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0; }; return tris(rings.object); } },
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (gone) return;
      if (!reducedMotion) T += Math.min(dt || 0, 0.1);
      if (cat && !reducedMotion && T - lastWade > 0.5 && waterClearance(P.WATERS, cat.x, cat.z) < -0.05 && Math.hypot(cat.x - lx, cat.z - lz) > 0.12) { // the cat wades: a ring where she steps
        rings.touch(cat.x, cat.z, T, 0.7); lastWade = T;
      }
      if (cat) { lx = cat.x; lz = cat.z; }
      rings.update(T, cat ?? null);
    },
    dispose() {
      if (gone) return;
      gone = true;
      ctx.scene.remove(rings.object);
      rings.dispose();
    },
  };
}
