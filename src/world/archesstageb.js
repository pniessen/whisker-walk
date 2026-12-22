// Arches, stage b: the drawn pieces of the place. The six fins, Balanced Rock, the freestanding arch and its frame stone, the Long Span, the Double Arch, the Peek Window, the nine dry
// potholes, the three crust gardens and their cairns, the fallen stones, the landing shelf and its cairn, the rim rocks and the north wall, and the far mountains and mesa as flat cards.
// Fills ST.b when it loads (archesstages.js); arches.js calls draw(scene) inside its own withLocalUuids. Every number is archesplan.js's; plain geometry merged by colour into a few meshes.
import * as THREE from 'three';
import { ST } from './archesstages.js';
import * as P from './archesplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { createArchesLife } from './archeslife.js';
import { withBigPlants } from './archesplants.js'; import { withWind } from './archeswind.js'; import { withFirstView } from './archesfirstview.js'; import { withUndergrowth } from './archesundergrowth.js'; import { lightArches } from './archesshade.js'; import { paintArchesGround, withArchesGround } from './archesgroundkit.js'; /** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintArchesGround>>>} */ const painted = new WeakMap(); // each build's painted red earth, tiered and dressed by that scene's life
import { archGeometry, rockBlob, disc, cairn, offPath } from './archesparts.js';
import { cliffWall } from './archeswall.js';
import { weather, layeredFin, layeredColumn, pedestalColumn, chipRock, roughArch } from './archesrock.js';

const L = P.LOOK;
const STONE = 0xc4764c; // the fallen blocks and cairns: a little lighter than the fins
const DRY = 0x9a6244, CRACK = 0x6a3e2a; // a dry pothole's floor, its cracks

function drawFins(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.FINS.forEach((f, i) => {
    const h = P.FIN_MAZE.height * (0.92 + hash01(f.x, i, 11) * 0.16);
    for (const g of [layeredFin(f.x, f.z0, f.z1, f.r, h, i)]) kit.put('fins', M.paint, weather(g, L.rock, L.rockShade, i * 1.7 + 3));
  });
}

function drawBalancedRock(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z, boulder, pedestal } = P.BALANCED_ROCK;
  const neck = pedestalColumn(x, z, 1.5, 0.82, pedestal, 4, { band: 0.55 }); // one uneven column, narrowing to the top, the rock beds cut into its surface
  kit.put('balance', M.paint, weather(neck, L.rock, L.rockShade, 7, { band: 0.4, foot: 0 }));
  kit.put('balance', M.paint, weather(layeredColumn(x + 0.1, z, 0.8, 0.7, boulder * 0.92, 9, { band: 0.6, amp: 0.1, sides: 12, y0: pedestal - 0.15, rx: 1.05, ctrl: 0.9, bulge: 0.78 }), 0xc26a44, L.rockShade, 9, { band: 0.45 })); // the 3 m boulder, in beds
}

function drawBowl(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.BOWL;
  P.bowlRim().forEach((r, i) => kit.put('rocks', M.paint, weather(chipRock(rockBlob(r.x, r.z, r.r, 30 + i), r.x, r.z, 30 + i), L.rock, L.rockShade, 30 + i, { band: 0.32 }))); // the rim: a ring of low rocks round the pale bowl floor (the ground's tint), left open where a path comes in
  const west = B.x - 7.5, mid = B.z - 1 - B.archWide / 2; // the freestanding arch: spans along z, its two legs on the west rim (the plan's colliders)
  putArch(kit, M, archGeometry(west, mid, B.archWide, B.archTall, 0.62, { depth: 1.5, yaw: Math.PI / 2 }), L.rock, 2);
  kit.put('balance', M.paint, weather(chipRock(K.place(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), B.x + 7.5, 0, B.z, { sx: 0.95, sy: 0.55, sz: 0.7 }), B.x + 7.5, B.z, 6, { band: 0.18, amp: 0.08 }), 0xd0865a, L.rockShade, 6, { band: 0.18 })); // the frame stone: worn, low, a seat
}

