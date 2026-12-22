// Canal Lock, stage b: the drawn pieces of the place (slice 1): the terrace and the lock (canallockbuild.js), and everything that stands about it (canallockscenery.js). Fills ST.b when it loads (canallockstages.js);
// canallock.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number. The towpath's verge (the nature kit's meadow, wildflowers and
// trees, canallockverge.js) is made with the life, which knows the quality tier and reduced motion, and moves with its clock.
import { ST } from './canallockstages.js';
import * as K from './hollowkit.js';
import { canalLockMaterials, addKit } from './canallockkit.js';
import { drawStructures } from './canallockbuild.js';
import { drawScenery } from './canallockscenery.js'; import { drawWear } from './canallockwear.js'; // the weathering: stone, brick, slate and bark (one more draw call)
import { createCanalLockLife } from './canallocklife.js';
import { createVerge } from './canallockverge.js';

/** The canal's life and the towpath's verge as one. */
function createLifeAndVerge(/** @type {Parameters<typeof createCanalLockLife>[0]} */ ctx) {
  const life = createCanalLockLife(ctx);
  const verge = createVerge({ tier: ctx.tier, reducedMotion: ctx.reducedMotion });
  life.group.add(verge.group); // one more child of the life's own group: it goes and comes with the life
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      verge.update(t, cat);
    },
    verge,
    dispose() {
      life.group.remove(verge.group);
      verge.dispose();
      life.dispose();
    },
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
  life: createLifeAndVerge,
});
