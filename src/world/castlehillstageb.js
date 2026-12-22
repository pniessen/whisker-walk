// Castle Hill, stage b (the drawn pieces): fills ST.b when it loads (castlehillstages.js). The plan's numbers are castlehillplan.js; the pieces are castlehillparts.js.
import { ST } from './castlehillstages.js';
import { createKit, hollowMaterials } from './hollowkit.js';
import * as K from './castlehillparts.js';
import { createCastleHillLife } from './castlehilllife.js'; import { addGroundDetail } from './castlehillground.js';
import { addRockAndBark } from './castlehillrock.js';
import { addBirdsAndInsects } from './castlehillwings.js';

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {{ quality?: string }} */ water = {}) {
    const M = hollowMaterials();
    scene.add(K.terrainMesh(M));
    const kit = createKit('castlehill');
    K.causeway(kit, M);
    K.walls(kit, M);
    K.gate(kit, M);
    K.drawbridge(kit, M);
    K.yard(kit, M);
    K.hopDowns(kit, M);
    K.crown(kit, M);
    K.growth(kit, M);
    K.meadowTrees(kit, M);
    K.horizon(kit, M);
    for (const m of kit.meshes()) scene.add(m); addGroundDetail(scene, water.quality);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createCastleHillLife>[0]} */ ctx) => addBirdsAndInsects(addRockAndBark(createCastleHillLife(ctx), ctx), ctx), // the life, plus the worn stone and bark (castlehillrock.js), plus the kit's birds and insects (castlehillwings.js)
});
