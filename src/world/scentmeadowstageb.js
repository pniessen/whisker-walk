// Scent Meadow, stage b: the drawn place. The painted ground (scentmeadowground.js), the plain things (scentmeadowprops.js: log, haycocks, gate, rug, basket, the hedge's body) and the nature
// kit's plants (scentmeadowplants.js: long grass, flower drifts, the oak, the hawthorn). Fills ST.b when it loads (scentmeadowstages.js); scentmeadow.js calls draw(scene) inside its own withLocalUuids.
// The wind of the plants rides on the life's own update and goes with it.
import * as THREE from 'three';
import { ST } from './scentmeadowstages.js';
import { paintScentmeadowGround, withScentmeadowGround } from './scentmeadowground.js';
import { propMeshes } from './scentmeadowprops.js';
import { drawPlants } from './scentmeadowplants.js';
import { withLocalUuids } from './localuuids.js';
import { createTrailsLife } from './scentmeadowtrailslife.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/scentmeadow.js';

/** @type {ReturnType<typeof drawPlants> | null} */ let plants = null;
/** @type {ReturnType<typeof paintScentmeadowGround>} */ let painted = null;

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene, /** @type {string | undefined} */ tier, reducedMotion = false) {
    painted = paintScentmeadowGround(scene);
    for (const m of propMeshes({ hedge: tier !== 'lite' })) scene.add(m);
    plants = drawPlants(scene, { quality: tier, reducedMotion });
  },
  colliders: () => [],
  lively: livelyStage(LIVELY), // the small things, finds, animals and friendly strays (lively/plans/scentmeadow.js), added to scentmeadow.js's data
  life(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: unknown, audio?: Record<string, ((...a: number[]) => void) | undefined> | null }} */ ctx) {
    const mine = plants, ground = painted, trails = withLocalUuids('scentmeadow-trails', () => createTrailsLife(ctx)); // (no uuid draws Math.random: the walk's stream stays its own)
    let T = 0;
    const life = {
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown} */ camera, /** @type {Parameters<typeof trails.update>[4]} */ session) { T += Math.min(dt, 0.1); mine?.update(T, cat); trails.update(dt, t, cat, camera, session); },
      promptAt: (/** @type {{ x: number, z: number }} */ p) => trails.promptAt(p), interact: () => trails.interact(), holdsNose: (/** @type {{ x: number, z: number }} */ p) => trails.holdsNose(p), trails,
      dispose() { trails.dispose(); mine?.dispose(); if (plants === mine) plants = null; if (painted === ground) painted = null; },
    };
    return withScentmeadowGround(life, ctx, ground);
  },
});