/** The Long Span (thin, along the north wall: its feet stand clear of the path, which runs beneath) and the Double Arch (two arches, one behind the other). */
function drawArches(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const S = P.LONG_SPAN, z = P.LONG_SPAN_FEET[0].z; // the arch stands 3 m north of the path so neither foot is in the walkway
  putArch(kit, M, archGeometry((S.minX + S.maxX) / 2, z, S.span, 9, 0.75, { depth: 1.6 }), L.rock, 5, 0.8);
  const D = P.DOUBLE_ARCH;
  putArch(kit, M, archGeometry(D.x, D.z, 4.4, 7, 0.85, { depth: 1.1 }), L.rock, 7);
  putArch(kit, M, archGeometry(D.x, D.z + 1.2, 3.6, 5.2, 0.8, { depth: 1.1 }), 0xbd6842, 8); // the second, smaller, behind it
}

function drawPeekWindow(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const W = P.PEEK_WINDOW;
  putArch(kit, M, archGeometry(W.x, W.z, W.wide + 0.4, 1.15, 0.2, { depth: 1.6, yaw: Math.PI / 2 }), 0xc9784a, 3, 0.3); // a cat-sized window of stone (0.8 m between its two feet, the plan's colliders), its opening toward the west
}

/** An arch's pieces (a foot, the crown, a foot) into the kit, striped as sandstone. */
function putArch(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.BufferGeometry[]} */ pieces, /** @type {number} */ hex, /** @type {number} */ salt, band = 0.55) {
  for (const g of pieces) kit.put('arches', M.paint, weather(roughArch(g, salt, { band }), hex, L.rockShade, salt, { band }));
}

function drawPotholes(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.potholes().forEach((p, i) => {
    kit.put('dry', M.paint, K.paint(disc(p.x, p.z, p.across / 2 + 0.18, 0.018, 16), L.rockShade, 0), { noCast: true }); // the rim, a darker lip
    kit.put('dry', M.paint, K.paint(disc(p.x, p.z, p.across / 2, 0.03, 16), DRY, hash01(p.x, p.z, 3) * 2 - 1), { noCast: true });
    for (let k = 0; k < 4; k++) { // cracked: thin dark lines across the floor
      const yaw = hash01(p.x, p.z, 40 + k) * Math.PI + k * 0.8;
      kit.put('cracks', M.paint, K.paint(K.place(new THREE.PlaneGeometry(p.across * 0.9, 0.035), p.x, 0.036, p.z, { pitch: -Math.PI / 2, yaw }), CRACK, 0), { noCast: true });
    }
    kit.put('dry', M.paint, K.paint(disc(p.x - p.across * 0.12, p.z - p.across * 0.1, p.across * 0.22, 0.034, 10), 0xb98458, i % 3 - 1), { noCast: true });
  });
}

function drawCrust(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.crustGardens().forEach((g, gi) => {
    kit.put('crust', M.paint, K.paint(disc(g.x, g.z, g.r, 0.028, 28), 0x80684f, 0), { noCast: true });
    for (let i = 0; i < 18; i++) { // the lumpy, speckled crust: small dark and paler bumps
      const a = hash01(gi, i, 90) * Math.PI * 2, rr = Math.sqrt(hash01(gi, i, 91)) * (g.r - 0.3);
      kit.put('crust', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.22 + hash01(gi, i, 92) * 0.2, 0), g.x + Math.cos(a) * rr, 0.05, g.z + Math.sin(a) * rr, { sy: 0.35 }), i % 3 ? 0x40342c : 0x86745f, hash01(gi, i, 93)), { noCast: true });
    }
    g.ring.forEach((c, i) => cairn(kit, M, c.x, c.z, c.s + 0.12, 100 + gi * 10 + i, STONE));
  });
}

function drawLanding(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const L_ = P.LANDING;
  cairn(kit, M, L_.x + 4, L_.z + 4, 0.62, 140, STONE); // its cairn (the plan's collider, 0.5 m)
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.4, 0.55, 0.3, 8), L_.x + 4, 1.55, L_.z + 4), STONE, 0.4));
}

function drawStones(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.stones().forEach((s, i) => kit.put('rocks', M.paint, weather(chipRock(rockBlob(s.x, s.z, 0.56 * s.s, 150 + i, 0.8), s.x, s.z, 150 + i, { band: 0.2 }), STONE, L.rockShade, 150 + i, { band: 0.2 })));
}

