// Tulip Polder, stage b (the drawn pieces): fills ST.b when it loads (polderstages.js). The plan's numbers are polderplan.js (tulippolderplan.js); the dyke, fields, ditches, paths and fences are
// polderland.js; the mill, barn, bridges, barge and trees are polderparts.js.
import { ST } from './polderstages.js';
import { createKit } from './hollowkit.js';
import * as K from './polderland.js';
import * as S from './polderparts.js';
import * as P from './polderplan.js';
import { createPolderLife } from './polderlife.js';
import { createPolderFar } from './polderfar.js';

/** The far view of each scene (drawn with the place; the life tunes it). */
const FARS = /** @type {WeakMap<object, ReturnType<typeof createPolderFar>>} */ (new WeakMap());

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene) {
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
    for (const m of kit.meshes()) scene.add(m);
    const far = createPolderFar({ scene }); // the far land and the sky: two draws, beyond the walk
    FARS.set(scene, far);
    scene.add(far.group);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createPolderLife>[0]} */ ctx) => { // the life; and the scene's far view and air (polderfar.js) is set to its tier and its motion
    const life = createPolderLife(ctx), far = FARS.get(ctx.scene);
    far?.tune(ctx.tier, !!ctx.reducedMotion);
    return { ...life, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); far?.update(dt); } };
  },
});
