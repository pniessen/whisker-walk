// Lake and Fen at Dusk, water and weather beauty pass: the evening's own air over the water. A few low, soft banks of mist lie on the far (fen) side of the lake and over three fen pools
// (cold water under a cooling dusk), and now and then a fish rises somewhere on the lake and leaves two spreading rings. The nature kit's makeMist and makeRipples (docs/nature-kit/water.md),
// placed here from the world's own plan: every spot is in the water, off the jetty and the canoe, well clear of every path and the boardwalk. Two draw calls, no light, no collider; seeded;
// the clock is the walk's own; LOW draws half, LITE nothing, reduced motion holds one still frame. Part of the lazy stage (lakefennature.js).
import { makeMist, makeRipples } from './naturewater.js';

const SEED = 0x2b1d;
export const MIST_PATCHES = Object.freeze([ // { x, z, r }: small (1.8 to 2.4 m), few, lying on the water the camp path looks across to
  { x: -1, z: -8, r: 2.5 }, { x: 11, z: -9.5, r: 2.5 }, { x: -18, z: -9, r: 2.5 }, // the lake's far side, below the fen
  { x: -14, z: -26, r: 2.5 }, { x: 13, z: -26.5, r: 2.5 }, { x: 26, z: -31, r: 2 }, // the three big fen pools (near edges, where the shore paths see them)
].map((p) => Object.freeze(p)));
export const FISH_SPOTS = Object.freeze([ // where a fish rises: open lake, seen from the camp and the shore paths
  { x: -6, z: 6 }, { x: -14, z: 2 }, { x: 10, z: 5 }, { x: 14, z: -4 }, { x: -2, z: -7 }, { x: -19, z: -6 }, { x: 8, z: -10 },
].map((p) => Object.freeze(p)));

export function createLakefenWeather(/** @type {{ tier?: { name?: string, bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} */ ctx) {
  const base = { seed: SEED, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion };
  const mist = makeMist({ ...base, patches: MIST_PATCHES.map((p) => ({ ...p })), y: 0.03, height: 0.6, alpha: 0.42, color: 0xd8d0e6 }); // cool lilac-grey, as the dusk sky
  const rings = makeRipples({ ...base, ambient: FISH_SPOTS.map((p) => ({ ...p })), every: 5.5, y: 0.03, color: 0xb9b4cf });
  return [mist, rings];
}
