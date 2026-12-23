// Cappadocia Valley (Chimney Valley), stage b: the drawn pieces. Fills ST.b when it loads (chimneyvalestages.js); chimneyvale.js calls draw(scene) inside its own withLocalUuids.
// Every number is the plan's (chimneyvaleplan.js, from cappadociavalleyplan.js): the twelve chimneys with their door decals, the pigeon wall and its forty holes, six round houses, the bakery,
// the pottery yard, the well, the orchard, and the launch field (a low flat, three ramps, six basket rings, the keeper's hut, stakes and bunting). Two merged buckets only: what casts a shadow
// and the flat painted detail that does not. Plain geometry, painted by vertex colour, no canvas.
import * as THREE from 'three';
import { ST } from './chimneyvalestages.js';
import * as P from './chimneyvaleplan.js';
import { createKit, hollowMaterials, paint, place, blob } from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { createChimneyvaleLife } from './chimneyvalelife.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/chimneyvale.js';

/** @typedef {ReturnType<typeof createKit>} Kit */
const SOLID = 'solid', FLAT = 'flat';
const DARK = 0x4a4038, TOP_STONE = 0xa89880, EARTH = 0xcdb893, FIELD = 0x8fc260;
const RING_COLOURS = [0xe8788a, 0xf2c14e, 0x6fb7d8, 0xf09a5a, 0x3fa595, 0xc89ae0];
const RIM = P.RIM;

/** @type {(kit: Kit, mat: THREE.Material, geo: THREE.BufferGeometry, flat?: boolean) => void} */
const put = (kit, mat, geo, flat = false) => kit.put(flat ? FLAT : SOLID, mat, geo, { noCast: flat });

/** A cone's radius at height y: the plan's base radius at the ground, narrowing (a little curved) to a rounded tip. */
const coneRadius = (/** @type {number} */ baseR, /** @type {number} */ h, /** @type {number} */ y) => baseR * Math.pow(1 - 0.92 * (y / h), 0.9);
/** A round-topped door (width 0.9, 1.4 tall) centred on its own origin: the arched decal. */
function archGeometry(/** @type {number} */ w, /** @type {number} */ h) {
  const s = new THREE.Shape();
  const r = w / 2, base = -h / 2, spring = h / 2 - r;
  s.moveTo(-r, base); s.lineTo(r, base); s.lineTo(r, spring); s.absarc(0, spring, r, 0, Math.PI, false); s.lineTo(-r, base);
  return new THREE.ShapeGeometry(s, 5);
}
/** A decal on a curved wall: facing the angle `a` (0 is south, +z), at radius `rad` from (cx, cz), tipped back by `tilt`. */
const decal = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ cx, /** @type {number} */ y, /** @type {number} */ cz, /** @type {number} */ a, /** @type {number} */ rad, tilt = 0) =>
  place(g, cx + Math.sin(a) * rad, y, cz + Math.cos(a) * rad, { pitch: -tilt, yaw: a });

function drawCones(/** @type {Kit} */ kit, /** @type {THREE.Material} */ mat) {
  for (const c of P.cones()) {
    const rows = 9;
    const pts = [new THREE.Vector2(c.baseR * 1.02, -0.3)];
    for (let i = 0; i <= rows; i++) { const y = (c.h * i) / rows; pts.push(new THREE.Vector2(coneRadius(c.baseR, c.h, y), y)); }
    put(kit, mat, paint(place(new THREE.LatheGeometry(pts, 14), c.x, 0, c.z, { yaw: hash01(c.x, c.z, 2) * 6 }), c.colour, hash01(c.x, c.z, 4) * 2 - 1));
    const tipR = coneRadius(c.baseR, c.h, c.h);
    put(kit, mat, paint(place(new THREE.SphereGeometry(tipR * 1.7, 8, 5), c.x, c.h, c.z, { sy: 0.8 }), TOP_STONE, 0)); // the darker cap
    const a = (hash01(c.x, c.z, 1) - 0.5) * 1.6; // the door faces the south (the lane side), a little turned
    const dh = 1.5, slope = Math.atan((coneRadius(c.baseR, c.h, 0.2) - coneRadius(c.baseR, c.h, 2.2)) / 2);
    put(kit, mat, paint(decal(archGeometry(0.95, dh), c.x, dh / 2, c.z, a, coneRadius(c.baseR, c.h, dh / 2) + 0.04, slope), DARK, 0), true);
    if (c.window) {
      const wa = a + 1.9, wy = Math.min(c.h * 0.42, 4.4);
      put(kit, mat, paint(decal(new THREE.PlaneGeometry(0.5, 0.65), c.x, wy, c.z, wa, coneRadius(c.baseR, c.h, wy) + 0.04, slope), DARK, 0), true);
    }
  }
}

