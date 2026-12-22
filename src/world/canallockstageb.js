// Canal Lock, stage b: the drawn pieces of the place (slice 1): the terrace and the lock (canallockbuild.js), and everything that stands about it (canallockscenery.js). Fills ST.b when it loads (canallockstages.js);
// canallock.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number.
import { ST } from './canallockstages.js';
import * as K from './hollowkit.js';
import { canalLockMaterials, addKit } from './canallockkit.js';
import { drawStructures } from './canallockbuild.js';
import { drawScenery } from './canallockscenery.js'; import { drawWear } from './canallockwear.js'; // the weathering: stone, brick, slate and bark (one more draw call)
import { bakeLight, drawShade } from './canallocklight.js';
import { createCanalLockLife } from './canallocklife.js';

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier) {
    const M = canalLockMaterials();
    const kit = K.createKit('canallock');
    drawStructures(kit, M);
    drawScenery(kit, M); drawWear(kit, M, tier);
    addKit(scene, kit);
    bakeLight(scene); drawShade(scene, tier); // the light: warm and cool colours baked in, and the soft pools of shade (canallocklight.js)
  },
  colliders: () => [],
  life: createCanalLockLife,
});
