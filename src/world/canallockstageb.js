// Canal Lock, stage b: the drawn pieces of the place (slice 1): the terrace and the lock (canallockbuild.js), and everything that stands about it (canallockscenery.js). Fills ST.b when it loads (canallockstages.js);
// canallock.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number.
import { ST } from './canallockstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/canallock.js';
import * as K from './hollowkit.js';
import { canalLockMaterials } from './canallockkit.js';
import { drawStructures } from './canallockbuild.js';
import { drawScenery } from './canallockscenery.js'; import { drawWear } from './canallockwear.js'; import { drawLandmark } from './canallocklandmark.js'; // the weathering: stone, brick, slate and bark (one more draw call)
import { createCanalLockLife } from './canallocklife.js'; import { drawFirstView } from './canallockfirst.js'; // the first view's meadow (its own mesh: one new draw call)
import { bakeLight, drawShade } from './canallocklight.js';
import { addGroundTexture } from './canallockdirt.js';
import { paintCanalLockGround } from './canallockgroundkit.js';
import { dirtLevel } from './canallockdirtplan.js';
import { windKit, addWindKit, drawCloth, drawReeds, holdReedsStill, drawLeaves, disposeLeaves, tickWind } from './canallockwind.js'; // beauty pass: wind and motion
import { drawCorners, drawCornerFerns, holdCornerFernsStill, tickCornerFerns } from './canallockcorners.js';
import { drawTrees, tickTrees, holdTreesStill } from './canallockplants.js'; import { createCanalLockWild } from './canallockwild.js'; // the nature kit's willows and alders (beauty pass: big plants)

/** @type {WeakMap<import('three').Scene, ReturnType<typeof paintCanalLockGround>>} */ const painted = new WeakMap(); // each build's painted floor, tiered and torn down by that scene's life
const withPainted = (/** @type {ReturnType<typeof createCanalLockLife>} */ life, /** @type {{ scene: import('three').Scene, tier?: unknown }} */ ctx) => {
  const mine = painted.get(ctx.scene) ?? [];
  for (const p of mine) p.setTier(/** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier));
  const done = life.dispose;
  life.dispose = () => { for (const p of mine) p.dispose(); done.call(life); };
  return life;
};

/** The life, with the kit's trees moving on its clock (the trees stand in the scene from draw; under reduced motion they are rebuilt once as the kit's still frame). */
function createLifeAndTrees(/** @type {Parameters<typeof createCanalLockLife>[0]} */ ctx) {
  const life = createCanalLockLife(ctx), wild = createCanalLockWild(ctx); ctx.scene.add(wild.object);
  if (ctx.reducedMotion) { holdTreesStill(ctx.scene); holdReedsStill(ctx.scene); holdCornerFernsStill(ctx.scene); }
  drawLeaves(life.group, ctx.tier, !!ctx.reducedMotion);
  return { ...life, dispose() { ctx.scene.remove(wild.object); wild.dispose(); life.dispose(); disposeLeaves(); }, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); tickTrees(t, cat); tickCornerFerns(t, cat); if (!ctx.reducedMotion) tickWind(t, cat); wild.update(t, cat ?? null); } };
}

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier) {
    const M = canalLockMaterials();
    const base = K.createKit('canallock'), kit = windKit(base), done = drawTrees(scene, tier);
    drawReeds(scene, tier, done);
    drawStructures(kit, M);
    drawScenery(kit, M, done); drawWear(kit, M, tier); drawLandmark(kit, M, tier); drawFirstView(kit, M, tier); drawCorners(kit, M, tier); drawCloth(base, M);
    addWindKit(scene, base);
    painted.set(scene, paintCanalLockGround(scene, dirtLevel(/** @type {import('./canallockdirtplan.js').Tier} */ (tier)))); // the whole floor's medium grass grain (canallockgroundkit.js, no new draw)
    addGroundTexture(scene, /** @type {string | import('./canallockdirtplan.js').Tier} */ (tier)); // the worn, tufted, stony ground (canallockdirt.js): LOW half, LITE none
    drawCornerFerns(scene, tier); bakeLight(scene); drawShade(scene, tier); // the light: warm and cool colours baked in, and the soft pools of shade (canallocklight.js)
  },
  colliders: () => [],
  lively: livelyStage(LIVELY),
  life: (/** @type {Parameters<typeof createCanalLockLife>[0]} */ ctx) => withPainted(createLifeAndTrees(ctx), ctx),
});
