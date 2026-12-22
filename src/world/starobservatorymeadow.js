// =============================================================================
// THE STAR OBSERVATORY: THE NIGHT MEADOW (beauty pass). The hill's own ground mesh keeps its place; its material is swapped for the nature kit's painted meadow (naturegroundmat.js),
// a dark blue-green grass, never black (every colour at 35% lightness or more), with soft paler drifts and a worn verge beside the paths. The life then adds (naturegrounddress.js) small
// pale stones edging both sides of the gate path and the lamp spiral, a few grass tufts, low open wildflowers in pale lilac, blue and white with a faint glow over each head, and dew: tiny
// still sparkles in the grass near the paths. Nothing moves or flickers (the same picture under reduced motion); seeded, no clock. LITE: the colours only.
// =============================================================================

import * as THREE from 'three';
import { makePaintedGround, makeGroundDressing, tierName } from './natureground.js'; // the kit's one door, as every other world: importing its parts directly split the shared chunk and left natureground-*.js a 40-byte stub
import { makeFlowers } from './natureplantflora.js';
import { mulberry32 } from '../rng.js';
import * as P from './starobservatoryplan.js';
import { softDot, points } from './starobservatorynight.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const POND_GAP = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(P.POND.x - P.POND.w / 2 - x, 0, x - P.POND.x - P.POND.w / 2), Math.max(P.POND.z - P.POND.h / 2 - z, 0, z - P.POND.z - P.POND.h / 2));
const SOLID = P.starobservatoryColliders();
const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => !SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r) && POND_GAP(x, z) > 1 + r && Math.abs(x) < 34 && Math.abs(z) < 34;

/** The recipe: the whole 300 m floor (the hill and the land past the hedge), dark blue-green meadow. */
export const MEADOW_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -150, maxX: 150, minZ: -150, maxZ: 150 }),
  size: 768,
  seed: 23,
  colours: Object.freeze([0x40807a, 0x3f7c76, 0x4a8a80, 0x44807e]), // dark blue-green, each at 35% lightness or more (the spec: a bright night, nothing black)
  patches: 1,
  defaults: false,
  paths: P.PATHS,
  zones: /** @type {Zone[]} */ ([
    { near: () => -1, from: 0, within: 1, colour: 0x40807a, amount: 0, mode: 0.5, wobble: 0.5 }, // the whole hill: soft grass clumps
    { near: 'noise', scale: 14, within: 0.6, colour: 0x5a9a8e, amount: 0.32, modeAmount: 0, wobble: 3 }, // pale drifts where the starlight lies on the grass
    { near: 'noise', scale: 9, within: 0.66, colour: 0x48788e, amount: 0.26, modeAmount: 0, wobble: 2 }, // bluer hollows
    { near: (x, z) => POND_GAP(x, z), from: -0.3, within: 2.4, colour: 0x3c7470, amount: 0.5, wobble: 1 }, // damp, darker grass at the pond's rim
    { near: 'path', from: 0.05, within: 1.2, colour: 0x6a8e88, amount: 0.35, modeAmount: 0.2, wobble: 0.6 }, // the worn verge beside the paths
  ]),
  key: 'starobservatory',
});

/** Paints the hill (the scene's ground mesh that is not a trail): the kit's handle, or null when there is no ground. */
export function paintMeadow(/** @type {import('three').Scene} */ scene) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  return lawn ? makePaintedGround({ ...MEADOW_RECIPE, onto: lawn, grain: 0.45 }) : null;
}

/** Points along both edges of each path group at `step` metres, `off` metres out from the edge, kept clear of the other paths, the solid things and the pond. */
function edgePoints(/** @type {number} */ step, /** @type {number} */ off, /** @type {number} */ seed) {
  const rnd = mulberry32(seed), out = /** @type {{ x: number, z: number }[]} */ ([]);
  for (const g of P.PATHS.slice(0, 2)) for (const [ax, az, bx, bz] of g.segs) {
    const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len, n = Math.max(1, Math.round(len / step));
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
      const t = (i + 0.5 * rnd()) / n, d = g.w / 2 + off + rnd() * 0.15;
      const x = ax + (bx - ax) * t + nx * d * side, z = az + (bz - az) * t + nz * d * side;
      if (P.pathGap(x, z) > off * 0.6 && clear(x, z, 0.3)) out.push({ x, z });
    }
  }
  return out;
}

/** The edging stones (two a metre and a bit, both sides) and pebbles between them. Same every time. */
export function meadowStones() {
  return [...edgePoints(2.3, 0.28, 61).map((p) => ({ kind: /** @type {const} */ ('stone'), ...p })), ...edgePoints(1.7, 0.18, 67).map((p) => ({ kind: /** @type {const} */ ('pebble'), ...p }))];
}

