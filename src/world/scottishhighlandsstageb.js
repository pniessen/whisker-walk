// Scottish Highlands, stage b: the drawn pieces of the place (every position is scottishhighlandsplan.js's): the heather slopes behind the glen, the five stepping stones, the footbridge,
// the stone bothy with its bench and peat stack, the dry-stone wall by the south gate, the ridge rocks and the far deer, the birches, the boulders and the heather tufts.
// Fills ST.b when it loads (scottishhighlandsstages.js); scottishhighlands.js calls draw(scene) inside its own withLocalUuids. Plain geometry painted one colour each and merged into a handful of meshes.
import * as THREE from 'three';
import { ST } from './scottishhighlandsstages.js';
import * as P from './scottishhighlandsplan.js';
import * as K from './hollowkit.js'; // the shared paint-place-merge kit (generic: its name is the first world's)
import * as b from './builder.js';
import { hash01 } from './hashmath.js';
import { paintScottishhighlandsGround, painted, withGround } from './scottishhighlandsground.js';

const DEER = 0x6b4a36, HEATHERS = [P.LOOK.heather, 0x7d6c88, 0x96839c];

/** Colours a painted geometry vertex by vertex: `fn(x, y, z)` gives each corner its own colour (the same spot always the same colour, so merged faces meet). Returns it. */
function tint(/** @type {THREE.BufferGeometry} */ g, /** @type {(x: number, y: number, z: number) => number} */ fn) {
  const p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { _c.setHex(fn(p.getX(i), p.getY(i), p.getZ(i))); c.setXYZ(i, _c.r, _c.g, _c.b); }
  return g;
}
const _c = new THREE.Color();
/** Colours a painted geometry face by face: `fn(x, y, z, i)` reads each triangle's middle, so a clump or a hillside is a patchwork of flat colours (heather, moss, rock), never a smooth smear. */
function tintFaces(/** @type {THREE.BufferGeometry} */ g, /** @type {(x: number, y: number, z: number, i: number) => number} */ fn) {
  const p = g.attributes.position, c = g.attributes.color;
  for (let f = 0; f < p.count / 3; f++) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) { x += p.getX(f * 3 + k) / 3; y += p.getY(f * 3 + k) / 3; z += p.getZ(f * 3 + k) / 3; }
    _c.setHex(fn(x, y, z, f));
    for (let k = 0; k < 3; k++) c.setXYZ(f * 3 + k, _c.r, _c.g, _c.b);
  }
  return g;
}
/** Pushes every corner of a geometry out or in by a seeded amount read from its own world spot (rough hillsides, never torn: one spot, one push). */
function rough(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ amt, /** @type {number} */ salt) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < 0.05) continue; // the foot stays on the ground
    const k = (hash01(Math.round(x * 10), Math.round(z * 10), salt + Math.round(y * 10)) - 0.5) * amt;
    p.setXYZ(i, x + k * 0.6, y + k, z + k * 0.6);
  }
  g.computeVertexNormals();
  return g;
}
/** A hillside's colour at a corner, blended smoothly: rough upland green at the foot, then the heather's brown with soft plum drifts, then grey crags on the high ground (broad patches, never a level band or a quilt of flat squares). */
const _h = new THREE.Color(), _k = new THREE.Color();
function hillColour(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ top) {
  const wave = Math.sin(x * 0.31 + z * 0.17) * Math.cos(z * 0.23 - x * 0.13 + y * 0.35), plum = Math.max(0, Math.sin(x * 0.19 - z * 0.27 + 1.3) * Math.cos(x * 0.11 + y * 0.5));
  const t = y / top + wave * 0.16 + (hash01(Math.round(x * 2), Math.round(z * 2), Math.round(y * 2) + 17) - 0.5) * 0.08; // a ragged height
  const foot = THREE.MathUtils.smoothstep(t, 0.08, 0.32), crag = THREE.MathUtils.smoothstep(t, 0.62, 0.86);
  _h.setHex(0x7c8a52).lerp(_k.setHex(wave > 0 ? 0x7a6a4c : 0x6f6a48), foot); // green foot into brown moor
  _h.lerp(_k.setHex(wave < -0.3 ? 0x8a5a3e : 0x7e5470), plum * 1.0 * foot * (1 - crag)); // the heather in flower, in drifts
  _h.lerp(_k.setHex(wave > 0.2 ? 0x938f86 : 0x7e7b74), crag); // grey crag and scree up top
  const sc = CRAG.y - y, scree = sc > 0 && x > CRAG.x - 1 ? THREE.MathUtils.smoothstep(1.2 + sc * 0.55 - Math.abs(z - CRAG.z), 0, 1.4) : 0; // a pale fan of scree spilling down below the crag
  if (scree > 0) _h.lerp(_k.setHex(hash01(Math.round(x * 3), Math.round(z * 3), Math.round(y * 3) + 29) > 0.5 ? 0xa29e94 : 0x8c887f), scree * 0.8);
  const cloud = Math.sin(x * 0.043 + z * 0.031 + 0.7) * Math.cos(z * 0.052 - x * 0.021 + 0.4); // broad, slow cloud shadows lying over the slopes
  _h.lerp(_k.setHex(0x4a4e46), THREE.MathUtils.smoothstep(cloud, 0.3, 0.62) * 0.34);
  return _h.getHex();
}
/** The crag on the west slope's glen-facing side (its rocks, and the scree fan below it in hillColour). */
const CRAG = { x: -42.5, y: 6.4, z: -12 };

