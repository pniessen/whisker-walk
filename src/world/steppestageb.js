// The Steppe, stage b: the drawn pieces of the place (the landing holds the sky, the grass, the river and the tracks): the three round felt tents and the felt rack, the two lone trees with their
// springs and stones, the ford's flat stones and the cairn on the rise. Plain geometry from the plan (steppeplan.js), merged by colour into a handful of meshes; fills ST.b when it loads (steppestages.js).
// Nothing real is named or drawn; the cairn is a stack of flat stones with a strip of plain undyed felt on a pole, no more.
import * as THREE from 'three';
import { ST } from './steppestages.js';
import * as P from './steppeplan.js';
import * as K from './hollowkit.js';
import { steppeY } from './steppeground.js';
import { createSteppeLife } from './steppelife.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/steppe.js';
import { paintSteppe, withSteppeMeadow } from './steppemeadow.js';

const FELT = 0xece6d6, HEM = 0xb8ad94, ROOF = 0xe2d9c2, ROPE = 0x8a6a48, DOOR = 0x5e4430, RED = 0xa8402c, WOOD = 0x6b4a2e;
const BARK = 0x6e5a42, LEAF = [0x7c9a4a, 0x8aa656, 0x6f8e44];
const STONE = [0x9a968c, 0xa8a398, 0x8c8880];
const TAU = Math.PI * 2;
const POOL = Object.freeze({ deep: 0x5f8299, shallow: 0x9fb6b4, lip: 0x76835a }); // the springs: the river's deep and shallow water, and a damp lip

/** A round felt tent: the wall (open-ended: its caps are never seen), a darker hem at the grass, three rope bands, the roof tied down by four ropes over it to the wall, the smoke ring, and the door's dark flap in a plain wooden frame. */
/** @param {K.Kit} kit @param {K.Mats} M @param {typeof P.TENTS[number]} t */
function drawTent(kit, M, t) {
  const R = 3.2; // 6.4 m across at the base
  kit.put('felt', M.paint, K.paint(K.place(new THREE.CylinderGeometry(R, R, 1.5, 16, 1, true), t.x, 0.75, t.z), FELT, 0));
  kit.put('felt', M.paint, K.paint(K.place(new THREE.CylinderGeometry(R + 0.03, R + 0.05, 0.32, 16, 1, true), t.x, 0.16, t.z), HEM, 0)); // the hem: the felt's lower edge, a shade darker where it meets the grass
  kit.put('felt', M.paint, K.paint(K.place(new THREE.ConeGeometry(R + 0.2, 1.55, 16, 1, true), t.x, 1.5 + 0.775, t.z), ROOF, 0.3)); // the roof to one point: 3 m in all
  for (const y of [0.55, 1.0, 1.42]) kit.put('rope', M.paint, K.paint(K.place(new THREE.CylinderGeometry(R + 0.04, R + 0.04, 0.09, 16, 1, true), t.x, y, t.z), ROPE, 0)); // the rope bands round the wall
  const slope = Math.atan2(1.55, R + 0.2), run = (R + 0.2 - 0.7) / Math.cos(slope), mid = 0.7 + (R + 0.2 - 0.7) / 2;
  for (let i = 0; i < 4; i++) { // the four ropes that tie the roof down, from the smoke ring to the wall's edge
    const a = t.yaw + Math.PI / 4 + (i * Math.PI) / 2;
    kit.put('rope', M.paint, K.paint(K.place(new THREE.BoxGeometry(run, 0.05, 0.09), t.x + Math.sin(a) * mid, 1.5 + 1.55 * (1 - mid / (R + 0.2)) + 0.03, t.z + Math.cos(a) * mid, { yaw: a - Math.PI / 2, roll: -slope }), ROPE, 0));
  }
  kit.put('rope', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.55, 0.7, 0.16, 10, 1, true), t.x, 3.02, t.z), ROPE, 0)); // the smoke ring at the top
  const dx = Math.sin(t.yaw), dz = Math.cos(t.yaw);
  for (const side of [-1, 1]) kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.12, 1.42, 0.08), t.x + dx * (R + 0.01) + dz * side * 0.56, 1.11, t.z + dz * (R + 0.01) - dx * side * 0.56, { yaw: t.yaw }), WOOD, 0)); // the plain wooden door frame: two thin posts (a post, not a slab, to the walk)
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.34, 0.12, 0.1), t.x + dx * (R + 0.01), 1.76, t.z + dz * (R + 0.01), { yaw: t.yaw }), WOOD, 0)); // and the lintel over the flap, a little proud of the posts
  kit.put('door', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.0, 1.25, 0.1), t.x + dx * (R + 0.04), 1.15, t.z + dz * (R + 0.04), { yaw: t.yaw }), DOOR, 0)); // the door's dark felt flap, hung from the wall's top and facing the camp's middle (its hem clear of the grass, so it is cloth to look at, not a wall to walk into)
}

