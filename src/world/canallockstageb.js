// Canal Lock, stage b: the drawn pieces of the place (slice 1): the terrace and the lock (canallockbuild.js), and everything that stands about it (canallockscenery.js). Fills ST.b when it loads (canallockstages.js);
// canallock.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number.
import { ST } from './canallockstages.js';
import * as K from './hollowkit.js';
import { canalLockMaterials, addKit } from './canallockkit.js';
import { drawStructures } from './canallockbuild.js';
import { drawScenery } from './canallockscenery.js'; import { drawWear } from './canallockwear.js'; // the weathering: stone, brick, slate and bark (one more draw call)
import { createCanalLockLife } from './canallocklife.js'; import { createUndergrowth } from './canallockundergrowth.js'; // the meadow's grass and flowers (nature kit)

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier) {
    const M = canalLockMaterials();
    const kit = K.createKit('canallock');
    drawStructures(kit, M);
    drawScenery(kit, M); drawWear(kit, M, tier);
    addKit(scene, kit);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createCanalLockLife>[0]} */ ctx) => { // the life, and the meadow's undergrowth (two nature-kit draws) in its group
    const life = createCanalLockLife(ctx), under = createUndergrowth(ctx);
    for (const o of under.objects) life.group.add(o);
    return { ...life, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); under.update(t, cat); }, dispose() { for (const o of under.objects) life.group.remove(o); under.dispose(); life.dispose(); } };
  },
});
