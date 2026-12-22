// Andean Terraces, stage b (the drawn pieces and the mist): fills ST.b when it loads (terracesstages.js). The plan's numbers are terracesplan.js; the pieces are terracesparts.js; the mist is terracesmist.js.
import { ST } from './terracesstages.js';
import { createKit } from './hollowkit.js';
import * as K from './terracesparts.js';
import { createTerracesMistSway } from './terracessway.js';
import { createTerracesQuinoa } from './terracesquinoa.js';
import { createTerracesBigPlants } from './terracesbigplants.js';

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
    const mist = createTerracesMistSway(ctx), quinoa = createTerracesQuinoa(ctx), big = createTerracesBigPlants(ctx); // the quinoa rows are static; the big plants move with the walk's clock
    return { ...mist, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { mist.update(dt, t, cat); big.update(t, cat); }, dispose() { mist.dispose(); quinoa.dispose(); big.dispose(); } };
  },
});
