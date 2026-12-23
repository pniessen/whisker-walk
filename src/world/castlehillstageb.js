// Castle Hill, stage b (the drawn pieces): fills ST.b when it loads (castlehillstages.js). The plan's numbers are castlehillplan.js; the pieces are castlehillparts.js.
import { ST } from './castlehillstages.js';
import { createKit, hollowMaterials } from './hollowkit.js';
import * as K from './castlehillparts.js';
import { createCastleHillLife } from './castlehilllife.js'; import { addGroundDetail } from './castlehillground.js';
import { addRockAndBark } from './castlehillrock.js'; import { addWind } from './castlehillwind.js'; import { addLightAndColor } from './castlehilllight.js'; import { addFirstView } from './castlehillfirst.js';
import { addBigPlants } from './castlehilltrees.js';
import { addBirdsAndInsects } from './castlehillwings.js'; import { addWeather } from './castlehillweather.js';
import { addLandmark } from './castlehilllandmark.js'; import { bridgeStone } from './castlehillbridge.js'; import { castleGreebles } from './castlehillgreebles.js';
import { createCastleHillWild } from './castlehillwild.js'; import { addNatureCorners } from './castlehillcorners.js';
import { addUndergrowth } from './castlehillundergrowth.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/castlehill.js';

/** The life with the wild animals nested in its group. */
const withWild = (/** @type {Parameters<typeof createCastleHillLife>[0]} */ ctx) => { const a = createCastleHillLife(ctx), w = createCastleHillWild({ ...ctx, scene: a.group }); return { ...a, update: (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number, y?: number } | undefined} */ at) => { a.update(dt, t, at); w.update(dt, t, at); }, wild: w, dispose() { a.dispose(); w.dispose(); } }; }

ST.b = Object.freeze({
  draw(/** @type {import('three').Scene} */ scene, /** @type {{ quality?: string }} */ water = {}) {
    const M = hollowMaterials();
    scene.add(K.terrainMesh(M));
    const kit = createKit('castlehill');
    K.causeway(kit, M);
    K.walls(kit, M);
    K.gate(kit, M);
    K.drawbridge(kit, M);
    bridgeStone(kit, M); castleGreebles(kit, M);
    K.yard(kit, M);
    K.hopDowns(kit, M);
    K.crown(kit, M);
    K.growth(kit, M);
    K.meadowTrees(kit, M);
    K.horizon(kit, M);
    for (const m of kit.meshes()) scene.add(m); addGroundDetail(scene, water.quality); addLightAndColor(scene, water.quality); addFirstView(scene, water.quality);
  },
  colliders: () => [],
  lively: livelyStage(LIVELY),
  life: (/** @type {Parameters<typeof createCastleHillLife>[0]} */ ctx) => addWeather(addWind(addNatureCorners(addLandmark(addUndergrowth(addBirdsAndInsects(addBigPlants(addRockAndBark(withWild(ctx), ctx), ctx, K.tree), ctx), ctx), ctx), ctx), ctx), ctx), // the life with the wild animals, plus the worn stone and bark (castlehillrock.js), the kit trees (castlehilltrees.js), the kit's birds and insects (castlehillwings.js), the landmark (castlehilllandmark.js) the wind (castlehillwind.js) and the undergrowth; then water and weather (the Castle Hill pass)
});
