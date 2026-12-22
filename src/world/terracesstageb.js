// Andean Terraces, stage b (the drawn pieces and the mist): fills ST.b when it loads (terracesstages.js). The plan's numbers are terracesplan.js; the pieces are terracesparts.js; the mist is terracesmist.js.
import { ST } from './terracesstages.js';
import { createKit } from './hollowkit.js';
import * as K from './terracesparts.js';
import { createTerracesMistSway } from './terracessway.js';
import { createTerracesQuinoa } from './terracesquinoa.js';
import { createTerracesWind } from './terraceswind.js';
import * as RB from './terracesrockbark.js'; // RB: the rock-and-bark beauty pass
import { createTerracesCaps } from './terracescaps.js';

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene) {
    const M = K.terraceMaterials();
    const kit = createKit('terraces');
    K.drawAll(kit, M);
    for (const m of kit.meshes()) scene.add(m);
    for (const m of K.farSkyline()) scene.add(m);
  },
  colliders: () => [],
  life(/** @type {Parameters<typeof createTerracesMistSway>[0]} */ ctx) {
    RB.apply(/** @type {import('three').Scene} */ (ctx.scene), ctx.tier);
    const mist = createTerracesMistSway(ctx), quinoa = createTerracesQuinoa(ctx), caps = createTerracesCaps(ctx), wind = createTerracesWind(ctx); // the quinoa rows and the capstones are static; the wind (quinoa, ropes, cloths, leaves) moves what stands there, so it comes after
    const update = mist.update;
    return { ...mist, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { update(dt, t, cat); wind.update(dt, t); }, dispose() { mist.dispose(); quinoa.dispose(); caps.dispose(); wind.dispose(); } };
  },
});