/** The heather slopes: broad, rough hills well outside the walkable glen (the east and west sides, and a ridge behind the north), so the place sits in a bowl; then the far blue hills beyond. */
function drawSlopes(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const hills = [];
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) hills.push({ x: sx * (52 + hash01(i, sx, 11) * 5), z: -48 + i * 17 + hash01(i, sx, 12) * 4, r: 15 + hash01(i, sx, 13) * 4, sy: 0.5 + hash01(i, sx, 17) * 0.3 });
  for (let i = 0; i < 3; i++) hills.push({ x: -30 + i * 30 + hash01(i, 0, 14) * 6, z: -54 - hash01(i, 0, 15) * 4, r: 16, sy: 0.55 + hash01(i, 0, 18) * 0.25 });
  hills.forEach((h, i) => {
    const g = rough(K.paint(K.place(new THREE.SphereGeometry(h.r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), h.x, -0.05, h.z, { sy: h.sy, sz: 1.25, yaw: hash01(i, 2, 19) }), P.LOOK.heather, 0), 1.6, 20 + i);
    kit.put('slope', M.paint, tint(g, (x, y, z) => hillColour(x, y, z, h.r * h.sy)));
  });
  { // a long ridge spine behind the north hills, its crest dark heather against the far blue
    const g = rough(K.paint(K.place(new THREE.SphereGeometry(14, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), 6, -0.4, -70, { sx: 4.2, sy: 1.25, sz: 0.9 }), 0x6e6a58, 0), 2.2, 33);
    kit.put('slope', M.paint, tint(g, (gx, y, gz) => { const c = _h.setHex(0x6a6656).lerp(_k.setHex(0x7a8296), THREE.MathUtils.smoothstep(y, 4, 16) * 0.55); return (hash01(Math.round(gx / 3), Math.round(gz / 3), 34) > 0.6 ? c.lerp(_k.setHex(0x55524a), 0.3) : c).getHex(); }), { noCast: true });
  }
  for (let i = 0; i < 5; i++) { // the far hills: big, soft and blue with distance, past the glen's own slopes
    const x = -88 + i * 44 + hash01(i, 3, 21) * 10, z = -96 + hash01(i, 4, 22) * 10, r = 34 + hash01(i, 5, 23) * 10;
    const g = rough(K.paint(K.place(new THREE.SphereGeometry(r, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), x, -0.5, z, { sy: 0.45 + hash01(i, 6, 24) * 0.2, sx: 1.4 }), 0x8a9ab4, 0), 3, 40 + i);
    kit.put('slope', M.paint, tint(g, (gx, y) => (y > r * 0.36 ? 0x98a6bc : (Math.round(gx) & 1) ? 0x8494ae : 0x8898b0)), { noCast: true });
  }
  for (let i = 0; i < 4; i++) { // the farthest layer: low, pale and bluest, almost sky
    const x = -120 + i * 80 + hash01(i, 7, 25) * 20, z = -150 - hash01(i, 8, 26) * 14, r = 54 + hash01(i, 9, 27) * 12;
    const g = rough(K.paint(K.place(new THREE.SphereGeometry(r, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2), x, -1, z, { sy: 0.36 + hash01(i, 10, 28) * 0.12, sx: 1.3 }), 0xaab6ca, 0), 3, 60 + i);
    kit.put('slope', M.paint, tint(g, (gx, y) => (y > r * 0.24 ? 0xb6c0d2 : 0xa8b4c8)), { noCast: true });
  }
  for (let i = 0; i < 6; i++) { // the crag's rocks, half sunk in the west slope above its scree
    const s = 1.3 + hash01(i, 1, 35) * 1.1, g = rough(K.paint(K.place(new THREE.DodecahedronGeometry(s, 0), CRAG.x - 1.5 + hash01(i, 2, 36) * 2.4, CRAG.y + (hash01(i, 3, 37) - 0.4) * 2.2, CRAG.z + (i - 2.5) * 1.3, { sy: 1.3, yaw: i * 1.3 }), 0x8a877e, hash01(i, 4, 38) * 2 - 1), 0.25, 39 + i);
    kit.put('rock', M.paint, tint(g, (gx, y, gz) => (hash01(Math.round(gx * 2), Math.round(y * 2), Math.round(gz * 2) + 41) > 0.82 ? 0xb4b08a : y < CRAG.y - 0.6 ? 0x6e6b64 : 0x8e8b82)));
  }
}