/** Where a decal sits on a dome of radius r squashed to `sy`: its distance from the centre at height y (just proud of the surface) and how far it tips back to lie flat on it. */
function onDome(/** @type {number} */ r, /** @type {number} */ sy, /** @type {number} */ y) {
  const d = Math.sqrt(Math.max(0.01, r * r - (y / sy) ** 2));
  return { rad: d + 0.03, tilt: Math.atan(y / (sy * sy * d)) };
}

function drawHouses(/** @type {Kit} */ kit, /** @type {THREE.Material} */ mat) {
  for (const h of P.houses()) {
    const a = (hash01(h.x, h.z, 6) - 0.5) * 2; // facing the south, a little turned
    const r = 1.1 * h.s;
    put(kit, mat, paint(place(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), h.x, 0, h.z, { sy: 0.85 }), 0xe3d6c0, hash01(h.x, h.z, 7) * 2 - 1));
    const dd = onDome(r, 0.85, 0.5), dw = onDome(r, 0.85, 0.62);
    put(kit, mat, paint(decal(archGeometry(0.5, 0.8), h.x, 0.4, h.z, a, dd.rad, dd.tilt), DARK, 0), true);
    put(kit, mat, paint(decal(new THREE.PlaneGeometry(0.3, 0.3), h.x, 0.62, h.z, a + 0.9, dw.rad, dw.tilt), DARK, 0), true);
    put(kit, mat, paint(place(new THREE.BoxGeometry(0.8, 0.15, 0.4), h.x + Math.sin(a) * (r * 1.02), 0.075, h.z + Math.cos(a) * (r * 1.02), { yaw: a }), 0xcdbfa8, 0)); // the steps: two risers of 0.15 m
    put(kit, mat, paint(place(new THREE.BoxGeometry(0.7, 0.15, 0.3), h.x + Math.sin(a) * (r * 1.02 + 0.28), 0.075 * 0.5, h.z + Math.cos(a) * (r * 1.02 + 0.28), { yaw: a, sy: 0.5 }), 0xd8cab4, 0));
    const pa = a + 0.8, px = h.x + Math.sin(pa) * (r * 1.12), pz = h.z + Math.cos(pa) * (r * 1.12); // a plant pot beside the door
    put(kit, mat, paint(place(new THREE.CylinderGeometry(0.17, 0.12, 0.3, 7), px, 0.15, pz), 0xc47a4a, 0));
    put(kit, mat, paint(blob(px, 0.42, pz, 0.22, 77), 0x7fa05f, 0.5));
  }
}

