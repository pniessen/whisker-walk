// LAVENDER VALLEY beauty pass (landmark and walls): THE FARMHOUSE, REBUILT. It was a lime box under a pyramid with four blue rectangles. It is now a Provencal mas: rubble stone to the sill line with the lime
// render ending in a ragged edge above it, dressed quoin stones up each corner (long and short in turn), window surrounds with a stone sill and dark glass with its bars, blue louvred shutters folded back,
// a plank door under a stone lintel and two worn steps, a hipped roof of barrel tiles in courses (a darker pan and a lighter cover tile, each course a little proud of the one below, a ridge cap and hip
// ridges), round tile ends under the eaves, and a tall chimney with two pots. Rain stains run down from each sill. The footprint, the well and the pots are the old ones (the plan's collider is the same).
// Drawn in the stage's own buckets (no new draw call). Part of the lazy stage; seeded only (hash01), no clock.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import { box } from './lavenderland.js';
import * as P from './lavenderplan.js';
import { createFacets, rgb, stoneCourses } from './lavenderfacets.js';

/** @typedef {import('./lavenderland.js').Kit} Kit */
/** @typedef {import('./lavenderland.js').Mats} Mats */
/** @typedef {[number, number, number]} V3 */
const WOOD = 0x9a7650, WOOD_DARK = 0x6e5238, BLUE = 0x4f73a8, TILE = 0xb5694a;
const ROCK = [0xc7bda6, 0xb3a98f, 0xa59c88, 0xcdb98f, 0xb7aeb0];
const W = 5, D = 3.6, H = 3, HX = W / 2, HZ = D / 2;
const EX = HX + 0.45, EZ = HZ + 0.45, RH = 1.45, RX = EX - EZ; // the eaves stand 0.45 out from the walls; the ridge runs x -RX..RX, 1.45 above the eaves

/** A point on a hipped roof plane (side 0 south, 1 north, 2 east, 3 west): u 0..1 along the eave, v 0 at the eave to 1 at the ridge, `out` metres proud of the plane. */
function roofAt(/** @type {number} */ side, /** @type {number} */ u, /** @type {number} */ v, out = 0) {
  if (side < 2) {
    const s = side === 0 ? 1 : -1;
    return /** @type {V3} */ ([(-EX + 2 * EX * u) * (1 - v) + (-RX + 2 * RX * u) * v, H + RH * v + out * 0.8, s * (EZ * (1 - v) + out * 0.6)]);
  }
  const s = side === 2 ? 1 : -1;
  return /** @type {V3} */ ([s * (EX * (1 - v) + RX * v + out * 0.6), H + RH * v + out * 0.8, (-EZ + 2 * EZ * u) * (1 - v)]);
}
const ROOF_HINT = /** @type {V3[]} */ ([[0, 1, 1], [0, 1, -1], [1, 1, 0], [-1, 1, 0]]);

