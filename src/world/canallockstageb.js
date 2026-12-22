// Canal Lock, stage b: the drawn pieces of the place (slice 1): the terrace and the lock (canallockbuild.js), and everything that stands about it (canallockscenery.js). Fills ST.b when it loads (canallockstages.js);
// canallock.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number.
import { ST } from './canallockstages.js';
import * as K from './hollowkit.js';
import { canalLockMaterials, addKit } from './canallockkit.js';
import { drawStructures } from './canallockbuild.js';
import { drawScenery } from './canallockscenery.js'; import { drawWear } from './canallockwear.js'; import { drawLandmark } from './canallocklandmark.js'; // the weathering: stone, brick, slate and bark (one more draw call)
import { createCanalLockLife } from './canallocklife.js';
import { addGroundTexture } from './canallockdirt.js';
import { paintCanalLockGround } from './canallockgroundkit.js';
import { dirtLevel } from './canallockdirtplan.js';

/** @type {WeakMap<import('three').Scene, ReturnType<typeof paintCanalLockGround>>} */ const painted = new WeakMap(); // each build's painted floor, tiered and torn down by that scene's life
const withPainted = (/** @type {ReturnType<typeof createCanalLockLife>} */ life, /** @type {{ scene: import('three').Scene, tier?: unknown }} */ ctx) => {
  const mine = painted.get(ctx.scene) ?? [];
  for (const p of mine) p.setTier(/** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier));
  const done = life.dispose;
  life.dispose = () => { for (const p of mine) p.dispose(); done.call(life); };
  return life;
};

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier) {
    const M = canalLockMaterials();
    const kit = K.createKit('canallock');
    drawStructures(kit, M);
    drawScenery(kit, M); drawWear(kit, M, tier); drawLandmark(kit, M, tier);
    addKit(scene, kit);
    painted.set(scene, paintCanalLockGround(scene, dirtLevel(/** @type {import('./canallockdirtplan.js').Tier} */ (tier)))); // the whole floor's medium grass grain (canallockgroundkit.js, no new draw)
    addGroundTexture(scene, /** @type {string | import('./canallockdirtplan.js').Tier} */ (tier)); // the worn, tufted, stony ground (canallockdirt.js): LOW half, LITE none
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createCanalLockLife>[0]} */ ctx) => withPainted(createCanalLockLife(ctx), ctx),
});