/** The felt rack: two posts, a crossbar and strips of red felt hung over it. */
/** @param {K.Kit} kit @param {K.Mats} M */
function drawRack(kit, M) {
  const { x, z, len, yaw } = P.RACK;
  const at = (/** @type {number} */ along) => [x + Math.cos(yaw) * along, z - Math.sin(yaw) * along];
  for (const s of [-1, 1]) { const [px, pz] = at((s * len) / 2); kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.07, 0.09, 2.2, 6), px, 1.1, pz), WOOD, 0)); }
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(len, 0.1, 0.1), x, 2.15, z, { yaw }), WOOD, 0));
  for (let i = 0; i < 5; i++) { // strips of red felt, a little different in length
    const [px, pz] = at(-len / 2 + 0.4 + (i * (len - 0.8)) / 4);
    const h = 1.1 + (i % 2) * 0.25;
    kit.put('red', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.6, h, 0.05), px, 2.1 - h / 2, pz, { yaw }), RED, (i % 3) * 0.2 - 0.2));
  }
}

/** A lone tree: a strong trunk and a broad round crown of three leaf masses. */
/** @param {K.Kit} kit @param {K.Mats} M @param {{ x: number, z: number, s: number }} t @param {number} salt */
function drawTree(kit, M, t, salt) {
  kit.put('bark', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.2 * t.s, 0.3 * t.s, 2.6 * t.s, 7), t.x, 1.3 * t.s, t.z), BARK, 0));
  LEAF.forEach((c, i) => {
    const a = (i / LEAF.length) * TAU + salt;
    kit.put('leaf', M.paint, K.paint(K.blob(t.x + Math.cos(a) * 0.9 * t.s, (3.0 + 0.35 * i) * t.s, t.z + Math.sin(a) * 0.9 * t.s, 1.5 * t.s, salt * 7 + i), c, i * 0.3 - 0.3));
  });
}

/** A spring: a rounded pool (a squared circle that still covers the plan's 5 m square, the walk's water footprint), deeper in the middle, a damp lip round it and low stones on the rim. */
/** @param {K.Kit} kit @param {K.Mats} M @param {typeof P.SPRINGS[number]} s */
function drawSpring(kit, M, s) {
  const cx = (s.minX + s.maxX) / 2, cz = (s.minZ + s.maxZ) / 2;
  kit.put('water', M.paint, springPool(cx, cz, (s.maxX - s.minX) / 2), { noCast: true });
  const f = P.FLAT_STONE;
  for (let i = 0; i < 9; i++) { // low stones on the rim, uneven in size and spacing, clear of the flat stone
    const a = (i / 9) * TAU + Math.sin(i * 2.1 + cx) * 0.25;
    const [ux, uz] = squircle(a), r = 3.3 + (i % 3) * 0.08;
    const x = cx + ux * r, z = cz + uz * r;
    if (Math.hypot(x - f.x, z - f.z) < f.r + 0.6) continue;
    const k = 0.75 + ((i * 7) % 5) * 0.12;
    kit.put('stone', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.3 * k, 6, 4), x, 0.06, z, { sy: 0.5, sx: 1.2, yaw: a }), STONE[i % 3], i * 0.1 - 0.5));
  }
}

/** The unit direction of a squared circle (|x|^4 + |z|^4 = 1) at angle `a`. @param {number} a @returns {[number, number]} */
function squircle(a) {
  const c = Math.cos(a), s = Math.sin(a), k = Math.pow(c ** 4 + s ** 4, -0.25);
  return [c * k, s * k];
}