/** The five broad flat stones over the burn: each as wide as its deck, so a cat on a deck stands on a stone. */
function drawStones(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.STONE_DECKS.forEach((d, i) => {
    const cx = (d.minX + d.maxX) / 2, cz = (d.minZ + d.maxZ) / 2, hw = (d.maxX - d.minX) / 2, hd = (d.maxZ - d.minZ) / 2;
    const g = rough(K.paint(K.place(new THREE.CylinderGeometry(1, 1.06, 0.22, 9), cx, 0.07, cz, { sx: hw, sz: hd, yaw: i * 0.7 }), P.LOOK.stone, 0), 0.05, 72 + i);
    const r2 = (/** @type {number} */ x, /** @type {number} */ z) => ((x - cx) / hw) ** 2 + ((z - cz) / hd) ** 2; // 0 at the middle, 1 at the rim
    kit.put('stones', M.paint, tint(g, (x, y, z) => (y < 0.1 ? 0x5e5b54 : r2(x, z) > 0.8 && hash01(Math.round(x * 6), Math.round(z * 6), 73) > 0.45 ? 0x6f7a50 : hash01(Math.round(x * 5), Math.round(z * 5), 74 + i) > 0.5 ? 0x9a958a : 0x88847a))); // wet dark sides, moss at the rim, a mottled dry top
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
  kit.put('walls', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.34, 0.26, 0.34), H.maxX - 0.7, wallH + 1.78, cz), 0x8a5a44, 0)); // its clay pot
  kit.put('roof', M.paint, K.paint(K.place(new THREE.BoxGeometry(w + 0.6, 0.12, 0.3), cx, wallH + rise + 0.04, cz), 0x4a4f52, 0)); // the ridge cap
  for (const qx of [H.minX - 0.03, H.maxX + 0.03]) for (const qz of [H.minZ - 0.03, H.maxZ + 0.03]) for (let r = 0; r < 4; r++) { // big pale corner stones, long and short in turn, from the plinth to the eaves (above a cat's head: the room's colliders stop short of its corners)
    const long = (r + (qx > cx ? 1 : 0)) % 2, sx = long ? 0.6 : 0.3, sz = long ? 0.3 : 0.6;
    kit.put('walls', M.paint, K.paint(K.place(new THREE.BoxGeometry(sx, 0.4, sz), qx + (qx > cx ? -1 : 1) * (sx / 2 - 0.15), 0.68 + r * 0.44, qz + (qz > cz ? -1 : 1) * (sz / 2 - 0.13)), 0x9c978c, hash01(r, qx > cx ? 1 : 0, 93) * 2 - 1));
  }
  for (let r = 0; r < 4; r++) kit.put('walls', M.paint, K.paint(K.place(new THREE.BoxGeometry(w - 0.6, 0.05, 0.04), cx, 0.55 + r * 0.45, H.maxZ + 0.02), 0x6e6a62, 0)); // dark mortar lines along the south face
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

