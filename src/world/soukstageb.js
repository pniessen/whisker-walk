// Marrakech Souk, stage b: the drawn place. The lane's walls, floor bands and slats, the gate, the shop counters and their goods, the roof stair with its crate, jar rack and awning, the roof terrace with its
// washing lines, the plank, the courtyard with its tiles, arcade, fountain and orange trees, and the far flat roofs. Every number is marrakechsoukplan.js's. Fills ST.b when it loads (soukstages.js);
// souk.js calls draw(scene) inside its own withLocalUuids. Plain geometry painted one colour each and merged by bucket (hollowkit.js): a handful of meshes. No random number. Nothing casts a shadow but the trees and pots
// (the sun is low, and 4 m walls would black out the lane: the Market Square's rule).
import * as THREE from 'three';
import { ST } from './soukstages.js';
import * as P from './soukplan.js';
import * as K from './hollowkit.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { addSoukWalls } from './soukwalls.js';
import { addSoukFirstView } from './soukfirst.js';
import { addSoukShade } from './soukshade.js';
import { createSoukLife } from './souklife.js'; import { addRockAndBark } from './soukrock.js'; import { addSoukGround } from './soukground.js'; import { addSoukWind } from './soukwind.js'; import { addSoukCorners } from './soukcorners.js'; import { addSoukWater } from './soukwater.js'; // addSoukWind: the breeze (soukwind.js); addRockAndBark: the walls' rubble footing and plaster skin (soukrock.js)

const WALL = [0xb9783f, 0xb06c3a, 0xc08a50], TERRA = 0xc4683a, CREAM = 0xefd9b0, BLUE = 0x2f6f9f, TILE = 0xe6d3a8, WOOD = 0x7a5430, BRASS = 0xc9a23a, LEAF = 0x4f8a3c;
const FAR = [0xb98a5a, 0xa87a4c, 0xc29668];
const SHADE = 0xb9a98e, SUN = 0xf0d9a2; // the lane's floor: cool shade and warm bands (a painted stand-in for the stripes of sun; the real function is the next slice)
const SPICE = [0xe0a21c, 0xb8402a, 0x8a5a2a, 0x6f8f3a, 0xd9792b];

/** @type {(kit: K.Kit, M: K.Mats, bucket: string, w: number, h: number, d: number, x: number, y: number, z: number, hex: number, o?: { yaw?: number, pitch?: number, roll?: number, jit?: number, noCast?: boolean }) => void} */
const box = (kit, M, bucket, w, h, d, x, y, z, hex, o = {}) => kit.put(bucket, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex, o.jit ?? 0), { noCast: o.noCast ?? true });
/** @type {(kit: K.Kit, M: K.Mats, bucket: string, rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, hex: number, noCast?: boolean) => void} */
const cyl = (kit, M, bucket, rt, rb, h, seg, x, y, z, hex, noCast = true) => kit.put(bucket, M.paint, K.paint(K.place(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z), hex), { noCast });

/** Adds the kit's merged meshes; the ones that cast nothing are tagged noCast, so the walk's shadow sweep (render/rig.js) leaves them out too. */
function addKit(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit) {
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
}

/** A slab under the stair as a prism, `lift` taller than the stair's surface (0 for the stair itself, 0.9 for a parapet), from x0 to x0 + depth. */
function stairProfile(/** @type {number} */ x0, /** @type {number} */ depth, /** @type {number} */ lift) {
  const S = P.STAIR, u0 = -S.z0, u1 = -S.z1;
  const shape = new THREE.Shape([new THREE.Vector2(u0, 0), new THREE.Vector2(u0, lift), new THREE.Vector2(u1, S.up + lift), new THREE.Vector2(u1, 0)]);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.rotateY(Math.PI / 2); // world z = -u, world x = the extrusion
  g.translate(x0, 0, 0);
  return g;
}