/** The barrel-tile roof: a closed dark core (casts the shadow) and, over it, courses of tiles (a dark pan and a light cover tile in turn), each course's foot proud of the one below it. */
function roof(/** @type {ReturnType<typeof createFacets>} */ core, /** @type {ReturnType<typeof createFacets>} */ f, /** @type {number} */ rows) {
  const dark = rgb(0x6b3d2c);
  core.quad([-EX, H, EZ], [EX, H, EZ], [EX, H, -EZ], [-EX, H, -EZ], dark, dark, dark, dark, [0, -1, 0]);
  for (let side = 0; side < 4; side++) core.quad(roofAt(side, 0, 0, -0.03), roofAt(side, 1, 0, -0.03), roofAt(side, 1, 1, -0.03), roofAt(side, 0, 1, -0.03), dark, dark, dark, dark, ROOF_HINT[side]);
  for (let side = 0; side < 4; side++) {
    const cols = side < 2 ? 12 : 8;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const u0 = c / cols, u1 = (c + 1) / cols, v0 = r / rows, v1 = (r + 1) / rows, j = hash01(c + side * 31, r, 61), age = hash01(c, r + side * 7, 62);
        const base = 0xb2573a, k = 0.94 + 0.12 * j; // one warm terracotta, a slight irregular shade from tile to tile
        const foot = rgb(base, k * 0.8, 0x7d8a58, r === 0 && age > 0.9 ? 0.2 : 0), head = rgb(base, k * 1.03); // the darker foot is the thin course line
        const p00 = roofAt(side, u0, v0, 0.045), p10 = roofAt(side, u1, v0, 0.045), p11 = roofAt(side, u1, v1), p01 = roofAt(side, u0, v1);
        if (side >= 2 && r === rows - 1) f.tri(p00, p10, p11, foot, foot, head, ROOF_HINT[side]); // a hip's top course meets in a point
        else f.quad(p00, p10, p11, p01, foot, foot, head, head, ROOF_HINT[side]);
      }
    }
  }
  const cap = rgb(0xa04e36), capHi = rgb(0xb8603f);
  f.block(-RX - 0.25, H + RH - 0.04, -0.15, RX + 0.25, H + RH + 0.17, 0.15, cap, 'nsewu', 1.15); // the ridge cap
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { // the hip ridges: a narrow capped line from each eave corner up to the ridge's end
    const a = [sx * EX, H + 0.05, sz * EZ], b = [sx * RX, H + RH + 0.1, 0], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), nx = -dz / l * 0.075, nz = dx / l * 0.075;
    f.quad([a[0] + nx, a[1], a[2] + nz], [a[0] - nx, a[1], a[2] - nz], [b[0] - nx, b[1], b[2] - nz], [b[0] + nx, b[1], b[2] + nz], cap, cap, capHi, capHi, [sx, 1, sz]);
  }
  // the eaves: a dark board along each edge, and on the long sides a row of round tile ends (light and dark) under it
  const board = rgb(0x4d3a2c);
  for (const s of [1, -1]) {
    f.quad([-EX, H - 0.14, s * EZ], [EX, H - 0.14, s * EZ], [EX, H + 0.04, s * EZ], [-EX, H + 0.04, s * EZ], board, board, board, board, [0, 0, s]);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x0 = -EX + (2 * EX * i) / n, x1 = -EX + (2 * EX * (i + 1)) / n, t = rgb(0xb2573a, 0.94 + 0.12 * hash01(i, s + 3, 67));
      f.quad([x0 + 0.01, H - 0.3, s * (EZ - 0.04)], [x1 - 0.01, H - 0.3, s * (EZ - 0.04)], [x1 - 0.01, H - 0.14, s * EZ], [x0 + 0.01, H - 0.14, s * EZ], rgb(0x4a2c20), rgb(0x4a2c20), t, t, [0, -0.3, s]);
    }
  }
  for (const s of [1, -1]) f.quad([s * EX, H - 0.14, -EZ], [s * EX, H - 0.14, EZ], [s * EX, H + 0.04, EZ], [s * EX, H + 0.04, -EZ], board, board, board, board, [s, 0, 0]);
}

/** A face of the house: how a place on it (u along, v up, d out) becomes the world, which way it looks, how long it is, and the letters of a block's visible sides. */
const FACES = /** @type {{ id: string, map: (u: number, v: number, d: number) => V3, hint: V3, len: number, sides: string }[]} */ ([
  { id: 's', map: (u, v, d) => [u, v, HZ + d], hint: [0, 0, 1], len: W, sides: 'sewu' },
  { id: 'n', map: (u, v, d) => [u, v, -HZ - d], hint: [0, 0, -1], len: W, sides: 'newu' },
  { id: 'e', map: (u, v, d) => [HX + d, v, u], hint: [1, 0, 0], len: D, sides: 'ensu' },
  { id: 'w', map: (u, v, d) => [-HX - d, v, u], hint: [-1, 0, 0], len: D, sides: 'wnsu' },
]);
/** The windows (u along the face): the south face has three, the north one beside its door, each end one. The door is on the north face. */
const WINDOWS = /** @type {Record<string, number[]>} */ ({ s: [-1.5, 0, 1.5], n: [1.4], e: [0], w: [0] });
const DOOR_U = -1.6;
const WIN = { w: 0.62, y0: 1.45, y1: 2.4 };

/** An axis-aligned block set on a face (u0..u1 along, v0..v1 up, d0..d1 out), only its visible sides. */
function onFace(/** @type {ReturnType<typeof createFacets>} */ f, /** @type {(typeof FACES)[number]} */ face, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ d0, /** @type {number} */ d1, /** @type {V3} */ c, sides = face.sides) {
  const a = face.map(u0, v0, d0), b = face.map(u1, v1, d1);
  f.block(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]), c, sides);
}

