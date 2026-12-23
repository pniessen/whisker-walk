// =============================================================================
// STEPPE: THE PAINTED GRASS (beauty pass). The landing's ground mesh keeps its place and shape; its material is swapped for the nature kit's painted ground (natureground.js), so the
// grass has a texture and a grain: a dry gold-green with broad golden and greener drifts, the plan's three tints (the green river flat, the yellow-grey fold round the camp, the pale
// dry rise) and the dry band at the world's edge, now as soft painted zones instead of vertex colours, and a worn, trodden verge beside each track so the track melts into the grass.
// The life then adds (natureground.js) low grass tufts in drifts near the tracks and the camp, small stones and pebbles along the tracks' edges, and a few low open wildflowers in
// white and pale yellow. All of it is walk-over (no collider: ankle-high or less). Seeded, no clock; nothing moves under reduced motion. LITE: the colours only.
// =============================================================================

import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing } from './naturegrounddress.js';
import { makeFlowers } from './natureplantflora.js';
import { mulberry32 } from '../rng.js';
import * as P from './steppeplan.js';
import * as G from './steppeground.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const camp = P.ZONES.find((z) => z.id === 'camp') ?? P.ZONES[0];
const SOLID = P.steppeColliders();
/** The plan's track polylines as the kit's path groups (one segment per pair of points). */
export const STEPPE_TRACKS = Object.freeze(P.PATHS.map((g) => Object.freeze({ w: g.w, segs: Object.freeze(g.segs.slice(1).map((b, i) => Object.freeze([g.segs[i][0], g.segs[i][1], b[0], b[1]]))) })));
const riverEdge = (/** @type {number} */ x, /** @type {number} */ z) => G.riverNearest(x, z).d - P.RIVER.w / 2;
const springGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(...P.SPRINGS.map((s) => Math.hypot(Math.max(s.minX - x, 0, x - s.maxX), Math.max(s.minZ - z, 0, z - s.maxZ))));
/** Clear of every solid thing, the water and the tracks' middles, and inside the bounds. */
const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => !SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.3) && riverEdge(x, z) > 0.8 + r && springGap(x, z) > 0.8 + r && G.outside(x, z) === 0 && G.riseY(x, z) < 0.05;

/** The recipe: the whole drawn ground (the bounds and the 60 m margin), the steppe's dry gold-green grass. */
export const STEPPE_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -G.GROUND_MARGIN, maxX: P.STEPPE_BOUNDS.maxX + G.GROUND_MARGIN, minZ: -G.GROUND_MARGIN, maxZ: P.STEPPE_BOUNDS.maxZ + G.GROUND_MARGIN }),
  size: 1024,
  seed: 41,
  colours: Object.freeze([0x9c9e4c, 0xaaa556, 0x8e9548, 0xb4a85e]), // dry gold-green, a greener tussock and a golden one
  patches: 1,
  defaults: false,
  paths: STEPPE_TRACKS,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 38, within: 0.56, colour: 0xc2b266, amount: 0.38, modeAmount: 0, wobble: 4 }, // broad golden drifts, seen from far off
    { near: 'noise', scale: 26, within: 0.6, colour: 0x86964c, amount: 0.3, modeAmount: 0, wobble: 3 }, // greener swales
    { near: riverEdge, from: 0, within: 16, colour: P.LOOK.flatTint, amount: 0.75, wobble: 4 }, // the green river flat
    { near: riverEdge, from: -0.5, within: 2.2, colour: 0x6f8a4c, amount: 0.7, modeAmount: 0.4, wobble: 0.8 }, // the damp bank: a darker green lip at the water
    { near: springGap, from: 0, within: 3.5, colour: 0x7e9652, amount: 0.7, wobble: 1 }, // the green round each spring
    { near: (x, z) => Math.hypot(x - camp.x, z - camp.z) - camp.r * 0.7, from: 0, within: camp.r * 1.3, colour: P.LOOK.foldTint, amount: 0.5, wobble: 3 }, // the yellow-grey fold of the camp
    { near: (x, z) => Math.hypot(x - P.RISE.x, z - P.RISE.z) - P.RISE.r * 0.6, from: 0, within: P.RISE.r * 1.6, colour: P.LOOK.riseTint, amount: 0.55, wobble: 3 }, // the pale dry rise
    { near: (x, z) => -G.outside(x, z), from: -18, within: 0, colour: 0xb59f5a, amount: 0.65, wobble: 3 }, // the dry tall-grass band at the edge
    { near: 'path', from: 0.1, within: 2.6, colour: 0xa69a62, amount: 0.45, modeAmount: 0.3, wobble: 1.1 }, // the worn verge: trodden grass that melts the track into the field
  ]),
  key: 'steppe',
});

/** Paints the grass (the scene's ground mesh that is not a trail): the kit's handle, or null when there is none. */
export function paintSteppe(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail && c.name === 'steppe:ground'));
  return lawn ? makePaintedGround({ ...STEPPE_RECIPE, onto: lawn, grain: 0.5 }) : null;
}

/** How far (x, z) is past the nearest track's edge, on the kit's segments. */
const trackGap = (/** @type {number} */ x, /** @type {number} */ z) => P.pathGap(x, z);