function drawLane(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  box(kit, M, 'floor', 6.4, 0.03, 34, 0, 0.02, 9, SHADE); // the lane's floor in shade...
  for (let z = 26; z > -8; z -= 0.95) box(kit, M, 'bands', 6.4, 0.012, 0.95 * 0.46, 0, 0.04, z - 0.2, SUN); // ...and its warm bands (46 per cent, 0.95 m apart)
  for (const [z0, z1] of [[12.2, 26.2], [-8, -2.7], [-1.3, 9.8]]) box(kit, M, 'walls', 0.8, 4, z1 - z0, -3.6, 2, (z0 + z1) / 2, WALL[0]); // the west wall, open at the side alley and at the plank's doorway (the plank is above the wall's top)
  box(kit, M, 'walls', 0.8, 4, 34.2, 3.6, 2, 9.1, WALL[1]); // the east wall
  box(kit, M, 'walls', 7.2, 1.1, 0.8, 0, 0.55, 26.2, WALL[2]); // the gate's end: low, so the follow camera behind her sees over it
  for (let k = 0; k < 9; k++) { // beams across the lane, and between them the slats of the roof, 3.6 m up (they cast nothing)
    const z = 25.2 - k * 4;
    box(kit, M, 'slats', 7.2, 0.18, 0.22, 0, 3.7, z, WOOD, { jit: ((k * 3) % 5) - 2 }); // each beam its own weathering
  }
  for (let z = 25.5, i = 0; z > -7.5; z -= 0.95, i++) box(kit, M, 'slats', 7.2, 0.06, 0.4, 0, 3.6, z, i % 2 ? 0x8a6038 : 0x7a5430, { jit: ((i * 7) % 5) - 2 }); // slats sun-bleached or darkened one by one
}

function drawGate(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const G = P.GATE;
  // the gate's posts and arch are cut stone now (soukwalls.js: courses, voussoirs and a keystone; a plainer arch on every tier)
  // below: only the threshold, paw-high
  box(kit, M, 'walls', G.wide + 0.9, 0.2, 0.7, G.x, 0.1, G.z, TILE); // the threshold (paw-high: walked over)
}

function drawShops(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.SHOPS.forEach((s, i) => {
    const side = s.side === 'W' ? -1 : 1, cx = side * 2.8;
    box(kit, M, 'goods', 0.8, 0.85, 1.7, cx, 0.425, s.z, WOOD, { jit: i }); // the counter in the shop mouth
    box(kit, M, 'goods', 0.84, 0.06, 1.74, cx, 0.88, s.z, TERRA);
    box(kit, M, 'goods', 0.3, 0.9, 2.4, side * 3.15, 2.6, s.z, BLUE); // the shop's blue lintel and door frame
    for (let k = 0; k < 4; k++) {
      const z = s.z - 0.65 + k * 0.43;
      if (s.goods === 'spice') kit.put('goods', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.2, 0.34, 7), cx, 1.08, z), SPICE[k % SPICE.length]));
      else if (s.goods === 'dyed wool') kit.put('goods', M.paint, K.paint(K.place(new THREE.TorusGeometry(0.16, 0.08, 5, 8), cx, 1.0, z, { pitch: Math.PI / 2 }), [0x4a6a9c, 0xc45a5a, 0xe8c14a, 0x6f8f56][k]));
      else if (s.goods === 'pots') cyl(kit, M, 'goods', 0.14, 0.2, 0.34, 8, cx, 1.08, z, [0xb8763c, 0xa8683a, 0xc48a4c, 0xb8763c][k]);
      else { cyl(kit, M, 'goods', 0.014, 0.014, 0.8, 4, side * 2.75, 3.2, z, 0x4a3a28); kit.put('goods', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.16, 8, 6), side * 2.75, 2.7, z), BRASS), { noCast: true }); } // brass lamps hang from the slats
    }
  });
}