/** The pool: a deep middle, the water's shallow edge 3 m out on the squared circle (its corners past the footprint's), and a damp lip to 3.5 m. One flat fan of rings, vertex coloured. @param {number} cx @param {number} cz @param {number} half */
function springPool(cx, cz, half) {
  const N = 20, R = [[0, 0.045, POOL.deep], [half * 0.6, 0.045, POOL.deep], [half * 1.2, 0.04, POOL.shallow], [half * 1.4, 0.03, POOL.lip]];
  const tone = R.map(([, , hex]) => new THREE.Color(hex));
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const at = (/** @type {number} */ ring, /** @type {number} */ j) => { const [ux, uz] = squircle((j / N) * TAU); const w = 1 + (ring > 1 ? Math.sin(j * 1.9 + cx) * 0.03 : 0); pos.push(cx + ux * R[ring][0] * w, R[ring][1], cz + uz * R[ring][0] * w); col.push(tone[ring].r, tone[ring].g, tone[ring].b); };
  for (let j = 0; j < N; j++) {
    at(0, j); at(1, j + 1); at(1, j); // the middle fan
    for (let ring = 1; ring < R.length - 1; ring++) { at(ring, j); at(ring + 1, j + 1); at(ring + 1, j); at(ring, j); at(ring, j + 1); at(ring + 1, j + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** The ford's flat stones: low discs on the river (not solid), under the ford path. */
/** @param {K.Kit} kit @param {K.Mats} M */
function drawFord(kit, M) {
  P.fordStones().forEach((s, i) => kit.put('stone', M.paint, K.paint(K.place(new THREE.CylinderGeometry(s.r, s.r * 1.05, 0.1, 7), s.x, 0.06, s.z), STONE[i % 3], (i % 4) * 0.15 - 0.2)));
}

/** The flat stone at hollow B's spring: ankle high, solid. */
/** @param {K.Kit} kit @param {K.Mats} M */
function drawFlatStone(kit, M) {
  const f = P.FLAT_STONE;
  kit.put('stone', M.paint, K.paint(K.place(new THREE.SphereGeometry(f.r, 9, 5), f.x, 0, f.z, { sy: 0.4 }), STONE[1], 0));
}

/** The cairn on the rise: flat stones stacked about 2 m high, and one strip of plain undyed felt on a pole. A view; nothing to press. */
/** @param {K.Kit} kit @param {K.Mats} M */
function drawCairn(kit, M) {
  const { x, z } = P.CAIRN;
  const y0 = steppeY(x, z) - 0.1; // seated a little into the rise
  const slabs = [[1.0, 0.36], [0.86, 0.3], [0.92, 0.32], [0.7, 0.3], [0.78, 0.28], [0.52, 0.3], [0.4, 0.26]]; // [radius, thickness]: an uneven heap of flat stones, wider in the middle than a tidy tower
  let y = y0;
  slabs.forEach(([r, h], i) => {
    kit.put('cairn', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r * 0.92, r, h, 7), x + Math.sin(i * 2.3) * 0.12, y + h / 2, z + Math.cos(i * 1.7) * 0.12, { yaw: i * 1.3, sx: 1 + Math.sin(i * 1.1) * 0.12, sz: 1 - Math.sin(i * 1.1) * 0.12 }), STONE[i % 3], i * 0.12 - 0.3));
    y += h * 0.9;
  });
  kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.03, 0.04, 3, 5), x, y0 + 1.5 + 0.9, z), WOOD, 0));
} // the strip of plain undyed felt on the pole moves in the wind, so the life draws it (steppelife.js)

const painted = new WeakMap(); // the painted grass per scene, handed to that scene's life (which owns its tier and its dispose)
ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene) {
    const pg = paintSteppe(scene);
    if (pg) painted.set(scene, pg);
    const M = K.hollowMaterials();
    const kit = K.createKit('steppe');
    for (const t of P.TENTS) drawTent(kit, M, t);
    drawRack(kit, M);
    drawTree(kit, M, P.TREE_A, 1);
    drawTree(kit, M, P.TREE_B, 2);
    for (const s of P.SPRINGS) drawSpring(kit, M, s);
    drawFord(kit, M);
    drawFlatStone(kit, M);
    drawCairn(kit, M);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createSteppeLife>[0] & { tier?: unknown }} */ ctx) => withSteppeMeadow(createSteppeLife(ctx), ctx, (ctx.scene && painted.get(ctx.scene)) ?? null),
});