/** One window: dark glass with its bars, a dressed surround (jambs and a heavy lintel), a stone sill, a rain stain under it, and a blue louvred shutter folded back on each side. */
function windowAt(/** @type {ReturnType<typeof createFacets>} */ f, /** @type {(typeof FACES)[number]} */ face, /** @type {number} */ u, /** @type {number} */ salt, /** @type {V3} */ wallLow, /** @type {V3} */ wallHigh) {
  const { map, hint } = face, hw = WIN.w / 2, { y0, y1 } = WIN, stone = rgb(ROCK[1], 1.05);
  const gTop = rgb(0x28303a), gBot = rgb(0x5d7288);
  f.quad(map(u - hw, y0, 0.02), map(u + hw, y0, 0.02), map(u + hw, y1, 0.02), map(u - hw, y1, 0.02), gBot, gBot, gTop, gTop, hint);
  const bar = rgb(0xe9e2d0);
  f.quad(map(u - 0.02, y0, 0.03), map(u + 0.02, y0, 0.03), map(u + 0.02, y1, 0.03), map(u - 0.02, y1, 0.03), bar, bar, bar, bar, hint); // the mullion
  f.quad(map(u - hw, (y0 + y1) / 2 - 0.02, 0.03), map(u + hw, (y0 + y1) / 2 - 0.02, 0.03), map(u + hw, (y0 + y1) / 2 + 0.02, 0.03), map(u - hw, (y0 + y1) / 2 + 0.02, 0.03), bar, bar, bar, bar, hint); // the transom
  for (const s of [-1, 1]) onFace(f, face, s > 0 ? u + hw : u - hw - 0.1, s > 0 ? u + hw + 0.1 : u - hw, y0, y1, 0, 0.07, stone, face.sides.slice(0, 1)); // the jambs
  onFace(f, face, u - hw - 0.14, u + hw + 0.14, y1, y1 + 0.17, 0, 0.1, rgb(ROCK[2], 1.1), face.sides.slice(0, 1) + 'u'); // the lintel
  onFace(f, face, u - hw - 0.12, u + hw + 0.12, y0 - 0.09, y0, 0, 0.16, rgb(ROCK[0], 1.15)); // the sill, standing out
  const k0 = y0 - 0.09, k1 = 1.05, t = (/** @type {number} */ v) => Math.min(1, Math.max(0, (v - 0.9) / 1.3));
  const at = (/** @type {number} */ v, /** @type {number} */ m) => /** @type {V3} */ ([0, 1, 2].map((i) => (wallLow[i] + (wallHigh[i] - wallLow[i]) * t(v)) * m));
  const top = at(k0, 0.8), bottom = at(k1, 1);
  f.quad(map(u - hw * 0.8, k1, 0.016), map(u + hw * 0.8, k1, 0.016), map(u + hw * 0.8, k0, 0.016), map(u - hw * 0.8, k0, 0.016), bottom, bottom, top, top, hint); // the stain: darkest under the sill, gone by the stone
  for (const s of [-1, 1]) { // a shutter folded back: four louvres, each foot a little proud
    const c0 = u + s * (hw + 0.2), faded = hash01(salt, s, 77) > 0.7, blue = rgb(BLUE, 1, faded ? 0xb4c0cc : 0, faded ? 0.35 : 0);
    for (let i = 0; i < 4; i++) {
      const v0 = y0 - 0.09 + (i * 1.15) / 4, v1 = v0 + 1.15 / 4 - 0.01, k = 0.9 + 0.2 * hash01(salt + i, s, 78);
      const lo = /** @type {V3} */ ([blue[0] * k * 0.66, blue[1] * k * 0.66, blue[2] * k * 0.66]), hi = /** @type {V3} */ ([blue[0] * k * 1.15, blue[1] * k * 1.15, blue[2] * k * 1.15]);
      f.quad(map(c0 - 0.17, v0, 0.055), map(c0 + 0.17, v0, 0.055), map(c0 + 0.17, v1, 0.03), map(c0 - 0.17, v1, 0.03), lo, lo, hi, hi, hint);
    }
  }
}

/** The plank door under its stone lintel, with its jambs and two worn steps. */
function door(/** @type {ReturnType<typeof createFacets>} */ f, /** @type {(typeof FACES)[number]} */ face) {
  const { map, hint } = face, hw = 0.475, u = DOOR_U;
  for (let i = 0; i < 4; i++) {
    const a = u - hw + (i * 2 * hw) / 4, b = a + (2 * hw) / 4 - 0.012, k = 0.8 + 0.4 * hash01(i, 5, 79), lo = rgb(WOOD_DARK, k * 0.8), hi = rgb(WOOD_DARK, k * 1.15);
    f.quad(map(a, 0.1, 0.1), map(b, 0.1, 0.1), map(b, 1.9, 0.1), map(a, 1.9, 0.1), lo, lo, hi, hi, hint);
  }
  const iron = rgb(0x2a2622);
  for (const v of [0.5, 1.5]) f.quad(map(u - hw, v - 0.05, 0.115), map(u + hw * 0.7, v - 0.05, 0.115), map(u + hw * 0.7, v + 0.05, 0.115), map(u - hw, v + 0.05, 0.115), iron, iron, iron, iron, hint); // strap hinges
  for (const s of [-1, 1]) onFace(f, face, s > 0 ? u + hw : u - hw - 0.16, s > 0 ? u + hw + 0.16 : u - hw, 0.1, 1.9, 0, 0.14, rgb(ROCK[1], 1.05), face.sides.slice(0, 1));
  onFace(f, face, u - hw - 0.24, u + hw + 0.24, 1.9, 2.15, 0, 0.18, rgb(ROCK[2], 1.12), face.sides.slice(0, 1) + 'u'); // the lintel
  onFace(f, face, u - 0.85, u + 0.85, 0, 0.1, 0, 0.62, rgb(ROCK[0], 1.0)); // the step
  onFace(f, face, u - 0.65, u + 0.65, 0.1, 0.2, 0, 0.3, rgb(ROCK[3], 1.0));
}