function drawStair(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const S = P.STAIR, x0 = S.x - S.w / 2;
  kit.put('stone', M.paint, K.paint(stairProfile(x0, S.w, 0), 0xc9a77c), { noCast: true });
  kit.put('stone', M.paint, K.paint(stairProfile(x0 - 0.5, 0.5, 0.9), WALL[1]), { noCast: true }); // the parapets either side
  kit.put('stone', M.paint, K.paint(stairProfile(x0 + S.w, 0.5, 0.9), WALL[1]), { noCast: true });
  box(kit, M, 'walls', 10, 3.2, 0.8, -8.6, 1.6, 9.2, WALL[2]); // the alley's north wall (the stair's own parapet takes over)
  box(kit, M, 'walls', 13.9, 1.3, 0.8, -10.55, 0.65, 12.8, WALL[0]); // its south wall: low, so the follow camera behind her at the stair's foot sees over it
  box(kit, M, 'walls', 0.8, 1.3, 2.8, -17.1, 0.65, 12, WALL[1]); // and the end behind the stair's foot
  const [c, r, a] = P.CLIMB;
  box(kit, M, 'goods', 0.9, 0.9, 0.9, -12.6, 0.45, c.z, WOOD); // the crate (0.9 m)
  box(kit, M, 'goods', 1.0, 1.8, 0.5, -12.6, 0.9, r.z, WOOD); // the jar rack (1.8 m) with jars on its shelves
  for (let k = 0; k < 4; k++) cyl(kit, M, 'goods', 0.1, 0.16, 0.32, 8, -12.6 + (k % 2 ? 0.24 : -0.24), 1.0 + Math.floor(k / 2) * 0.7 + 0.2, r.z + 0.05, 0xb8763c);
  cyl(kit, M, 'goods', 0.05, 0.05, 2.9, 5, -12.6, 1.45, a.z, WOOD); // the awning (2.9 m): a post and a striped cloth
  for (let k = 0; k < 5; k++) box(kit, M, 'goods', 0.45, 0.04, 1.6, -12.6 - 0.9 + k * 0.45, 2.9 - 0.05 * Math.abs(k - 2), a.z, k % 2 ? CREAM : BLUE, { roll: (k - 2) * 0.04 });
}

function drawRoof(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const R = P.ROOF, cx = (R.xMin + R.xMax) / 2, cz = (R.zMin + R.zMax) / 2, w = R.xMax - R.xMin, d = R.zMax - R.zMin;
  box(kit, M, 'walls', w, 0.5, d, cx, R.up - 0.25, cz, 0xd9b585); // the terrace: a flat roof of beaten clay
  box(kit, M, 'walls', w, 3.7, d, cx, 1.85 + 0.2, cz, WALL[0]); // the house under it
  const rim = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ ww, /** @type {number} */ dd) => box(kit, M, 'walls', ww, 0.4, dd, x, R.up + 0.2, z, WALL[2]);
  rim(R.xMin + 0.1, cz, 0.2, d); rim(R.xMax - 0.1, cz, 0.2, d); rim(cx, R.zMin + 0.1, w, 0.2); // the low parapet on three sides
  rim((R.xMin + P.STAIR.x - 1.2) / 2, R.zMax - 0.1, P.STAIR.x - 1.2 - R.xMin, 0.2); // the south edge, open at the stair's head and the plank
  P.woolLines().forEach((p, i) => { // the washing lines of dyed wool
    cyl(kit, M, 'goods', 0.03, 0.03, 1.8, 5, p.x - 1, R.up + 0.9, p.z, WOOD);
    cyl(kit, M, 'goods', 0.03, 0.03, 1.8, 5, p.x + 1, R.up + 0.9, p.z, WOOD);
    kit.put('goods', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.012, 0.012, 2, 4), p.x, R.up + 1.7, p.z, { roll: Math.PI / 2 }), 0x4a3a28), { noCast: true });
    box(kit, M, 'goods', 0.5 + p.s, 0.7 + hash01(p.x, p.z, 3) * 0.3, 0.06, p.x, R.up + 1.3, p.z, p.colour, { jit: i }); // a hung length of wool
  });
  for (const [x, z, hex] of [[-17.2, -9, 0xc45a5a], [-16.3, -9.6, 0x4a6a9c], [-14, -14, 0xe8c14a]]) box(kit, M, 'goods', 0.8, 0.18, 0.8, x, R.up + 0.09, z, hex, { yaw: x }); // cushions
  P.jars().slice(5).forEach((j) => drawJar(kit, M, j, R.up));
}

function drawJar(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number, s: number, colour: number }} */ j, /** @type {number} */ y) {
  cyl(kit, M, 'goods', 0.7 * j.s, 1.0 * j.s, 1.4 * j.s, 8, j.x, y + 0.7 * j.s, j.z, j.colour);
  cyl(kit, M, 'goods', 0.42 * j.s, 0.7 * j.s, 0.4 * j.s, 8, j.x, y + 1.6 * j.s, j.z, j.colour);
}

