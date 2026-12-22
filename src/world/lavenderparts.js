// LAVENDER VALLEY: THE DRAWN STRUCTURES (slice 1). The stone farmhouse with blue shutters and its courtyard, the drying barn with its racks of purple bunches, the hidden hive's old olive behind its
// rosemary hedge and low wall, the view bench, the cypresses, olives and the plane tree, and the painted hilltop village on its hill. Painted one colour each and merged by bucket (hollowkit.js);
// every number is the plan's; the little jitter is hash01 of a piece's own place. The bees, the apprentice and the hum are slice 2.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { blob, paint, place } from './hollowkit.js';
import { box } from './lavenderland.js';
import * as P from './lavenderplan.js';

/** @typedef {import('./lavenderland.js').Kit} Kit */
/** @typedef {import('./lavenderland.js').Mats} Mats */
/** @typedef {{ y: (x: number, z: number) => number }} Ground */
const WOOD = 0x9a7650, WOOD_DARK = 0x6e5238, LIME = 0xe6dcc4, TILE = 0xb5694a, BLUE = 0x4f73a8, HEDGE = [0x5f7a52, 0x6b8759];

/** A gable roof's solid: a triangle (width `d` across, `h` high) extruded `w` along x, its eaves at `y`, centred on (cx, cz). */
function gable(/** @type {number} */ cx, /** @type {number} */ y, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h) {
  const s = new THREE.Shape();
  s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2);
  g.rotateY(Math.PI / 2);
  g.translate(cx, y, cz);
  return g;
}

/** The farmhouse: walls of pale stone, a hipped tile roof, blue shutters, a door on the north face where the track ends, and the courtyard's well and lavender pots. */
export function drawFarmhouse(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Ground} */ ground) {
  const F = P.FARMHOUSE, y = ground.y(F.x, F.z), W = 5, D = 3.6, H = 3;
  kit.put('solid', M.paint, paint(place(box(W, H, D), F.x, y + H / 2, F.z), LIME));
  kit.put('solid', M.paint, paint(place(new THREE.ConeGeometry(1, 1.5, 4).rotateY(Math.PI / 4), F.x, y + H + 0.75, F.z, { sx: (W + 0.8) / Math.SQRT2, sz: (D + 0.8) / Math.SQRT2 }), TILE));
  kit.put('solid', M.paint, paint(place(box(0.5, 1.2, 0.5), F.x + 1.2, y + H + 0.9, F.z - 0.6), 0xcfc4a8)); // a chimney
  for (const side of [1, -1]) { // the two faces: south (windows with blue shutters) and north (the door, one window)
    const z = F.z + side * (D / 2 + 0.03);
    for (const dx of side > 0 ? [-1.5, 0, 1.5] : [1.4]) {
      kit.put('glass', M.paint, paint(place(box(0.7, 0.9, 0.06), F.x + dx, y + 1.9, z), 0x3a4452), { noCast: true });
      for (const s of [-1, 1]) kit.put('shutter', M.paint, paint(place(box(0.38, 0.95, 0.06), F.x + dx + s * 0.55, y + 1.9, z + side * 0.02), BLUE), { noCast: true });
    }
  }
  for (const side of [-1, 1]) { // the two ends: a window each, with its blue shutters
    const x = F.x + side * (W / 2 + 0.03);
    kit.put('glass', M.paint, paint(place(box(0.06, 0.9, 0.7), x, y + 1.9, F.z), 0x3a4452), { noCast: true });
    for (const s of [-1, 1]) kit.put('shutter', M.paint, paint(place(box(0.06, 0.95, 0.38), x + side * 0.02, y + 1.9, F.z + s * 0.55), BLUE), { noCast: true });
  }
  kit.put('door', M.paint, paint(place(box(0.95, 1.9, 0.08), F.x - 1.6, y + 0.95, F.z - D / 2 - 0.04), WOOD_DARK), { noCast: true });
  kit.put('door', M.paint, paint(place(box(1.5, 0.12, 0.6), F.x - 1.6, y + 0.06, F.z - D / 2 - 0.3), 0xbfb7a6), { noCast: true }); // the doorstep
  // the courtyard: a well (a ring of stone, two posts and a little roof) and five pots of lavender
  const wx = F.x + 4.2, wz = F.z + 2.6;
  kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.62, 0.68, 0.8, 10), wx, y + 0.4, wz), P.LOOK.stone));
  kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.4, 0.4, 0.04, 10), wx, y + 0.78, wz), 0x3a4a4a), { noCast: true });
  for (const s of [-1, 1]) kit.put('solid', M.paint, paint(place(box(0.1, 1.6, 0.1), wx + s * 0.6, y + 1.5, wz), WOOD_DARK));
  kit.put('solid', M.paint, paint(place(box(1.6, 0.08, 0.9), wx, y + 2.35, wz, { roll: 0 }), WOOD));
  kit.put('solid', M.paint, paint(place(new THREE.ConeGeometry(1, 0.5, 4), wx, y + 2.65, wz, { sx: 1.0, sz: 0.6, yaw: Math.PI / 4 }), TILE));
  for (let i = 0; i < 5; i++) {
    const px = F.x - 3.2 + i * 0.75, pz = F.z - D / 2 - 1.3 - (i % 2) * 0.35;
    kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.22, 0.16, 0.34, 8), px, y + 0.17, pz), TILE));
    kit.put('bloom', M.paint, paint(place(new THREE.ConeGeometry(0.28, 0.42, 6), px, y + 0.52, pz), P.LOOK.lavender, hash01(px, pz, 21) - 0.5), { noCast: true });
  }
}

