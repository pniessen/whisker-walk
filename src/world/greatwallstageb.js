// The Great Wall, stage b (the drawn pieces): fills ST.b when it loads (greatwallstages.js). The plan's numbers are greatwallplan.js; the pieces are greatwallparts.js.
import { ST } from './greatwallstages.js';
import { createKit } from './hollowkit.js';
import * as K from './greatwallparts.js';
import * as P from './greatwallplan.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/greatwall.js';

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {import('three').Scene} */ scene) {
    const M = K.wallMaterials();
    scene.add(K.terrainMesh(M));
    for (const m of K.wallMeshes(M)) scene.add(m);
    const kit = createKit('greatwall');
    K.gate(kit, M);
    K.gateWings(kit, M);
    for (const cx of P.TOWER_XS) K.tower(kit, M, cx);
    K.court(kit, M);
    K.pines(kit, M);
    for (const m of kit.meshes()) scene.add(m);
    for (const m of K.farSkyline()) scene.add(m);
  },
});
