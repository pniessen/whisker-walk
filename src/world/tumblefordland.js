// TUMBLEFORD: THE LAND. The corral's rail ring (gaps where a path crosses it), the stable lean-to and dry trough, the rounded cacti, the windmill on its rise (still), scrub and stones on the flats,
// the Long Trail's red flags, the edge fences and hoarding, and the far flat mesa cards in haze. Plain geometry from tumblefordplan.js's numbers; seeded by hash01, no clock, no random number.
// Nothing here is climbable and nothing is a hazard: the cacti are rounded green shapes, the mesas are far cards.
import * as THREE from 'three';
import * as P from './tumblefordplan.js';
import { PRAIRIE_DOG_SPOTS, SOUND_SPOTS } from './tumblefordlifeplan.js';
import { box, pole, run, blob, paint, place } from './tumblefordkit.js';
import { paintGeo, tilted } from './tumblefordtown.js';
import { hash01 } from './hashmath.js';

/** @typedef {import('./tumblefordkit.js').Ctx} Ctx */
const L = P.LOOK, B = P.TUMBLEFORD_BOUNDS;
const DARK = 0x5c452d, PLANK = 0xa68558;

/** The corral's fence: posts every 2 m round the ring and two rails between them, left out wherever a path crosses (the gate, and the trail's way out), so she is never walled in. */
function drawCorral(/** @type {Ctx} */ c) {
  const C = P.CORRAL, x0 = C.x - C.w / 2, x1 = C.x + C.w / 2, z0 = C.z - C.d / 2, z1 = C.z + C.d / 2;
  const ring = /** @type {number[][]} */ ([[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]]);
  for (const [ax, az, bx, bz] of ring) {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 2);
    for (let i = 0; i <= n; i++) {
      const px = ax + (bx - ax) * i / n, pz = az + (bz - az) * i / n;
      if (P.pathGap(px, pz) > 0.5) pole(c, 'fence', DARK, 0.08, 1.3, px, pz, 0.07, 0, 6);
      if (i < n) {
        const qx = ax + (bx - ax) * (i + 1) / n, qz = az + (bz - az) * (i + 1) / n;
        if (P.pathGap(px, pz) > 0.5 && P.pathGap(qx, qz) > 0.5 && P.pathGap((px + qx) / 2, (pz + qz) / 2) > 0.5) for (const y of [0.55, 1.05]) run(c, 'rails', PLANK, px, pz, qx, qz, y, 0.07, 0.12);
      }
    }
  }
  const S = P.STABLE; // a lean-to: a back wall, two side walls and a roof sloping to the open south front
  box(c, 'stable', 0x8a6a4a, 2.5, 2.2, 0.12, S.x, 1.1, S.z - 1.2);
  for (const sx of [-1, 1]) box(c, 'stable', 0x7c5e40, 0.12, 2.0, 2.4, S.x + sx * 1.2, 1.0, S.z);
  box(c, 'roof', L.roof, 3.0, 0.1, 3.0, S.x, 2.25, S.z, { pitch: 0.17 });
  for (const sx of [-1, 1]) pole(c, 'fence', DARK, 0.07, 1.9, S.x + sx * 1.3, S.z + 1.25);
  box(c, 'hay', 0xd9bf6b, 0.9, 0.5, 0.5, S.x - 0.4, 0.25, S.z - 0.8, {}, 0.5);
  const T = P.TROUGH; // dry in this slice
  box(c, 'trough', 0x7d5a38, 2.2, 0.5, 0.8, T.x, 0.62, T.z);
  box(c, 'trough', 0xb59a6e, 2.0, 0.04, 0.6, T.x, 0.88, T.z);
  for (const sx of [-0.9, 0.9]) box(c, 'trough', DARK, 0.15, 0.4, 0.7, T.x + sx, 0.2, T.z);
}

