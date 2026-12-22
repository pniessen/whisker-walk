// Mangrove Boardwalk, stage b: the drawn place (the boardwalk and its stairs, the mud flat, the roots, the thickets, the five places, the water). Fills ST.b when it loads (mangroveboardwalkstages.js);
// mangroveboardwalk.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by colour into a handful of meshes. The water stands still at low tide (the tide clock is a later slice).
import * as THREE from 'three';
import { ST } from './mangroveboardwalkstages.js';
import * as P from './mangroveboardwalkplan.js';
import * as K from './hollowkit.js';
import { drawBoardwalk } from './mangroveboardwalkdraw.js';
import { drawNature } from './mangroveboardwalknature.js';
import { createMangroveBoardwalkLife } from './mangroveboardwalklife.js';

export const WATER_Y = 0.0; // the shallow sea and stream at low tide (the plan's WATER.low): every walkable root and the ribbon stand above it
export const MUD_Y = -0.35; // the mud under the water

function drawWater(/** @type {THREE.Scene} */ scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: P.LOOK.water, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.72, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = WATER_Y;
  m.name = 'mangroveboardwalk:water';
  m.receiveShadow = false;
  m.userData.noMerge = true;
  scene.add(m);
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    const kit = K.createKit('mangroveboardwalkb');
    drawBoardwalk(kit, M, glow);
    drawNature(kit, M, glow);
    for (const m of kit.meshes()) scene.add(m);
    drawWater(scene);
  },
  colliders: () => P.mangroveColliders(),
  life: (/** @type {Parameters<typeof createMangroveBoardwalkLife>[0]} */ ctx) => createMangroveBoardwalkLife(ctx),
});
