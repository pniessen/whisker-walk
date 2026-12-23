// Rock Canyon, stage b: the drawn place. The rolling floor, the stair, the terrace and the leaning walls (canyonland.js), then the facades, the water, the cistern, the hall, the echo
// pads, the lamp niche, the rocks and the oleanders (canyonprops.js), merged by colour into a handful of meshes. Fills ST.b when it loads (canyonstages.js); canyon.js calls draw(scene)
// inside its own withLocalUuids.
import { ST } from './canyonstages.js';
import * as P from './canyonplan.js';
import * as K from './hollowkit.js';
import { drawLand } from './canyonland.js';
import { drawProps } from './canyonprops.js';
import { createCanyonLife } from './canyonlife.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/canyon.js';

ST.b = Object.freeze({
  lively: livelyStage(LIVELY), // the lively plan (lively/plans/canyon.js): finds, animals, perches and small things, built in the landing's last step
  draw(/** @type {import('three').Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('canyon');
    drawLand(kit, M);
    drawProps(kit, M);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => P.canyonColliders(),
  life: createCanyonLife,
});
