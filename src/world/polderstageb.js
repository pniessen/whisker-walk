// Tulip Polder, stage b (the drawn pieces): fills ST.b when it loads (polderstages.js). The plan's numbers are polderplan.js (tulippolderplan.js); the dyke, fields, ditches, paths and fences are
// polderland.js; the mill, barn, bridges, barge and trees are polderparts.js. The tulips are the nature kit's makeFlowers (natureplantflora.js, docs/nature-kit/plants.md): one instanced draw, only the
// ones near the cat, swaying and parting as she walks; they are made with the life (which knows the quality tier) and move with its clock.
import { ST } from './polderstages.js';
import { createKit } from './hollowkit.js';
import * as K from './polderland.js';
import * as S from './polderparts.js';
import * as P from './polderplan.js';
import { drawRockAndBark } from './polderrock.js'; import { createPolderLight } from './polderlight.js';
import { drawLandmark } from './polderlandmark.js';
import { createPolderLife } from './polderlife.js';
import { createPolderFar } from './polderfar.js';
import { makeFlowers } from './natureplantflora.js';
import { makePolderTrees } from './polderbigplants.js'; // the big plants: the kit's poplars and willows, a trunk at every distance
import { createPolderWings } from './polderbirds.js'; import { createPolderVerge } from './polderverge.js';

/** The far view of each scene (drawn with the place; the life tunes it). */
const FARS = /** @type {WeakMap<object, ReturnType<typeof createPolderFar>>} */ (new WeakMap());

/** The big plants of each scene (drawn with the place, polderbigplants.js; the life moves them). */
const TREES = /** @type {WeakMap<object, ReturnType<typeof makePolderTrees>>} */ (new WeakMap());
const STILL_T = 7.3; // the kit's own frozen mid-breeze frame (natureplantbase.js)

/** The polder's life and its tulips as one. */
function createPolderLifeAndTulips(/** @type {Parameters<typeof createPolderLife>[0]} */ ctx) {
  const life = createPolderLife(ctx);
  const tulips = makeFlowers({ head: 'tulip', placements: K.tulipPlacements(), seed: 3, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion, near: 10 });
  const trees = TREES.get(ctx.scene); // the big plants are drawn with the place (every tree on every setting); the life only moves them and shows the full ones near the cat
  life.group.add(tulips.object); // one more draw in the life's own group: it goes and comes with the life
  const wings = createPolderWings(ctx), verge = createPolderVerge(ctx); // the lapwings and the tulip-field insects (polderbirds.js): two more draws; the verge's tall grass (polderverge.js): one more
  life.group.add(wings.object, verge.object);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      tulips.update(t, cat);
      trees?.update(ctx.reducedMotion ? STILL_T : t, cat); // reduced motion: the trees keep one mid-breeze frame
      wings.update(t, cat); verge.update(t, cat);
    },
    dispose() {
      life.group.remove(tulips.object, wings.object);
      wings.dispose(); verge.dispose();
      tulips.dispose();
      life.dispose();
    },
  };
}

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ quality = 'high') {
    const M = K.polderMaterials();
    const base = createKit('polder');
    // two buckets only (the place's draw count is the scarce thing): what casts a shadow, and the flat painted detail that does not (the pieces name their own parts for readability)
    const kit = { put: (/** @type {string} */ _part, /** @type {import('three').Material} */ mat, /** @type {import('three').BufferGeometry} */ geo, { noCast = false } = {}) => base.put(noCast ? 'flat' : 'solid', mat, geo, { noCast }), meshes: () => base.meshes() };
    const ground = P.createPolderGround(); // the same record the walk stands on (polder.js builds its own, equal one)
    K.drawDyke(kit, M);
    K.drawFields(kit, M);
    K.drawDitches(kit, M);
    K.drawReeds(kit, M);
    K.drawPaths(kit, M, ground);
    K.drawFences(kit, M);
    S.drawDecks(kit, M);
    S.drawLiftBridge(kit, M);
    S.drawBarge(kit, M);
    S.drawLanding(kit, M);
    S.drawMill(kit, M);
    S.drawBarn(kit, M);
    drawRockAndBark(kit, M, quality);
    drawLandmark(kit, M, quality);
    for (const m of [...kit.meshes(), createPolderLight(quality)]) if (m) scene.add(m); // (the last is the light and colour pass's one soft decal mesh)
    const trees = makePolderTrees({ tier: /** @type {import('./natureplantbase.js').TierLike} */ (quality) }); // the big plants: three draws (every poplar and willow, the full willows near her) and the shade stand-ins
    TREES.set(scene, trees);
    scene.add(trees.object);
    const far = createPolderFar({ scene }); // the far land and the sky: two draws, beyond the walk
    FARS.set(scene, far);
    scene.add(far.group);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createPolderLife>[0]} */ ctx) => { // the life; and the scene's far view and air (polderfar.js) is set to its tier and its motion
    const life = createPolderLifeAndTulips(ctx), far = FARS.get(ctx.scene);
    far?.tune(ctx.tier, !!ctx.reducedMotion);
    return { ...life, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); far?.update(dt); } };
  },
});
