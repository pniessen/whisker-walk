// Sunset Savanna's stage b: the herds (slice 2a) and the wind (the wind-and-motion pass). Fills ST.b when its chunk loads (the area loader awaits it with the landing, savannastages.js), so savanna.js reads it as `ST.b?.life`.
// The animals, their routes and their drawings are all here and in savannaherd.js, savannaanimals.js and savannalife.js; the breeze that moves the crowns, grass and cloth is savannawind.js; none of it is in the landing chunk.
// The ground skin (cracked mud, trail-edge gravel, soft patches: savannaground.js) rides on the life slot, so it is in this chunk too.
import * as THREE from 'three';
import { ST } from './savannastages.js';
import { createSavannaLife } from './savannalife.js';
import { drawLight } from './savannalight.js';
import { addGround } from './savannaground.js';
import { addSway, windUniforms, createSavannaWind } from './savannawind.js';
import { drawCorners, cornerColliders } from './savannacorners.js';

import * as First from './savannafirst.js'; // the first-view pass: grass clumps along the arrival track and rebuilt logs (drawn into the landing's own buckets)
/** @type {ReturnType<typeof drawCorners> | null} */ let corners = null; // the nature corners' grass (savannacorners.js), moved by the life's update

ST.b = Object.freeze({
  first: First,
  /** The nature corners' solid-looking pieces (a log, two lumps of granite) as colliders, where they are drawn. */
  cornerColliders,
  /** Gives the crowns, tufts, reeds and cloth their sway (a vertex shader patch on meshes the landing already drew: no draw, no triangle), lays the soft ground shade (savannalight.js) and draws the nature corners (savannacorners.js). */
  draw(/** @type {THREE.Scene} */ scene, /** @type {'high' | 'low' | 'lite'} */ rung = 'high', /** @type {boolean} */ reducedMotion = false) {
    corners = drawCorners(scene, rung, reducedMotion);
    const u = windUniforms();
    for (const n of ['savanna:leaf', 'savanna:tuft', 'savanna:decorsoft', 'savanna:pole']) { const m = scene.getObjectByName(n); if (m instanceof THREE.Mesh && addSway(m, u) && n === 'savanna:pole') m.receiveShadow = false; } // (the cloth is thin and double-faced: no shadow acne on it)
    drawLight(scene);
  },
  life(/** @type {Parameters<typeof createSavannaLife>[0]} */ ctx) {
    const herds = createSavannaLife(ctx), wind = createSavannaWind(ctx);
    const life = {
      ...herds,
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ camera) { herds.update(dt, t, cat, camera); wind.update(dt, t, cat, camera); corners?.update(t, cat); },
      wind,
      dispose() { wind.dispose(); herds.dispose(); },
    };
    return addGround(life, ctx);
  },
});
