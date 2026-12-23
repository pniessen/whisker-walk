// Geyser Basin, stage b (the drawn pieces): fills ST.b when it loads (kettlestages.js). The plan's numbers are kettleplan.js (geyserbasinplan.js); the pieces are kettledraw.js.
import { ST } from './kettlestages.js';
import { createKit, hollowMaterials } from './hollowkit.js';
import * as D from './kettledraw.js';
import { drawLand } from './kettleland.js';
import { createKettleLife } from './kettlelife.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/kettle.js';

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {import('three').Scene} */ scene) {
    const M = hollowMaterials();
    const base = createKit('kettle');
    // two buckets only (the place's draw count is the scarce thing): what casts a shadow, and the flat painted detail that does not
    const kit = { put: (/** @type {string} */ _part, /** @type {import('three').Material} */ mat, /** @type {import('three').BufferGeometry} */ geo, { noCast = false } = {}) => base.put(noCast ? 'flat' : 'solid', mat, geo, { noCast }), meshes: () => base.meshes() };
    D.drawBoardwalks(kit, M);
    D.drawRails(kit, M);
    D.drawPools(kit, M);
    D.drawMud(kit, M);
    D.drawGeyser(kit, M);
    D.drawVents(kit, M);
    D.drawDeck(kit, M);
    D.drawHut(kit, M);
    D.drawScatter(kit, M);
    drawLand(kit, M); // the land round the basin (kettleland.js): pines, dead trunks, terraces, hills, runoff and grass, in place of the old two-rail edge fence
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => [],
  life: createKettleLife, // slice 2: the ambient animals and rangers (lazy, with this chunk)
});