/** The cactus garden: the plan's seeded, rounded green cacti (a trunk with a domed top and one or two stubby arms, a pale flower), then low stones between them. */
function drawCacti(/** @type {Ctx} */ c) {
  for (const k of P.cactiScatter()) {
    const s = k.s, tone = hash01(k.x, k.z, 9) * 2 - 1;
    c.kit.put('cactus', c.M.paint, paint(place(new THREE.CylinderGeometry(0.28 * s, 0.32 * s, 1.5 * s, 9), k.x, 0.75 * s, k.z), L.cactus, tone));
    c.kit.put('cactus', c.M.paint, paint(place(new THREE.SphereGeometry(0.28 * s, 9, 6), k.x, 1.5 * s, k.z, { sy: 0.85 }), L.cactus, tone));
    const arms = 1 + (hash01(k.x, k.z, 5) > 0.5 ? 1 : 0);
    for (let i = 0; i < arms; i++) {
      const a = k.yaw + i * Math.PI, ax = k.x + Math.cos(a) * 0.5 * s, az = k.z + Math.sin(a) * 0.5 * s, ay = (0.7 + 0.3 * i) * s;
      c.kit.put('cactus', c.M.paint, paint(place(new THREE.CylinderGeometry(0.15 * s, 0.15 * s, 0.5 * s, 7), ax, ay + 0.25 * s, az), L.cactus, tone));
      c.kit.put('cactus', c.M.paint, paint(place(new THREE.SphereGeometry(0.15 * s, 7, 5), ax, ay + 0.5 * s, az), L.cactus, tone));
      c.kit.put('cactus', c.M.paint, paint(place(new THREE.CylinderGeometry(0.12 * s, 0.12 * s, 0.36 * s, 6), (k.x + ax) / 2, ay, (k.z + az) / 2, { roll: Math.PI / 2, yaw: -a }), L.cactus, tone));
    }
    c.kit.put('flower', c.M.paint, paint(place(new THREE.SphereGeometry(0.09 * s, 6, 4), k.x, 1.82 * s, k.z), 0xe8a0a8, 0));
  }
}

/** Where the windmill's wheel turns: its hub, facing east. */
export const WHEEL_HUB = Object.freeze({ x: P.WINDMILL.x + 0.55, y: 6.85, z: P.WINDMILL.z });

/** The Windmill Lookout: a four-legged timber tower, a head with a tail vane and a twelve-blade wheel facing east, standing still. Its low earth rise is painted into the ground (the walk's ground is flat). */
function drawWindmill(/** @type {Ctx} */ c) {
  const W = P.WINDMILL;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.kit.put('mill', c.M.paint, paintGeo(tilted(0.14, 6.4, W.x + sx * 0.42, 3.2, W.z + sz * 0.42, sx * 0.036, -sz * 0.036), 0x7a5c3e));
  for (const y of [1.3, 2.8, 4.3]) { const h = 0.36 - y * 0.035; for (const sz of [-1, 1]) { run(c, 'mill', 0x6d4d33, W.x - h, W.z + sz * h, W.x + h, W.z + sz * h, y, 0.07, 0.09); run(c, 'mill', 0x6d4d33, W.x + sz * h, W.z - h, W.x + sz * h, W.z + h, y, 0.07, 0.09); } }
  box(c, 'mill', PLANK, 1.0, 0.1, 1.0, W.x, 6.45, W.z);
  box(c, 'mill', 0x7a5c3e, 1.0, 0.5, 0.6, W.x, 6.8, W.z, {}, 0.3); // the head
  box(c, 'mill', 0x6d4d33, 3.0, 0.1, 0.14, W.x - 1.9, 6.85, W.z); // the tail
  box(c, 'vane', L.flag, 0.04, 0.85, 1.2, W.x - 3.3, 6.85, W.z); // the tail vane: the red accent
  const hx = WHEEL_HUB.x, hy = WHEEL_HUB.y, was0 = c.kit.bucket;
  c.kit.bucket = 'wheel'; // the wheel is a mesh of its own (tumblefordstageb.js hangs it on its hub), so the story can turn it
  for (let i = 0; i < 12; i++) { // the wheel: twelve blades round a hub, in the plane facing east
    const g = new THREE.BoxGeometry(0.05, 2.2, 0.42); g.rotateX(0.35); g.translate(0, 1.5, 0);
    c.kit.put('wheel', c.M.paint, paint(place(g, hx, hy, W.z, { pitch: (i / 12) * Math.PI * 2 }), i % 2 ? 0xd9c9a4 : 0xc9b88c, 0));
  }
  c.kit.put('wheel', c.M.paint, paint(place(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8), hx, hy, W.z, { roll: Math.PI / 2 }), 0x3e3a36, 0));
  c.kit.put('wheel', c.M.paint, paintGeo(new THREE.TorusGeometry(2.6, 0.04, 4, 24).rotateY(Math.PI / 2).translate(hx, hy, W.z), 0x8a7a5a)); // the rim
  c.kit.bucket = was0;
  const G = P.LOOKOUT; // a ring of stones round the rise (soft, like the other stones)
  const was = c.kit.bucket; c.kit.bucket = 'soft';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + hash01(i, 1, 70) * 0.3, rr = 4.4 + hash01(i, 2, 71) * 0.7, x = G.x + Math.cos(a) * rr, z = G.z + Math.sin(a) * rr * 0.8;
    if (P.pathGap(x, z) > 0.6) c.kit.put('stone', c.M.paint, paint(blob(x, 0.12, z, 0.3 + hash01(i, 3, 72) * 0.2, 80 + i, { detail: 0, squash: 0.7 }), L.rock, hash01(i, 4, 73) * 2 - 1));
  }
  c.kit.bucket = was;
}

