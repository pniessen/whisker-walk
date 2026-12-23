// The Steppe, stage b: the drawn pieces of the place (the landing holds the sky, the grass, the river and the tracks): the three round felt tents and the felt rack, the two lone trees with their
// springs and stones, the ford's flat stones and the cairn on the rise. Plain geometry from the plan (steppeplan.js), merged by colour into a handful of meshes; fills ST.b when it loads (steppestages.js).
// Nothing real is named or drawn; the cairn is a stack of flat stones with a strip of plain undyed felt on a pole, no more.
import * as THREE from 'three';
import { ST } from './steppestages.js';
import * as P from './steppeplan.js';
import * as K from './hollowkit.js';
import { steppeY } from './steppeground.js';
import { createSteppeLife } from './steppelife.js';
import { paintSteppe, withSteppeMeadow } from './steppemeadow.js';

const FELT = 0xece6d6, ROOF = 0xe2d9c2, ROPE = 0x8a6a48, DOOR = 0x5e4430, RED = 0xa8402c, WOOD = 0x6b4a2e;
const BARK = 0x6e5a42, LEAF = [0x7c9a4a, 0x8aa656, 0x6f8e44];
const STONE = [0x9a968c, 0xa8a398, 0x8c8880];
const TAU = Math.PI * 2;

/** @param {K.Kit} kit @param {K.Mats} M @param {typeof P.TENTS[number]} t */
function drawTent(kit, M, t) {
  const R = 3.2; // 6.4 m across at the base
  kit.put('felt', M.paint, K.paint(K.place(new THREE.CylinderGeometry(R, R, 1.5, 14), t.x, 0.75, t.z), FELT, 0));
  kit.put('felt', M.paint, K.paint(K.place(new THREE.ConeGeometry(R + 0.2, 1.55, 14), t.x, 1.5 + 0.775, t.z), ROOF, 0.3)); // the roof to one point: 3 m in all
  kit.put('rope', M.paint, K.paint(K.place(new THREE.CylinderGeometry(R + 0.04, R + 0.04, 0.12, 14), t.x, 1.0, t.z), ROPE, 0)); // the rope band round the wall
  kit.put('rope', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.55, 0.7, 0.16, 10), t.x, 3.02, t.z), ROPE, 0)); // the smoke ring at the top
  kit.put('door', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.0, 1.25, 0.1), t.x + Math.sin(t.yaw) * (R + 0.02), 1.15, t.z + Math.cos(t.yaw) * (R + 0.02), { yaw: t.yaw }), DOOR, 0)); // the door's dark felt flap, hung from the wall's top and facing the camp's middle (its hem clear of the grass, so it is cloth to look at, not a wall to walk into)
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

/** A spring: a square of pale water the plan's size (the walk's water footprint), a ring of low stones round it. */
/** @param {K.Kit} kit @param {K.Mats} M @param {typeof P.SPRINGS[number]} s */
function drawSpring(kit, M, s) {
  const cx = (s.minX + s.maxX) / 2, cz = (s.minZ + s.maxZ) / 2;
  kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(s.maxX - s.minX, s.maxZ - s.minZ), cx, 0.04, cz, { pitch: -Math.PI / 2 }), P.LOOK.water, 0), { noCast: true });
  for (let i = 0; i < 10; i++) { // low stones on the rim, spaced round the square's edge
    const u = (i / 10) * 4, side = Math.floor(u), f = u - side;
    const hx = (s.maxX - s.minX) / 2 + 0.25, hz = (s.maxZ - s.minZ) / 2 + 0.25;
    const [dx, dz] = [[-hx + 2 * hx * f, -hz], [hx, -hz + 2 * hz * f], [hx - 2 * hx * f, hz], [-hx, hz - 2 * hz * f]][side];
    kit.put('stone', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.28, 6, 4), cx + dx, 0.08, cz + dz, { sy: 0.5 }), STONE[i % 3], i * 0.1 - 0.5));
  }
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