function drawPlank(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const K0 = P.PLANK, y = P.ROOF.up, len = K0.x1 - K0.x0, cx = (K0.x0 + K0.x1) / 2;
  box(kit, M, 'goods', len, 0.14, K0.wide, cx, y - 0.07, K0.z, WOOD);
  kit.put('goods', M.paint, K.paint(K.place(new THREE.CylinderGeometry(K0.ledge.r, K0.ledge.r, 0.14, 12), K0.ledge.x, y - 0.07, K0.z), WOOD), { noCast: true });
  for (const s of [-1, 1]) {
    box(kit, M, 'goods', len, 0.05, 0.05, cx, y + 0.32, K0.z + s * (K0.wide / 2 - 0.03), 0x5a3a20);
    for (let x = K0.x0 + 0.5; x < K0.x1; x += 2) box(kit, M, 'goods', 0.07, 0.34, 0.07, x, y + 0.17, K0.z + s * (K0.wide / 2 - 0.03), 0x5a3a20);
  }
  for (let a = Math.PI * 0.6; a < Math.PI * 1.45; a += 0.3) box(kit, M, 'goods', 0.07, 0.34, 0.07, K0.ledge.x + Math.cos(a) * (K0.ledge.r - 0.05), y + 0.17, K0.z + Math.sin(a) * (K0.ledge.r - 0.05), 0x5a3a20); // the ledge's rail
}

function drawFountain(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const F = P.FOUNTAIN;
  cyl(kit, M, 'tiles', 3.9, 3.9, 0.04, 8, F.x, 0.03, F.z, BLUE); // the eight-sided tiled floor round it
  cyl(kit, M, 'tiles', 3.1, 3.1, 0.05, 8, F.x, 0.05, F.z, TILE);
  kit.put('basin', M.paint, K.paint(K.place(new THREE.CylinderGeometry(F.r + 0.1, F.r + 0.2, 0.62, 12), F.x, 0.31, F.z), BLUE), { noCast: true }); // the basin: a tiled drum (a ring of colliders round it keeps her out)
  kit.put('basin', M.paint, K.paint(K.place(new THREE.TorusGeometry(F.r + 0.1, 0.12, 5, 12), F.x, 0.62, F.z, { pitch: Math.PI / 2 }), CREAM), { noCast: true }); // its lip
  kit.put('water', M.paint, K.paint(K.place(new THREE.CylinderGeometry(F.r - 0.1, F.r - 0.1, 0.04, 12), F.x, 0.62, F.z), 0x6fc3d9), { noCast: true });
  cyl(kit, M, 'basin', 0.28, 0.4, 1.2, 8, F.x, 0.6, F.z, CREAM);
  cyl(kit, M, 'basin', 0.8, 0.3, 0.2, 8, F.x, 1.25, F.z, BLUE);
  // the jet, the curtain, the foam and the rings are soukwater.js (the lazy life)
  for (let i = 0; i < 12; i++) { // star-and-square tiles of our own, in the courtyard's paving round the fountain
    const a = (i / 12) * Math.PI * 2, r = 4.8;
    box(kit, M, 'tiles', 0.9, 0.02, 0.9, F.x + Math.cos(a) * r, 0.04, F.z + Math.sin(a) * r, i % 2 ? BLUE : TERRA, { yaw: a + Math.PI / 4 });
  }
}

