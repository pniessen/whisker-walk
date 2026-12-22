// Scottish Highlands, stage b: the drawn pieces of the place (every position is scottishhighlandsplan.js's): the heather slopes behind the glen, the five stepping stones, the footbridge,
// the stone bothy with its bench and peat stack, the dry-stone wall by the south gate, the ridge rocks and the far deer, the birches, the boulders and the heather tufts.
// Fills ST.b when it loads (scottishhighlandsstages.js); scottishhighlands.js calls draw(scene) inside its own withLocalUuids. Plain geometry painted one colour each and merged into a handful of meshes.
import * as THREE from 'three';
import { ST } from './scottishhighlandsstages.js';
import * as P from './scottishhighlandsplan.js';
import * as K from './hollowkit.js'; // the shared paint-place-merge kit (generic: its name is the first world's)
import * as b from './builder.js';
import { hash01 } from './hashmath.js';

const DEER = 0x6b4a36, HEATHERS = [P.LOOK.heather, 0x7d6c88, 0x96839c];

/** The heather slopes: broad low mounds well outside the walkable glen (the east and west sides, and a ridge behind the north), so the place sits in a bowl. */
function drawSlopes(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const hills = [];
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) hills.push({ x: sx * (52 + hash01(i, sx, 11) * 5), z: -48 + i * 17 + hash01(i, sx, 12) * 4, r: 15 + hash01(i, sx, 13) * 4 });
  for (let i = 0; i < 3; i++) hills.push({ x: -30 + i * 30 + hash01(i, 0, 14) * 6, z: -54 - hash01(i, 0, 15) * 4, r: 16 });
  hills.forEach((h, i) => kit.put('slope', M.paint, K.paint(K.place(new THREE.SphereGeometry(h.r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), h.x, -0.05, h.z, { sy: 0.4 }), HEATHERS[i % 3], hash01(i, 1, 16) * 2 - 1)));
}

/** Heather tufts on the two slopes and the loch's banks: little low blobs, never on a trail, the water, the bothy or a collider. */
function drawHeather(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.SCOTTISHHIGHLANDS_BOUNDS, solid = P.scottishhighlandsColliders();
  let n = 0;
  for (let i = 0; i < 400 && n < 90; i++) {
    const x = B.minX + 1.5 + hash01(i, 1, 41) * (B.maxX - B.minX - 3), z = B.minZ + 4 + hash01(i, 2, 42) * (B.maxZ - B.minZ - 8);
    if (Math.abs(x - 2) < 15 && hash01(i, 3, 43) < 0.8) continue; // thick on the slopes, a few on the floor
    if (P.pathGap(x, z) < 1 || P.inWater(x, z) || P.zoneAt(x, z) === 'bothy' || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8)) continue;
    if (P.WATERS.some((w) => x > w.minX - 1 && x < w.maxX + 1 && z > w.minZ - 1 && z < w.maxZ + 1)) continue;
    n += 1;
    kit.put('heather', M.paint, K.paint(K.blob(x, 0.12, z, 0.4 + hash01(i, 4, 44) * 0.3, 60 + i, { detail: 0, squash: 0.7 }), HEATHERS[i % 3], hash01(i, 5, 45) * 2 - 1), { noCast: true });
  }
}

/** The five broad flat stones over the burn: each as wide as its deck, so a cat on a deck stands on a stone. */
function drawStones(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.STONE_DECKS.forEach((d, i) => {
    const cx = (d.minX + d.maxX) / 2, cz = (d.minZ + d.maxZ) / 2, hw = (d.maxX - d.minX) / 2, hd = (d.maxZ - d.minZ) / 2;
    kit.put('stones', M.paint, K.paint(K.place(new THREE.CylinderGeometry(1, 1.06, 0.22, 9), cx, 0.07, cz, { sx: hw, sz: hd, yaw: i * 0.7 }), P.LOOK.stone, hash01(i, 1, 71) * 2 - 1));
  });
}

