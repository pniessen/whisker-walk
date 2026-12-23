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
import { drawPolderGround } from './polderground.js';
import { paintPolderLawn, dressPolderLawn, withPolderLawn } from './polderlawn.js';
import { createPolderFar } from './polderfar.js';
import { makeFlowers } from './natureplantflora.js';
import { makePolderTrees } from './polderbigplants.js'; // the big plants: the kit's poplars and willows, a trunk at every distance
import { createPolderWings } from './polderbirds.js'; import { createPolderVerge } from './polderverge.js'; import { createPolderWild } from './polderwild.js';
import { createPolderWind } from './polderwind.js';
import { createPolderUndergrowth, undergrowthSlot } from './polderundergrowth.js';
import { createPolderWater } from './polderwater.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/polder.js';

/** The far view of each scene (drawn with the place; the life tunes it). */
const FARS = /** @type {WeakMap<object, ReturnType<typeof createPolderFar>>} */ (new WeakMap());

/** The wind's moving pieces (crowns, reeds) of each scene (polderwind.js): drawn with the place; the life tunes and clocks them. */
const WINDS = /** @type {WeakMap<object, ReturnType<typeof createPolderWind>>} */ (new WeakMap());

/** The polder's life and its tulips as one. */
function createPolderLifeAndTulips(/** @type {Parameters<typeof createPolderLife>[0]} */ ctx) {
  const life = createPolderLife(ctx);
  const tulips = makeFlowers({ head: 'tulip', placements: K.tulipPlacements(), seed: 3, tier: ctx.tier, reducedMotion: !!ctx.reducedMotion, near: 10 });
  // The big plants (polderbigplants.js): every tree on every setting. They hang under the place's own flat mesh, not in the life's group (its mesh and triangle ceilings are the animals'): they come and go with the life.
  const trees = makePolderTrees(ctx), host = ctx.scene.getObjectByName('polder:flat') ?? ctx.scene;
  host.add(trees.object);
  life.group.add(tulips.object); // one more draw in the life's own group: it goes and comes with the life
  const wild = createPolderWild(ctx), wings = createPolderWings(ctx), verge = createPolderVerge(ctx); life.group.add(wild.object); // the hares and the otter (polderwild.js): one more draw. The lapwings and the tulip-field insects (polderbirds.js): two more draws; the verge's tall grass (polderverge.js): one more
  life.group.add(wings.object, verge.object);
  const under = createPolderUndergrowth(ctx); // the long grass and wildflowers on the banks (polderundergrowth.js): two more draws, mounted in the scene's own slot (the life's group keeps its budget)
  undergrowthSlot(ctx.scene).add(under.object);
  const water = createPolderWater(ctx); // the canal's damp banks and the weed, pads and lilies (polderwater.js): two more draws, in the scene (not the life's group: its own ceilings are the creatures')
  ctx.scene.add(water.object);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      tulips.update(t, cat);
      wings.update(t, cat); verge.update(t, cat); wild.update(t, cat); under.update(t, cat); water.update(t, cat); trees.update(t, cat);
    },
    dispose() {
      water.dispose();
        host.remove(trees.object);
        trees.dispose();
      life.group.remove(tulips.object, wings.object);
      wild.dispose(); under.dispose(); wings.dispose(); verge.dispose();
      tulips.dispose();
      life.dispose();
    },
  };
}

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ quality = 'high') {
    const M = K.polderMaterials();
    const base = createKit('polder');
    // two buckets only (the place's draw count is the scarce thing): what casts a shadow, and the flat painted detail that does not (the pieces name their own parts for readability)
    const wind = createPolderWind(); // takes the crowns and reeds out of the static buckets (they move)
    const kit = { put: (/** @type {string} */ part, /** @type {import('three').Material} */ mat, /** @type {import('three').BufferGeometry} */ geo, { noCast = false } = {}) => { if (!wind.take(part, geo)) base.put(noCast ? 'flat' : 'solid', mat, geo, { noCast }); }, meshes: () => base.meshes() };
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
    for (const m of [...kit.meshes(), createPolderLight(quality), drawPolderGround(quality)]) if (m) scene.add(m); // (the light and colour pass's one soft decal mesh and the ground pass's one mesh; neither on LITE)
    paintPolderLawn(scene, quality); // the kit's painted turf on the lawn itself (no new draw)
    dressPolderLawn(scene, quality); // and a few flints and pebbles on it: one draw, none on LITE
    for (const o of wind.meshes()) scene.add(o);
    WINDS.set(scene, wind);
    undergrowthSlot(scene); // where the life mounts the banks' long grass and wildflowers
    const far = createPolderFar({ scene }); // the far land and the sky: two draws, beyond the walk
    FARS.set(scene, far);
    scene.add(far.group);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createPolderLife>[0]} */ ctx) => { // the life; and the scene's far view and air (polderfar.js) is set to its tier and its motion
    const life = createPolderLifeAndTulips(ctx), far = FARS.get(ctx.scene);
    far?.tune(ctx.tier, !!ctx.reducedMotion);
    const wind = WINDS.get(ctx.scene);
    wind?.tune(ctx.tier, !!ctx.reducedMotion);
    return withPolderLawn({ ...life, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); far?.update(dt); wind?.update(t); } }, ctx);
  },
});
