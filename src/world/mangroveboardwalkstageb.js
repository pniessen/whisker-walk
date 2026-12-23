// Mangrove Boardwalk, stage b: the drawn place (the boardwalk and its stairs, the mud flat, the roots, the thickets, the five places, the water). Fills ST.b when it loads (mangroveboardwalkstages.js);
// mangroveboardwalk.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by colour into a handful of meshes. The water stands still at low tide (the tide clock is a later slice).
import * as THREE from 'three';
import { ST } from './mangroveboardwalkstages.js';
import * as P from './mangroveboardwalkplan.js';
import * as K from './hollowkit.js';
import { drawBoardwalk } from './mangroveboardwalkdraw.js';
import { drawNature } from './mangroveboardwalknature.js';
import { createMangroveBoardwalkLife } from './mangroveboardwalklife.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/mangroveboardwalk.js'; // the small things, finds, animals and strays
import { drawMangroves, mangroveStands, backStands, rootColliders } from './mangroveboardwalktrees.js';
import { drawWaterAndBank } from './mangroveboardwalkwater.js';

export const WATER_Y = 0.0; // the shallow sea and stream at low tide (the plan's WATER.low): every walkable root and the ribbon stand above it
export const MUD_Y = -0.35; // the mud under the water

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    const kit = K.createKit('mangroveboardwalkb');
    drawBoardwalk(kit, M, glow);
    drawNature(kit, M, glow);
    for (const m of kit.meshes()) scene.add(m);
    drawMangroves(scene, drawWaterAndBank(scene, [...mangroveStands(), ...backStands()]));
  },
  colliders: () => [...P.mangroveColliders(), ...rootColliders()], // the prop roots are solid too
  life: (/** @type {Parameters<typeof createMangroveBoardwalkLife>[0]} */ ctx) => createMangroveBoardwalkLife(ctx),
});
