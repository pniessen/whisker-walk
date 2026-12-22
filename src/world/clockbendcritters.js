// CLOCKBEND beauty pass: wild animals. Three small animals that really live on a London river bank, drawn as believable bodies and moved by the life's one clock:
//   shore crabs on the foreshore's sand (olive carapace, eight bent legs, two claws, stalked eyes) that sidle a little way and raise their claws when the cat comes near;
//   grey squirrels at the foot of two park plane trees (grey fur, cream belly, a bushy S-curved tail) that sit up and nibble, flick the tail and turn to look;
//   common frogs on the swan pond's kerb (olive-brown, dark blotches, golden eyes, a pulsing throat) that slip calmly into the water when the cat comes close, and climb back after.
// One merged, vertex-coloured mesh per kind (3 draw calls), no shadow, no light, no collider; every animal stands on ground, kerb or water the plan already has. Placement is fixed data and
// hash01 (no random number, no clock read). Reduced motion draws one still frame; LOW draws about half, LITE none. Part of the lazy stage (created by clockbendlife.js).
import * as THREE from 'three';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import { rockLevel } from './clockbendrock.js';

const freeze = Object.freeze;
export const STILL_CRITTER_T = 4;
/** How close (metres) the cat must be before each kind notices her. */
export const CRITTER_NOTICE = freeze({ crab: 3.2, squirrel: 4.5, frog: 3 });
/** The kerb's top and the water's surface, in metres (the plan's drawn numbers). */
const KERB_TOP = 0.28, WATER_Y = 0.03, SAND_Y = 0.05;

// ---- where they live (pure data: every spot is dry sand, a kerb top, a lawn near a trunk, or the pond's own water) ----
/** Shore crabs on the foreshore sand, west of the ramp and east of the westfoot bridge; `half` is how far each sidles either way along x. */
export const CRABS = freeze([{ x: -8, z: 6.7, half: 0.7 }, { x: -11.4, z: 7.0, half: 0.6 }, { x: -14, z: 6.2, half: 0.5 }].map((c) => freeze(c)));
/** Common frogs on the pond's north kerb, facing the water (+z). */
export const FROGS = freeze([{ x: -33.6, z: -28.08 }, { x: -30.4, z: -28.08 }, { x: -27.4, z: -28.08 }].map((c) => freeze(c)));
/** The two park trees the squirrels live at: the plane trees nearest the keep lawn's and the pond lawn's riverside edge. */
export function squirrelSpots() {
  const trees = P.parkTrees();
  return [[8, -19], [-24.7, -18]].map(([tx, tz]) => {
    const t = trees.reduce((a, b) => (Math.hypot(b.x - tx, b.z - tz) < Math.hypot(a.x - tx, a.z - tz) ? b : a));
    return freeze({ tx: t.x, tz: t.z, R: Math.round((0.4 * t.s + 0.55) * 100) / 100, sweep: 0.55 }); // the squirrel stands R metres out on the tree's riverside (+z) face and scampers +-sweep radians round it
  });
}
/** A squirrel's place when it has run u (0..1) of its way: out from the trunk's riverside face toward the path's grass edge, swinging a little round the tree. Pure. */
export function squirrelAt(/** @type {{ tx: number, tz: number, R: number, sweep: number }} */ q, /** @type {number} */ u) {
  const th = (u * 2 - 1) * q.sweep * 0.6, r = q.R + 1.25 * u;
  return { x: q.tx + Math.sin(th) * r, z: q.tz + Math.cos(th) * r, th };
}
/** How many of each kind to draw at `level` (1 full, 0.5 LOW, 0 LITE). */
export function critterCounts(/** @type {number} */ level) {
  return level >= 1 ? { crab: CRABS.length, squirrel: 2, frog: FROGS.length } : level > 0 ? { crab: 1, squirrel: 1, frog: 2 } : { crab: 0, squirrel: 0, frog: 0 };
}
export const critterLevel = (/** @type {unknown} */ tier) => rockLevel(tier);