/** The farmhouse: the shell, its stone and render, quoins, windows, door, roof and chimney, and the courtyard's well and lavender pots. */
export function drawFarmhouse(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ y: (x: number, z: number) => number }} */ ground) {
  const F = P.FARMHOUSE, y = ground.y(F.x, F.z);
  kit.put('solid', M.paint, paint(place(box(W, H, D), F.x, y + H / 2, F.z), 0xdccfb0)); // the walls' core (the render's own colour, seen through any gap)
  const f = createFacets(), core = createFacets();
  const low = rgb(0xcbb996, 0.9), high = rgb(0xece0c4, 1.02), shade = rgb(0xece0c4, 0.9);
  for (const face of FACES) {
    const { map, hint, len } = face, h = len / 2, seed = Math.round(len * 10 + face.id.charCodeAt(0));
    f.quad(map(-h, 0.9, 0.008), map(h, 0.9, 0.008), map(h, 2.2, 0.008), map(-h, 2.2, 0.008), low, low, high, high, hint); // the lime wash: damp and old low down, bright higher up
    f.quad(map(-h, 2.2, 0.008), map(h, 2.2, 0.008), map(h, H, 0.008), map(-h, H, 0.008), high, high, shade, shade, hint); // and a little shaded under the eave
    stoneCourses(f, map, hint, -h + 0.66, h - 0.66, 0, 1.05, { rows: 3, tones: ROCK, seed, level: 1, mortar: 0x8c8270, rag: 0.38, damp: [0.5, 0.15, 0], proud: 0.04, short: true });
    for (const u of WINDOWS[face.id]) windowAt(f, face, u, seed + Math.round(u * 10), low, high);
    if (face.id === 'n') door(f, face);
  }
  const N = 5, hq = H / N; // the quoins: dressed blocks up each corner, long on one face and short on the other, turn and turn about
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    for (let i = 0; i < N; i++) {
      const long = (i + (sx > 0 ? 1 : 0) + (sz > 0 ? 1 : 0)) % 2 === 0, lx = long ? 0.62 : 0.3, lz = long ? 0.3 : 0.62, q = 0.055, j = hash01(sx * 3 + i, sz, 80), tone = ROCK[Math.floor(j * 5) % 5];
      const y0 = i * hq + 0.012, y1 = (i + 1) * hq - 0.012, lo = rgb(tone, 0.72), hi = rgb(tone, 1.14);
      f.quad([sx * (HX - lx), y0, sz * (HZ + q)], [sx * (HX + q), y0, sz * (HZ + q)], [sx * (HX + q), y1, sz * (HZ + q)], [sx * (HX - lx), y1, sz * (HZ + q)], lo, lo, hi, hi, [0, 0, sz]);
      f.quad([sx * (HX + q), y0, sz * (HZ - lz)], [sx * (HX + q), y0, sz * (HZ + q)], [sx * (HX + q), y1, sz * (HZ + q)], [sx * (HX + q), y1, sz * (HZ - lz)], lo, lo, hi, hi, [sx, 0, 0]);
    }
  }
  // the chimney: a tall stack of render with a stone cap and two pots
  const cx = 1.2, cz = -0.6, ren = rgb(0xe3d6b8);
  f.block(cx - 0.26, H + 0.75, cz - 0.26, cx + 0.26, H + 1.95, cz + 0.26, ren, 'nsew', 1);
  f.block(cx - 0.33, H + 1.95, cz - 0.33, cx + 0.33, H + 2.07, cz + 0.33, rgb(ROCK[1]), 'nsewu', 1.15);
  for (const s of [-1, 1]) {
    const pot = new THREE.CylinderGeometry(0.09, 0.11, 0.26, 6, 1, true);
    pot.translate(cx + s * 0.13, H + 2.2, cz);
    kit.put('solid', M.paint, paint(pot, 0xa85c40), { noCast: true });
  }
  roof(core, f, 3);
  const gc = core.geometry(), gf = f.geometry();
  gc.translate(F.x, y, F.z); gf.translate(F.x, y, F.z);
  kit.put('solid', M.paint, gc);
  kit.put('flat', M.paint, gf, { noCast: true });
  courtyard(kit, M, F, y);
}