/** Scattered places in the open meadow, `gap` metres or more past every path's edge. */
function meadowSpots(/** @type {number} */ n, /** @type {number} */ seed, /** @type {number} */ gap, /** @type {number} */ far) {
  const rnd = mulberry32(seed), out = /** @type {{ x: number, z: number }[]} */ ([]);
  for (let k = 0; k < n * 8 && out.length < n; k++) {
    const x = (rnd() * 2 - 1) * 33, z = (rnd() * 2 - 1) * 33, g = P.pathGap(x, z);
    if (g > gap && g < far && clear(x, z, 0.5)) out.push({ x, z });
  }
  return out;
}

/** The wildflowers in small drifts of three to five near the paths, so she walks past them. */
export function meadowFlowers() {
  const rnd = mulberry32(71), out = /** @type {{ x: number, z: number, scale: number }[]} */ ([]);
  for (const c of meadowSpots(34, 73, 0.9, 7)) {
    const n = 4 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = 0.25 + rnd() * 0.6, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (P.pathGap(x, z) > 0.4 && clear(x, z, 0.2)) out.push({ x, z, scale: 1.5 + rnd() * 0.5 }); }
  }
  return out;
}
const FLOWER_COLOURS = [0xc8c0ff, 0xb4d4ff, 0xf2eeff, 0xd8bcf2];
export const MEADOW_COUNTS = Object.freeze({ tufts: 36, perDrift: 4, dew: 900 }); // the long grass grows in 36 drifts of up to 4 tufts (a tuft is ~100 triangles)

/** The long grass: drifts of tufts round seeded middles in the open meadow, never on a path. */
export function tuftDrifts() {
  const rnd = mulberry32(91), out = /** @type {{ kind: 'tuft', x: number, z: number }[]} */ ([]);
  for (const c of meadowSpots(MEADOW_COUNTS.tufts, 89, 0.6, 12)) for (let i = 0; i < MEADOW_COUNTS.perDrift; i++) {
    const a = rnd() * 6.283, r = rnd() * 1.1, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
    if (P.pathGap(x, z) > 0.35 && clear(x, z, 0.2)) out.push({ kind: 'tuft', x, z });
  }
  return out;
}

/** The dew and the flowers' glow as two sets of still soft points (one draw each). */
function sparkles(/** @type {{ x: number, z: number, scale: number }[]} */ flowers, /** @type {number} */ nDew, /** @type {THREE.Texture} */ dot) {
  const rnd = mulberry32(79), pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  for (const s of meadowSpots(nDew, 83, 0.15, 7)) { const k = 0.35 + rnd() * 0.45; pos.push(s.x, 0.06 + rnd() * 0.08, s.z); col.push(0.8 * k, 0.9 * k, k); }
  const dew = points(pos, col, dot, 0.13, true, 'starobservatory:dew');
  const hp = /** @type {number[]} */ ([]), hc = /** @type {number[]} */ ([]), c = new THREE.Color();
  flowers.forEach((f, i) => { c.setHex(FLOWER_COLOURS[i % FLOWER_COLOURS.length]); hp.push(f.x, 0.3 * f.scale, f.z); hc.push(c.r * 0.32, c.g * 0.32, c.b * 0.32); });
  const halo = points(hp, hc, dot, 0.75, true, 'starobservatory:flower-glow');
  for (const p of [dew, halo]) { p.renderOrder = 0; p.userData.sky = false; /** @type {THREE.PointsMaterial} */ (p.material).fog = true; }
  return [dew, halo];
}

/** Adds the painted meadow's tier, the stones, the tufts, the flowers, the glow and the dew to the place's life: the life comes back with its dispose wrapped. @template {{ dispose: () => void, update: (dt: number, t: number, cat?: { x: number, z: number }) => void }} T */
export function withMeadow(/** @type {T} */ life, /** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx, /** @type {ReturnType<typeof paintMeadow>} */ painted) {
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier), lite = tierName(tier) === 'lite';
  painted?.setTier(tier);
  const tufts = tuftDrifts();
  const dress = makeGroundDressing({ placements: [...meadowStones(), ...tufts], colours: [0x9a92b4, 0x8f86a8, 0xa49cbc, 0x8a84a4, 0xb0a8c6], tuftColours: [0x4f8a80, 0x5a9488, 0x4a847e, 0x6a9c8c], seed: 61, tier, reducedMotion: !!ctx.reducedMotion });
  const placed = meadowFlowers(), flowers = makeFlowers({ placements: placed, head: 'open', colours: FLOWER_COLOURS, leaf: 0x4a8a78, seed: 37, tier, reducedMotion: !!ctx.reducedMotion });
  const dot = softDot(32, 0.15), glow = lite ? [] : sparkles(placed, MEADOW_COUNTS.dew, dot);
  const parts = [dress.object, flowers.object, ...glow];
  for (const o of parts) ctx.scene.add(o);
  const done = life.dispose, step = life.update;
  life.update = (dt, t, cat) => { step.call(life, dt, t, cat); flowers.update(t, cat); };
  life.dispose = () => {
    for (const o of parts) ctx.scene.remove(o);
    dress.dispose(); flowers.dispose(); painted?.dispose(); dot.dispose();
    for (const p of glow) { p.geometry.dispose(); /** @type {THREE.Material} */ (p.material).dispose(); }
    done.call(life);
  };
  return life;
}