function drawCourtyard(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  box(kit, M, 'tiles', 18, 0.03, 20, 0, 0.02, -19, TILE); // the paved floor
  for (const s of [-1, 1]) {
    box(kit, M, 'walls', 0.8, 4, 22.7, s * 12.1, 2, -18.55, WALL[s > 0 ? 1 : 0]); // the arcade's back walls, east and west
    for (let z = -10; z > -28.5; z -= 3) { // the arcade's posts and the beam on them
      cyl(kit, M, 'walls', 0.17, 0.18, 3.2, 8, s * 10.8, 1.6, z, CREAM); // slim posts (under the 0.4 m a prop must be to need a collider)
      box(kit, M, 'walls', 0.5, 0.3, 0.5, s * 10.8, 3.3, z, TERRA);
    }
    box(kit, M, 'walls', 0.35, 0.25, 18.5, s * 10.8, 3.45, -19, TERRA);
    for (let z = -12; z > -28; z -= 5) box(kit, M, 'walls', 0.1, 2.2, 1.5, s * 11.65, 1.1, z, BLUE); // doors in the back walls
  }
  box(kit, M, 'walls', 24.8, 4, 0.8, 0, 2, -29.5, WALL[2]); // the north wall
  for (const s of [-1, 1]) box(kit, M, 'walls', 8.6, 4, 0.8, s * 7.9, 2, -7.6, WALL[s > 0 ? 1 : 0]); // the south wall either side of the lane's mouth
  for (let x = -9; x <= 9; x += 3) { cyl(kit, M, 'walls', 0.17, 0.18, 3.2, 8, x, 1.6, -28.4, CREAM); box(kit, M, 'walls', 0.5, 0.3, 0.5, x, 3.3, -28.4, TERRA); } // the north arcade's posts
  box(kit, M, 'walls', 18.5, 0.25, 0.35, 0, 3.45, -28.4, TERRA);
  for (const t of P.orangeTrees()) { // the four orange trees in their pots
    cyl(kit, M, 'trees', 0.5 * t.s, 0.38 * t.s, 0.6 * t.s, 8, t.x, 0.3 * t.s, t.z, TERRA, false);
    cyl(kit, M, 'trees', 0.07 * t.s, 0.1 * t.s, 1.4 * t.s, 6, t.x, 1.2 * t.s, t.z, WOOD, false);
    kit.put('trees', M.paint, K.paint(K.blob(t.x, 2.1 * t.s, t.z, 0.95 * t.s, 700 + Math.round(t.x * 10)), LEAF, hash01(t.x, t.z, 9) - 0.5), { noCast: false });
    for (let k = 0; k < 6; k++) { const a = k * 1.05; kit.put('trees', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.1 * t.s, 0), t.x + Math.cos(a) * 0.8 * t.s, (2.0 + (k % 3) * 0.25) * t.s, t.z + Math.sin(a) * 0.8 * t.s), t.colour), { noCast: false }); }
  }
  P.jars().slice(0, 5).forEach((j) => drawJar(kit, M, j, 0));
}

function drawFarRoofs(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (let i = 0; i < 22; i++) { // flat roofs of low houses beyond the walls, all round: positions only, no landmark
    const a = (i / 22) * Math.PI * 2 + 0.1, x = Math.cos(a) * 36, z = Math.sin(a) * 46 - 2;
    const h = 5 + hash01(i, 1, 41) * 5;
    box(kit, M, 'far', 9 + hash01(i, 2, 42) * 5, h, 9 + hash01(i, 3, 43) * 5, x, h / 2, z, FAR[i % 3], { yaw: a, jit: (i % 3) - 1 });
  }
  for (const f of P.FAR_ROOFS) box(kit, M, 'far', 10, 7, 7, f.x, 3.5, f.z, FAR[1]);
}

function draw(/** @type {THREE.Scene} */ scene, /** @type {{ quality?: unknown }} */ water = {}) {
  const M = { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, emissive: 0x4a382a }) }; // a warm glow of bounce light: the shade side of a wall is never black
  const kit = K.createKit('souk');
  drawLane(kit, M); drawGate(kit, M); drawShops(kit, M); drawStair(kit, M); drawRoof(kit, M); drawPlank(kit, M); drawFountain(kit, M); drawCourtyard(kit, M); drawFarRoofs(kit, M);
  addKit(scene, kit); addSoukGround(scene, water.quality); addSoukWalls(scene, water.quality); addSoukFirstView(scene, water.quality); addSoukShade(scene, water.quality);
}

ST.b = Object.freeze({ draw, life: (/** @type {Parameters<typeof addRockAndBark>[1] & Parameters<typeof createSoukLife>[0]} */ ctx) => addSoukCorners(addSoukWater(addSoukWind(addRockAndBark(createSoukLife(ctx), ctx), ctx), ctx), ctx) });
