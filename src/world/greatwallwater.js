// THE GREAT WALL: WATER AND WEATHER (a beauty pass), the living part, from the shared nature kit (docs/nature-kit/water.md). Two draws, about 700 triangles:
//   * lotus on the court pond: round pads lying on the water and a few in flower, with a clump of pondweed trailing along the surface (makeWaterPlants);
//   * blossom drifting off the plum tree: pink-white petals that come off its crown, tumble down on the morning breeze, settle on the court's paving and are blown across it
//     toward the pond until they slip away (makeDrift, 0.17 m a petal: large enough to see from the path).
// True to the place: a lotus pond and a plum in blossom are what a hillside court on a northern Chinese ridge has in early spring; petals are what the plum drops.
// The pond itself (a level water in a coursed stone rim, the damp on the paving) is greatwallpond.js and is drawn with the court. Nothing here is a collider, a light or a path blocker; the
// petals lie on the court plane (a group tilted with the ridge, as the cloud shadows are), the pads on the pond's own level. Seeded, clock-driven by the walk's t; reduced motion holds
// one still frame; LOW halves it, LITE none. Part of the lazy life stage (greatwallstagelife.js).
import * as THREE from 'three';
import { makeDrift } from './naturedrift.js';
import { makeWaterPlants } from './naturewaterbed.js';
import { tierOf } from './naturewatercore.js';
import * as P from './greatwallplan.js';
import { pondLevel } from './greatwallplan.js';

/** @typedef {import('three').Scene} Scene */
/** @typedef {{ x: number, z: number } | null | undefined} CatSpot */
const SEED = 29, NAME = 'greatwall:waterwx';
const tilt = Math.atan(P.RIDGE.slope), cosT = Math.cos(tilt);

/** Pads and weed on the pond: plain numbers, all inside the water, clear of the middle (the dragonfly's) so they read as a lotus pond with open water in it. */
export function pondPlan() {
  const c = P.COURT.pond, ring = (/** @type {number} */ a, /** @type {number} */ d) => ({ x: Math.round((c.x + Math.cos(a) * d) * 100) / 100, z: Math.round((c.z + Math.sin(a) * d) * 100) / 100 });
  const pads = [[0.4, 1.2, 0.5, true], [1.5, 1.4, 0.42, false], [2.5, 1.1, 0.46, false], [3.4, 1.2, 0.55, true], [1.0, 0.8, 0.36, false], [4.5, 1.3, 0.4, false], [5.5, 1.0, 0.44, false], [0.2, 0.2, 0.38, false]].map(([a, d, r, flower]) => ({ ...ring(/** @type {number} */ (a), /** @type {number} */ (d)), r: /** @type {number} */ (r), flower: !!flower, yaw: /** @type {number} */ (a) * 1.7 }));
  const weed = [[2.1, 1.5], [5.0, 1.55]].map(([a, d]) => ({ ...ring(a, d), scale: 1 }));
  return { pads, weed };
}

/** Where the blossom comes off and which way it blows: the plum's crown (greatwallparts.js court()), the breeze across the court toward the pond. */
export function blossomPlan() {
  const t = P.COURT.plum, x0 = P.RIDGE.x0;
  return { sources: [{ x: (t.x - x0) / cosT, z: t.z, r: 1.7, height: 2.9 }, { x: (t.x + 1.0 - x0) / cosT, z: t.z + 0.5, r: 1.0, height: 2.6 }], wind: { x: -0.55, z: 0.3 }, count: 48 };
}

/** Adds the layer; returns `{ update(t, cat), dispose() }`, or null when the tier draws nothing. @param {Scene} scene @param {Parameters<typeof makeDrift>[0]['tier']} tier */
export function addWater(scene, tier, reducedMotion = false) {
  if (tierOf({ tier }) === 'lite') return null;
  const group = new THREE.Group(), pl = pondPlan(), bl = blossomPlan();
  group.name = NAME;
  const plants = makeWaterPlants({ seed: SEED, tier, reducedMotion, weed: pl.weed, pads: pl.pads, y: pondLevel(), bed: pondLevel() - 0.5, padColor: 0x7aa85c, flowerColor: 0xf6d4df, weedColor: 0x5f8f48 });
  const drift = makeDrift({ seed: SEED, tier, reducedMotion, kind: 'petal', sources: bl.sources, count: bl.count, wind: bl.wind, colors: [0xf3c4d2, 0xf8dbe3, 0xe9a3b8], size: 1.3, ground: 0.03 });
  // the petals live on the court's tilted plane: x runs along the slope from the ridge's west end, y is the height over the paving
  const slope = new THREE.Group();
  slope.rotation.z = tilt;
  slope.position.set(P.RIDGE.x0, P.shoulderY(P.RIDGE.x0), 0);
  slope.add(drift.object);
  group.add(plants.object, slope);
  for (const o of [plants.object, drift.object]) { o.castShadow = false; o.frustumCulled = false; o.userData.noMerge = true; o.userData.noCast = true; o.userData.noContactShadow = true; }
  scene.add(group);
  const parts = [plants, drift];
  let done = false;
  return {
    group,
    update(/** @type {number} */ t, /** @type {CatSpot} */ cat) { for (const p of parts) p.update(t, cat ?? undefined); },
    dispose() { if (done) return; done = true; scene.remove(group); for (const p of parts) p.dispose(); },
  };
}

