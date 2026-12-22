// Canal Lock, stage b: the drawn pieces of the place (slice 1): the terrace and the lock (canallockbuild.js), and everything that stands about it (canallockscenery.js). Fills ST.b when it loads (canallockstages.js);
// canallock.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number.
import { ST } from './canallockstages.js';
import * as K from './hollowkit.js';
import { canalLockMaterials, addKit } from './canallockkit.js';
import { drawStructures } from './canallockbuild.js';
import { drawScenery } from './canallockscenery.js'; import { drawWear } from './canallockwear.js'; // the weathering: stone, brick, slate and bark (one more draw call)
import { createCanalLockLife } from './canallocklife.js';
import { createCanalLockTrees } from './canallockplants.js'; // the nature kit's willows and alders (beauty pass: big plants)

/** The life, with the kit's trees in its group (they go and come with it, and move with its clock). */
function createLifeAndTrees(/** @type {Parameters<typeof createCanalLockLife>[0]} */ ctx) {
  const life = createCanalLockLife(ctx);
  const trees = createCanalLockTrees({ tier: ctx.tier, reducedMotion: !!ctx.reducedMotion });
  for (const p of trees.parts) life.group.add(p.object);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); trees.update(t, cat); },
    dispose() { for (const p of trees.parts) life.group.remove(p.object); trees.dispose(); life.dispose(); },
  };
}

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier) {
    const M = canalLockMaterials();
    const kit = K.createKit('canallock');
    drawStructures(kit, M);
    drawScenery(kit, M); drawWear(kit, M, tier);
    addKit(scene, kit);
  },
  colliders: () => [],
  life: createLifeAndTrees,
});
