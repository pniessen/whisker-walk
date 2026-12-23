// The Long Hill, stage b: the red posts along the path (one instanced draw), the two bamboo groves (one instanced draw), the cedars and mossy rocks, the tea house with its veranda, bench, table and tray stand, the village work bell
// under its own small roof, and the rest bench. Fills ST.b when it loads (hillpathstages.js); hillpath.js calls draw(scene) inside its own withLocalUuids. Plain geometry; no random number, no text, no texture, no light.
// The only things here are the spec's allowed props (gate, bamboo, tree, rock, bench, teahouse, workbell, tray): nothing written on any post, no rope, no paper, no hall, no altar, no statue (docs/superpowers/specs/2026-12-09-hill-path-design.md, R1 to R9).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ST } from './hillpathstages.js';
import * as P from './hillpathplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { terrainY } from './hillpathground.js';
import { litMaterial } from '../render/materials.js';
import { createHillpathLife } from './hillpathlife.js';
import { drawGroundTexture, groundTexLife } from './hillpathgroundtex.js';
import { addBirdsAndInsects } from './hillpathbirds.js'; // the birds and insects (the nature kit's two meshes, in the scene beside the life)
import { addRockAndBark } from './hillpathrock.js'; // the weathering painted on the posts, cedars, rocks and tea house (one mesh, in the life slot so the tier reaches it)
import { gateGeometry } from './hillpathgate.js'; // the gate: sagging black-capped top beam, tie beam through the posts, strut
import { addWalls } from './hillpathwalls.js'; // the tea house's timber frame, lattice, deck boards and stone courses (one mesh, same slot)
import { addFarView } from './hillpathfar.js'; // the far hills, clouds and cloud shadows
import { addWind } from './hillpathwind.js'; // the breeze: bamboo and cedars sway, a few drifting leaves, the first view's silver grass leans
import { addFirstView } from './hillpathfirst.js'; // the first view: hydrangeas, silver grass and stepping stones
import { addUndergrowth } from './hillpathundergrowth.js'; // the grass-and-wildflower drifts on the banks (the nature kit's meadow and asters, two draws)
import { addWeather } from './hillpathweather.js'; import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/hillpath.js'; // bamboo leaves on the hill wind and low morning mist (the nature kit's drift and mist, two meshes)
import { bakeLight, addLight } from './hillpathlight.js'; // the sun's warm and cool sides baked into the colours, and a soft pool at every rock's foot

const WOOD = 0x7a5a3c, DARK_WOOD = 0x4a3426, PLASTER = 0xe3d8bf, SLATE = 0x4f5558, BRONZE = 0x6f5430;
const Y = new THREE.Vector3(0, 1, 0);

const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, o = {}) => K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o);
const put = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, j = 0) => kit.put(key, M.paint, K.paint(geo, hex, j));

// ---- the red posts: one geometry, instanced -----------------------------------------------------------------------------------------------------------------------------------------------------
// (the gate itself: hillpathgate.js)

function drawGates(/** @type {THREE.Scene} */ scene) {
  const gates = P.gates();
  const mesh = new THREE.InstancedMesh(gateGeometry(), litMaterial(0xffffff, { vertexColors: true, roughness: 0.88 }), gates.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  gates.forEach((g, i) => {
    q.setFromAxisAngle(Y, Math.atan2(-g.dz, g.dx));
    m.compose(v.set(g.x, terrainY(g.x, g.z), g.z), q, sc.set(1, g.h, 1)); // the feet stand on the colliders' own spots; the height is each gate's own
    mesh.setMatrixAt(i, m);
    const dim = 0.92 + hash01(g.x, g.z, 3) * 0.14;
    mesh.setColorAt(i, col.setRGB(dim, dim * (1 + 0.8 * g.fade), dim * (1 + 1.1 * g.fade))); // a few weathered paler: villagers' gifts over the years
  });
  mesh.name = 'hillpath:posts';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  scene.add(mesh);
}

/** One narrow pointed leaf: a single triangle, its base at the origin and its tip a unit along x. */
const leaf = () => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 0, 0.5, 0, 1, 0, 0], 3));