function drawWall(/** @type {Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const W = P.PIGEON_WALL, zs = P.WALL_ZS;
  const z0 = zs[0] - 1.3, z1 = zs[zs.length - 1] + 1.3, len = z1 - z0, zc = (z0 + z1) / 2; // as long as the solid circles that stand in front of it
  const thick = 2.6, faceX = W.x + thick / 2;
  put(kit, mat, paint(place(new THREE.BoxGeometry(thick, W.h, len), W.x, W.h / 2, zc), P.LOOK.wall, 0));
  for (let i = 0; i < 6; i++) { // a soft, uneven top and a few rounded shoulders
    const z = z0 + ((i + 0.5) / 6) * len, hh = W.h * (0.82 + 0.25 * hash01(i, 3, 91));
    put(kit, mat, paint(place(new THREE.BoxGeometry(thick * 0.9, hh * 0.18, len / 6 + 0.4), W.x, W.h + hh * 0.05, z), P.LOOK.wall, hash01(i, 4, 92) * 2 - 1));
    put(kit, mat, paint(blob(W.x, W.h + 0.2, z, 2.3, 140 + i, { squash: 0.55 }), 0xd6cab4, hash01(i, 5, 93) * 2 - 1)); // a rounded crown
  }
  const cols = 10, rows = P.PIGEON_WALL.holes / cols;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { // the forty dark square holes (flat quads)
    const z = z0 + 1.4 + (c / (cols - 1)) * (len - 2.8), y = 3.2 + r * 1.5 + (c % 2) * 0.25;
    put(kit, mat, paint(place(new THREE.PlaneGeometry(0.36, 0.36), faceX + 0.02, y, z, { yaw: Math.PI / 2 }), P.LOOK.hole, 0), true);
  }
}

function drawBakery(/** @type {Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const B = P.BAKERY, r = 2.4, a = 1.05; // a big round house, its door toward the lane and the bench
  put(kit, mat, paint(place(new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), B.x, 0, B.z, { sy: 0.8 }), 0xe8dcc6, 0.2));
  const dd = onDome(r, 0.8, 0.7), dw = onDome(r, 0.8, 1.1);
  put(kit, mat, paint(decal(archGeometry(0.9, 1.4), B.x, 0.7, B.z, a, dd.rad, dd.tilt), DARK, 0), true);
  put(kit, mat, paint(decal(new THREE.PlaneGeometry(0.6, 0.6), B.x, 1.1, B.z, a + 1.1, dw.rad, dw.tilt), DARK, 0), true);
  put(kit, mat, paint(place(new THREE.CylinderGeometry(0.26, 0.32, 1.3, 8), B.x - 0.8, r * 0.8 + 0.1, B.z - 0.9), 0xc9bda8, 0)); // the tiny oven chimney
  put(kit, mat, paint(place(new THREE.BoxGeometry(1.6, 0.18, 0.5), B.bench.x, 0.45, B.bench.z, { yaw: 0.3 }), 0x8a6a48, 0)); // the bench
  for (const s of [-1, 1]) put(kit, mat, paint(place(new THREE.BoxGeometry(0.12, 0.45, 0.4), B.bench.x + s * 0.62 * Math.cos(0.3), 0.22, B.bench.z - s * 0.62 * Math.sin(0.3), { yaw: 0.3 }), 0x6b4a2e, 0)); // the legs, under the seat's ends
  put(kit, mat, paint(place(new THREE.CylinderGeometry(0.34, 0.26, 0.2, 9), B.bench.x, 0.64, B.bench.z), 0xb48a52, 0)); // the basket of loaves
  for (let i = 0; i < 4; i++) put(kit, mat, paint(place(new THREE.SphereGeometry(0.13, 6, 4), B.bench.x - 0.2 + i * 0.13, 0.78, B.bench.z + (i % 2) * 0.06, { sx: 1.5, sy: 0.7 }), 0xd8a05c, i));
}

function drawPottery(/** @type {Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const Y = P.POTTERY, kx = Y.x - Y.w / 2 + 1.2;
  put(kit, mat, paint(place(new THREE.PlaneGeometry(Y.w, Y.d), Y.x, 0.025, Y.z, { pitch: -Math.PI / 2 }), EARTH, 0), true); // the packed yard
  put(kit, mat, paint(place(new THREE.SphereGeometry(0.95, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kx, 0, Y.z, { sy: 0.95 }), 0xb4694a, 0)); // the low kiln
  put(kit, mat, paint(place(new THREE.CylinderGeometry(0.2, 0.25, 0.7, 7), kx, 1.1, Y.z), 0x8a5a40, 0));
  put(kit, mat, paint(decal(archGeometry(0.4, 0.5), kx, 0.25, Y.z, 1.1, 0.9), DARK, 0), true);
  put(kit, mat, paint(place(new THREE.CylinderGeometry(0.45, 0.5, 0.6, 9), Y.x, 0.3, Y.z + 0.4), 0xa87a52, 0)); // the wheel and its stool
  put(kit, mat, paint(place(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 10), Y.x, 0.63, Y.z + 0.4), 0x7a5a42, 0));
  for (const dx of [-1.6, 1.6]) put(kit, mat, paint(place(new THREE.BoxGeometry(0.1, 1.5, 0.1), Y.x + dx + 1.4, 0.75, Y.z - Y.d / 2 + 0.2), 0x6b4a2e, 0)); // the drying shelves
  for (const y of [0.6, 1.2]) put(kit, mat, paint(place(new THREE.BoxGeometry(3.5, 0.06, 0.45), Y.x + 1.4, y, Y.z - Y.d / 2 + 0.2), 0x8a6a48, 0));
  for (const p of P.pots()) { // ten pots: a belly and a neck, colour only
    put(kit, mat, paint(place(new THREE.SphereGeometry(p.r, 8, 5), p.x, p.r * 0.85, p.z, { sy: 0.9 }), p.colour, 0));
    put(kit, mat, paint(place(new THREE.CylinderGeometry(p.r * 0.5, p.r * 0.6, p.r * 0.6, 7), p.x, p.r * 1.7, p.z), p.colour, 0.5));
  }
}

function drawWell(/** @type {Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const { x, z } = P.WELL;
  put(kit, mat, paint(place(new THREE.CylinderGeometry(0.8, 0.85, 0.55, 12), x, 0.275, z), 0xcdbfa8, 0));
  put(kit, mat, paint(place(new THREE.CircleGeometry(0.58, 12), x, 0.56, z, { pitch: -Math.PI / 2 }), DARK, 0), true);
  for (const s of [-1, 1]) put(kit, mat, paint(place(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6), x + s * 0.7, 0.85, z), 0x6b4a2e, 0));
  put(kit, mat, paint(place(new THREE.BoxGeometry(1.7, 0.1, 0.12), x, 1.7, z), 0x6b4a2e, 0));
  put(kit, mat, paint(place(new THREE.CylinderGeometry(0.14, 0.11, 0.2, 7), x, 1.2, z), 0x8a6a48, 0)); // the bucket
}

function drawOrchard(/** @type {Kit} */ kit, /** @type {THREE.Material} */ mat) {
  for (const t of P.orchardTrees()) {
    const s = t.s, poplar = t.kind === 'poplar';
    put(kit, mat, paint(place(new THREE.CylinderGeometry(0.1 * s, 0.17 * s, (poplar ? 1.2 : 1.6) * s, 6), t.x, (poplar ? 0.6 : 0.8) * s, t.z), 0x6b4a2e, 0));
    if (poplar) put(kit, mat, paint(place(new THREE.SphereGeometry(0.75 * s, 7, 6), t.x, 3.3 * s, t.z, { sy: 3.2 }), t.colour, hash01(t.x, t.z, 5) * 2 - 1));
    else {
      put(kit, mat, paint(blob(t.x, 2.3 * s, t.z, 1.35 * s, 41, { squash: 0.85 }), t.colour, hash01(t.x, t.z, 5) * 2 - 1));
      for (let i = 0; i < 4; i++) { // a few apricots
        const an = hash01(t.x, t.z, 20 + i) * 6.28;
        put(kit, mat, paint(place(new THREE.IcosahedronGeometry(0.1 * s, 0), t.x + Math.cos(an) * 1.1 * s, (1.8 + hash01(t.x, i, 30) * 0.8) * s, t.z + Math.sin(an) * 1.1 * s), 0xf0a040, 0));
      }
    }
  }
}