// ---- the little mesh builder: ellipsoids, limbs and cones with exact smooth normals and per-vertex colour ----
/** @typedef {{ p: number[], n: number[], c: number[] }} Raw */
/** @typedef {(nx: number, ny: number, nz: number) => number} Tone */
const col = new THREE.Color();
const rawNew = () => /** @type {Raw} */ ({ p: [], n: [], c: [] });
/** @param {Raw} m @param {THREE.Vector3} p @param {THREE.Vector3} n @param {number} hex */
function vert(m, p, n, hex) { col.setHex(hex); m.p.push(p.x, p.y, p.z); m.n.push(n.x, n.y, n.z); m.c.push(col.r, col.g, col.b); }
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _v = new THREE.Vector3();
/**
 * An ellipsoid centred at (cx, cy, cz) with radii (rx, ry, rz), turned by `rot` (x, y, z radians), w x h segments; `tone(nx, ny, nz)` gives the colour from the unit direction.
 * @param {Raw} m @param {number[]} at @param {number[]} r @param {number} w @param {number} h @param {Tone} tone @param {number[]} [rot]
 */
function ell(m, at, r, w, h, tone, rot = [0, 0, 0]) {
  _m.makeRotationFromEuler(_e.set(rot[0], rot[1], rot[2]));
  /** @type {THREE.Vector3[][]} */ const P3 = [];
  /** @type {THREE.Vector3[][]} */ const N3 = [];
  /** @type {number[][]} */ const T = [];
  for (let j = 0; j <= h; j++) {
    P3.push([]); N3.push([]); T.push([]);
    const ph = (j / h) * Math.PI;
    for (let i = 0; i <= w; i++) {
      const th = (i / w) * Math.PI * 2, ux = Math.sin(ph) * Math.cos(th), uy = Math.cos(ph), uz = Math.sin(ph) * Math.sin(th);
      P3[j].push(new THREE.Vector3(ux * r[0], uy * r[1], uz * r[2]).applyMatrix4(_m).add(_v.set(at[0], at[1], at[2])));
      N3[j].push(new THREE.Vector3(ux / r[0], uy / r[1], uz / r[2]).transformDirection(_m));
      T[j].push(tone(ux, uy, uz));
    }
  }
  const put = (/** @type {number} */ j, /** @type {number} */ i) => vert(m, P3[j][i], N3[j][i], T[j][i]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (j > 0) { put(j, i); put(j + 1, i); put(j, i + 1); }
    if (j < h - 1) { put(j, i + 1); put(j + 1, i); put(j + 1, i + 1); }
  }
}
/**
 * A tapered open tube from `a` to `b` (radius r0 to r1, `seg` sides), or a cone when r1 is 0 (the tip at b).
 * @param {Raw} m @param {number[]} a @param {number[]} b @param {number} r0 @param {number} r1 @param {number} seg @param {number} hex
 */
function limb(m, a, b, r0, r1, seg, hex) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize();
  const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), v = new THREE.Vector3().crossVectors(d, u);
  const ring = (/** @type {number} */ i, /** @type {THREE.Vector3} */ c, /** @type {number} */ r) => { const t = (i / seg) * Math.PI * 2; return c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r); };
  const nor = (/** @type {number} */ i) => { const t = (i / seg) * Math.PI * 2; return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)).normalize(); };
  for (let i = 0; i < seg; i++) {
    vert(m, ring(i, A, r0), nor(i), hex); vert(m, ring(i, B, r1), nor(i), hex); vert(m, ring(i + 1, A, r0), nor(i + 1), hex);
    if (r1 > 0) { vert(m, ring(i + 1, A, r0), nor(i + 1), hex); vert(m, ring(i, B, r1), nor(i), hex); vert(m, ring(i + 1, B, r1), nor(i + 1), hex); }
  }
}
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { const x = new THREE.Color(a), y = new THREE.Color(b); return x.lerp(y, Math.min(1, Math.max(0, t))).getHex(); };
const flat = (/** @type {number} */ hex) => () => hex;
/** A soft blotch value 0..1 from a unit direction and a salt (a few lobes, no random number). */
const blotch = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ salt) => 0.5 + 0.5 * Math.sin(x * 7.1 + salt) * Math.sin(z * 6.3 + salt * 1.7) * Math.cos(y * 4.2 + salt * 0.6);

