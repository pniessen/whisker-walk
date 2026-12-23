// Cenote Pueblo, stage b: the drawn village. Houses, the plaza with its well and bell post, the dog's doorway, the iguana wall, the cenote (water, apron, rim, hanging roots), the garden walls round the edge and the
// scatter (fig and tamarind, bougainvillea, geraniums). Every number is the plan's (cenotepuebloplan.js and cenoteplan.js). Fills ST.b when it loads (cenotestages.js); cenote.js calls draw(scene) inside its own
// withLocalUuids. Plain geometry painted one colour each and merged into a handful of meshes. No people, no signs, no writing, no church (the plan's care rules).
import * as THREE from 'three';
import { ST } from './cenotestages.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';
import { paint, place, createKit, blob } from './hollowkit.js';
import { hash01 } from './hashmath.js'; import { drawGround } from './cenoteground.js';
import { litMaterial } from '../render/materials.js';
import { villageCrown } from './cenotecrowns.js';
import { createWater, PARK_POND_LOOK } from '../render/water.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/cenote.js';
import { createCenoteLife } from './cenotelife.js'; import { withWings } from './cenotewings.js'; import { withAnimals } from './cenoteanimals.js'; import { addWeathering } from './cenotebeauty.js'; import { addLight } from './cenotelight.js'; import { addLandmark } from './cenotelandmark.js'; import { withCorners } from './cenotecorners.js'; import { withFirstView } from './cenotefirstview.js'; import { addWind, withWind, windRung } from './cenotewind.js';

const WALL = { whitewash: Q.LOOK.whitewash, ochre: Q.LOOK.ochre, palepink: 0xe6c4c0, paleblue: 0xc4d4e0 };
const ROOF = { terracotta: Q.LOOK.terracotta };
const STONE = 0xe4dcc4, LIMESTONE = 0xe9dfc2, DOOR = 0x4f7ab8, SHUTTER = 0xe0b83c;
let RUNG = 'high'; // this draw's quality rung (the crowns' shape)
const rad = (/** @type {number} */ d) => (d * Math.PI) / 180;

/** @typedef {ReturnType<typeof createKit>} Kit */
function box(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m, /** @type {string} */ key, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, yaw = 0, jit = 0) {
  kit.put(key, m, paint(place(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, { yaw }), hex, jit));
}

function drawHouses(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m) {
  Q.HOUSES.forEach((h, i) => {
    const gy = P.hillY(h.z), H = 3 + hash01(h.x, h.z, 5) * 0.5, d = h.w * 0.9, face = h.x < 0 ? 1 : -1; // the door looks to the lane
    const body = WALL[/** @type {keyof typeof WALL} */ (h.colour)] ?? Q.LOOK.whitewash;
    box(kit, m, 'walls', h.x, gy - 1, h.z, h.w, H + 1, d, body, 0, hash01(h.x, h.z, 1) * 2 - 1);
    if (h.roof === 'terracotta') kit.put('roofs', m, paint(place(new THREE.ConeGeometry(h.w * 0.78, 1.1, 4), h.x, gy + H + 0.55, h.z, { yaw: Math.PI / 4, sz: d / h.w }), ROOF.terracotta, hash01(h.z, h.x, 2) * 2 - 1));
    else box(kit, m, 'trim', h.x, gy + H, h.z, h.w + 0.3, h.roof === 'low' ? 0.5 : 0.3, d + 0.3, h.roof === 'low' ? Q.LOOK.terracotta : STONE);
    box(kit, m, 'doors', h.x + face * (h.w / 2 + 0.03), gy, h.z, 0.1, 1.9, 1.0, i === 4 ? DOOR : 0x7a5638); // a door on the lane side
    box(kit, m, 'doors', h.x + face * (h.w / 2 + 0.03), gy + 1.6, h.z + 1.6, 0.1, 0.9, 0.7, i === 2 ? SHUTTER : 0x8a6a4a); // a window; one shutter is yellow
  });
}

