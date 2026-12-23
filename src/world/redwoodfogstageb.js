// Redwood Fog, stage b: the drawn grove (trunks, creek, footbridge, logs, cabin, ferns): fills ST.b when it loads (redwoodfogstages.js); redwoodfog.js calls draw(scene)
// inside its own withLocalUuids. Plain geometry, merged by colour into a handful of meshes; the hollow logs step out of the camera's way (redwoodfogfade.js).
// The floor (needle litter painted into the ground, windfall, mushrooms, the creek's clear water) is drawn here too; its tier-dependent plants, mist and sunbeams join the life (redwoodfogfloor.js).
import { ST } from './redwoodfogstages.js';
import * as K from './hollowkit.js';
import { redwoodfogMaterials, drawTrunks, drawFarCards, drawCreek, drawFootbridge, drawLogs, drawCabin, drawFerns, drawLanding } from './redwoodfogdraw.js';
import { paintRedwoodfogFloor, drawWindfall, drawCreekWater, createRedwoodfogFloorLife } from './redwoodfogfloor.js';
import { createRedwoodfogFade } from './redwoodfogfade.js';
import { createRedwoodfogLife } from './redwoodfoglife.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/redwoodfog.js';

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {import('three').Scene} */ scene) {
    const M = redwoodfogMaterials();
    const kit = K.createKit('redwoodfog');
    paintRedwoodfogFloor(scene);
    drawTrunks(kit, M);
    drawFarCards(kit, M);
    drawCreek(kit, M);
    drawFootbridge(kit, M);
    drawLogs(kit, M);
    drawCabin(kit, M);
    drawFerns(kit, M);
    drawWindfall(kit, M);
    drawLanding(kit, M);
    const fade = createRedwoodfogFade(); // a hollow log between the camera and her steps out of the way (viewfade.js)
    for (const m of kit.meshes(fade.mark)) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); } // (what draws no shadow is not counted as a caster, mergeprops.js)
    fade.attach();
    drawCreekWater(scene);
  },
  colliders: () => [],
  life(/** @type {Parameters<typeof createRedwoodfogLife>[0]} */ ctx) {
    const life = createRedwoodfogLife(ctx), floor = createRedwoodfogFloorLife(ctx);
    return {
      ...life,
      update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); floor.update(dt, cat); },
      dispose() { life.dispose(); floor.dispose(); },
    };
  },
});