// ---- the three bodies: parts in the animal's own frame (+z forward, +y up, feet on y 0), each with an optional pivot and a motion ----
/** @typedef {{ rx: number, ry: number, rz: number, dx: number, dy: number, dz: number, sx: number, sy: number, sz: number }} Delta */
/** @typedef {{ x: number, y: number, z: number, yaw: number, w: number, move: number, dir: number, h: number, i: number, sit: number }} Actor */
/** @typedef {(a: Actor, T: number, o: Delta) => void} Move */
/** @typedef {{ raw: Raw, pivot: number[] | null, move: Move | null }} Part */

function crabParts() {
  const body = rawNew();
  ell(body, [0, 0.026, 0], [0.105, 0.034, 0.084], 10, 5, (nx, ny, nz) => (ny < -0.1 ? 0xb9ab8a : mix(mix(0x5f5a34, 0x8e8450, blotch(nx, ny, nz, 3)), 0xa89a62, Math.max(0, nz - 0.55) * 1.4)));
  for (const s of [-1, 1]) ell(body, [s * 0.03, 0.05, 0.05], [0.009, 0.011, 0.009], 4, 3, (_x, ny) => (ny > 0.5 ? 0x15120d : 0x9a8f58));
  /** @type {Part[]} */ const parts = [{ raw: body, pivot: null, move: null }];
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const raw = rawNew(), z = -0.035 + k * 0.026, fan = (k - 1.5) * 0.012, tone = mix(0x6c6638, 0x9b8f5c, k / 6);
    limb(raw, [s * 0.078, 0.034, z], [s * 0.128, 0.058, z + fan], 0.0105, 0.0075, 3, tone);
    limb(raw, [s * 0.128, 0.058, z + fan], [s * 0.155, 0.003, z + fan * 2], 0.0075, 0.0035, 3, tone);
    const ph = k * 1.7 + (s > 0 ? 0 : Math.PI);
    parts.push({ raw, pivot: [s * 0.078, 0.034, z], move: (a, T, o) => { const f = a.move * Math.sin(T * 13 + ph); o.rz = -s * 0.28 * f; o.dy = 0.006 * Math.max(0, f); } });
  }
  for (const s of [-1, 1]) {
    const raw = rawNew(), skin = 0x7f7448, tip = 0xc9a070;
    limb(raw, [s * 0.05, 0.034, 0.04], [s * 0.09, 0.05, 0.098], 0.0095, 0.008, 4, skin);
    ell(raw, [s * 0.098, 0.056, 0.118], [0.03, 0.022, 0.033], 6, 3, (_x, _y, nz) => mix(skin, tip, nz * 0.8));
    limb(raw, [s * 0.1, 0.064, 0.136], [s * 0.088, 0.068, 0.168], 0.009, 0, 4, tip);
    limb(raw, [s * 0.108, 0.046, 0.136], [s * 0.1, 0.048, 0.168], 0.008, 0, 4, tip);
    parts.push({ raw, pivot: [s * 0.05, 0.034, 0.04], move: (a, T, o) => { o.rx = -(0.5 * a.sit + 0.08 * Math.sin(T * 1.9 + s)); o.ry = -s * (0.25 * a.sit); o.rz = s * 0.12 * Math.sin(T * 0.9 + s * 2) * (1 - a.sit); } });
  }
  return parts;
}