/** Points along both edges of the two land tracks every `step` metres, `off` metres out, kept clear. */
function edgePoints(/** @type {number} */ step, /** @type {number} */ off, /** @type {number} */ seed, /** @type {number} */ keep) {
  const rnd = mulberry32(seed), out = /** @type {{ x: number, z: number }[]} */ ([]);
  for (const g of STEPPE_TRACKS.slice(0, 2)) for (const [ax, az, bx, bz] of g.segs) {
    const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len, n = Math.max(1, Math.round(len / step));
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      if (rnd() > keep) continue;
      const t = (i + rnd()) / n, d = g.w / 2 + off + rnd() * 0.4;
      const x = ax + (bx - ax) * t + nx * d * side, z = az + (bz - az) * t + nz * d * side;
      if (trackGap(x, z) > off * 0.6 && clear(x, z, 0.3)) out.push({ x, z });
    }
  }
  return out;
}

/** Spots in the grass within `far` metres of a track or the camp, `gap` or more past a track's edge. */
function nearSpots(/** @type {number} */ n, /** @type {number} */ seed, /** @type {number} */ gap, /** @type {number} */ far) {
  const rnd = mulberry32(seed), out = /** @type {{ x: number, z: number }[]} */ ([]);
  const B = P.STEPPE_BOUNDS;
  for (let k = 0; k < n * 40 && out.length < n; k++) {
    const x = 40 + rnd() * 180, z = 30 + rnd() * 185, g = trackGap(x, z), c = Math.hypot(x - camp.x, z - camp.z);
    if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ) continue;
    if (g > gap && (g < far || c < camp.r * 1.6) && clear(x, z, 0.5)) out.push({ x, z });
  }
  return out;
}

export const STEPPE_DRESS = Object.freeze({ drifts: 9, perDrift: 3, flowerDrifts: 3 }); // the frame's 40k-triangle ceiling: a tuft is 54 triangles, a flower about 88, so ~27 tufts and ~14 flowers (with the stones about 3.4k in all)

/** The edging stones and pebbles along the two land tracks. Same every time. */
export function steppeStones() {
  return [...edgePoints(9, 0.3, 61, 0.4).map((p) => ({ kind: /** @type {const} */ ('stone'), ...p })), ...edgePoints(5, 0.15, 67, 0.45).map((p) => ({ kind: /** @type {const} */ ('pebble'), ...p }))];
}

/** The long grass: small drifts of tufts in the grass beside the tracks and round the camp, never on a track. */
export function steppeTufts() {
  const rnd = mulberry32(91), out = /** @type {{ kind: 'tuft', x: number, z: number }[]} */ ([]);
  for (const c of nearSpots(STEPPE_DRESS.drifts, 89, 1.2, 9)) for (let i = 0; i < STEPPE_DRESS.perDrift; i++) {
    const a = rnd() * 6.283, r = rnd() * 1.2, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    if (trackGap(x, z) > 0.5 && clear(x, z, 0.2)) out.push({ kind: 'tuft', x, z });
  }
  return out;
}

/** The wildflowers, in small drifts of three or four beside the tracks so she walks past them. */
export function steppeFlowers() {
  const rnd = mulberry32(71), out = /** @type {{ x: number, z: number, scale: number }[]} */ ([]);
  for (const c of nearSpots(STEPPE_DRESS.flowerDrifts, 73, 0.8, 6)) {
    const n = 3 + Math.floor(rnd() * 2);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = 0.25 + rnd() * 0.6, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (trackGap(x, z) > 0.4 && clear(x, z, 0.2)) out.push({ x, z, scale: 1.3 + rnd() * 0.4 }); }
  }
  return out;
}
const FLOWER_COLOURS = [0xf4f0e2, 0xf2dc78, 0xe8e0c8, 0xd8c8e8];

/** Adds the painted grass's tier, the tufts, the stones and the flowers to the place's life: the life comes back with its update and dispose wrapped. @template {{ dispose: () => void, update: (dt: number, t: number, cat?: { x: number, z: number }, camera?: import('three').Camera) => void }} T */
export function withSteppeMeadow(/** @type {T} */ life, /** @type {{ scene?: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintSteppe>} */ painted) {
  const scene = ctx.scene;
  if (!scene) { painted?.dispose(); return life; }
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  painted?.setTier(tier);
  const dress = makeGroundDressing({ placements: [...steppeStones(), ...steppeTufts()], colours: [0x9a968c, 0xa8a398, 0x8c8880, 0xb0aa9c], tuftColours: [0x9a9a4e, 0xa8a258, 0x8a9248, 0xb4aa62], seed: 61, tier, reducedMotion: !!ctx.reducedMotion });
  const flowers = makeFlowers({ placements: steppeFlowers(), head: 'open', colours: FLOWER_COLOURS, leaf: 0x7a8f48, seed: 37, tier, reducedMotion: !!ctx.reducedMotion });
  const parts = [dress.object, flowers.object];
  for (const o of parts) scene.add(o);
  const done = life.dispose, step = life.update;
  life.update = (dt, t, cat, camera) => { step.call(life, dt, t, cat, camera); flowers.update(t, cat); };
  life.dispose = () => {
    for (const o of parts) scene.remove(o);
    dress.dispose(); flowers.dispose(); painted?.dispose();
    done.call(life);
  };
  return life;
}