/** The drying barn: a gable roof on eight posts (open sides), and three racks of purple bunches hanging inside, in the middle where the plan's collider stands. */
export function drawBarn(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Ground} */ ground) {
  const b = P.BARN, y = ground.y(b.x, b.z), hw = b.w / 2 - 0.4, hd = b.d / 2 - 0.4, top = 3.6;
  for (const x of [-hw, -hw / 3, hw / 3, hw]) for (const z of [-hd, hd]) kit.put('solid', M.paint, paint(place(box(0.28, top, 0.28), b.x + x, y + top / 2, b.z + z), WOOD_DARK, hash01(x, z, 22) - 0.5));
  kit.put('solid', M.paint, paint(gable(b.x, y + top, b.z, b.w + 0.8, b.d + 1.0, 2.2), TILE));
  kit.put('solid', M.paint, paint(place(box(b.w, 0.2, 0.2), b.x, y + top - 0.1, b.z - hd), WOOD));
  kit.put('solid', M.paint, paint(place(box(b.w, 0.2, 0.2), b.x, y + top - 0.1, b.z + hd), WOOD));
  for (const z of [-2.4, 0, 2.4]) { // a rack: a beam with bunches hung by their stalks, tips down
    kit.put('solid', M.paint, paint(place(box(8, 0.1, 0.1), b.x, y + 2.7, b.z + z), WOOD));
    for (let x = -3.8; x <= 3.8; x += 0.42) {
      const j = hash01(x, z, 23);
      kit.put('bloom', M.paint, paint(place(new THREE.ConeGeometry(0.13, 0.75, 5).rotateX(Math.PI), b.x + x, y + 2.25 - j * 0.1, b.z + z), j > 0.5 ? P.LOOK.lavender : 0x9a8ac4, j - 0.5), { noCast: true });
    }
  }
  kit.put('flat', M.paint, paint(place(box(b.w - 0.6, 0.04, b.d - 0.6), b.x, y + 0.04, b.z), 0xc9b98f), { noCast: true }); // the swept floor
  kit.put('door', M.paint, paint(place(box(1.5, 0.12, 0.8), P.LAVENDERVALLEY_POIS[3].x + 0.4, y + 0.06, P.LAVENDERVALLEY_POIS[3].z + 0.2), 0xbfb7a6), { noCast: true }); // the barn's doorstep, where the track ends
}