function squirrelParts() {
  const fur = 0xb4b2a8, back = 0xa0927c, cream = 0xf1eadb, paw = 0xc4a899;
  const body = rawNew();
  ell(body, [0, 0.135, 0], [0.07, 0.1, 0.075], 8, 5, (nx, ny, nz) => mix(mix(fur, back, Math.max(0, -nz) * 0.9 + blotch(nx, ny, nz, 5) * 0.25), cream, Math.max(0, nz - 0.2) * 1.2), [0.3, 0, 0]);
  ell(body, [0, 0.118, 0.052], [0.05, 0.075, 0.036], 6, 3, flat(cream), [0.3, 0, 0]);
  for (const s of [-1, 1]) {
    ell(body, [s * 0.048, 0.062, -0.012], [0.04, 0.056, 0.07], 6, 3, (nx, _y, nz) => mix(fur, back, Math.max(0, -nz) * 0.8 + (nx * s > 0.6 ? 0.2 : 0)));
    ell(body, [s * 0.05, 0.013, 0.05], [0.022, 0.014, 0.06], 4, 3, flat(paw));
    ell(body, [s * 0.028, 0.158, 0.088], [0.014, 0.016, 0.022], 4, 3, flat(paw), [0.4, 0, 0]);
  }
  const head = rawNew();
  ell(head, [0, 0.262, 0.06], [0.052, 0.05, 0.06], 8, 5, (nx, ny, nz) => mix(mix(fur, back, Math.max(0, ny) * 0.5 + Math.max(0, -nz) * 0.4), cream, Math.max(0, -ny - 0.1) * 0.9));
  ell(head, [0, 0.246, 0.116], [0.025, 0.022, 0.03], 5, 3, (_x, _y, nz) => mix(0xcbb9a6, 0xb77f76, Math.max(0, nz - 0.5) * 1.8));
  for (const s of [-1, 1]) {
    ell(head, [s * 0.037, 0.272, 0.097], [0.0135, 0.0145, 0.012], 4, 3, (_x, _y, nz) => (nz > 0.2 ? 0x15110e : 0xd8cdb8));
    limb(head, [s * 0.034, 0.294, 0.036], [s * 0.04, 0.338, 0.026], 0.019, 0, 5, 0x6d675f);
  }
  const tail = rawNew();
  const path = [[0, 0.085, -0.095, 0.055], [0, 0.155, -0.155, 0.07], [0, 0.24, -0.175, 0.082], [0, 0.322, -0.14, 0.078], [0, 0.382, -0.07, 0.06]];
  path.forEach(([x, y, z, r], k) => ell(tail, [x, y, z], [r * 0.95, r * 1.25, r * 0.95], 7, 3, (nx, ny, nz) => mix(mix(0x9b988d, 0xb4b1a5, blotch(nx, ny, nz, 9 + k) * 0.5), 0xe2dfd3, k * 0.17 + Math.max(0, nx) * 0.15), [k * 0.28 - 0.5, 0, 0]));
  return /** @type {Part[]} */ ([
    { raw: body, pivot: null, move: null },
    { raw: head, pivot: [0, 0.235, 0.03], move: (a, T, o) => { const nib = (1 - a.w) * (1 - a.move) * Math.max(0, Math.sin(T * 5.2 + a.i * 2)) ** 2; o.rx = 0.5 * nib - 0.22 * a.w + 0.03 * Math.sin(T * 0.7 + a.i); } },
    { raw: tail, pivot: [0, 0.08, -0.085], move: (a, T, o) => { const flick = Math.max(0, Math.sin(T * 0.55 + a.i * 2.3)) ** 10; o.rz = 0.09 * Math.sin(T * 1.2 + a.i) + 0.55 * flick * (1 + a.w); o.rx = -0.08 * a.w + 0.04 * Math.sin(T * 0.8); } },
  ]);
}

