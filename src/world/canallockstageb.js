// Canal Lock, stage b: the drawn pieces of the place (slice 1): the terrace and the lock (canallockbuild.js), and everything that stands about it (canallockscenery.js). Fills ST.b when it loads (canallockstages.js);
// canallock.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number.
import { ST } from './canallockstages.js';
import * as K from './hollowkit.js';
import { canalLockMaterials, addKit } from './canallockkit.js';
import { drawStructures } from './canallockbuild.js';
import { drawScenery } from './canallockscenery.js'; import { drawWear } from './canallockwear.js'; import { drawLandmark } from './canallocklandmark.js'; // the weathering: stone, brick, slate and bark (one more draw call)
import { createCanalLockLife } from './canallocklife.js'; import { drawFirstView } from './canallockfirst.js'; // the first view's meadow (its own mesh: one new draw call)
import { bakeLight, drawShade } from './canallocklight.js';
import { drawCorners, drawCornerFerns, holdCornerFernsStill, tickCornerFerns } from './canallockcorners.js'; import { drawTrees, tickTrees, holdTreesStill } from './canallockplants.js'; // the nature kit's willows and alders (beauty pass: big plants)

/** The life, with the kit's trees moving on its clock (the trees stand in the scene from draw; under reduced motion they are rebuilt once as the kit's still frame). */
function createLifeAndTrees(/** @type {Parameters<typeof createCanalLockLife>[0]} */ ctx) {
  const life = createCanalLockLife(ctx);
  if (ctx.reducedMotion) { holdTreesStill(ctx.scene); holdCornerFernsStill(ctx.scene); }
  return { ...life, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); tickTrees(t, cat); tickCornerFerns(t, cat); } };
}

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier) {
    const M = canalLockMaterials();
    const kit = K.createKit('canallock'), done = drawTrees(scene, tier);
    drawStructures(kit, M);
    drawScenery(kit, M, done); drawWear(kit, M, tier); drawLandmark(kit, M, tier); drawFirstView(kit, M, tier); drawCorners(kit, M, tier);
    addKit(scene, kit);
    drawCornerFerns(scene, tier); bakeLight(scene); drawShade(scene, tier); // the light: warm and cool colours baked in, and the soft pools of shade (canallocklight.js)
  },
  colliders: () => [],
  life: createLifeAndTrees,
});
