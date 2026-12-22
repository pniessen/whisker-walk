import { segDist } from '../segdist.js';
import { hash01 } from './hashmath.js';

// The Woods, beauty pass "undergrowth". The banks beside the arrival path were bare lawn with a lone fern here and there. Now three tight drifts of the nature kit's meadow (docs/nature-kit/plants.md:
// grass tufts with a few flowering stalks, at the kit's own size) fill the banks beside the short path from the garden fence, with white wood anemone and buttercup among them: what really roots at the
// edge of an oak wood, in the light at the foot of the trees. Nothing grows on the path, on a trunk or rock, on a spot a child hunts for, or in water. Two instanced draws (the meadow, the flowers),
// no light, no collider; seeded only (the kit's own seeds and hash01 of the place), no random number; the walk's clock moves them, reduced motion holds the kit's still frame; LOW draws about half,
// LITE draws none of the flowers and one tuft in seven. Lazy: the kit is fetched when the Woods is built, never at start-up.

/** The drifts: centre and half-length and half-width of two soft ovals on the two banks of the short path just inside the garden fence (south, north), where the cat arrives. */
export const DRIFTS = Object.freeze([
  Object.freeze({ x: 39, z: 14.6, rx: 4.8, rz: 2.4 }),
  Object.freeze({ x: 37.5, z: 4.4, rx: 4.8, rz: 2.4 }),
]);
export const MEADOW = Object.freeze({ count: 42, flowers: 10, seed: 41, flowerSeed: 43, edge: 1.1 });
/** Metres kept clear of a path's centreline (its half-width is 1.5), of a trunk or rock beyond its collider, and of a place a child looks for. */
export const CLEAR = Object.freeze({ path: 2.3, collider: 0.9, spot: 3 });
export const COLOURS = Object.freeze({ grass: 0x5d8f3c, meadow: [0xf4f1e6, 0xf2d23c, 0xd0679a], flowers: [0xf4f1e6, 0xf2d23c] });

/** @typedef {{ x: number, z: number, r: number }} Disc */
/** @typedef {{ paths: ReadonlyArray<ReadonlyArray<number>>, colliders: ReadonlyArray<Disc>, keep: ReadonlyArray<ReadonlyArray<number>> }} Ground */

/** Whether a plant may stand at (x, z): inside a drift, off the paths, clear of every collider and every find. */
export function undergrowthFits(/** @type {number} */ x, /** @type {number} */ z, /** @type {Ground} */ g) {
  if (!DRIFTS.some((d) => ((x - d.x) / d.rx) ** 2 + ((z - d.z) / d.rz) ** 2 <= 1)) return false;
  if (g.paths.some((s) => segDist(x, z, s[0], s[1], s[2], s[3]) < CLEAR.path)) return false;
  if (g.colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CLEAR.collider)) return false;
  return !g.keep.some((k) => Math.hypot(x - k[0], z - k[1]) < CLEAR.spot);
}

/** The wildflowers' spots: three drifts' worth, seeded, deeper inside the drifts than the meadow's edge, each at least 0.9 m from the last. */
export function flowerSpots(/** @type {Ground} */ g) {
  /** @type {{ x: number, z: number, scale: number, colour: number }[]} */ const out = [];
  const per = Math.ceil(MEADOW.flowers / DRIFTS.length);
  for (const [k, d] of DRIFTS.entries()) {
    let got = 0;
    for (let i = 0; i < 300 && got < per && out.length < MEADOW.flowers; i++) {
      const a = hash01(i, k, MEADOW.flowerSeed) * Math.PI * 2, u = Math.sqrt(hash01(k, i, MEADOW.flowerSeed + 1)) * 0.8;
      const x = Math.round((d.x + Math.cos(a) * d.rx * u) * 100) / 100, z = Math.round((d.z + Math.sin(a) * d.rz * u) * 100) / 100;
      if (!undergrowthFits(x, z, g) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 0.9)) continue;
      const yellow = hash01(x, z, MEADOW.flowerSeed + 2) < 0.4;
      out.push({ x, z, scale: yellow ? 0.85 : 0.75, colour: COLOURS.flowers[yellow ? 1 : 0] });
      got++;
    }
  }
  return out;
}

/**
 * Draws the undergrowth into `scene` once the kit has loaded. Returns { dispose() }. `quality` is the walk's tier name.
 * @param {import('three').Scene} scene
 * @param {{ colliders: ReadonlyArray<Disc>, paths: ReadonlyArray<ReadonlyArray<number>>, keep: ReadonlyArray<ReadonlyArray<number>>, quality?: unknown, reducedMotion?: boolean }} o
 */
export function addUndergrowth(scene, o) {
  const g = { paths: o.paths, colliders: o.colliders, keep: o.keep }, still = !!o.reducedMotion;
  /** @type {Array<{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void }>} */ const parts = [];
  let gone = false;
  import('./natureplant.js').then(({ makeMeadow, makeFlowers, tierName }) => {
    const tier = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (o.quality));
    if (gone || tier === 'lite') return;
    const minX = Math.min(...DRIFTS.map((d) => d.x - d.rx)), maxX = Math.max(...DRIFTS.map((d) => d.x + d.rx));
    const minZ = Math.min(...DRIFTS.map((d) => d.z - d.rz)), maxZ = Math.max(...DRIFTS.map((d) => d.z + d.rz));
    parts.push(makeMeadow({
      area: { minX, maxX, minZ, maxZ }, ok: (x, z) => undergrowthFits(x, z, g), count: MEADOW.count, edge: MEADOW.edge, flowers: 0.5, grass: COLOURS.grass, colours: [...COLOURS.meadow],
      back: [0, -1], seed: MEADOW.seed, tier, reducedMotion: still,
    }));
    parts.push(makeFlowers({ head: 'open', placements: flowerSpots(g), colours: [...COLOURS.flowers], seed: MEADOW.flowerSeed, tier, reducedMotion: still }));
    const clock = (/** @type {number} */ t) => { for (const p of parts) p.update(t); };
    for (const p of parts) {
      p.object.name = 'woods:undergrowth';
      scene.add(p.object);
    }
    if (!still) p0(parts[0].object, () => clock(performance.now() / 1000));
    clock(0);
  });
  return { dispose() { gone = true; for (const p of parts.splice(0)) { scene.remove(p.object); p.dispose(); } } };
}

/** Hooks the clock on the first drawn mesh under `object` (it runs when the walk draws it, as the fireflies do). */
function p0(/** @type {import('three').Object3D} */ object, /** @type {() => void} */ tick) {
  object.traverse((c) => { if (/** @type {{ isMesh?: boolean }} */ (c).isMesh) c.onBeforeRender = tick; });
}