/** The old field wall across the west lawn: one rough stone run per post (lower beside its two fallen gaps), a coping stone on each, and two tall slabs for the squeeze stile where the trail runs through. */
function drawFieldWall(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const W = P.FIELD_WALL, posts = P.fieldWallPosts().filter((p) => p.x !== W.stileX), has = (/** @type {number} */ x) => posts.some((p) => Math.abs(p.x - x) < 0.01);
  posts.forEach((p, i) => {
    const end = !has(p.x - 1) || !has(p.x + 1), h = (end ? 0.46 : 0.7) + hash01(i, 1, 91) * 0.16;
    kit.put('drystone', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.08, h, 0.6), p.x, h / 2, p.z + (hash01(i, 2, 92) - 0.5) * 0.06, { yaw: (hash01(i, 3, 93) - 0.5) * 0.08 }), P.LOOK.wall, hash01(i, 4, 94) * 2 - 1));
    if (!end || hash01(i, 5, 95) > 0.5) kit.put('drystone', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.86, 0.16, 0.42), p.x + (hash01(i, 6, 96) - 0.5) * 0.12, h + 0.07, p.z, { yaw: (hash01(i, 7, 97) - 0.5) * 0.3 }), P.LOOK.stone, hash01(i, 8, 98) * 2 - 1)); // a coping stone
  });
  [W.toX + 0.2, W.stileX].forEach((x, i) => kit.put('drystone', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.26, 1.15, 0.52), x, 0.57, W.z, { yaw: (i - 0.5) * 0.1 }), 0x8a867c, i * 0.6 - 0.3))); // the stile's two standing slabs
}

/** The far ridge: grey rocks in a line, and the three red deer standing behind them (flat dark shapes: they never come near). */
function drawRidge(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.DEER_RIDGE.rocks.forEach((r, i) => kit.put('rock', M.paint, K.paint(K.place(new THREE.DodecahedronGeometry(r.r, 0), r.x, r.r * 0.45, r.z, { sy: 0.8, yaw: i }), P.LOOK.stone, hash01(i, 1, 51) * 2 - 1)));
  P.DEER_RIDGE.deer.forEach((d) => {
    kit.put('deer', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.3, 0.6, 0.4), d.x, 1.1, d.z, { yaw: 0.2 }), DEER, 0));
    for (const lx of [-0.5, 0.5]) kit.put('deer', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.1, 0.85, 0.12), d.x + lx, 0.45, d.z), DEER, -0.5));
  }); // (their necks, heads and antlers lift slowly: scottishhighlandslife.js)
}

