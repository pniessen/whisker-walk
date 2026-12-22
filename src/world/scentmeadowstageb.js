// Scent Meadow, stage b: the drawn place. The painted ground (scentmeadowground.js), the plain things (scentmeadowprops.js: log, haycocks, gate, rug, basket, the hedge's body) and the nature
// kit's plants (scentmeadowplants.js: long grass, flower drifts, the oak, the hawthorn). Fills ST.b when it loads (scentmeadowstages.js); scentmeadow.js calls draw(scene) inside its own withLocalUuids.
// The wind of the plants rides on the life's own update and goes with it.
import * as THREE from 'three';
import { ST } from './scentmeadowstages.js';
import { paintScentmeadowGround, withScentmeadowGround } from './scentmeadowground.js';
import { propMeshes } from './scentmeadowprops.js';
import { drawPlants } from './scentmeadowplants.js';

/** @type {ReturnType<typeof drawPlants> | null} */ let plants = null;
/** @type {ReturnType<typeof paintScentmeadowGround>} */ let painted = null;

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene, /** @type {string | undefined} */ tier, reducedMotion = false) {
    painted = paintScentmeadowGround(scene);
    for (const m of propMeshes({ hedge: tier !== 'lite' })) scene.add(m);
    plants = drawPlants(scene, { quality: tier, reducedMotion });
  },
  colliders: () => [],
  life(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
    const mine = plants, ground = painted;
    let T = 0;
    const life = {
      update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) { T += Math.min(dt, 0.1); mine?.update(T, cat); },
      dispose() { mine?.dispose(); if (plants === mine) plants = null; if (painted === ground) painted = null; },
    };
    return withScentmeadowGround(life, ctx, ground);
  },
});