/** The arroyo's two banks: a thin dark lip along each edge of the dry bed and a seeded line of stones, so the creek bed reads on flat ground (nothing dug: the bed is walkable and has no drop). */
function drawArroyo(/** @type {Ctx} */ c) {
  const bed = P.PATHS.find((g) => g.role === 'arroyo');
  if (!bed) return;
  const [ax, bz, bx] = bed.segs[0], half = P.ARROYO.width / 2;
  for (const side of [-1, 1]) {
    box(c, 'lip', 0x8c7a58, bx - ax, 0.02, 0.35, (ax + bx) / 2, 0.01, bz + side * half);
    for (let i = 0; i < 26; i++) {
      const x = ax + (bx - ax) * (i + hash01(i, side, 120)) / 26, s = 0.14 + hash01(i, side, 121) * 0.22, z = bz + side * (half + 0.3 + hash01(i, side, 122) * 0.9);
      if (P.pathGap(x, z) < s + 0.4) continue;
      c.kit.put('stone', c.M.paint, paint(blob(x, s * 0.35, z, s, 130 + i, { detail: 0, squash: 0.65 }), L.rock, hash01(i, side, 123) * 2 - 1));
    }
  }
}

/** Scrub on the flats and loose stones, seeded: never on a path, a collider, the spawn or a point of interest, never beyond the plain. */
function drawScatter(/** @type {Ctx} */ c) {
  const solid = P.tumblefordColliders();
  const homes = [...PRAIRIE_DOG_SPOTS, ...SOUND_SPOTS.filter((s) => s.id === 'calf-bleat')]; // the burrows and the calf stand clear of the scrub (slice 2)
  const free = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => !homes.some((h) => Math.hypot(x - h.x, z - h.z) < r * 1.6 + 1) && x > B.minX + 2 &&x < B.maxX - 2 && z > B.minZ + 3 && z < B.maxZ - 2 && P.pathGap(x, z) > r + 0.4 && !solid.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + r + 0.4) && P.BUILDINGS.every((b) => Math.abs(x - b.x) > b.w / 2 + 1 || Math.abs(z - b.z) > b.d / 2 + 2.5) && Math.hypot(x - P.DEPOT.x, z - P.DEPOT.z) > 5 && !P.TUMBLEFORD_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < r + 1.5) && !(z > P.CORRAL.z - P.CORRAL.d / 2 - 1 && z < P.CORRAL.z + P.CORRAL.d / 2 + 1 && x > P.CORRAL.x - P.CORRAL.w / 2 - 1 && x < P.CORRAL.x + P.CORRAL.w / 2 + 1);
  const dry = [0x9a9a5a, 0x8a8a52, 0xa89a62];
  for (let i = 0, placed = 0; i < 400 && placed < 34; i++) {
    const x = B.minX + hash01(i, 1, 301) * (B.maxX - B.minX), z = B.minZ + hash01(i, 2, 302) * (B.maxZ - B.minZ), s = 0.4 + hash01(i, 3, 303) * 0.45;
    if (!free(x, z, s)) continue;
    placed += 1;
    c.kit.put('scrub', c.M.paint, paint(blob(x, s * 0.5, z, s, 310 + i, { detail: 1, squash: 0.7 }), dry[i % 3], hash01(i, 4, 304) * 2 - 1));
    c.kit.put('scrub', c.M.paint, paint(blob(x + s * 0.7, s * 0.3, z + s * 0.2, s * 0.6, 330 + i, { detail: 0, squash: 0.8 }), dry[(i + 1) % 3], 0));
  }
  for (let i = 0, placed = 0; i < 400 && placed < 30; i++) {
    const x = B.minX + hash01(i, 5, 305) * (B.maxX - B.minX), z = B.minZ + hash01(i, 6, 306) * (B.maxZ - B.minZ), s = 0.15 + hash01(i, 7, 307) * 0.3;
    if (!free(x, z, s)) continue;
    placed += 1;
    c.kit.put('stone', c.M.paint, paint(blob(x, s * 0.35, z, s, 360 + i, { detail: 0, squash: 0.65 }), L.rock, hash01(i, 8, 308) * 2 - 1));
  }
}

