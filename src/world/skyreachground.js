// Skyreach beauty pass "ground texture": the shared nature kit's painted ground (docs/nature-kit/ground.md) on the two grass tops. The flat green disc keeps its mesh ('skyreach:grass');
// its material is swapped for the kit's painted alpine meadow, read by world x and z, so the whole of both islands, edge to edge, is turf in tussocks and stamped blades with soft changes
// of colour: sunlit pale patches, deeper damp hollows, thin stony soil toward the cloud rim, trodden earth on the short path to the pad and a worn ring round each pad. Then a sprinkle of
// grey granite stones, pebbles and meadow-grass tufts (one merged mesh, one draw). True to a high meadow above the tree line: short grazed turf with grey stone coming through it.
// The old flat path strip is hidden (the painted path replaces it) and comes back on dispose. Made with the place's life, BEFORE the far view, so the cloud shadows are written into
// the painted material too. No light, no collider, no Math.random; nothing moves (reduced motion is the same picture); LOW keeps about half the dressing and less grain, LITE the colours only.
import * as P from './skyreachplan.js';
import { STONES } from './skyreachrock.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
export const GROUND_SEED = 57;
export const GROUND_CAPS = Object.freeze({ tufts: 34, stones: 14, pebbles: 30 }); // at most 2,500 triangles, one draw (tuft 54, stone 21, pebble 6)
const B = P.SKYREACH_BOUNDS;
const MEADOW = Object.freeze([0x79ad57, 0x6fa24f, 0x86b55f, 0x7ab05a]);
const GRANITE = Object.freeze([0x8d8c86, 0x7f7d76, 0x9a978e, 0x6f716f, 0xa6a196]);
const TUFTS = Object.freeze([0x6a9c4a, 0x80ac56, 0x5f8f48, 0x93b05e]);

/** Metres in from the rim's centre line, over both islands (negative outside; the nearer island counts). */
export function rimDist(/** @type {number} */ x, /** @type {number} */ z) {
  let best = -Infinity;
  for (const i of P.ISLANDS) best = Math.max(best, (1 - Math.hypot((x - i.x) / i.rx, (z - i.z) / i.rz)) * Math.min(i.rx, i.rz));
  return best;
}

/** The short earth path from the spawn to the first pad, in the kit's path shape. */
export const SKYREACH_PATHS = Object.freeze([Object.freeze({ w: 1.6, segs: Object.freeze([Object.freeze([P.SKYREACH_SPAWN.x - 3, 0, P.PAD_A.x - P.PAD_R * 0.6, 0])]) })]);

const padDist = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...P.PADS.map((p) => Math.hypot(x - p.x, z - p.z) - p.r));

export const SKYREACH_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ }),
  size: 512, // 12 cm a texel over 64 m: patches are metres wide; tussocks and blades come from the repeating tile
  seed: GROUND_SEED,
  colours: MEADOW,
  grain: 0.55,
  defaults: false,
  paths: SKYREACH_PATHS,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 7, within: 0.55, colour: 0xa0c96c, amount: 0.6, modeAmount: 0.5 }, // sunlit, paler turf
    { near: 'noise', scale: 5, from: 0.2, within: 0.35, colour: 0x4a8644, amount: 0.45, modeAmount: 0.5, wobble: 1 }, // deeper, damp hollows
    { near: 'noise', scale: 2, from: 0.1, within: 0.4, colour: 0x5f9a47, amount: 0.4, modeAmount: 0.5 }, // small tussock-sized clumps of deeper green
    { near: 'noise', scale: 3.5, within: 0.3, colour: 0xc0b468, amount: 0.45, modeAmount: 0.5 }, // dry, golden grass-heads
    { near: (x, z) => rimDist(x, z), from: 0.4, within: 2.4, ground: 'scree', amount: 0.3, modeAmount: 0.7, wobble: 1.4 }, // thin, stony soil at the exposed rim
    { near: (x, z) => padDist(x, z), within: 1.8, colour: 0xa9b878, amount: 0.5, mode: 0.3, wobble: 0.5 }, // grass worn thin round each pad
    { near: 'path', from: 0, within: 0.4, colour: 0xdcc596, amount: 0.97, mode: 0.1, wobble: 0.15 }, // pale, sandy trodden earth with a crisp edge, the calmest strip
  ]),
  key: 'skyreach',
});

const SPOTS = Object.freeze([
  ...P.FLOWER_SPOTS.map((f) => ({ x: f.x, z: f.z, r: 1.3 })),
  { x: P.WISP_SPOT.x, z: P.WISP_SPOT.z, r: 1.4 },
  { x: P.CUSHION_SPOT.x, z: P.CUSHION_SPOT.z, r: 2.2 },
  { x: P.BELL_SPOT.x, z: P.BELL_SPOT.z, r: 2.2 },
  { x: P.SKYREACH_SPAWN.x, z: P.SKYREACH_SPAWN.z, r: 1.2 },
  ...P.HOP_OFFS.map((h) => ({ x: h.x, z: h.z, r: 1.2 })),
  ...P.PADS.map((p) => ({ x: p.x, z: p.z, r: p.r + 0.4 })),
  ...STONES.map((s) => ({ x: Number(s[1]), z: Number(s[2]), r: Number(s[3]) + 0.5 })),
]);

/** The dressing's places: well inside the rims, off the path, the pads, the story spots, the colliders and the existing stones. Same every time. */
export function skyreachDressingPlacements() {
  return dressingPlacements({
    box: { minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ },
    seed: GROUND_SEED + 4, ...GROUND_CAPS, paths: SKYREACH_PATHS, edge: 0.5,
    avoid: (x, z, r) => rimDist(x, z) < 2.4 + r || SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + r) || P.SKYREACH_COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4),
  });
}

/** Paint the grass tops and strew the dressing; hang their disposal on the life's own. Call before the far view is made. @param {{ scene: import('three').Scene, tier?: unknown, reducedMotion?: boolean }} ctx */
export function paintSkyreachGround(ctx) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier ?? null);
  const grass = /** @type {import('three').Mesh | undefined} */ (ctx.scene.getObjectByName('skyreach:grass'));
  const strip = ctx.scene.getObjectByName('skyreach:path');
  const painted = grass ? makePaintedGround({ ...SKYREACH_GROUND_RECIPE, onto: grass, tier }) : null;
  if (painted && strip) strip.visible = false;
  const dress = makeGroundDressing({ placements: skyreachDressingPlacements(), colours: GRANITE, tuftColours: TUFTS, seed: GROUND_SEED, tier, reducedMotion: !!ctx.reducedMotion });
  ctx.scene.add(dress.object);
  return {
    painted,
    dress,
    /** @template {{ dispose: () => void }} T @param {T} life */
    ride(life) {
      const done = life.dispose;
      life.dispose = () => { ctx.scene.remove(dress.object); dress.dispose(); painted?.dispose(); if (strip) strip.visible = true; done.call(life); };
      return life;
    },
  };
}
