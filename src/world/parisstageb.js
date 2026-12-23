// The Zinc Quays, stage b: the drawn pieces of the place beyond the land itself: the plane trees, the eight booksellers' boxes, the street and bridge lamps, the benches, the carousel and the pond, the cafe terrace,
// the bakery and the mansard block with its zinc roof, the moored barge, the walls at the edge, and the far cards (a skyline in haze and the tower, plain and unlit). Fills ST.b when it loads (parisstages.js);
// paris.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number, no light, no emissive anything.
import * as THREE from 'three';
import { ST } from './parisstages.js';
import * as P from './parisplan.js';
import * as K from './hollowkit.js';
import { parisMaterials, box, lamp, planeTree, addKit } from './pariskit.js';
import { drawFar } from './parisfar.js'; import { drawLawn, drawLawnGround } from './parislawn.js'; // the tower's lawn to the west
import { createParisLife } from './parislife.js'; import { addAir } from './parisair.js'; import * as RB from './parisrockbark.js'; import { addParisLight } from './parislight.js'; import { addWater } from './pariswater.js'; // the rock-and-bark beauty pass; the light-and-colour pass
import { addParisDetail } from './parisdetail.js'; import { addWild } from './parislifewild.js'; import { addTower } from './paristowerlife.js';
import { drawCrowns, limeWall, tickCrowns } from './parisplants.js'; import { drawUndergrowth, tickUndergrowth } from './parisundergrowth.js';
import { paintParisGround, withGround } from './parisground.js';
import { addFirstView } from './parisfirst.js';
import { addWind } from './pariswind.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/paris.js';

const QY = P.LEVELS.quayY;
const CREAM = 0xe3d3ae, ZINC = P.LOOK.zinc, IRON = 0x3b4a44, GREEN = 0x2f6b4a, PINK = 0xe9b8bd, WHITE = 0xf3eee0, WOOD = 0x8a6a48;
/** @typedef {K.Kit} Kit */
/** @typedef {ReturnType<typeof parisMaterials>} Mats */
const yAt = (/** @type {number} */ z) => (z > P.LEVELS.quayEdgeZ ? QY : 0);

/** A roof prism: a triangle (z, y) pulled along x. Foot on `y0`, ridge at `y1` above the middle of zA..zB. */
function prism(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ key, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ zA, /** @type {number} */ zB, /** @type {number} */ zR, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ hex) {
  const sh = new THREE.Shape([new THREE.Vector2(zA, y0), new THREE.Vector2(zB, y0), new THREE.Vector2(zR, y1)]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(x1, 0, 0);
  kit.put(key, M.paint, K.paint(g, hex, 0));
}

function drawTrees(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Set<string>} */ done) { // the old whole tree only where no kit tree stands (parisplants.js)
  for (const t of P.planeTrees()) if (!done.has(`${t.x},${t.z}`)) planeTree(kit, M, t.x, yAt(t.z), t.z, t.s, t.colour);
}

/** The eight booksellers' boxes on the shelf: a dark-green body, a lid on top (shut: the cat hops onto it in a later slice), a brass clasp and a hinge. */
function drawBoxes(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const top = P.SHELF.h;
  for (const o of P.BOXES) {
    box(kit, M, 'boxes', o.x, top, o.z, 1.9, 0.78, 0.86, 0x2f6b4a);
    prism(kit, M, 'boxes', o.x - 1.0, o.x + 1.0, o.z - 0.5, o.z + 0.5, o.z, top + 0.78, top + 1.0, 0x24533a); // the lid, a shallow ridge
    box(kit, M, 'boxes', o.x, top + 0.45, o.z + 0.45, 0.2, 0.16, 0.05, 0xc9a24a); // the clasp, on the side she sees from the towpath
    box(kit, M, 'boxes', o.x, top, o.z + 0.44, 1.9, 0.07, 0.04, 0x1f4a33); // a dark foot rail
  }
}

function drawLamps(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const l of P.QUAY_LAMPS) lamp(kit, M, l.x, QY, l.z, 3.2);
  for (const l of P.FOOTBRIDGE.lamps) lamp(kit, M, l.x, P.bridgeY(l.z), l.z, 2.6);
}

function drawBenches(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const b of P.BENCHES) {
    const y = yAt(b.z);
    box(kit, M, 'cafe', b.x, y + 0.42, b.z, 1.5, 0.07, 0.5, WOOD);
    box(kit, M, 'cafe', b.x, y + 0.75, b.z - 0.22, 1.5, 0.3, 0.06, WOOD);
    for (const s of [-1, 1]) box(kit, M, 'cafe', b.x + s * 0.62, y, b.z, 0.12, 0.42, 0.46, 0x9a8f7a);
  }
}