/** The few birches (white trunks with dark marks, light airy crowns of small leafy clumps) and the scattered boulders, mossy on their tops. */
function drawScatter(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.birches().forEach((t, i) => {
    const trunk = K.paint(K.place(new THREE.CylinderGeometry(0.1 * t.s, 0.17 * t.s, 3.4 * t.s, 6, 10), t.x, 1.7 * t.s, t.z, { yaw: t.yaw }), P.LOOK.birch, 0);
    kit.put('birch', M.paint, tint(trunk, (x, y, z) => (y < 0.25 * t.s ? 0x4a4438 : hash01(Math.round(y * 12), Math.round((Math.atan2(z - t.z, x - t.x) + 4) * 2), 125 + i) > 0.66 ? 0x2e2c2a : hash01(Math.round(y * 7), i, 126) > 0.8 ? 0xb8b2a6 : P.LOOK.birch))); // white bark with black lenticel marks and grey bands
    const light = new THREE.Color(t.colour).offsetHSL(0.01, 0.05, 0.08).getHex();
    for (let k = 0; k < 6; k++) { // six small leafy clumps, loose and open (a birch is airy, never a ball)
      const a = t.yaw + k * 1.05, d = k ? 0.5 + hash01(i, k, 122) * 0.45 : 0, y = (2.6 + hash01(i, k, 123) * 1.3) * t.s;
      const g = K.paint(K.blob(t.x + Math.cos(a) * d * t.s, y, t.z + Math.sin(a) * d * t.s, (0.55 + hash01(i, k, 124) * 0.25) * t.s, 120 + i * 7 + k, { detail: 0, squash: 0.8 }), t.colour, hash01(i, k, 121) * 2 - 1);
      kit.put('crown', M.paint, tint(g, (x, gy) => (gy > y ? light : t.colour)));
    }
  });
  const corners = P.WATER_CORNERS;
  corners.forEach(([cx, cz], i) => { // low flat bank stones heaped in each inside corner where two waters meet, so no water meets the grass in a right angle
    if (P.pathGap(cx, cz) < 1.2) return;
    for (let k = 0; k < 3; k++) {
      const a = hash01(i, k, 141) * Math.PI * 2, d = k ? 0.5 + hash01(i, k, 142) * 0.5 : 0, r = 0.42 - k * 0.07;
      const g = K.paint(K.place(K.blob(0, 0, 0, r, 150 + i * 3 + k, { detail: 0, squash: 0.45 }), cx + Math.cos(a) * d, 0.02, cz + Math.sin(a) * d, { sx: 1.3, yaw: a }), P.LOOK.stone, 0);
      kit.put('boulder', M.paint, tintFaces(g, (x, y, z, f) => (y > 0.12 && hash01(f, i, 143) > 0.55 ? 0x6f7d4e : hash01(f, k, 144) > 0.5 ? 0x8a867c : 0x777570)));
    }
  });
  P.boulders().forEach((t, i) => {
    const g = K.paint(K.place(new THREE.DodecahedronGeometry(0.55 * t.s, 0), t.x, 0.25 * t.s, t.z, { sy: 0.7, yaw: t.yaw }), P.LOOK.stone, hash01(i, 1, 131) * 2 - 1);
    kit.put('boulder', M.paint, tint(g, (x, y, z) => { const l = hash01(Math.round(x * 7), Math.round(y * 7) + Math.round(z * 7) * 31, 133); return l > 0.9 ? 0xc0a84a : l > 0.68 ? 0xb8b48a : y > 0.48 * t.s ? 0x7a8a5a : hash01(Math.round(x * 9), Math.round(z * 9), 132) > 0.5 ? 0x8c887e : 0x9e9a90; })); // lichen spots, pale and a rare yellow, over moss and grey
  });
}

import { createScottishhighlandsLife } from './scottishhighlandslife.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/scottishhighlands.js';

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('scottishhighlandsb');
    drawSlopes(kit, M);
    drawFieldWall(kit, M);
    drawStones(kit, M);
    drawBridge(scene, kit, M);
    drawBothy(kit, M);
    drawGateWall(kit, M);
    drawRidge(kit, M);
    drawScatter(kit, M);
    for (const m of kit.meshes()) scene.add(m);
    const paint = paintScottishhighlandsGround(scene); // the glen floor's painted grounds (no new meshes)
    if (paint) painted.set(scene, paint);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createScottishhighlandsLife>[0]} */ ctx) => withGround(createScottishhighlandsLife(ctx), ctx),
});