/** A ramp's wedge: a triangular prism from the foot (y 0) up to the flat's edge. */
function rampGeometry(/** @type {{ x0: number, z0: number, x1: number, z1: number, w: number, y: number }} */ r) {
  const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0);
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, r.y); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: r.w, bevelEnabled: false });
  g.translate(0, 0, -r.w / 2);
  g.rotateY(-Math.atan2(r.z1 - r.z0, r.x1 - r.x0));
  g.translate(r.x0, 0, r.z0);
  return g;
}

function drawField(/** @type {Kit} */ kit, /** @type {THREE.Material} */ mat) {
  const L = P.LAUNCH_FIELD;
  put(kit, mat, paint(place(new THREE.BoxGeometry(RIM.w, RIM.y, RIM.d), RIM.x, RIM.y / 2 - 0.02, RIM.z), EARTH, 0)); // the low rim
  put(kit, mat, paint(place(new THREE.BoxGeometry(RIM.w - 0.6, 0.03, RIM.d - 0.6), RIM.x, RIM.y + 0.002, RIM.z), FIELD, 0), true); // the grassy flat, set in from the edge
  for (const r of P.RAMPS) put(kit, mat, paint(rampGeometry(r), FIELD, 0.3));
  P.RINGS.forEach((g, i) => { // six basket rings, unlit
    put(kit, mat, paint(place(new THREE.TorusGeometry(g.r, 0.09, 5, 20), g.x, RIM.y + 0.06, g.z, { pitch: Math.PI / 2 }), RING_COLOURS[i], 0), true);
    put(kit, mat, paint(place(new THREE.CircleGeometry(g.r - 0.1, 16), g.x, RIM.y + 0.015, g.z, { pitch: -Math.PI / 2 }), 0xc3cf8c, 0), true);
    for (let k = 0; k < 3; k++) { // three stakes round each ring
      const an = (k / 3) * Math.PI * 2 + i, sx = g.x + Math.cos(an) * (g.r + 0.7), sz = g.z + Math.sin(an) * (g.r + 0.7);
      put(kit, mat, paint(place(new THREE.CylinderGeometry(0.05, 0.06, 0.8, 5), sx, RIM.y + 0.4, sz), 0x8a6a48, 0));
      put(kit, mat, paint(place(new THREE.SphereGeometry(0.08, 5, 4), sx, RIM.y + 0.82, sz), RING_COLOURS[i], 0));
    }
  });
  const H = L.hut, hy = RIM.y; // the keeper's hut
  put(kit, mat, paint(place(new THREE.BoxGeometry(2.6, 1.9, 2.3), H.x, hy + 0.95, H.z), 0xe0d2be, 0));
  put(kit, mat, paint(place(new THREE.ConeGeometry(2.2, 1.1, 4), H.x, hy + 2.45, H.z, { yaw: Math.PI / 4 }), 0xb8603e, 0));
  put(kit, mat, paint(place(archGeometry(0.8, 1.3), H.x - 0.6, hy + 0.65, H.z + 1.17), DARK, 0), true);
  // the bunting: two poles on the west edge and flags along a sagging string
  const A = { x: RIM.x - RIM.w / 2 + 0.8, z: RIM.z - RIM.d / 2 + 0.8 }, Bp = { x: RIM.x - RIM.w / 2 + 0.8, z: RIM.z + RIM.d / 2 - 0.8 };
  for (const p of [A, Bp]) put(kit, mat, paint(place(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 6), p.x, hy + 1.3, p.z), 0x6b4a2e, 0));
  const n = 12;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, z = A.z + (Bp.z - A.z) * t, y = hy + 2.5 - 0.45 * (1 - (2 * t - 1) ** 2);
    put(kit, mat, paint(place(new THREE.CircleGeometry(0.2, 3), A.x, y - 0.12, z, { yaw: Math.PI / 2, roll: Math.PI }), RING_COLOURS[i % 6], 0), true);
    put(kit, mat, paint(place(new THREE.BoxGeometry(0.03, 0.03, (Bp.z - A.z) / n + 0.02), A.x, y + 0.02, z), 0x6b4a2e, 0), true);
  }
}

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene) {
    const M = hollowMaterials();
    const kit = createKit('chimneyvale');
    drawCones(kit, M.paint);
    drawHouses(kit, M.paint);
    drawWall(kit, M.paint);
    drawBakery(kit, M.paint);
    drawPottery(kit, M.paint);
    drawWell(kit, M.paint);
    drawOrchard(kit, M.paint);
    drawField(kit, M.paint);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => P.cappadociaValleyColliders(),
  life: createChimneyvaleLife, // slice 2: the villagers, strays, doves and the fleet (chimneyvalelife.js)
});
