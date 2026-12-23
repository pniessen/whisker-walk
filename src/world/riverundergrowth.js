// THE RIVER BEAUTY PASS: UNDERGROWTH. The long path comes in from the Woods across a bare lawn; a real wet meadow has grass and flowers banked up along its verges and round the feet of its trees. So: three
// tight drifts of the shared nature kit's meadow (makeMeadow: grass tufts with buttercup, ox-eye and meadowsweet heads through them, the plants that really grow together on a damp river meadow) on the banks
// beside the arrival path: one at the foot of the alder north of it, one at the foot of the alder south of it, one further on along the path's edge. Two draw calls (the two meadow calls), under 2,500
// triangles on HIGH. Tufts keep the kit's height (never enlarged) and are a deeper green than the lawn, as grass in a damp verge is.
// Seeded only (the kit's own seeded streams), nothing on a path, a collider, a find or a water; no collider or light of its own; the kit does the wind and the reduced-motion still frame; LOW draws the
// kit's half (nothing is thinned twice here), LITE nothing. river.js hands over the world's facts (this file must not import it: that would join its import cycle).
import * as THREE from 'three';
import { segDist } from '../segdist.js';
import { waterGap } from './builder.js';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { tierName } from './natureplantbase.js';

/** @typedef {{ paths: readonly (readonly number[])[], keep: readonly (readonly number[])[], waters: readonly Parameters<typeof waterGap>[0][], colliders: readonly { x: number, z: number, r: number }[] }} World */
/** @typedef {{ x: number, z: number, rx: number, rz: number, turn: number }} Drift */

export const UNDERGROWTH = Object.freeze({ name: 'riverUndergrowth', pathHalf: 2.3, seed: 29 });

// The drifts, as rotated ellipses on the banks. The first two share one meadow call (the arrival's two banks), the third has its own (the path's edge further on, on the path's own slant).
/** @type {readonly Drift[]} */
export const DRIFTS = Object.freeze([
  { x: 37.4, z: 35.9, rx: 3.4, rz: 1.2, turn: 0 },
  { x: 36.4, z: 43.3, rx: 3.4, rz: 1.2, turn: 0 },
  { x: 20.2, z: 33.2, rx: 3.4, rz: 1.2, turn: 0.39 },
]);
/** The meadow calls: which drifts, the box round them, and how many tufts. */
export const MEADOWS = Object.freeze([
  Object.freeze({ drifts: [0, 1], area: Object.freeze({ minX: 32.5, maxX: 41, minZ: 34, maxZ: 45 }), count: 36, seed: UNDERGROWTH.seed }),
  Object.freeze({ drifts: [2], area: Object.freeze({ minX: 16, maxX: 24.5, minZ: 29.5, maxZ: 36.5 }), count: 24, seed: UNDERGROWTH.seed + 1 }),
]);
const GRASS = 0x5a8a42; // the damp verge's grass: a shade deeper than the lawn (0x679553), not the kit's lawn green
const FLOWERS = Object.freeze([0xf2d23c, 0xf4f1e6, 0xf2d23c, 0xe9d8f0]); // buttercup, ox-eye, buttercup, a pale meadowsweet cream-pink
const SEEDS = Object.freeze([0xcfc78a, 0xb7bf80, 0xc4b985]);

/** Is (x, z) inside one of the given drifts (0 = at the centre, 1 = at the rim)? @param {number} x @param {number} z @param {readonly number[]} [which] */
export function driftDepth(x, z, which = [0, 1, 2]) {
  let best = 9;
  for (const i of which) {
    const d = DRIFTS[i], c = Math.cos(d.turn), s = Math.sin(d.turn), u = (x - d.x) * c + (z - d.z) * s, v = -(x - d.x) * s + (z - d.z) * c;
    best = Math.min(best, Math.hypot(u / d.rx, v / d.rz));
  }
  return best;
}

/** The ground a plant may take: in the drifts, off every path, find and collider, out of every water. @param {World} w @param {readonly number[]} which */
export function okFor(w, which) {
  return (/** @type {number} */ x, /** @type {number} */ z) => driftDepth(x, z, which) <= 1
    && w.paths.every((p) => segDist(x, z, p[0], p[1], p[2], p[3]) >= UNDERGROWTH.pathHalf)
    && w.keep.every((k) => Math.hypot(x - k[0], z - k[1]) >= 2)
    && w.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + 0.55)
    && w.waters.every((q) => waterGap(q, x, z) > 0.8);
}

/** The options both the tests and the build use for one meadow call. @param {World} w @param {(typeof MEADOWS)[number]} m */
function meadowOptions(w, m) {
  return { area: m.area, ok: okFor(w, m.drifts), count: m.count, edge: 0.9, flowers: 0.7, colours: [...FLOWERS], seedColours: [...SEEDS], height: 0.85, seed: m.seed };
}

/** Every tuft's spot over all the drifts (the kit's seeded scatter). @param {World} w */
export function tuftSpots(w) {
  return MEADOWS.flatMap((m) => meadowPlacements(meadowOptions(w, m)));
}

/**
 * Builds the undergrowth: { object, update(t, cat), dispose() }. `ctx.tier` is the walk's tier (LITE draws nothing, LOW the kit's half), `ctx.reducedMotion` holds the still frame.
 * @param {World} w @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} ctx
 */
export function createUndergrowth(w, ctx) {
  const group = new THREE.Group();
  group.name = UNDERGROWTH.name;
  const parts = tierName(ctx.tier) === 'lite' ? [] : MEADOWS.map((m) => makeMeadow({ ...meadowOptions(w, m), grass: GRASS, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion }));
  for (const p of parts) group.add(p.object);
  return {
    object: group,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { for (const p of parts) p.dispose(); group.removeFromParent(); },
  };
}

/**
 * Adds the undergrowth to a walk's life: it joins the scene, runs from the life's own update (which is given the walk's clock and the cat) and goes with its dispose. The life comes back.
 * @template {{ update?: (dt: number, t: number, cat: { x: number, z: number } | undefined, ...rest: never[]) => void, dispose?: () => void }} T
 * @param {T} life @param {THREE.Scene} scene @param {World} w @param {{ tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} ctx
 */
export function withUndergrowth(life, scene, w, ctx) {
  const under = createUndergrowth(w, ctx);
  scene.add(under.object);
  const update = life.update, dispose = life.dispose;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, ...rest) => { update?.call(life, dt, t, cat, ...rest); under.update(t, cat); };
  life.dispose = () => { under.dispose(); dispose?.call(life); };
  return life;
}
