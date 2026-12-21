// Greece, stage b: the drawn pieces of the place (the quay, boat, hamlet, grove, Thread Garden, Tumble Yard, court, temple and the edges). Fills ST.b when it loads (silverleafstages.js);
// silverleaf.js calls draw(scene) inside its own withLocalUuids. The pieces are silverleafparts.js and silverleafparts2.js, merged by bucket into a handful of meshes.
import { ST } from './silverleafstages.js';
import * as K from './hollowkit.js';
import { drawHarbourAndGrove } from './silverleafparts.js';
import { drawGardenCourtAndEdges } from './silverleafparts2.js';
import { createSilverleafLife } from './silverleaflife.js';

/** @param {import('three').Scene} scene */
function draw(scene) {
  const M = K.hollowMaterials();
  const kit = K.createKit('silverleaf');
  drawHarbourAndGrove(kit, M);
  drawGardenCourtAndEdges(kit, M);
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
}

ST.b = Object.freeze({ draw, colliders: () => [], life: createSilverleafLife });
