// Tulip Polder, stage b (the drawn pieces): fills ST.b when it loads (polderstages.js). The plan's numbers are polderplan.js (tulippolderplan.js); the dyke, fields, ditches, paths and fences are
// polderland.js; the mill, barn, bridges, barge and trees are polderparts.js. The tulips are the nature kit's makeFlowers (natureplantflora.js, docs/nature-kit/plants.md): one instanced draw, only the
// ones near the cat, swaying and parting as she walks; they are made with the life (which knows the quality tier) and move with its clock.
import { ST } from './polderstages.js';
import { createKit } from './hollowkit.js';
import * as K from './polderland.js';
import * as S from './polderparts.js';
import * as P from './polderplan.js';
import { drawRockAndBark } from './polderrock.js';
import { drawLandmark } from './polderlandmark.js';
import { createPolderLife } from './polderlife.js';
import { createPolderFar } from './polderfar.js';
import { makeFlowers } from './natureplantflora.js';
import { createPolderWings } from './polderbirds.js';
import { createPolderWater } from './polderwater.js';

/** The far view of each scene (drawn with the place; the life tunes it). */
const FARS = /** @type {WeakMap<object, ReturnType<typeof createPolderFar>>} */ (new WeakMap());

/** The polder's life and its tulips as one. */
function createPolderLifeAndTulips(/** @type {Parameters<typeof createPolderLife>[0]} */ ctx) {
  const life = createPolderLife(ctx);
  const tulips = makeFlowers({ head: 'tulip', placements: K.tulipPlacements(), seed: 3, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion, near: 10 });
  life.group.add(tulips.object); // one more draw in the life's own group: it goes and comes with the life
  const wings = createPolderWings(ctx); // the lapwings and the tulip-field insects (polderbirds.js): two more draws, in the same group
  life.group.add(wings.object);
  const water = createPolderWater(ctx); // the canal's damp banks and the weed, pads and lilies (polderwater.js): two more draws, in the scene (not the life's group: its own ceilings are the creatures')
  ctx.scene.add(water.object);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      tulips.update(t, cat);
      wings.update(t, cat);
      water.update(t, cat);
    },
    dispose() {
      water.dispose();
      life.group.remove(tulips.object, wings.object);
      wings.dispose();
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
    S.drawTrees(kit, M);
    drawRockAndBark(kit, M, quality);
    drawLandmark(kit, M, quality);
    for (const m of kit.meshes()) scene.add(m);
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