/** The footbridge over the loch's neck: a plank deck on low posts with a rail each side. */
function drawBridge(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const d = P.BRIDGE_DECK, z = (d.minZ + d.maxZ) / 2;
  scene.add(b.plankBridge(d.minX, z, d.maxX, z, d.maxZ - d.minZ, 0.1, 0.16));
  for (const side of [d.minZ + 0.06, d.maxZ - 0.06]) {
    kit.put('rail', M.paint, K.paint(K.place(new THREE.BoxGeometry(d.maxX - d.minX, 0.07, 0.07), (d.minX + d.maxX) / 2, 0.75, side), 0x7a5a3a, 0));
    for (let x = d.minX + 0.2; x <= d.maxX - 0.1; x += 1.9) kit.put('rail', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.1, 0.8, 0.1), x, 0.4, side), 0x6b4a2e, 0));
  }
}

/** The bothy: one stone room with dark slab roof, a plain door, two lit windows, a chimney, a lamp bracket by the door, a peat stack and a bench facing the loch. */
function drawBothy(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const H = P.BOTHY.hut, cx = (H.minX + H.maxX) / 2, cz = (H.minZ + H.maxZ) / 2, w = H.maxX - H.minX, d = H.maxZ - H.minZ, wallH = 2.2;
  kit.put('walls', M.paint, K.paint(K.place(new THREE.BoxGeometry(w, wallH, d), cx, wallH / 2, cz), P.LOOK.wall, 0));
  kit.put('walls', M.paint, K.paint(K.place(new THREE.BoxGeometry(w + 0.2, 0.3, d + 0.2), cx, 0.15, cz), P.LOOK.stone, 0.5)); // a darker plinth of bigger stones
  const rise = 0.96, half = d / 2 + 0.25;
  for (const s of [-1, 1]) kit.put('roof', M.paint, K.paint(K.place(new THREE.BoxGeometry(w + 0.5, 0.14, 2.0), cx, wallH + rise / 2 + 0.02, cz + s * (half - 0.5) * 0.98, { pitch: s * 0.5 }), P.LOOK.roof, s * 0.4));
  const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise + 0.05)]);
  for (const ex of [H.minX + 0.02, H.maxX - 0.18]) {
    const g = new THREE.ExtrudeGeometry(gable, { depth: 0.16, bevelEnabled: false });
    kit.put('walls', M.paint, K.paint(K.place(g.translate(0, 0, 0), ex, wallH, cz + 0, { yaw: Math.PI / 2 }), P.LOOK.wall, -0.3));
  }
  kit.put('walls', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.55, 1.3, 0.55), H.maxX - 0.7, wallH + 1.0, cz), P.LOOK.stone, 0)); // the chimney
  const faceX = H.minX - 0.04; // the west face, toward the trail and the loch
  const doorZ = P.BOTHY.porch.z;
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.1, 1.7, 0.95), faceX, 0.85, doorZ), 0x6b4a2e, 0)); // the plain wooden door
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.16, 0.08, 1.2), faceX - 0.02, 1.76, doorZ), 0x5a3e28, 0)); // its lintel board
  kit.put('step', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.7, 0.1, 1.3), faceX - 0.3, 0.05, doorZ), P.LOOK.stone, 0.3)); // the doorstep
  const arm = P.BOTHY.lanternHook;
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.4, 0.06, 0.06), H.minX - 0.2, 1.9, arm.z), 0x2c2a28, 0)); // the lamp bracket (the lantern itself is a later slice)
  for (const x of [cx - 1.1, cx + 1.1]) kit.put('glow', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.7, 0.6, 0.06), x, 1.35, H.maxZ + 0.03), 0xffe3a0, 0)); // the two lit windows, on the south face
  for (const x of [cx - 1.1, cx + 1.1]) kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.82, 0.72, 0.04), x, 1.35, H.maxZ + 0.015), 0x4a3a2c, 0));
  const S = P.PEAT_STACK; // stacked peat blocks, three courses
  for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row; k++) kit.put('peat', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.34, 0.22, 0.5), S.x - 0.45 + row * 0.2 + k * 0.38, 0.11 + row * 0.23, S.z + (k % 2) * 0.05, { yaw: hash01(row, k, 91) * 0.3 }), 0x4a3526, hash01(k, row, 92) * 2 - 1));
  const Bn = P.BENCH; // a bench facing the loch (west): its seat runs north-south
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.45, 0.07, 1.8), Bn.x, 0.5, Bn.z), 0x8a6a44, 0));
  for (const dz of [-0.75, 0.75]) kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.4, 0.5, 0.08), Bn.x, 0.25, Bn.z + dz), 0x6b4a2e, 0));
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.06, 0.4, 1.8), Bn.x + 0.22, 0.75, Bn.z), 0x8a6a44, 0));
}