/** The carousel: a pink-and-cream round, a canopy with a ring of round white lamps, eight poles and eight small horses (the ride itself is a later slice). */
function drawCarousel(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const C = P.CAROUSEL;
  kit.put('cafe', M.paint, K.paint(K.place(new THREE.CylinderGeometry(C.r, C.r + 0.1, 0.3, 24), C.x, 0.15, C.z), PINK, 0));
  kit.put('cafe', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.35, 0.35, 3.2, 10), C.x, 1.9, C.z), WHITE, 0));
  kit.put('cafe', M.paint, K.paint(K.place(new THREE.ConeGeometry(C.r + 0.3, 1.3, 24), C.x, 4.15, C.z), PINK, 0));
  kit.put('cafe', M.paint, K.paint(K.place(new THREE.CylinderGeometry(C.r + 0.3, C.r + 0.3, 0.25, 24), C.x, 3.4, C.z), WHITE, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, x = C.x + Math.cos(a) * (C.r - 0.7), z = C.z + Math.sin(a) * (C.r - 0.7);
    kit.put('cafe', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.04, 0.04, 3.1, 5), x, 1.85, z), 0xd9c9a4, 0));
    kit.put('cafe', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.34, 0.5, 0.9), x, 1.15, z, { yaw: -a }), WHITE, 0)); // a horse's body
    kit.put('cafe', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.22, 0.4, 0.3), x + Math.sin(a) * 0.5, 1.45, z - Math.cos(a) * 0.5, { yaw: -a }), WHITE, 0)); // its head
    kit.put('glow', M.glow, K.paint(K.place(new THREE.SphereGeometry(0.16, 8, 6), C.x + Math.cos(a + 0.2) * (C.r + 0.25), 3.3, C.z + Math.sin(a + 0.2) * (C.r + 0.25)), WHITE, 0), { noCast: true });
  }
}

function drawPond(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const O = P.POND;
  kit.put('walls', M.paint, K.paint(K.place(new THREE.TorusGeometry(O.r + 0.2, 0.22, 6, 24), O.x, 0.18, O.z, { pitch: Math.PI / 2 }), 0xcbbf9f, 0));
  kit.put('water', M.water, K.paint(K.place(new THREE.CircleGeometry(O.r, 24), O.x, 0.2, O.z, { pitch: -Math.PI / 2 }), P.LOOK.water), { noCast: true });
  kit.put('walls', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.18, 0.28, 1.1, 8), O.x, 0.6, O.z), 0xcbbf9f, 0));
  kit.put('walls', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.8, 0.3, 0.2, 12), O.x, 1.1, O.z), 0xcbbf9f, 0));
}

/** The cafe terrace: six round tables, twelve bistro chairs, and an awning of pink and cream stripes on four posts. */
function drawCafe(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const t of P.CAFE.tables) {
    kit.put('cafe', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 14), t.x, 0.78, t.z), WHITE, 0));
    kit.put('cafe', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.05, 0.08, 0.76, 6), t.x, 0.38, t.z), IRON, 0));
    for (const s of [-1, 1]) { // two chairs, one each side along z
      box(kit, M, 'cafe', t.x, 0.42, t.z + s * 0.62, 0.4, 0.04, 0.4, 0x7a5a3a);
      box(kit, M, 'cafe', t.x, 0.46, t.z + s * 0.8, 0.4, 0.4, 0.04, 0x7a5a3a);
      for (const q of [-1, 1]) box(kit, M, 'cafe', t.x + q * 0.17, 0, t.z + s * 0.62, 0.04, 0.42, 0.04, IRON);
    }
  }
  const px = P.CAFE.posts.map((p) => p.x), pz = P.CAFE.posts.map((p) => p.z);
  const x0 = Math.min(...px) - 0.6, x1 = Math.max(...px) + 0.6, z0 = Math.min(...pz) - 0.6, z1 = Math.max(...pz) + 0.6;
  const n = 10, w = (x1 - x0) / n;
  for (let i = 0; i < n; i += 2) kit.put('cafe', M.paint, K.paint(K.place(new THREE.BoxGeometry(w, 0.06, z1 - z0), x0 + w * (i + 0.5), 2.75, (z0 + z1) / 2), PINK, 0)); // slats of pink with the sky between (an open canopy: the camera looks down through it)
  for (const p of P.CAFE.posts) kit.put('trunks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.07, 0.07, 2.75, 6), p.x, 1.375, p.z), IRON, 0));
}