// ---- bamboo: one stalk with its leaves, instanced ----------------------------------------------------------------------------------------------------------------------------------------------
function drawBamboo(/** @type {THREE.Scene} */ scene) {
  const stalks = P.bambooStalks();
  const parts = [K.paint(K.place(new THREE.CylinderGeometry(0.0055, 0.0085, 1, 5, 1, true), 0, 0.5, 0), P.LOOK.bamboo)];
  for (let k = 0; k < 6; k++) { // a loose tuft of narrow leaves in the top third
    const yaw = k * 1.05, y = 0.7 + k * 0.045, tone = [0x8dbb6c, 0x72a057, 0x7fae62][k % 3];
    parts.push(K.paint(K.place(leaf(), 0.07 * Math.cos(yaw), y, 0.07 * Math.sin(yaw), { sx: 0.1, sy: 0.05, yaw: -yaw, roll: 0.45 }), tone));
  }
  const geo = mergeGeometries(parts);
  const mesh = new THREE.InstancedMesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), stalks.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  stalks.forEach((s, i) => {
    q.setFromAxisAngle(Y, hash01(s.x, s.z, 5) * Math.PI * 2);
    const h = 4.4 * s.s;
    m.compose(v.set(s.x, terrainY(s.x, s.z) - 0.05, s.z), q, sc.set(h, h, h));
    mesh.setMatrixAt(i, m);
    const t = 0.88 + hash01(s.x, s.z, 6) * 0.22;
    mesh.setColorAt(i, col.setRGB(t, t * 1.02, t * 0.96));
  });
  mesh.name = 'hillpath:bamboo';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(mesh);
}

// ---- the cedars and the mossy rocks -----------------------------------------------------------------------------------------------------------------------------------------------------------
function drawCedars(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const t of P.hillTrees()) {
    const y = terrainY(t.x, t.z), s = t.s, j = hash01(t.x, t.z, 2) * 2 - 1;
    put(kit, M, 'bark', K.place(new THREE.CylinderGeometry(0.2 * s, 0.3 * s, 2.6 * s, 7, 1), t.x, y + 1.3 * s, t.z), 0x5b4332, j);
    [[1.9, 1.5, 2.3], [3.1, 1.15, 2.1], [4.2, 0.8, 1.9]].forEach(([dy, r, h], k) => {
      put(kit, M, 'cedar', K.place(new THREE.ConeGeometry(r * s, h * s, 7, 1), t.x, y + (dy + h / 2) * s, t.z, { yaw: k + t.x }), t.colour, j * (1 + k * 0.5));
    });
  }
}
function drawRocks(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const k of P.hillRocks()) {
    const y = terrainY(k.x, k.z), j = hash01(k.x, k.z, 4) * 2 - 1;
    put(kit, M, 'rock', K.place(new THREE.IcosahedronGeometry(k.r, 0), k.x, y + k.r * 0.35, k.z, { sy: 0.72, yaw: j * 3 }), P.LOOK.stone, j);
    put(kit, M, 'moss', K.place(new THREE.IcosahedronGeometry(k.r * 0.62, 0), k.x + k.r * 0.1, y + k.r * 0.72, k.z, { sy: 0.45, yaw: j }), 0x5f8a4a, j);
  }
}