/** A red flag on a post beside the Long Trail every 14 m or so (the trail's accent), set 1.7 m off its middle so no post stands on the path. */
function drawFlags(/** @type {Ctx} */ c) {
  const legs = P.PATHS.filter((g) => g.role === 'longtrail').flatMap((g) => g.segs);
  const solid = P.tumblefordColliders();
  let next = 6, walked = 0; // metres along the whole trail to the next flag, and walked so far
  for (const [ax, az, bx, bz] of legs) {
    const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (; next <= walked + len; next += 14) {
      const d = next - walked, x = ax + (bx - ax) * d / len + nx * 1.7, z = az + (bz - az) * d / len + nz * 1.7;
      if (P.pathGap(x, z) < 0.5 || solid.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + 0.4)) continue;
      pole(c, 'flagpost', DARK, 0.05, 1.7, x, z);
      box(c, 'flag', L.flag, 0.5, 0.3, 0.02, x + 0.27, 1.5, z, { yaw: hash01(x, z, 4) * 0.5 });
    }
    walked += len;
  }
}

/** The edges, a metre outside the box so none can be touched: a continuous timber hoarding along the north, rail fences east, west and south, and a prickly-pear hedge of rounded pads beyond the east and west rails. */
function drawEdges(/** @type {Ctx} */ c) {
  const x0 = B.minX - 0.6, x1 = B.maxX + 0.6, z0 = B.minZ - 0.6, z1 = B.maxZ + 0.6, cx = (x0 + x1) / 2, w = x1 - x0;
  box(c, 'hoarding', 0x8a6a4a, w, 2.6, 0.14, cx, 1.3, z0, {}, 0.3);
  for (const y of [0.5, 1.4, 2.3]) box(c, 'hoardtrim', 0x6d4d33, w, 0.12, 0.2, cx, y, z0 + 0.02);
  for (let x = x0; x <= x1; x += 3) box(c, 'hoardtrim', DARK, 0.22, 2.9, 0.26, x, 1.45, z0 - 0.02);
  for (const z of [z1]) { for (const y of [0.55, 1.05]) box(c, 'rails', PLANK, w, 0.12, 0.07, cx, y, z); for (let x = x0; x <= x1; x += 3) pole(c, 'fence', DARK, 0.09, 1.3, x, z, 0.08); }
  for (const x of [x0, x1]) {
    for (const y of [0.55, 1.05]) box(c, 'rails', PLANK, 0.07, 0.12, z1 - z0, x, y, (z0 + z1) / 2);
    for (let z = z0; z <= z1; z += 3) pole(c, 'fence', DARK, 0.09, 1.3, x, z, 0.08);
    for (let z = z0 + 1; z < z1; z += 2) c.kit.put('pear', c.M.paint, paint(place(new THREE.IcosahedronGeometry(0.75, 0), x + Math.sign(x) * (1.1 + hash01(z, 1, 90) * 0.4), 0.55, z, { sx: 0.8, sy: 0.85, yaw: hash01(z, 2, 91) * 3 }), L.cactus, hash01(z, 3, 92) * 2 - 1));
  }
}

/** Far flat red-orange mesa cards in haze, beyond the plain: our own trapezoids of mixed height, never named, never climbable, dimmed to the horizon colour with distance. */
function drawMesas(/** @type {Ctx} */ c) {
  const haze = new THREE.Color(L.horizon), near = new THREE.Color(L.mesa), tone = new THREE.Color();
  const cards = [[-2.2, 20, 9], [-1.7, 14, 6], [-1.2, 26, 11], [-0.5, 18, 7], [0.1, 24, 10], [0.7, 16, 6], [1.3, 28, 12], [1.9, 18, 8], [2.6, 22, 9], [3.2, 14, 6], [3.8, 24, 10], [4.4, 18, 7]];
  cards.forEach(([a, w, h], i) => {
    const r = 60 + (i % 3) * 1.5, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9;
    const shape = new THREE.Shape(); shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(w * 0.34, h); shape.lineTo(-w * 0.38, h * 0.9); shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false });
    tone.copy(near).lerp(haze, 0.3 + 0.08 * (i % 3));
    c.kit.put('mesa', c.M.paint, paint(place(g, x, -0.3, z, { yaw: Math.atan2(-x, -z) }), tone.getHex(), 0), { noCast: true });
  });
}

/** The whole land into the kit. */
export function drawLand(/** @type {Ctx} */ c) {
  drawCorral(c);
  drawCacti(c);
  drawWindmill(c);
  c.kit.bucket = 'soft'; // scrub and loose stones: drawn soft on purpose (test/fixtures/solidsoft/tumbleford.json), the cat brushes through
  drawArroyo(c);
  drawScatter(c);
  c.kit.bucket = 'land';
  drawFlags(c);
  drawEdges(c);
  drawMesas(c);
}
