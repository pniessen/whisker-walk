// Andean Terraces, stage b (the drawn pieces and the mist): fills ST.b when it loads (terracesstages.js). The plan's numbers are terracesplan.js; the pieces are terracesparts.js; the mist is terracesmist.js.
import { ST } from './terracesstages.js';
import { createKit } from './hollowkit.js';
import * as K from './terracesparts.js';
import { createTerracesMistSway } from './terracessway.js';
import { drawGround, applyGroundTier } from './terracesground.js';
import { createTerracesQuinoa } from './terracesquinoa.js';
import { createTerracesFirstView } from './terracesfirstview.js'; import { createTerracesCorners } from './terracescorners.js';
import { createTerracesWind } from './terraceswind.js';
import * as RB from './terracesrockbark.js'; import * as LC from './terraceslight.js'; // RB: the rock-and-bark beauty pass; LC: the light-and-colour one
import { createTerracesCaps } from './terracescaps.js';
import { createTerracesUndergrowth } from './terracesundergrowth.js';
import { createTerracesBigPlants } from './terracesbigplants.js';

import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/terraces.js';

ST.b = Object.freeze({
  lively: livelyStage(LIVELY), // the lively plan's small things, finds, animals and playthings (lively/plans/terraces.js)
  draw(/** @type {import('three').Scene} */ scene) {
    const M = K.terraceMaterials();
    const kit = createKit('terraces');
    K.drawAll(kit, M);
    for (const m of kit.meshes()) scene.add(m);
    for (const m of K.farSkyline()) scene.add(m);
    drawGround(scene, M.paint);
  },
  colliders: () => [],
  life(/** @type {Parameters<typeof createTerracesMistSway>[0]} */ ctx) {
    applyGroundTier(ctx);
    RB.apply(/** @type {import('three').Scene} */ (ctx.scene), ctx.tier); LC.apply(/** @type {import('three').Scene} */ (ctx.scene), ctx.tier); // the light-and-colour pass goes after the rock-and-bark one
    const mist = createTerracesMistSway(ctx), quinoa = createTerracesQuinoa(ctx), caps = createTerracesCaps(ctx), big = createTerracesBigPlants(ctx), first = createTerracesFirstView(ctx), wind = createTerracesWind(ctx), corners = createTerracesCorners(ctx), under = createTerracesUndergrowth(ctx); // the undergrowth sways with the mist's update; the corners' grass sways with the mist's update; the quinoa rows, the capstones and the first view's tussocks are static: they only join the mist's dispose; the wind (quinoa, ropes, cloths, leaves) moves what stands there, so it comes after
    const update = mist.update;
    return { ...mist, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { update(dt, t, cat); wind.update(dt, t); corners.update(dt, t, cat); under.update(dt, t, cat); big.update(t, cat); }, dispose() { mist.dispose(); quinoa.dispose(); caps.dispose(); big.dispose(); first.dispose(); wind.dispose(); corners.dispose(); under.dispose(); } };
  },
});
