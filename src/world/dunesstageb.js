// Dune Oasis, stage b: the drawn pieces (palms, the caravan camp, the ruined gate, the rocks and cairns, the tufts and reeds, the far buttes), merged into two meshes.
// Fills ST.b when it loads (dunesstages.js). Their colliders are in dunesplan.js (dunesColliders), so the stage adds none of its own.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { drawStage } from './dunesparts.js';
import { ST } from './dunesstages.js';

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('dunes');
    drawStage(kit, M);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => [],
});