/** The courtyard: a well (a ring of stone, two posts and a little roof) and five pots of lavender, as before. */
function courtyard(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ x: number, z: number }} */ F, /** @type {number} */ y) {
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

/** The drying barn's roof, rebuilt: a closed gable core with timber ends, and over each slope courses of barrel tiles (a dark pan and a light cover tile in turn), a ridge cap and a dark eave board. */
export function drawBarnRoof(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h) {
  const f = createFacets(), core = createFacets(), hx = w / 2 + 0.4, hz = d / 2 + 0.5, dark = rgb(0x6b3d2c), wood = rgb(0x8a6a48), ridge = y + h;
  const at = (/** @type {number} */ s, /** @type {number} */ u, /** @type {number} */ v, out = 0) => /** @type {V3} */ ([-hx + 2 * hx * u, y + h * v + out * 0.91, s * (hz * (1 - v) + out * 0.41)]);
  core.quad([-hx, y, hz], [hx, y, hz], [hx, y, -hz], [-hx, y, -hz], wood, wood, wood, wood, [0, -1, 0]); // the roof's underside is timber
  for (const s of [1, -1]) {
    core.quad(at(s, 0, 0, -0.03), at(s, 1, 0, -0.03), at(s, 1, 1, -0.03), at(s, 0, 1, -0.03), dark, dark, dark, dark, [0, 1, s]);
    for (const e of [1, -1]) core.tri([e * hx, y, s * hz], [e * hx, y, 0], [e * hx, ridge, 0], dark, dark, dark, [e, 0, 0]); // the gable's dark backing: the gaps between planks
  }
  for (const e of [1, -1]) { // the gable end in vertical planks of uneven width, each its own shade of weathered timber, a thin dark gap between
    const top = (/** @type {number} */ z) => y + h * (1 - Math.min(1, Math.abs(z) / hz));
    let za = -hz, i = 0;
    while (za < hz - 0.05) {
      let zb = Math.min(hz, za + 0.45 + 0.35 * hash01(i, e + 2, 65));
      if (za < -0.001 && zb > 0.001) zb = 0; // a plank ends at the peak line, so every plank is a plain trapezoid
      const j = hash01(i, e + 2, 66), k = 0.78 + 0.4 * j, a = za + 0.012, b = zb - 0.012;
      const lo = rgb(0x8a6a48, k * 0.8, 0x4d3a2c, j > 0.85 ? 0.4 : 0), hi = rgb(0x8a6a48, k * 1.05, 0xb59a74, j < 0.12 ? 0.3 : 0), out = e * 0.02;
      core.quad([e * hx + out, y, a], [e * hx + out, y, b], [e * hx + out, top(b), b], [e * hx + out, top(a), a], lo, lo, hi, hi, [e, 0, 0]);
      za = zb; i++;
    }
  }
  for (const s of [1, -1]) {
    const cols = 10, rows = 2;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const j = hash01(c + s * 13, r, 63), base = 0xb2573a, k = 0.94 + 0.12 * j; // the same single terracotta as the farmhouse
      const foot = rgb(base, k * 0.8, 0x7d8a58, r === 0 && hash01(c, r + s, 64) > 0.9 ? 0.2 : 0), head = rgb(base, k * 1.03);
      f.quad(at(s, c / cols, r / rows, 0.045), at(s, (c + 1) / cols, r / rows, 0.045), at(s, (c + 1) / cols, (r + 1) / rows), at(s, c / cols, (r + 1) / rows), foot, foot, head, head, [0, 1, s]);
    }
    const board = rgb(0x4d3a2c);
    f.quad([-hx, y - 0.14, s * hz], [hx, y - 0.14, s * hz], [hx, y + 0.04, s * hz], [-hx, y + 0.04, s * hz], board, board, board, board, [0, 0, s]);
  }
  f.block(-hx - 0.1, ridge - 0.04, -0.15, hx + 0.1, ridge + 0.17, 0.15, rgb(0xa04e36), 'nsewu', 1.15);
  const gc = core.geometry(), gf = f.geometry();
  gc.translate(x, 0, z); gf.translate(x, 0, z);
  kit.put('solid', M.paint, gc);
  kit.put('flat', M.paint, gf, { noCast: true });
}