function frogParts() {
  const back = 0x7e7a30, dark = 0x2c2814, belly = 0xdcd4ac;
  const main = rawNew();
  ell(main, [0, 0.03, -0.012], [0.04, 0.03, 0.056], 8, 5, (nx, ny, nz) => (ny < -0.2 ? belly : mix(mix(back, 0x93874f, Math.abs(nx)), dark, Math.max(0, blotch(nx, ny, nz, 2) - 0.55) * 2.6)), [-0.12, 0, 0]);
  ell(main, [0, 0.042, 0.046], [0.032, 0.022, 0.032], 6, 4, (nx, ny, nz) => (ny < -0.3 ? belly : Math.abs(nx) > 0.6 && nz < 0.3 ? dark : mix(back, 0x93874f, 0.25)), [-0.12, 0, 0]);
  for (const s of [-1, 1]) {
    ell(main, [s * 0.024, 0.064, 0.05], [0.0125, 0.0125, 0.0125], 4, 3, (nx, ny, nz) => (nz > 0.35 && Math.abs(ny) < 0.45 ? 0x0e0c08 : 0xc9a63c));
    ell(main, [s * 0.04, 0.03, -0.04], [0.017, 0.024, 0.042], 5, 3, (nx, ny) => mix(back, dark, Math.max(0, 0.35 - ny * 0.5) * (nx * s > 0 ? 0.6 : 0.2)));
    limb(main, [s * 0.052, 0.02, -0.07], [s * 0.06, 0.011, 0.012], 0.009, 0.006, 3, mix(back, dark, 0.35));
    limb(main, [s * 0.06, 0.011, 0.012], [s * 0.074, 0.003, 0.05], 0.008, 0, 3, 0x9d9160);
    limb(main, [s * 0.03, 0.034, 0.038], [s * 0.032, 0.003, 0.068], 0.007, 0.005, 3, 0xa59a68);
  }
  const throat = rawNew();
  ell(throat, [0, 0.026, 0.066], [0.019, 0.014, 0.02], 5, 3, flat(0xe8e0b4));
  return /** @type {Part[]} */ ([
    { raw: main, pivot: null, move: null },
    { raw: throat, pivot: [0, 0.026, 0.06], move: (a, T, o) => { const p = 1 + 0.3 * Math.max(0, Math.sin(T * 2.6 + a.i * 1.9)); o.sx = p; o.sy = p; o.sz = p; } },
  ]);
}

// ---- the motion: where each animal is, as a pure function of the clock T and (for the notice) where the cat is ----
const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how near the cat is (1 close, fading to 0 at `reach`). */
export const closeness = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);
/** A there-and-back shuttle: its place 0..1, its pace 0..1 (0 while it holds) and its direction (+1 out, -1 back). */
export function shuttle(/** @type {number} */ T, /** @type {number} */ walk, /** @type {number} */ hold, /** @type {{ u: number, move: number, dir: number }} */ out) {
  const cycle = 2 * (walk + hold), t = ((T % cycle) + cycle) % cycle, back = t >= walk + hold, local = back ? t - walk - hold : t, k = Math.min(1, local / walk);
  out.u = back ? 1 - smooth(k) : smooth(k);
  out.move = local < walk ? Math.sin(Math.PI * k) : 0;
  out.dir = back ? -1 : 1;
  return out;
}
const turn = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };
const sh = { u: 0, move: 0, dir: 1 };

