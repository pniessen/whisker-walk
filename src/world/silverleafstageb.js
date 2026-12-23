// Greece, stage b: the drawn pieces of the place (the quay, boat, hamlet, grove, Thread Garden, Tumble Yard, court, temple and the edges). Fills ST.b when it loads (silverleafstages.js);
// silverleaf.js calls draw(scene) inside its own withLocalUuids. The pieces are silverleafparts.js and silverleafparts2.js, merged by bucket into a handful of meshes.
import { ST } from './silverleafstages.js';
import * as K from './hollowkit.js';
import { drawHarbourAndGrove } from './silverleafparts.js';
import { drawGardenCourtAndEdges } from './silverleafparts2.js';
import { drawRockAndBark, weatherLevel } from './silverleafweather.js';
import { setPlantLevel } from './silverleafplants.js';
import { dressGround } from './silverleafgroundtex.js';
import { createSilverleafLife } from './silverleaflife.js';
import { addWind } from './silverleafwind.js';
import { drawBuilt } from './silverleafbuilt.js';
import { drawArrival } from './silverleafarrival.js';
import { drawLight } from './silverleaflight.js';
import { cornerColliders } from './silverleafcorners.js'; import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/silverleaf.js';

let level = 'lite'; // the quality draw() last saw, so the corners' colliders match what is drawn

/** @param {import('three').Scene} scene @param {{ water?: { quality?: import('./silverleafweathkit.js').Tier } } | undefined} [ctx] */
function draw(scene, ctx) {
  level = weatherLevel(ctx?.water?.quality);
  const M = K.hollowMaterials(), kit = K.createKit('silverleaf');
  setPlantLevel(kit, weatherLevel(ctx?.water?.quality)); // the big plants (silverleafplants.js): full, fewer clumps, or the plain old shapes
  drawHarbourAndGrove(kit, M);
  drawGardenCourtAndEdges(kit, M);
  drawRockAndBark(kit, M, weatherLevel(ctx?.water?.quality)); // the weathered stone and bark (silverleafweather.js): LOW half, LITE none
  drawBuilt(kit, M, weatherLevel(ctx?.water?.quality)); // the landmark and the walls (silverleafbuilt.js): LOW half, LITE none
  drawArrival(kit, M, weatherLevel(ctx?.water?.quality)); // the quay's slabs and kerb (silverleafarrival.js): LOW half, LITE none; joins the 'built' draw call
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
  dressGround(scene); drawLight(scene, weatherLevel(ctx?.water?.quality)); // the ground beauty pass (silverleafgroundtex.js), then the baked light and soft decals over it (silverleaflight.js)
}

ST.b = Object.freeze({ draw, colliders: () => cornerColliders(level), lively: livelyStage(LIVELY), life: (/** @type {Parameters<typeof createSilverleafLife>[0]} */ ctx) => addWind(createSilverleafLife(ctx), ctx) }); // the birds and insects, plus the wind (silverleafwind.js)
