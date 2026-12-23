// Gull Crater Isle, stage b: the boat hut, the jetty and the boat, the pennant pole on the hill, the lookout's stone lip, the reed rafts and the two far islands.
// Fills ST.b when it loads (windislestages.js); windisle.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by colour into a handful of meshes. Every number is the plan's.
import * as THREE from 'three';
import { ST } from './windislestages.js';
import * as P from './windisleplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { createWindisleLife } from './windislelife.js';
import { createWindislePlants } from './windisleplants.js';
import { addGround } from './windislegroundtex.js';
import { paintWindisleGround } from './windislepaint.js';
import { addRockBark } from './windislerock.js'; import { addWorks } from './windisleworks.js'; import { addCorners } from './windislecorners.js';
import { addBirdsAndInsects as addBirds } from './windislebirds.js'; import { addFirstView } from './windislefirstview.js';
import { addLight } from './windislelight.js'; import { addWind } from './windislewind.js'; import { addUndergrowth } from './windisleundergrowth.js'; import { addWater } from './windislewater.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/windisle.js';


/** The life, with the island's big plants (the nature kit's pines and thorn scrub) beside it: they come and go with it, and move on its clock. */
function createLifeAndPlants(/** @type {Parameters<typeof createWindisleLife>[0]} */ ctx) {
  const live = addWater(addWind(addLight(addUndergrowth(addWorks(addFirstView(addCorners(addBirds(addRockBark(createWindisleLife(ctx), ctx), ctx), ctx), ctx), ctx), ctx), ctx), ctx), ctx), ground = addGround(ctx.scene, ctx.tier), painted = paintWindisleGround(ctx.scene, /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier)), end = live.dispose;
  if (ground || painted) live.dispose = () => { ground?.dispose(); painted?.dispose(); end(); };
  const life = /** @type {ReturnType<typeof createWindisleLife>} */ (live), plants = createWindislePlants(ctx);
  ctx.scene.add(plants.object); // beside the life, not in its group (that holds the animals only)
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); plants.update(t, cat); },
    dispose() { ctx.scene.remove(plants.object); plants.dispose(); life.dispose(); },
  };
}

const WOOD = 0x9a7650, WOOD_DARK = 0x6b4a2e, PLANK = 0xb08a5a;
const put = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, jit = 0) => kit.put(key, M.paint, K.paint(g, hex, jit));

function drawHut(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z, w, d } = P.HUT, wallH = 2.1;
  put(kit, M, 'hut', K.place(new THREE.BoxGeometry(w, wallH, d), x, wallH / 2, z), 0xc9b48a);
  put(kit, M, 'roof', K.place(new THREE.ConeGeometry(1, 1.1, 4, 1), x, wallH + 0.55, z, { sx: (w / Math.SQRT2) * 1.18, sz: (d / Math.SQRT2) * 1.18, yaw: Math.PI / 4 }), 0x4d6f86);
  put(kit, M, 'dark', K.place(new THREE.BoxGeometry(0.9, 1.5, 0.08), x, 0.75, z + d / 2 + 0.02), WOOD_DARK); // the door, on the cove side
  put(kit, M, 'dark', K.place(new THREE.BoxGeometry(0.08, 0.6, 0.8), x - w / 2 - 0.02, 1.35, z), 0x35566b); // a window on the west wall
  put(kit, M, 'rope', K.place(new THREE.TorusGeometry(0.28, 0.06, 6, 12), x + w / 2 + 0.05, 1.2, z + 0.4, { yaw: Math.PI / 2 }), 0xd9c9a0); // a coil of rope on the east wall
}

function drawJetty(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const D = P.JETTY.deck, w = D.maxX - D.minX, len = D.maxZ - D.minZ, cx = (D.minX + D.maxX) / 2, cz = (D.minZ + D.maxZ) / 2, top = 0.08;
  put(kit, M, 'deck', K.place(new THREE.BoxGeometry(w, 0.14, len), cx, top - 0.07, cz), PLANK);
  for (let i = 0; i < 10; i++) put(kit, M, 'planks', K.place(new THREE.BoxGeometry(w + 0.02, 0.02, 0.05), cx, top + 0.005, D.minZ + 0.5 + i), WOOD_DARK); // the gaps between planks
  for (const zz of [D.minZ + 0.3, cz, D.maxZ - 0.3]) for (const xx of [D.minX - 0.04, D.maxX + 0.04]) {
    put(kit, M, 'posts', K.place(new THREE.CylinderGeometry(0.1, 0.12, 0.8, 7), xx, 0.3, zz), WOOD_DARK);
    put(kit, M, 'posts', K.place(new THREE.SphereGeometry(0.11, 7, 5), xx, 0.72, zz), WOOD_DARK);
  }
}