/** The low dry-stone wall beside the south gate: one run of rough stones along the posts' line. */
function drawGateWall(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.gatePosts().forEach((p, i) => {
    kit.put('drystone', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.62, 0.62 + hash01(i, 1, 81) * 0.14, 1.12), p.x, 0.34, p.z, { yaw: (hash01(i, 2, 82) - 0.5) * 0.2 }), P.LOOK.wall, hash01(i, 3, 83) * 2 - 1));
    kit.put('drystone', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.46, 0.2, 0.9), p.x, 0.75 + hash01(i, 4, 84) * 0.04, p.z + 0.1), P.LOOK.stone, hash01(i, 5, 85) * 2 - 1)); // a capstone
  });
}

/** The far ridge: grey rocks in a line, and the three red deer standing behind them (flat dark shapes: they never come near). */
function drawRidge(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.DEER_RIDGE.rocks.forEach((r, i) => kit.put('rock', M.paint, K.paint(K.place(new THREE.DodecahedronGeometry(r.r, 0), r.x, r.r * 0.45, r.z, { sy: 0.8, yaw: i }), P.LOOK.stone, hash01(i, 1, 51) * 2 - 1)));
  P.DEER_RIDGE.deer.forEach((d, i) => {
    kit.put('deer', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.3, 0.6, 0.4), d.x, 1.1, d.z, { yaw: 0.2 }), DEER, 0));
    for (const lx of [-0.5, 0.5]) kit.put('deer', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.1, 0.85, 0.12), d.x + lx, 0.45, d.z), DEER, -0.5));
    kit.put('deer', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.2, 0.7, 0.2), d.x + 0.7, 1.5, d.z, { roll: -0.4 }), DEER, 0));
    kit.put('deer', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.4, 0.2, 0.2), d.x + 0.95, 1.85, d.z), DEER, 0.3));
    kit.put('deer', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.12, 0.5, 4), d.x + 0.9 + (i % 2) * 0.05, 2.15, d.z), 0x4a3a2c, 0)); // antlers, low and plain
  });
}

/** The few birches (white trunks, soft green crowns) and the scattered boulders. */
function drawScatter(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.birches().forEach((t, i) => {
    kit.put('birch', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1 * t.s, 0.17 * t.s, 3.4 * t.s, 6), t.x, 1.7 * t.s, t.z, { yaw: t.yaw }), P.LOOK.birch, 0));
    for (const [dx, dy, dz, r] of [[0, 3.6, 0, 1.1], [0.55, 3.1, 0.3, 0.8], [-0.5, 3.0, -0.4, 0.85]]) kit.put('crown', M.paint, K.paint(K.blob(t.x + dx * t.s, dy * t.s, t.z + dz * t.s, r * t.s, 120 + i), t.colour, hash01(i, 1, 121) * 2 - 1));
  });
  P.boulders().forEach((t, i) => kit.put('boulder', M.paint, K.paint(K.place(new THREE.DodecahedronGeometry(0.55 * t.s, 0), t.x, 0.25 * t.s, t.z, { sy: 0.7, yaw: t.yaw }), P.LOOK.stone, hash01(i, 1, 131) * 2 - 1)));
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('scottishhighlandsb');
    drawSlopes(kit, M);
    drawHeather(kit, M);
    drawStones(kit, M);
    drawBridge(scene, kit, M);
    drawBothy(kit, M);
    drawGateWall(kit, M);
    drawRidge(kit, M);
    drawScatter(kit, M);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => [],
});