function drawPlaza(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m) {
  const L = Q.PLAZA, y = P.hillY(L.z);
  box(kit, m, 'paving', L.x, y - 0.3, L.z - 0.5, L.w, 0.32, L.d - 1, STONE); // z -32 and north: the flat top of the hill
  const wx = L.x - 4;
  kit.put('stone', m, paint(place(new THREE.CylinderGeometry(1.2, 1.3, 0.95, 14), wx, y + 0.45, L.z), LIMESTONE, 0.3));
  kit.put('wood', m, paint(place(new THREE.CircleGeometry(0.95, 14), wx, y + 0.93, L.z, { pitch: -Math.PI / 2 }), 0x20343a));
  const bx = L.x + 3, bz = L.z - 2; // the bell post: no rope, no cross
  box(kit, m, 'wood', bx, y, bz, 0.22, 2.7, 0.22, 0x6b4a2e);
  box(kit, m, 'wood', bx, y + 2.5, bz, 1.2, 0.14, 0.14, 0x6b4a2e);
  kit.put('wood', m, paint(place(new THREE.ConeGeometry(0.3, 0.45, 10), bx, y + 2.2, bz), 0xc89a3a));
  const b = P.BENCH;
  box(kit, m, 'stone', b.x, y, b.z, 1.8, 0.45, 0.6, LIMESTONE);
  P.PLAZA_TREES.forEach((t, i) => tree(kit, m, t.x, t.z, 1.5, i ? Q.LOOK.pink ? 0x7d9c64 : 0 : 0x6f8f56, y));
}

function tree(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ hex, y = P.hillY(z)) {
  void s; kit.put('leaves', m, villageCrown(x, y, z, hex, RUNG, Math.hypot(x - Q.CENOTEPUEBLO_SPAWN.x, z - Q.CENOTEPUEBLO_SPAWN.z))); // the kit's tree (cenotecrowns.js), trunk and crown in one, in the merged 'cenoteb:leaves' (the wind and the shade as before)
}

function drawDoorway(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m) {
  const W = P.DOORWAY_WALL, y = P.hillY(W.z);
  box(kit, m, 'walls', W.x, y - 0.5, W.z, 0.5, 3.4, W.len, WALL.whitewash);
  box(kit, m, 'doors', W.x + 0.28, y, W.z, 0.1, 2.1, 1.2, DOOR); // the blue door
  box(kit, m, 'stone', W.x + 0.9, y, W.z, 1.0, 0.15, 1.6, STONE); // the step the dog sleeps on (a later slice)
}

function drawIguanaWall(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m) {
  const I = Q.IGUANA_WALL, y = P.hillY(I.z);
  box(kit, m, 'walls', I.x, y - 0.3, I.z, I.len, I.h + 0.3, 0.55, WALL.whitewash);
  box(kit, m, 'stone', I.x, y + I.h, I.z, I.len + 0.2, 0.12, 0.75, STONE); // the coping the iguanas sun on (a later slice)
}

function drawCenote(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m, /** @type {THREE.Scene} */ scene, /** @type {{ quality?: string, reducedMotion?: boolean }} */ water) {
  const C = Q.CENOTE;
  const apron = new THREE.RingGeometry(Q.APRON.rMin - 0.05, Q.APRON.rMax, 48);
  kit.put('stone', m, paint(place(apron, C.x, 0.04, C.z, { pitch: -Math.PI / 2 }), STONE, 0.2), { noCast: true });
  P.rimBlocks().forEach((b, i) => box(kit, m, 'limestone', b.x, -0.3, b.z, b.d, b.h + 0.3, b.w, LIMESTONE, b.yaw, hash01(b.x, b.z, 9 + (i % 3)) * 2 - 1)); // limestone blocks, 2 to 3.5 m, in three steps (local x is the radial way)
  for (let a = P.RIM.from; a <= P.RIM.to; a += 4) { // hanging roots over the inner face
    const h = 1.2 + hash01(a, 5, 6) * 1.6, r = P.RIM.inner - 0.05;
    kit.put('roots', m, paint(place(new THREE.CylinderGeometry(0.04, 0.07, h, 5), C.x + Math.cos(rad(a)) * r, 2 + hash01(a, 4, 7) * 1.4 - h / 2, C.z + Math.sin(rad(a)) * r), 0x5a4630, 0));
  }
  const pond = createWater({ ...P.CENOTE_WATER }, { y: 0.02, ...PARK_POND_LOOK, color: Q.LOOK.water, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false, foamStrength: 0.25 });
  scene.add(pond.mesh);
  return pond;
}