function drawBoat(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z, yaw } = P.BOAT; // a little rowing boat at the jetty's end, bow to the open water, low in the cove
  const at = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ dx, /** @type {number} */ y, /** @type {number} */ dz, o = {}) => {
    K.place(g, 0, y, 0, o);
    g.rotateY(yaw);
    return g.translate(x + dx, 0, z + dz);
  };
  put(kit, M, 'hull', at(new THREE.SphereGeometry(1, 14, 8), 0, 0.28, 0, { sx: 0.65, sy: 0.34, sz: 1.5 }), 0x2f6f8f); // the hull: a squashed ellipsoid, round in the water
  put(kit, M, 'inside', at(new THREE.SphereGeometry(1, 14, 8), 0, 0.42, 0, { sx: 0.52, sy: 0.12, sz: 1.3 }), 0xc9a36a); // the wooden floor seen over the side
  put(kit, M, 'trim', at(new THREE.TorusGeometry(1, 0.035, 5, 28), 0, 0.46, 0, { sx: 0.62, sy: 1.46, pitch: Math.PI / 2 }), 0xf0e6cc); // the white gunwale
  put(kit, M, 'seat', at(new THREE.BoxGeometry(0.9, 0.08, 0.3), 0, 0.58, 0.3), PLANK);
  put(kit, M, 'seat', at(new THREE.BoxGeometry(0.8, 0.08, 0.3), 0, 0.58, -0.5), PLANK);
}

function drawPennant(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z, h } = P.PENNANT, y0 = P.WINDISLE_GROUND.y(x, z);
  put(kit, M, 'pole', K.place(new THREE.CylinderGeometry(0.06, 0.1, h, 7), x, y0 + h / 2, z), 0xe9e2d0);
  put(kit, M, 'pole', K.place(new THREE.SphereGeometry(0.1, 7, 5), x, y0 + h + 0.04, z), 0xe9e2d0);
  const v = [[0, 0], [1.7, -0.12], [1.2, -0.42], [1.7, -0.7], [0, -0.78]]; // a swallow-tail pennant blown to the east, both faces
  const tris = [[0, 1, 2], [0, 2, 4], [2, 3, 4]].flatMap(([i, j, k]) => [i, j, k, k, j, i]);
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(tris.flatMap((i) => [v[i][0], v[i][1], 0]), 3));
  cloth.computeVertexNormals();
  put(kit, M, 'cloth', K.place(cloth, x + 0.06, y0 + h - 0.05, z), 0xe2553f);
}

function drawLookout(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z, len } = P.LOOKOUT.lip; // the lip: a row of rounded stones, low enough to step over (about ankle-high drawn, under the 0.3 m that counts as a prop: the plan's 0.5 is a lip she walks over)
  const n = Math.round(len / 0.9);
  for (let i = 0; i < n; i++) {
    const k = hash01(x, z + i, 11), zz = z - len / 2 + ((i + 0.5) * len) / n;
    put(kit, M, 'stone', K.place(new THREE.IcosahedronGeometry(0.55, 1), x + (k - 0.5) * 0.2, 0.08, zz, { sy: 0.36, sx: 0.8, yaw: k * 6 }), 0x8a8279, k * 2 - 1);
  }
  put(kit, M, 'stone', K.place(new THREE.CylinderGeometry(1.8, 2.1, 0.06, 14), P.LOOKOUT.x + 1.2, 0.04, P.LOOKOUT.z), 0xc4b48e); // a worn patch of earth to stand on
}

function drawRafts(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const r of P.RAFTS) { // a mat of reeds floating in the shallows, with a few standing stalks
    put(kit, M, 'raft', K.place(new THREE.CylinderGeometry(r.r, r.r, 0.1, 10), r.x, 0.07, r.z), 0xb8a468);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, rr = r.r * (0.3 + 0.6 * hash01(r.x, r.z, 20 + i));
      put(kit, M, 'reed', K.place(new THREE.ConeGeometry(0.035, 0.9 + hash01(r.x, i, 3) * 0.5, 4), r.x + Math.cos(a) * rr, 0.55, r.z + Math.sin(a) * rr, { roll: (hash01(r.x, i, 5) - 0.5) * 0.3 }), 0x7a9a4c, i % 3 - 1);
    }
  }
}

function drawFarIslands(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const f of P.FAR_ISLANDS) put(kit, M, 'far', K.place(new THREE.SphereGeometry(f.r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), f.x, 0, f.z, { sy: 0.5, sx: 1.5 }), 0x86a3b4); // faint, scenery only: far beyond the sea's edge
}

ST.b = Object.freeze({
  lively: livelyStage(LIVELY), // the small things, finds, animals and friendly strays (lively/plans/windisle.js), added to windisle.js's data
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials(), kit = K.createKit('windisleb');
    drawHut(kit, M);
    drawJetty(kit, M);
    drawBoat(kit, M);
    drawPennant(kit, M);
    drawLookout(kit, M);
    drawRafts(kit, M);
    drawFarIslands(kit, M);
    for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
  },
  colliders: () => [], // the plan's colliders are the landing's (windisle.js)
  life: createLifeAndPlants, // the life, plus the layered rock and weathered wood (windislerock.js), the kit's birds and insects (windislebirds.js), the works (windisleworks.js), and the sun's side and soft shade (windislelight.js)
});
