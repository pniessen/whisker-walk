// Venice's water and weather marks (stage b, part of the place's life): the nature kit's two water builders (naturewater.js), coloured and placed for this canal town.
//   - sea lettuce (Ulva) and eelgrass, the green weed that really streams along the foot of a lagoon quay at the tide line: ribbons that come up out of the opaque water beside the stone
//     and trail along it, laid in clumps along the quay edges, clear of decks, poles, boats and the paths;
//   - ripples: the water lapping round the mooring poles at the jetty and the grand canal (a ring now and then at one of them, warm with the evening light), and a ring where the cat wades.
// Not drawn, on purpose: makeShoreline (the quay already has its dark wet foot, venicewater.js; the kit's ribbon follows the whole 120 m outline of each water and cannot be capped
// under this pass's 2,500 triangles), makeStones, the lily pads (no lilies in a salt lagoon), mist (a see-through layer). Two draw calls, about 2,450 triangles at the top rung (LOW half).
// Same seed, same place; clock-driven (the life's own seconds); reduced motion holds a still frame; LITE draws nothing. No collider, no light, no Points. Nothing here touches the cat.
import { makeWaterPlants, makeRipples } from './naturewater.js';
import { waterClearance } from './water.js';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';

export const WATER_Y = 0.03; // the canals' surface (venice.js createWater y)
export const SEED = 17;
export const WEED_COLOR = 0x86bc58; // sea lettuce, a bright yellow-green, lit warm by the evening sun
export const RING_COLOR = 0xf4e2c6; // foam in a golden evening: cream, never pure white
export const WEED_MAX = 12; // clumps at the top rung
export const RING_SLOTS = 6;
const VIEW = 19; // only the part of the place the cat sees from the jetty, the lane and the hump bridge (the rio and the far banks stay as they were)

/** Is (x, z) open water a cat could be shown weed on: wet, not under a deck, clear of the poles, the boats, the bus, the gondola landings and the paths. */
export function weedOk(/** @type {number} */ x, /** @type {number} */ z) {
  if (Math.abs(x) > VIEW || z < 2 || z > 30) return false;
  if (!(waterClearance(P.WATERS, x, z) < -0.12)) return false;
  if (P.POLES.some((p) => Math.hypot(x - p.x, z - p.z) < 0.9)) return false;
  if (P.BOATS.some((b) => Math.abs(x - b.x) < 3.2 && Math.abs(z - b.z) < 1.6)) return false;
  if (Math.abs(x - P.WATERBUS.x) < 3.6 && Math.abs(z - P.WATERBUS.z) < 2) return false;
  return P.pathGap(x, z) > 0.1;
}

/** The clumps of weed: seeded stops along the quay edges, 0.2 to 0.55 m out from the stone, spread so no two are within 4 m of each other. */
export function weedSpots() {
  /** @type {{ x: number, z: number, yaw: number, scale: number }[]} */ const out = [];
  const edges = P.QUAY_EDGES.filter(([x1, z1, x2, z2]) => Math.hypot(x2 - x1, z2 - z1) > 4);
  for (let i = 0; i < 400 && out.length < WEED_MAX; i++) {
    const [x1, z1, x2, z2] = edges[Math.floor(hash01(i, 5, SEED) * edges.length)], len = Math.hypot(x2 - x1, z2 - z1), u = hash01(i, 6, SEED);
    const ax = (x2 - x1) / len, az = (z2 - z1) / len, ex = x1 + (x2 - x1) * u, ez = z1 + (z2 - z1) * u;
    for (const s of [1, -1]) { // whichever side of the edge is water
      const d = 0.2 + 0.35 * hash01(i, 7, SEED), x = ex - az * s * d, z = ez + ax * s * d;
      if (!weedOk(x, z) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 2)) continue;
      out.push({ x, z, yaw: hash01(i, 8, SEED) * 6.28, scale: 1.8 + 0.7 * hash01(i, 9, SEED) });
      break;
    }
  }
  return out;
}

/** The poles the water laps round: the ones standing in open water within sight of the jetty, the lane and the hump bridge. */
export function ringSpots() {
  return P.POLES.filter((p) => waterClearance(P.WATERS, p.x, p.z) < -0.2 && Math.abs(p.x) < 12 && p.z > 3 && p.z < 33).map((p) => ({ x: p.x, z: p.z + 0.15 }));
}

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createVeniceWaterLife(ctx) {
  const tier = ctx.tier ?? 'high', reducedMotion = !!ctx.reducedMotion;
  const base = { seed: SEED, tier, reducedMotion, y: WATER_Y };
  const weed = makeWaterPlants({ ...base, weed: weedSpots(), weedColor: WEED_COLOR });
  const rings = makeRipples({ ...base, max: RING_SLOTS, ambient: ringSpots(), every: 1.6, color: RING_COLOR });
  ctx.scene.add(weed.object, rings.object);
  let T = 0, gone = false, lastWade = -9, lx = NaN, lz = NaN;
  return {
    weed, rings,
    info: { drawCalls: 2, triangles: () => { const tris = (/** @type {import('three').Object3D} */ o) => { const m = /** @type {import('three').Mesh} */ (o); const g = m.geometry; return g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0; }; return tris(weed.object) + tris(rings.object); } },
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (gone) return;
      if (!reducedMotion) T += Math.min(dt || 0, 0.1);
      if (cat && !reducedMotion && T - lastWade > 0.5 && waterClearance(P.WATERS, cat.x, cat.z) < -0.05 && Math.hypot(cat.x - lx, cat.z - lz) > 0.12) { // the cat wades: a ring where she steps
        rings.touch(cat.x, cat.z, T, 0.7); lastWade = T;
      }
      if (cat) { lx = cat.x; lz = cat.z; }
      weed.update(T, cat ?? null);
      rings.update(T, cat ?? null);
    },
    dispose() {
      if (gone) return;
      gone = true;
      ctx.scene.remove(weed.object, rings.object);
      weed.dispose();
      rings.dispose();
    },
  };
}