function drawEdges(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m) {
  const B = Q.CENOTEPUEBLO_BOUNDS;
  for (let x = B.minX; x < B.maxX; x += 3) box(kit, m, 'walls', x + 1.5, P.hillY(B.minZ) - 0.5, B.minZ - 0.3, 3, 3.4, 0.6, hash01(x, 1, 3) < 0.5 ? WALL.whitewash : WALL.ochre, 0, hash01(x, 2, 3) * 2 - 1); // the houses' backs and garden walls
  for (const sx of [B.minX - 0.3, B.maxX + 0.3]) for (let z = B.minZ; z < B.maxZ; z += 3) box(kit, m, 'walls', sx, P.hillY(z + 1.5) - 0.7, z + 1.5, 0.6, 2.6, 3, hash01(z, sx, 3) < 0.5 ? WALL.whitewash : WALL.ochre, 0, hash01(z, 2, 4) * 2 - 1);
}

function drawScatter(/** @type {Kit} */ kit, /** @type {THREE.Material} */ m) {
  for (const t of Q.figTamarindRows()) tree(kit, m, t.x, t.z, t.s, t.colour);
  for (const b of Q.bougainvillea()) {
    const y = P.hillY(b.z);
    box(kit, m, 'walls', b.x, y - 0.2, b.z, 1.6 * b.s, 1 * b.s + 0.2, 0.4, WALL.whitewash); // a low wall with the pink spilling over it
    kit.put('bloom', m, paint(blob(b.x, y + 1.05 * b.s, b.z, 0.8 * b.s, 71), b.colour, hash01(b.x, b.z, 2) * 2 - 1));
  }
  for (const g of Q.geraniums()) {
    const y = P.hillY(g.z);
    kit.put('roofs', m, paint(place(new THREE.CylinderGeometry(0.3 * g.s * 2, 0.22 * g.s * 2, 0.5 * g.s * 2, 8), g.x, y + 0.25 * g.s * 2, g.z), Q.LOOK.terracotta));
    kit.put('bloom', m, paint(blob(g.x, y + 0.65 * g.s * 2, g.z, 0.28 * g.s * 2, 81), g.colour));
  }
}

ST.b = Object.freeze({
  /** Draws the village and returns the cenote's water (the walk updates it as a waterFx). */
  draw(/** @type {THREE.Scene} */ scene, /** @type {{ quality?: string, reducedMotion?: boolean }} */ water = {}) {
    RUNG = windRung(water.quality);
    const m = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
    const kit = createKit('cenoteb');
    drawHouses(kit, m);
    drawPlaza(kit, m);
    drawDoorway(kit, m);
    drawIguanaWall(kit, m);
    const pond = drawCenote(kit, m, scene, water);
    drawEdges(kit, m);
    drawScatter(kit, m); drawGround(scene, water);
    for (const mesh of kit.meshes()) scene.add(mesh); addWeathering(scene, water.quality); addLandmark(scene, water.quality); addLight(scene, water.quality); addWind(scene, water.quality);
    return pond;
  },
  colliders: () => [],
  lively: livelyStage(LIVELY),
  life: withAnimals(withCorners(withFirstView(withWind(withWings(createCenoteLife))))),
});