/** @typedef {{ name: string, parts: Part[], size: number, rough: number, reach: number, spots: { x: number, z: number }[], pose: (a: Actor, T: number, spot: Record<string, number>, cat: { x: number, z: number } | null | undefined, dt: number) => void }} Kind */
/** @type {Record<string, Omit<Kind, 'name' | 'parts' | 'spots'>>} */
const KINDS = {
  crab: {
    size: 2.3, rough: 0.7, reach: CRITTER_NOTICE.crab,
    pose(a, T, c, cat) {
      shuttle(T + a.i * 6.3, 7 + a.i, 4 + a.i, sh);
      let x = c.x + (sh.u * 2 - 1) * c.half;
      a.w = closeness(x, c.z, cat, CRITTER_NOTICE.crab); a.sit = a.w; a.move = sh.move * (1 - a.w);
      if (cat) x += -Math.sign(cat.x - x || 1) * 0.22 * a.w; // a calm shuffle away from the cat, never far
      a.x = x; a.z = c.z; a.y = SAND_Y;
      const toward = cat ? Math.atan2(cat.x - x, cat.z - c.z) : 0;
      a.yaw = turn(Math.PI + 0.25 * Math.sin(T * 0.3 + a.i), toward, a.w * 0.85); // faces the water (north, -z) and squares up to the cat
    },
  },
  squirrel: {
    size: 2.0, rough: 0.95, reach: CRITTER_NOTICE.squirrel,
    pose(a, T, c, cat) {
      shuttle(T + a.i * 9.1, 5, 7, sh);
      const q = squirrelAt(/** @type {{ tx: number, tz: number, R: number, sweep: number }} */ (/** @type {unknown} */ (c)), sh.u), th = q.th, x = q.x, z = q.z;
      a.w = closeness(x, z, cat, CRITTER_NOTICE.squirrel); a.move = sh.move; a.sit = a.w;
      a.x = x; a.z = z; a.y = 0;
      const tangent = Math.atan2(Math.cos(th) * sh.dir, -Math.sin(th) * sh.dir), want = cat ? Math.atan2(cat.x - x, cat.z - z) : th;
      a.yaw = turn(sh.move > 0.05 ? tangent : th + 0.4 * Math.sin(T * 0.2 + a.i), want, a.w);
    },
  },
  frog: {
    size: 3.2, rough: 0.5, reach: CRITTER_NOTICE.frog,
    pose(a, T, c, cat, dt) {
      const want = closeness(c.x, c.z, cat, CRITTER_NOTICE.frog) > 0.45 ? 1 : 0;
      a.h += Math.sign(want - a.h) * Math.min(Math.abs(want - a.h), dt * 1.6); // 0 on the kerb .. 1 afloat (a clock-free glide that holds when the clock holds)
      const k = smooth(a.h);
      a.w = k; a.move = 0; a.sit = 0;
      a.x = c.x; a.z = c.z + 0.5 * k; a.y = KERB_TOP + (WATER_Y - 0.012 - KERB_TOP) * k + 0.13 * Math.sin(Math.PI * k) * (a.h > 0 && a.h < 1 ? 1 : 0);
      a.yaw = 0.18 * Math.sin(T * 0.25 + a.i * 2.1) * (1 - k);
    },
  },
};

/** Where each animal of `kind` starts (the plan's spot, or the squirrel's place on its tree). */
function spotsOf(/** @type {string} */ kind, /** @type {number} */ n) {
  return (kind === 'crab' ? CRABS : kind === 'frog' ? FROGS : squirrelSpots()).slice(0, n);
}

const PARTS = /** @type {Record<string, () => Part[]>} */ ({ crab: crabParts, squirrel: squirrelParts, frog: frogParts });
/** Triangles one animal of `kind` is built of. */
export function critterTriangles(/** @type {string} */ kind) {
  return PARTS[kind]().reduce((s, p) => s + p.raw.p.length / 9, 0);
}
/** Triangles in all, at `level`. */
export function critterTotal(/** @type {number} */ level) {
  const n = /** @type {Record<string, number>} */ (critterCounts(level));
  return Object.keys(n).reduce((s, k) => s + n[k] * critterTriangles(k), 0);
}

const _A = new THREE.Matrix4(), _D = new THREE.Matrix4(), _M = new THREE.Matrix4(), _N = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _t = new THREE.Vector3();
/** @type {Delta} */ const delta = { rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, sx: 1, sy: 1, sz: 1 };

/**
 * The critters of the walk: up to three meshes added to `parent`. update(T, dt, cat) moves them; null where the tier draws none.
 * @param {THREE.Object3D} parent @param {{ reducedMotion?: boolean, tier?: unknown }} [opts]
 */