/** A row of windows (dark, with pale shutters) and a door, on the face of a building at z `zf`, looking north (-z). */
function facade(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ cx, /** @type {number} */ w, /** @type {number} */ zf, /** @type {number} */ y, /** @type {number} */ n, /** @type {number} */ face) {
  for (let i = 0; i < n; i++) {
    const x = cx - w / 2 + ((i + 0.5) * w) / n;
    box(kit, M, 'cafe', x, y + 0.9, zf + face * 0.02, 1.0, 1.4, 0.06, 0x35404a);
    for (const s of [-1, 1]) box(kit, M, 'cafe', x + s * 0.68, y + 0.85, zf + face * 0.04, 0.32, 1.5, 0.06, 0x6f8f7a);
  }
}

/** The bakery (a cream house with a low zinc roof, a striped awning over its door) and the mansard block (cream walls, a zinc terrace along its front, a steep zinc roof to a ridge, dormers and a row of chimney pots). */
function drawTown(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const Bk = P.BAKERY, Mn = P.MANSARD, hb = 3.6;
  box(kit, M, 'walls', Bk.x, QY, Bk.z, Bk.w, hb, Bk.d, CREAM);
  prism(kit, M, 'zinc', Bk.x - Bk.w / 2 - 0.3, Bk.x + Bk.w / 2 + 0.3, Bk.z - Bk.d / 2 - 0.3, Bk.z + Bk.d / 2 + 0.3, Bk.z, QY + hb, QY + hb + 1.6, ZINC);
  const fz = Bk.z - Bk.d / 2;
  box(kit, M, 'cafe', Bk.x, QY, fz - 0.03, 1.1, 2.1, 0.08, 0x8a3b3b); // the door
  for (let i = 0; i < 6; i++) box(kit, M, 'cafe', Bk.x - 1.5 + i * 0.6, QY + 2.45, fz - 0.7, 0.6, 0.05, 1.4, i % 2 ? WHITE : 0xd9a05a);
  facade(kit, M, Bk.x + 2.3, 2.6, fz, QY + 0.7, 1, -1);
  facade(kit, M, Bk.x - 2.6, 2.4, fz, QY + 0.7, 1, -1);
  box(kit, M, 'walls', Bk.x + 2.6, QY + hb + 1.0, Bk.z + 1.2, 0.7, 2.0, 0.7, 0xb0745a); // its chimney
  // the mansard block
  const x0 = Mn.x - Mn.w / 2, x1 = Mn.x + Mn.w / 2, z0 = Mn.z - Mn.d / 2, z1 = Mn.z + Mn.d / 2, wall = P.ZINC_ROOF.terraceY, ridge = P.ZINC_ROOF.ridgeY;
  box(kit, M, 'walls', Mn.x, QY, Mn.z, Mn.w, wall, Mn.d, CREAM);
  facade(kit, M, Mn.x, Mn.w - 1.6, z0, QY + 0.5, 6, -1);
  box(kit, M, 'zinc', Mn.x, QY + wall, z0 + 1.3, Mn.w + 0.2, 0.12, 2.6, ZINC); // the zinc terrace along the front, with an iron rail
  for (let i = 0; i <= 12; i++) box(kit, M, 'trunks', x0 + (i * Mn.w) / 12, QY + wall + 0.12, z0 + 0.1, 0.05, 0.9, 0.05, IRON);
  box(kit, M, 'trunks', Mn.x, QY + wall + 0.95, z0 + 0.1, Mn.w, 0.05, 0.05, IRON);
  prism(kit, M, 'zinc', x0 - 0.1, x1 + 0.1, z0 + 2.6, z1 + 0.1, (z0 + 2.6 + z1) / 2 - 0.5, QY + wall + 0.1, QY + ridge, ZINC);
  for (let i = 0; i < P.ZINC_ROOF.dormers; i++) { // dormers on the front slope
    const dx = x0 + (Mn.w * (i + 0.5)) / P.ZINC_ROOF.dormers, dz = z0 + 4.4, dy = QY + wall + 0.1 + ((ridge - wall - 0.1) * (dz - (z0 + 2.6))) / (((z0 + 2.6 + z1) / 2 - 0.5) - (z0 + 2.6));
    box(kit, M, 'walls', dx, dy - 0.2, dz, 1.4, 1.5, 1.2, CREAM);
    box(kit, M, 'cafe', dx, dy + 0.1, dz - 0.62, 0.8, 0.8, 0.05, 0x35404a);
    prism(kit, M, 'zinc', dx - 0.85, dx + 0.85, dz - 0.75, dz + 0.75, dz, dy + 1.3, dy + 1.9, ZINC);
  }
  for (let i = 0; i < 12; i++) { // the chimney pots along the ridge
    const cx = x0 + 1 + (i * (Mn.w - 2)) / 11, cz = (z0 + 2.6 + z1) / 2 - 0.5;
    kit.put('zinc', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 6), cx, QY + ridge + 0.3, cz + (i % 2 ? 0.2 : -0.2)), 0xb0745a, i * 0.1));
  }
}

