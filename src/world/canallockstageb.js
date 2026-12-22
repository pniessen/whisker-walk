// Canal Lock, stage b: the drawn pieces of the place (slice 1): the terrace and the lock (canallockbuild.js), and everything that stands about it (canallockscenery.js). Fills ST.b when it loads (canallockstages.js);
// canallock.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number.
import { ST } from './canallockstages.js';
import * as K from './hollowkit.js';
import { canalLockMaterials, addKit } from './canallockkit.js';
import { drawStructures } from './canallockbuild.js';
import { drawScenery } from './canallockscenery.js';
import { createCanalLockLife } from './canallocklife.js';
import { withWaterlineWeed } from './canallockweed.js';

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene) {
    const M = canalLockMaterials();
    const kit = K.createKit('canallock');
    drawStructures(kit, M);
    drawScenery(kit, M);
    addKit(scene, kit);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createCanalLockLife>[0]} */ ctx) => withWaterlineWeed(createCanalLockLife(ctx), ctx),
});