export function createCritters(parent, { reducedMotion = false, tier = null } = {}) {
  const level = critterLevel(tier);
  if (level <= 0) return null;
  const counts = /** @type {Record<string, number>} */ (critterCounts(level));
  const group = new THREE.Group();
  group.name = 'clockbend:critters';
  Object.assign(group.userData, { noMerge: true, noCast: true, noContactShadow: true });
  /** @type {{ kind: string, k: Omit<Kind, 'name' | 'parts' | 'spots'>, parts: Part[], spots: Record<string, number>[], actors: Actor[], mesh: THREE.Mesh, pos: THREE.BufferAttribute, nor: THREE.BufferAttribute, per: number }[]} */
  const kinds = [];
  for (const name of Object.keys(KINDS)) {
    const n = counts[name];
    if (!n) continue;
    const parts = PARTS[name](), per = parts.reduce((s, p) => s + p.raw.p.length / 3, 0), spots = spotsOf(name, n);
    const pos = new Float32Array(per * n * 3), nor = new Float32Array(per * n * 3), colr = new Float32Array(per * n * 3);
    for (let i = 0; i < n; i++) {
      const tone = 1 + (hash01(i, 7, 6100 + name.length) - 0.5) * 0.16; let o = i * per * 3;
      for (const p of parts) for (let k = 0; k < p.raw.c.length; k++) colr[o++] = Math.min(1, p.raw.c[k] * tone);
    }
    const g = new THREE.BufferGeometry();
    const pa = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), na = new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(per * n * 2), 2));
    const mesh = new THREE.Mesh(g, litMaterial(0xffffff, { vertexColors: true, roughness: KINDS[name].rough }));
    mesh.name = 'clockbend:' + name + 's'; mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    group.add(mesh);
    kinds.push({ kind: name, k: KINDS[name], parts, spots, actors: spots.map((_, i) => ({ x: 0, y: 0, z: 0, yaw: 0, w: 0, move: 0, dir: 1, h: 0, i, sit: 0 })), mesh, pos: pa, nor: na, per });
  }
  parent.add(group);

  function draw(/** @type {number} */ T, /** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
    for (const K of kinds) {
      const P3 = K.pos.array, N3 = K.nor.array;
      K.actors.forEach((a, i) => {
        K.k.pose(a, T, K.spots[i], cat, dt);
        _A.compose(_t.set(a.x, a.y, a.z), _q.setFromEuler(_e.set(0, a.yaw, 0)), _s.setScalar(K.k.size));
        let o = i * K.per * 3;
        for (const p of K.parts) {
          if (p.move && p.pivot) {
            Object.assign(delta, { rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, sx: 1, sy: 1, sz: 1 });
            p.move(a, T, delta);
            _D.compose(_t.set(p.pivot[0] + delta.dx, p.pivot[1] + delta.dy, p.pivot[2] + delta.dz), _q.setFromEuler(_e.set(delta.rx, delta.ry, delta.rz)), _s.set(delta.sx, delta.sy, delta.sz));
            _N.makeTranslation(-p.pivot[0], -p.pivot[1], -p.pivot[2]);
            _M.multiplyMatrices(_A, _D).multiply(_N);
          } else _M.copy(_A);
          const e = _M.elements, rp = p.raw.p, rn = p.raw.n;
          for (let v = 0; v < rp.length; v += 3, o += 3) {
            const x = rp[v], y = rp[v + 1], z = rp[v + 2], nx = rn[v], ny = rn[v + 1], nz = rn[v + 2];
            P3[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P3[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P3[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
            N3[o] = e[0] * nx + e[4] * ny + e[8] * nz; N3[o + 1] = e[1] * nx + e[5] * ny + e[9] * nz; N3[o + 2] = e[2] * nx + e[6] * ny + e[10] * nz;
          }
        }
      });
      K.pos.needsUpdate = true; K.nor.needsUpdate = true;
    }
  }
  draw(STILL_CRITTER_T, 0, null);
  let T = STILL_CRITTER_T;
  return {
    group,
    /** Walk seconds (the life's clock) and the cat; allocates nothing. Does nothing under reduced motion (the one still frame stays). */
    update(/** @type {number} */ t, /** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) { if (reducedMotion) return; T = STILL_CRITTER_T + t; draw(T, dt, cat); },
    /** Where each animal of each kind is now (a test and the picture sheet read it). */
    state: () => kinds.flatMap((K) => K.actors.map((a) => ({ kind: K.kind, x: a.x, y: a.y, z: a.z, yaw: a.yaw, w: a.w }))),
    dispose() { parent.remove(group); for (const K of kinds) { K.mesh.geometry.dispose(); /** @type {THREE.Material} */ (K.mesh.material).dispose(); } },
  };
}