function drawBarge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.BARGE;
  box(kit, M, 'cafe', B.x, 0.0, B.z, 9, 0.9, 2.4, 0x2f4a4a, B.yaw);
  box(kit, M, 'cafe', B.x - 0.5, 0.9, B.z, 3.4, 1.3, 1.8, 0xd9cfae, B.yaw);
  box(kit, M, 'cafe', B.x - 0.5, 2.2, B.z, 3.8, 0.1, 2.2, 0x8a3b3b, B.yaw);
  box(kit, M, 'cafe', B.x + 3, 0.9, B.z, 2.2, 0.35, 1.5, 0x6b5a3a, B.yaw); // a heap of crates
}

/** The edge: a hedge to the north, a stone wall to the east and south (the mansard block's back), and a wall of lime trees to the west: nothing real to walk out through. */
function drawEdges(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Set<string>} */ done) {
  const B = P.PARIS_BOUNDS;
  box(kit, M, 'leaves', 0, 0, B.minZ - 1.4, 2 * B.maxX + 8, 2.6, 2.4, 0x4f7a3f);
  box(kit, M, 'walls', B.maxX + 1.4, 0, 0, 2.4, 3.6, 2 * B.maxZ + 8, 0xb7a98c);
  box(kit, M, 'walls', 0, 0, B.maxZ + 1.4, 2 * B.maxX + 8, 3.7 + 2.0, 2.4, 0xb7a98c);
  for (const t of limeWall()) if (!done.has(`${t.x},${t.z}`)) planeTree(kit, M, t.x, yAt(t.z), t.z, t.s, 0x8aa65a);
  box(kit, M, 'walls', B.minX - 1.0, 0, (P.NORTH_WALL.z + B.maxZ + 4) / 2, 0.8, 1.2, B.maxZ + 4 - P.NORTH_WALL.z, 0xb7a98c); // the quays' west wall only: north of the river the lawn runs on
}

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintParisGround>>>} */ const painted = new WeakMap(); // each build's painted lawn (parisground.js), tiered and dressed by that scene's life

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality, /** @type {boolean} */ reducedMotion) {
    drawLawnGround(scene); const paint = paintParisGround(scene); // the lawn's ground first, so it keeps the plain grass
    if (paint) painted.set(scene, paint);
    const M = parisMaterials();
    const kit = K.createKit('parisb');
    const done = drawCrowns(scene, quality, reducedMotion);
    drawTrees(kit, M, done);
    drawBoxes(kit, M);
    drawLamps(kit, M);
    drawBenches(kit, M);
    drawCarousel(kit, M);
    drawPond(kit, M);
    drawCafe(kit, M);
    drawTown(kit, M);
    drawBarge(kit, M);
    drawEdges(kit, M, done);
    drawFar(kit, M); drawLawn(kit, M, scene);
    addKit(scene, kit); RB.draw(scene); drawUndergrowth(scene, quality, reducedMotion);
  },
  colliders: () => [], // every solid thing is parisplan.js's quaysColliders(), which paris.js hands the walk
  life: (/** @type {Parameters<typeof createParisLife>[0]} */ ctx) => { RB.thin(ctx.scene, ctx.tier); return addTower(addWild(addWater(addParisLight(withGround(addAir(addFirstView(/** @type {ReturnType<typeof createParisLife>} */ (/** @type {unknown} */ (addWind(/** @type {Parameters<typeof addWind>[0]} */ (addParisDetail(createParisLife({ ...ctx, onFrame: (t, cat) => { tickCrowns(t, cat); tickUndergrowth(t, cat); } }), ctx)), ctx))), ctx), ctx), ctx, painted.get(ctx.scene) ?? null), ctx), ctx), ctx), ctx); }, // the wild animals (parislifewild.js), the iron tower (paristowerlife.js), the landmark-and-walls detail, the breeze, the far view's cloud shadows, and the painted ground's tier and stones (parisground.js); the trees' clock is handed in (the story reads parislife.js, so it is not imported there)
});