/** The edges: a 4 m north wall, shoulder-high rim rocks along the south and east, a long gentle slope up the west. Each stands just outside the walkable bounds. */
function drawEdges(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.ARCHES_BOUNDS;
  kit.put('wall', M.paint, weather(cliffWall(-66, 66, B.minZ - 0.6, 5, 0.88, 12), L.rock, L.rockShade, 12, { band: 0.88 })); // the north wall: one cliff of 5 beds, 4.4 m, its buttresses grown out of the face (archeswall.js); its toe stays outside the walkable bounds, never a drop
  for (let x = -52; x <= 52; x += 3.1) { const rz = B.maxZ + 1.5 + hash01(x, 3, 4); kit.put('rim', M.paint, weather(chipRock(rockBlob(x, rz, 1.2 + hash01(x, 5, 6) * 0.7, 200 + x, 1.15), x, rz, 200 + x), L.rock, L.rockShade, 200 + x, { band: 0.4 })); } // south rim
  for (let z = -38; z <= 38; z += 3.1) { const rx = B.maxX + 1.5 + hash01(z, 3, 4); kit.put('rim', M.paint, weather(chipRock(rockBlob(rx, z, 1.2 + hash01(z, 5, 6) * 0.7, 300 + z, 1.15), rx, z, 300 + z), L.rock, L.rockShade, 300 + z, { band: 0.4 })); } // east rim
  const slope = new THREE.PlaneGeometry(14, 100, 1, 1); // the west slope: a long gentle rise, about 11 degrees
  slope.rotateX(-Math.PI / 2);
  slope.rotateZ(-0.2);
  K.place(slope, B.minX - 7, 1.4, 0);
  kit.put('slope', M.paint, K.paint(slope.toNonIndexed(), 0xa95a38, 0));
  for (let z = -40; z <= 40; z += 5.5) { const rx = B.minX - 9 - hash01(z, 1, 7) * 4; kit.put('slope', M.paint, weather(chipRock(rockBlob(rx, z, 1.3 + hash01(z, 2, 7), 400 + z, 0.9), rx, z, 400 + z), L.rock, L.rockShade, 400 + z, { band: 0.4 })); }
}

/** Snow-topped mountains on the far north and a low mesa line round the rest: flat cards in fog, nothing to walk on. */
function drawHorizon(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (let i = 0; i < 9; i++) { // far north: a ridge of pale peaks with white caps
    const x = -105 + i * 26 + hash01(i, 1, 33) * 10, h = 24 + hash01(i, 2, 33) * 16, w = 34 + hash01(i, 3, 33) * 12, z = -118 - hash01(i, 4, 33) * 10;
    kit.put('far', M.paint, K.paint(K.place(new THREE.ConeGeometry(w / 2, h, 4, 1), x, h / 2 - 1, z, { yaw: Math.PI / 4, sz: 0.12 }), 0x9aa0b4, 0), { noCast: true });
    kit.put('far', M.paint, K.paint(K.place(new THREE.ConeGeometry(w * 0.2, h * 0.34, 4, 1), x, h * 0.83 - 1, z + 0.5, { yaw: Math.PI / 4, sz: 0.12 }), 0xf2f4f8, 0), { noCast: true });
  }
  for (let i = 0; i < 16; i++) { // a low mesa line in a ring beyond the rim
    const a = (i / 16) * Math.PI * 2 + 0.3, d = 96 + hash01(i, 1, 44) * 14, w = 26 + hash01(i, 2, 44) * 16, h = 7 + hash01(i, 3, 44) * 6;
    if (Math.sin(a) < -0.85) continue; // the mountains hold the far north
    kit.put('far', M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, 1.2), Math.cos(a) * d, h / 2 - 0.5, Math.sin(a) * d, { yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) }), 0xc58a6a, hash01(i, 4, 44) - 0.5), { noCast: true });
  }
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('archesb');
    drawFins(kit, M);
    drawBalancedRock(kit, M);
    drawBowl(kit, M);
    drawArches(kit, M);
    drawPeekWindow(kit, M);
    drawPotholes(kit, M);
    drawCrust(kit, M);
    drawLanding(kit, M);
    drawStones(kit, M);
    drawEdges(kit, M);
    drawHorizon(kit, M);
    for (const m of kit.meshes()) scene.add(m);
    lightArches(scene); // the stone's warm and cool sides, the ground's drifts and foot shade (colours only)
    const paint = paintArchesGround(scene); if (paint) painted.set(scene, paint);
  },
  colliders: () => [],
  life: withUndergrowth(withArchesGround(withFirstView(withWind(withBigPlants(createArchesLife))), painted)),
});