/** The hidden hive: the old olive with its dark hollow facing the lane, behind a rosemary hedge and a low dry-stone wall, each with a gap where the lane passes. */
export function drawHive(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Ground} */ ground) {
  const o = P.hiveOlive(), y = ground.y(o.x, o.z);
  kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.5, 0.78, 2.0, 8), o.x, y + 1.0, o.z, { roll: 0.08 }), 0x6e5f4c));
  kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.2, 0.34, 1.7, 6), o.x - 0.4, y + 2.4, o.z + 0.2, { roll: 0.5 }), 0x6e5f4c));
  kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 6), o.x + 0.4, y + 2.4, o.z - 0.2, { roll: -0.5 }), 0x6e5f4c));
  for (const [dx, dy, dz, r] of [[0, 3.5, 0, 1.9], [-1.4, 3.1, 0.5, 1.4], [1.3, 3.0, -0.6, 1.5], [0.2, 4.1, 0.2, 1.2]]) kit.put('canopy', M.paint, paint(blob(o.x + dx, y + dy, o.z + dz, r, 24 + Math.round(dx * 3)), 0x8a9c76));
  kit.put('hollow', M.paint, paint(place(new THREE.SphereGeometry(0.34, 8, 6), o.x + 0.62, y + 0.9, o.z, { sx: 0.4, sy: 1.3 }), 0x2a241c), { noCast: true });
  const h = P.rosemaryHedge(), w = P.lowWall();
  for (const c of P.hedgeRun()) { // the same rings the walk collides with: a gap where the lane passes
    const y = ground.y(c.x, c.z), j = hash01(c.x, c.z, 25);
    if (c.kind === 'hedge') kit.put('canopy', M.paint, paint(blob(c.x, y + h.h * 0.5, c.z, 0.64, 26 + Math.round(c.z), { squash: 0.8 }), HEDGE[j > 0.5 ? 1 : 0], j - 0.5));
    else kit.put('solid', M.paint, paint(place(box(0.55, w.h, 1.0), c.x, y + w.h / 2, c.z), P.LOOK.stone, j - 0.5));
  }
}

/** The view bench on the top terrace: a seat and a back on the south side, so whoever sits looks north to the village. */
export function drawBench(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Ground} */ ground) {
  const b = P.BENCH, y = ground.y(b.x, b.z);
  kit.put('solid', M.paint, paint(place(box(1.9, 0.1, 0.55), b.x, y + 0.5, b.z), WOOD));
  kit.put('solid', M.paint, paint(place(box(1.9, 0.45, 0.08), b.x, y + 0.85, b.z + 0.26, { pitch: -0.12 }), WOOD));
  for (const s of [-1, 1]) kit.put('solid', M.paint, paint(place(box(0.1, 0.5, 0.5), b.x + s * 0.8, y + 0.25, b.z), WOOD_DARK));
}

