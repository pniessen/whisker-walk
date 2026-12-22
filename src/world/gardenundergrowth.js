// =============================================================================
// GARDEN UNDERGROWTH: the walled garden's grass and wild flowers. Lazy stage only (made by createGardenLife in garden.js); nothing here runs at start-up.
// Grass tufts (olive green, with buttercups, white and soft pink) thicken in three drifts: the wall foot on the west, the north-west bank under the apple tree, and the south-east corner. Under the
// north-west apple tree a nodding stand of bluebells. Built from the shared plants kit (natureplantmeadow.js, natureplantflora.js): the kit's tuft and bell, never a plant of our own.
// Two instanced meshes (two draw calls): no collider, no light, no shadow. Seeded placement only; the walk's own clock moves it (the kit's wind); reduced motion holds the kit's still frame.
// LOW draws about half the tufts and three of the five bluebells; LITE none.
// The constants mirror garden.js (this module must not import it: that would be a cycle).
// =============================================================================
import { Group } from 'three';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';

export const UNDERGROWTH_SPEC = Object.freeze({ tufts: 36, bells: 5, trianglesEach: 38, draws: 2, triCap: 2500, seed: 0x7e21 });
const BUTTERCUP = 0xf2c230, CREAM = 0xf4f0e0, PINK = 0xe8a0b8, BLUEBELL = [0x6a6fd6, 0x8a7fe0];
const GRASS = 0x5f9446; // an olive green, a shade deeper than the lawn under it
const AREA = Object.freeze({ minX: -9, maxX: 9, minZ: -9, maxZ: 9 });
const PATH_CLEAR = 1.9; // the paths are 0.7 m half-width: 1.2 m more
const FOUNTAIN_CLEAR = 3.8;
const APPLE = Object.freeze({ x: -7, z: -6.6 });
// the drifts: ellipses where the tufts may stand
const DRIFTS = Object.freeze([{ cx: -7.9, cz: 2.0, rx: 1.3, rz: 3.2 }, { cx: -5.5, cz: -7.5, rx: 2.6, rz: 1.5 }, { cx: 6.5, cz: 7.5, rx: 1.8, rz: 1.3 }]);
// the round things the tufts keep off (centre, radius): trees, arches, giant flowers, bench, bushes, toadstool ring, the flap and the spawn
const CIRCLES = Object.freeze([
  { x: -7, z: -6.6, r: 1.6 }, { x: 7.6, z: 6.4, r: 1.6 }, { x: 7.5, z: -3.2, r: 1.6 },
  { x: 0, z: -5.5, r: 1.6 }, { x: 5.5, z: 0, r: 1.6 },
  { x: -8.3, z: -2.6, r: 0.9 }, { x: -8.3, z: 0.2, r: 0.9 }, { x: 8.3, z: 2.2, r: 0.9 }, { x: 2.6, z: -8.3, r: 0.9 },
  { x: 5.6, z: 5.4, r: 1.4 }, { x: 8.2, z: -0.8, r: 1.0 }, { x: -8.4, z: -5.6, r: 1.0 },
  { x: 6.6, z: -6.6, r: 2.5 }, { x: -9, z: 5.5, r: 1.2 }, { x: -7, z: 5.5, r: 1.1 },
]);
const BEDS = Object.freeze([{ x: -4.2, z: -2.8 }, { x: -4.2, z: 3.0 }, { x: 4.2, z: -2.8 }, { x: 4.2, z: 3.0 }]);

/** Is (x, z) inside one of the drifts? Pure. @param {number} x @param {number} z */
const inDrifts = (x, z) => DRIFTS.some((d) => ((x - d.cx) / d.rx) ** 2 + ((z - d.cz) / d.rz) ** 2 <= 1);

/** May a tuft stand at (x, z)? Inside a drift, clear of the paths, the fountain, the beds and every round thing above. Pure.
 * @param {number} x @param {number} z */
export function okAt(x, z) {
  if (!inDrifts(x, z)) return false;
  if (Math.abs(x) < PATH_CLEAR || Math.abs(z) < PATH_CLEAR) return false;
  if (Math.hypot(x, z) < FOUNTAIN_CLEAR) return false;
  for (const b of BEDS) if (Math.abs(x - b.x) < 1.7 && Math.abs(z - b.z) < 1.15) return false;
  return !CIRCLES.some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
}

/** The tuft options both the placements and the mesh read.
 * @param {'high' | 'low'} tier */
const options = (tier) => ({
  area: AREA, ok: okAt, count: UNDERGROWTH_SPEC.tufts, flowers: 0.35, colours: [BUTTERCUP, CREAM, PINK], grass: GRASS, height: 1, edge: 1.0,
  back: /** @type {[number, number]} */ ([0, -1]), y: () => 0, seed: UNDERGROWTH_SPEC.seed, tier,
});

/** Where the tufts stand (the kit's own seeded scatter, with this garden's drifts). Pure. */
export function undergrowthPlacements() { return meadowPlacements(options('high')); }

/** The bluebells: a nodding ring round the apple tree's foot, seeded spacing, `n` of them (5 on HIGH, 3 on LOW). Pure.
 * @param {number} n */
export function bluebellPlacements(n = UNDERGROWTH_SPEC.bells) {
  return Array.from({ length: n }, (_, i) => {
    const a = 0.6 + i * 1.1, r = 1.2 + (i % 2) * 0.2;
    return { x: APPLE.x + Math.cos(a) * r, z: APPLE.z + Math.sin(a) * r, scale: 0.9 + (i % 3) * 0.1, colour: BLUEBELL[i % 2] };
  });
}

/** Draws the garden's undergrowth (or nothing); returns { object, count, triangles, drawCalls, update, dispose }. `share`: 1 all (HIGH), 0.5 the LOW half, 0 none (LITE).
 * @param {number} share @param {{ reducedMotion?: boolean }} ctx */
export function makeGardenUndergrowth(share = 1, ctx = {}) {
  if (share <= 0) return { object: new Group(), count: 0, triangles: 0, drawCalls: 0, update() {}, dispose() {} };
  const tier = share >= 1 ? 'high' : 'low', reducedMotion = !!ctx.reducedMotion;
  const tufts = makeMeadow({ ...options(tier), tier, reducedMotion });
  const bells = makeFlowers({ head: 'bell', placements: bluebellPlacements(tier === 'high' ? UNDERGROWTH_SPEC.bells : 3), colours: BLUEBELL, seed: UNDERGROWTH_SPEC.seed + 1, tier, reducedMotion });
  const object = new Group();
  object.name = 'garden:undergrowth';
  object.add(tufts.object, bells.object);
  object.traverse((o) => {
    const m = /** @type {import('three').Mesh} */ (o);
    if (m.isMesh) { m.castShadow = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); }
  });
  return {
    object,
    count: tufts.stats.count + bells.stats.count,
    triangles: tufts.stats.count * tufts.stats.trianglesEach + bells.stats.count * bells.stats.trianglesEach,
    drawCalls: tufts.stats.draws + bells.stats.draws,
    /** @param {number} t */
    update(t) { tufts.update(t); bells.update(t); },
    dispose() { tufts.dispose(); bells.dispose(); },
  };
}