// ---- the tea house, its veranda, the bench, the table and the tray stand, and the work bell -------------------------------------------------------------------------------------------------------
function drawTeaHouse(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const T = P.TEAHOUSE, x = T.x, z = T.z, deck = 0.43;
  put(kit, M, 'stone', box(T.w, 0.35, T.d, x, 0.175, z), P.LOOK.stone); // the plinth
  put(kit, M, 'plaster', box(3.6, 2.1, 4.4, x - 1.2, 0.35 + 1.05, z), PLASTER); // the body, at the back (west)
  put(kit, M, 'wood', box(2.4, 0.08, 4.6, x + 1.8, deck - 0.04, z), WOOD, 0.4); // the deep veranda deck, toward the path
  for (const dz of [-1.7, 0, 1.7]) put(kit, M, 'dark', box(0.05, 1.5, 1.2, x + 0.6, 0.35 + 0.9, z + dz), DARK_WOOD); // three sliding doors, dark timber
  for (const dz of [-2.1, -0.7, 0.7, 2.1]) put(kit, M, 'wood', box(0.16, 2.1, 0.16, x + 2.9, 0.35 + 1.05, z + dz), DARK_WOOD, dz * 0.1); // the veranda posts
  put(kit, M, 'wood', box(0.2, 0.14, 4.7, x + 2.9, 2.5, z), DARK_WOOD); // the beam over them
  put(kit, M, 'roof', box(T.w + 1.2, 0.16, T.d + 1.2, x, 2.52, z), SLATE); // the eaves
  put(kit, M, 'roof', K.place(new THREE.ConeGeometry(1, 1.5, 4, 1), x, 2.6 + 0.75, z, { sx: (T.w + 0.9) / 1.414, sz: (T.d + 0.9) / 1.414, yaw: Math.PI / 4 }), SLATE, 0.3); // a plain hipped roof
  // on the veranda: a bench, a low table and a tea tray on its stand (plain furniture)
  put(kit, M, 'wood', box(0.4, 0.06, 1.5, x + 2.4, deck + 0.4, z - 1.2), WOOD, 0.2);
  for (const dz of [-1.8, -0.6]) put(kit, M, 'wood', box(0.34, 0.4, 0.07, x + 2.4, deck + 0.2, z + dz), DARK_WOOD);
  put(kit, M, 'wood', box(0.8, 0.05, 0.8, x + 2.0, deck + 0.34, z + 1.1), WOOD, -0.2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(kit, M, 'dark', box(0.05, 0.32, 0.05, x + 2.0 + sx * 0.33, deck + 0.17, z + 1.1 + sz * 0.33), DARK_WOOD);
  put(kit, M, 'dark', K.place(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 10), x + 2.0, deck + 0.375, z + 1.1), DARK_WOOD); // the tea tray
}
function drawBell(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z } = P.WORKBELL, y = terrainY(x, z);
  put(kit, M, 'dark', box(0.26, 2.5, 0.26, x, y + 1.25, z), DARK_WOOD); // its own post
  put(kit, M, 'dark', box(1.0, 0.14, 0.14, x + 0.45, y + 2.35, z), DARK_WOOD); // an arm over the yard
  put(kit, M, 'roof', K.place(new THREE.ConeGeometry(1, 0.55, 4, 1), x + 0.35, y + 2.66, z, { sx: 0.9, sz: 0.72, yaw: Math.PI / 4 }), SLATE); // its own small roof
  put(kit, M, 'bronze', K.place(new THREE.CylinderGeometry(0.1, 0.22, 0.36, 8, 1), x + 0.7, y + 2.0, z), BRONZE, 0.2); // a plain work bell
  put(kit, M, 'bronze', K.place(new THREE.SphereGeometry(0.1, 6, 4), x + 0.7, y + 2.19, z), BRONZE);
}
function drawBench(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z } = P.BENCH, y = terrainY(x, z), [ax, az, bx, bz] = P.PATHS[0].segs[3], yaw = Math.atan2(-(bz - az), bx - ax); // laid along the leg beside it
  const at = (/** @type {THREE.BufferGeometry} */ g) => { g.rotateY(yaw); g.translate(x, y, z); return g; };
  put(kit, M, 'wood', at(box(1.3, 0.07, 0.42, 0, 0.43, 0)), WOOD, 0.3);
  for (const sx of [-0.5, 0.5]) put(kit, M, 'dark', at(box(0.08, 0.4, 0.34, sx, 0.2, 0)), DARK_WOOD);
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality) {
    const M = K.hollowMaterials();
    const kit = K.createKit('hillpathb');
    drawCedars(kit, M);
    drawRocks(kit, M);
    drawTeaHouse(kit, M);
    drawBell(kit, M);
    drawBench(kit, M);
    for (const mesh of kit.meshes()) scene.add(mesh);
    drawGates(scene);
    drawBamboo(scene);
    drawGroundTexture(scene, quality); // the soil, turf and path surface (hillpathgroundtex.js)
    bakeLight(scene);
  },
  colliders: () => [],
  lively: livelyStage(LIVELY),
  life: (/** @type {Parameters<typeof createHillpathLife>[0]} */ ctx) => addWind(/** @type {Parameters<typeof addWind>[0]} */ (groundTexLife(addFarView(/** @type {ReturnType<typeof createHillpathLife>} */ (addUndergrowth(addFirstView(addWeather(addBirdsAndInsects(addWalls(addLight(addRockAndBark(createHillpathLife(ctx), ctx), ctx), ctx), ctx), ctx), ctx), ctx)), ctx), ctx)), ctx),
});