/** The cypresses (tall, dark, slim), the olives (a short twisted trunk under a silver-green crown) and the courtyard's plane tree. */
export function drawTrees(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {Ground} */ ground, /** @type {Set<string>} */ done = new Set()) {
  for (const c of P.cypressRows()) { // (a tree with a new crown, lavendertrees.js, is not drawn here: the whole old tree goes, trunk too)
    if (done.has(`${c.x},${c.z}`)) continue;
    const y = ground.y(c.x, c.z), j = hash01(c.x, c.z, 28);
    kit.put('solid', M.paint, paint(place(new THREE.ConeGeometry(0.55, 4.2, 7), c.x, y + 2.1 * c.s, c.z, { sx: c.s, sy: c.s, sz: c.s }), c.colour, j - 0.5));
    kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.08, 0.12, 0.5, 5), c.x, y + 0.25, c.z), WOOD_DARK));
  }
  for (const o of P.oliveTerraces()) {
    if (done.has(`${o.x},${o.z}`)) continue;
    const y = ground.y(o.x, o.z), j = hash01(o.x, o.z, 29);
    kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.12 * o.s, 0.2 * o.s, 1.2 * o.s, 6), o.x, y + 0.6 * o.s, o.z, { roll: (j - 0.5) * 0.3 }), 0x6e5f4c));
    kit.put('canopy', M.paint, paint(blob(o.x, y + 1.7 * o.s, o.z, 1.1 * o.s, 30 + Math.round(o.x), { squash: 0.7 }), o.colour));
    kit.put('canopy', M.paint, paint(blob(o.x + 0.5 * o.s, y + 1.4 * o.s, o.z - 0.3 * o.s, 0.8 * o.s, 31 + Math.round(o.z), { squash: 0.7 }), o.colour, 0.5));
  }
  const p = P.planeTree(), y = ground.y(p.x, p.z);
  if (done.has(`${p.x},${p.z}`)) return;
  kit.put('solid', M.paint, paint(place(new THREE.CylinderGeometry(0.2 * p.s, 0.3 * p.s, 2.4 * p.s, 7), p.x, y + 1.2 * p.s, p.z), 0x9a8e7a));
  for (const [dx, dy, dz, r] of [[0, 3.6, 0, 1.7], [-1.2, 3.2, 0.6, 1.3], [1.2, 3.3, -0.5, 1.4], [0.1, 4.4, 0.1, 1.2]]) kit.put('canopy', M.paint, paint(blob(p.x + dx * p.s * 0.7, y + dy * p.s * 0.8, p.z + dz * p.s * 0.7, r * p.s * 0.8, 32 + Math.round(dx * 3)), 0x6f8f4e));
}

/** The far hill and the painted village on it (houses of pale stone with tile roofs and a bell tower): a card to look at, far beyond the walk's edge. */
export function drawVillage(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const V = P.VILLAGE, cz = V.z - 18, R = 52, H = 15, sz = 0.78;
  kit.put('hill', M.paint, paint(place(new THREE.ConeGeometry(R, H, 16, 1), 0, H / 2 - 0.3, cz, { sz }), 0xa9b27a), { noCast: true });
  const hillY = (/** @type {number} */ x, /** @type {number} */ z) => Math.max(0, H * (1 - Math.hypot(x / R, (z - cz) / (R * sz)))) - 0.3;
  for (let i = 0; i < 14; i++) {
    const a = hash01(i, 1, 33), b2 = hash01(i, 2, 33), x = V.x + (a - 0.5) * 20, z = V.z - 2 + (b2 - 0.5) * 9 - Math.abs(x) * 0.12, w = 2 + 1.6 * hash01(i, 3, 33), d = 1.8 + hash01(i, 4, 33), h = 1.8 + 1.4 * hash01(i, 5, 33), y = hillY(x, z) - 0.2;
    kit.put('village', M.paint, paint(place(box(w, h, d), x, y + h / 2, z), 0xe8dcc0, a - 0.5), { noCast: true });
    kit.put('village', M.paint, paint(place(new THREE.ConeGeometry(1, 0.9, 4), x, y + h + 0.45, z, { sx: (w + 0.3) / Math.SQRT2, sz: (d + 0.3) / Math.SQRT2, yaw: Math.PI / 4 }), TILE, b2 - 0.5), { noCast: true });
  }
  const ty = hillY(V.x, V.z - 7) - 0.2; // the bell tower
  kit.put('village', M.paint, paint(place(box(2.2, 8, 2.2), V.x, ty + 4, V.z - 7), 0xe8dcc0), { noCast: true });
  kit.put('village', M.paint, paint(place(new THREE.ConeGeometry(1.7, 2.4, 4), V.x, ty + 9.2, V.z - 7, { yaw: Math.PI / 4 }), TILE), { noCast: true });
  kit.put('village', M.paint, paint(place(box(0.9, 1.2, 2.3), V.x, ty + 7, V.z - 7), 0x5a5048), { noCast: true });
}
