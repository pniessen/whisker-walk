// MARRAKECH SOUK: ROCK AND BARK. The lane's walls and the courtyard's walls were plain painted slabs. This gives the big faces a true skin, the way an old medina wall really is: a rubble-stone footing (uneven blocks, sloped tops,
// chipped corners, damp-darkened at the foot) under a lime-plaster skin that is a little wavy, mottled, streaked dark where rain runs off the roof edge, pale with salt just above the footing, and broken in places so the
// mud brick shows through with a real step at the edge. Rammed earth, lime plaster and rubble footings occur together in Moroccan medinas; moss and lichen do not (it is too dry), so none is drawn. Under the beams of
// the skin is laid in lifts, as rammed earth is: each lift sits a little back from the one below, so a ledge runs along the whole face.
// Look only: ONE merged non-casting mesh (one draw), no collider (it all lies within 14 cm of the walls' own faces, and the colliders stand at the faces), no light, no words, no random draw (hash01 of the face), nothing moves,
// so reduced motion shows the same frame. LOW keeps half the cells and blocks, LITE (bare, rung 7 or more) none. Part of the lazy stage (soukstageb.js wraps the life slot with addRockAndBark); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
/** One wall face: origin on the wall's face, unit direction along it, unit normal into the open air, length, tone, seed, cell step and the top of the wall. */
/** @typedef {{ ox: number, oz: number, ax: number, az: number, nx: number, nz: number, len: number, hex: number, seed: number, step: number, top: number, brackets?: boolean, bot?: number }} Face (bot: a skin-only strip over a door, from this height up, with no footing) */

export const TRI_CAP = 2500; // the pass's budget (an M1 iPad Air is the slowest device designed for)
const WEST = 0xb9783f, EAST = 0xb06c3a, COURT_W = 0xb9783f, COURT_E = 0xb06c3a, NORTH = 0xc08a50; // the walls' own tones (soukstageb.js)
const STONES = [0x8e7a60, 0x7c6b55, 0x9a8463, 0x74644f, 0x86735a, 0x927f66];
const PALE = 0xe3d5b8, DAMP = 0x7a5a42;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function rockLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The faces that get a skin, as plain numbers (x, z of the origin, direction along, normal into the air). The lane's walls come first: they fill most of the picture from the path. */
export function wallFaces(level = 'high') {
  if (level === 'lite') return [];
  const m = level === 'low' ? 2.4 : 1;
  /** @type {Face[]} */ const out = [];
  /** @type {(ox: number, oz: number, ax: number, az: number, nx: number, nz: number, len: number, hex: number, step: number, brackets?: boolean, bot?: number) => void} */
  const add = (ox, oz, ax, az, nx, nz, len, hex, step, brackets = false, bot) => { out.push({ ox, oz, ax, az, nx, nz, len, hex, seed: out.length * 7 + 3, step: step * m, top: 3.98, brackets, bot }); };
  for (const [z0, z1] of [[12.2, 25.8], [-8, -2.7], [-1.3, 9.8]]) add(-3.2, z0, 0, 1, 1, 0, z1 - z0, WEST, 1.35, true); // the lane's west wall, between its doorways (the mouth's end now reaches the wall's real end at z -8)
  add(3.2, -8, 0, 1, -1, 0, 33.8, EAST, 1.35, true); // the lane's east wall
  // the arcade's back walls: stopped at each blue door's edges (doors at z -12, -17, -22, -27, 1.5 wide, 2.2 high: soukstageb.js), so every door shows whole; a skin-only strip carries on over each door
  const DOORS = [-12, -17, -22, -27], HALF = 0.8, DOOR_TOP = 2.25;
  for (const [ox, nx, hex] of /** @type {const} */ ([[-11.7, 1, COURT_W], [11.7, -1, COURT_E]])) {
    let u0 = 0;
    for (const dz of DOORS) { const a = -7.4 - dz - HALF, b = -7.4 - dz + HALF; add(ox, -7.4 - u0, 0, -1, nx, 0, a - u0, hex, 1.7); if (level !== 'low') add(ox, -7.4 - a, 0, -1, nx, 0, b - a, hex, 1.7, false, DOOR_TOP); u0 = b; }
    add(ox, -7.4 - u0, 0, -1, nx, 0, 22.2 - u0, hex, 1.7);
  }
  add(-11.7, -29.1, 1, 0, 0, 1, 23.4, NORTH, 2.8); // round 2: the courtyard's back wall, facing the player, corner to corner
  add(3.2, -8, 1, 0, 0, -1, 8.5, COURT_E, 2.6); // the south wall's courtyard face either side of the lane's mouth, from the wall's end at the mouth round the corner
  add(-11.7, -8, 1, 0, 0, -1, 8.5, COURT_W, 2.6);
  for (const [z, nz] of [[-2.7, 1], [-1.3, -1], [9.8, 1], [12.2, -1]]) add(-4, z, 1, 0, 0, nz, 0.8, WEST, 0.95); // the west wall's ends at its doorways
  return out;
}

const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
const clamp01 = (/** @type {number} */ t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
/** Smooth value noise on a lattice (0..1). */
function noise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ seed) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy);
  return mix(mix(hash01(ix, iy, seed), hash01(ix + 1, iy, seed), fx), mix(hash01(ix, iy + 1, seed), hash01(ix + 1, iy + 1, seed), fx), fy);
}

/** @returns {{ pos: number[], nrm: number[], col: number[], tris: number, tri: (p: V3[], c: V3[], n: V3[]) => void }} */
function createSink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nrm = [];
  /** @type {number[]} */ const col = [];
  const sink = {
    pos, nrm, col, tris: 0,
    /** A triangle with its own colours and normals; the winding is fixed to agree with the normals, so a caller never has to think about it. */
    tri(/** @type {V3[]} */ p, /** @type {V3[]} */ c, /** @type {V3[]} */ n) {
      const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], vx = p[2][0] - p[0][0], vy = p[2][1] - p[0][1], vz = p[2][2] - p[0][2];
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      const flip = fx * (n[0][0] + n[1][0] + n[2][0]) + fy * (n[0][1] + n[1][1] + n[2][1]) + fz * (n[0][2] + n[1][2] + n[2][2]) < 0;
      for (const k of flip ? [0, 2, 1] : [0, 1, 2]) { pos.push(...p[k]); nrm.push(...n[k]); col.push(...c[k]); }
      sink.tris++;
    },
  };
  return sink;
}

const _c = new THREE.Color();
/** @returns {V3} */
function rgb(/** @type {number} */ hex, k = 1) { _c.setHex(hex); return [_c.r * k, _c.g * k, _c.b * k]; }
/** @returns {V3} */
function tint(/** @type {V3} */ a, /** @type {number} */ hex, /** @type {number} */ t) { _c.setHex(hex); return [mix(a[0], _c.r, t), mix(a[1], _c.g, t), mix(a[2], _c.b, t)]; }
/** @returns {V3} */
const scale3 = (/** @type {V3} */ a, /** @type {number} */ k) => [a[0] * k, a[1] * k, a[2] * k];
/** @returns {V3} */
const at = (/** @type {Face} */ F, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ off) => [F.ox + F.ax * u + F.nx * off, y, F.oz + F.az * u + F.nz * off];

/** The footing: uneven rubble blocks along the face. Each is a wedge with a two-faceted front, a sloped top and its own height, so the skyline of the footing is broken. */
export function footing(/** @type {Face} */ F) {
  /** @type {{ u0: number, u1: number, h0: number, h1: number, p: number, hex: number }[]} */ const blocks = [];
  let u = 0, i = 0, prev = 0.55;
  while (u < F.len - 0.01) {
    const L = Math.min((0.5 + 0.7 * hash01(i, F.seed, 11)) * (F.step / 0.95), F.len - u), tall = 0.42 + 0.34 * hash01(i, F.seed, 12);
    const h0 = Math.max(0.3, mix(prev, tall, 0.55) + (hash01(i, F.seed, 13) - 0.5) * 0.08), h1 = Math.max(0.3, tall + (hash01(i, F.seed, 14) - 0.5) * 0.14);
    blocks.push({ u0: u, u1: u + L, h0, h1, p: 0.07 + 0.07 * hash01(i, F.seed, 15), hex: STONES[Math.floor(hash01(i, F.seed, 16) * STONES.length)] });
    u += L; prev = h1; i++;
  }
  return blocks;
}

/** How high the footing stands at `u` along the face (the lower of the two blocks at a joint). */
function footTop(/** @type {ReturnType<typeof footing>} */ blocks, /** @type {number} */ u) {
  let best = 0.5;
  for (const b of blocks) { if (u >= b.u0 - 1e-6 && u <= b.u1 + 1e-6) { const h = mix(b.h0, b.h1, clamp01((u - b.u0) / (b.u1 - b.u0 || 1))); best = best === 0.5 ? h : Math.min(best, h); } }
  return best;
}

function emitFooting(/** @type {ReturnType<typeof createSink>} */ S, /** @type {Face} */ F, /** @type {ReturnType<typeof footing>} */ blocks) {
  const n3 = (/** @type {number} */ k) => /** @type {V3} */ ([F.nx * k, 1 - k, F.nz * k]);
  blocks.forEach((b, i) => {
    const mid = Math.min(0.148, b.p * (0.9 + 0.2 * hash01(i, F.seed, 17))), ym = 0.5 * mix(b.h0, b.h1, 0.5) * (0.85 + 0.3 * hash01(i, F.seed, 18)), c = rgb(b.hex, 0.86 + 0.28 * hash01(i, F.seed, 19));
    const dark = scale3(tint(c, DAMP, 0.35), 0.8), mid3 = c, lite = scale3(tint(c, PALE, 0.08), 1.06);
    const ua = b.u0, ub = b.u1;
    const A = at(F, ua, 0, b.p * 0.75), B = at(F, ub, 0, b.p * 0.75), Am = at(F, ua + 0.02, ym, mid), Bm = at(F, ub - 0.02, ym, mid), At = at(F, ua + 0.03, b.h0, b.p * 0.5), Bt = at(F, ub - 0.03, b.h1, b.p * 0.5);
    const Ab = at(F, ua, b.h0, 0), Bb = at(F, ub, b.h1, 0);
    const nl = /** @type {V3} */ ([F.nx * 0.55, -0.35, F.nz * 0.55]), nm = /** @type {V3} */ ([F.nx * 0.95, 0.25, F.nz * 0.95]), nt = /** @type {V3} */ ([F.nx * 0.5, 0.85, F.nz * 0.5]);
    S.tri([A, B, Bm], [dark, dark, mid3], [nl, nl, nm]); S.tri([A, Bm, Am], [dark, mid3, mid3], [nl, nm, nm]); // the lower facet of the front
    S.tri([Am, Bm, Bt], [mid3, mid3, lite], [nm, nm, nt]); S.tri([Am, Bt, At], [mid3, lite, lite], [nm, nt, nt]); // the upper facet
    S.tri([At, Bt, Bb], [lite, lite, lite], [n3(0.1), n3(0.1), n3(0.1)]); S.tri([At, Bb, Ab], [lite, lite, lite], [n3(0.1), n3(0.1), n3(0.1)]); // the sloped top, lit by the sky
    for (const side of [-1, 1]) { // an end shows only where the next block is lower
      const nb = blocks[i + side];
      const hHere = side < 0 ? b.h0 : b.h1, hNb = nb ? (side < 0 ? nb.h1 : nb.h0) : 0.0;
      if (hNb > hHere - 0.03) continue;
      const u = side < 0 ? ua : ub, e = scale3(c, 0.78), ne = /** @type {V3} */ ([F.ax * side, 0, F.az * side]);
      const base = at(F, u, 0, b.p * 0.75), fm = at(F, u, ym, mid), ft = at(F, u, hHere, b.p * 0.5), bt = at(F, u, hHere, 0), bb = at(F, u, 0, 0);
      S.tri([bb, base, fm], [e, e, e], [ne, ne, ne]); S.tri([bb, fm, bt], [e, e, e], [ne, ne, ne]); S.tri([bt, fm, ft], [e, e, e], [ne, ne, ne]);
    }
  });
}

/** The relief of the plaster skin over the wall (metres out from the face): a slow wave, a finer pucker, and thinner towards the wall's top. */
function relief(/** @type {Face} */ F, /** @type {number} */ u, /** @type {number} */ y) {
  const top = sm(clamp01((F.top - y) / 0.7));
  return (0.025 + 0.06 * noise(u / 1.3, y / 0.9, F.seed + 2) + 0.014 * noise(u / 0.35, y / 0.3, F.seed + 5)) * (0.15 + 0.85 * top);
}

/** The skin's colour at a point: the wall's own tone, mottled, dark where rain streaks run down from the roof's edge, damp and pale with salt above the footing, bleached a little at the top. */
function skinColour(/** @type {Face} */ F, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ foot) {
  const k = F.seed;
  let c = rgb(F.hex, 0.82 + 0.34 * noise(u / 1.7, y / 1.3, k + 1) + 0.08 * (noise(u / 0.5, y / 0.4, k + 10) - 0.5));
  const s = hash01(Math.floor(u / 0.5), 0, k + 7), streak = s > 0.55 ? (s - 0.55) / 0.45 : 0;
  c = scale3(c, 1 - 0.26 * streak * clamp01((y - 1.0) / 2.6) * (0.4 + 0.6 * noise(u * 0.6, y * 0.7, k + 8)));
  const damp = 1 - clamp01((y - foot) / 1.15);
  c = tint(c, DAMP, 0.32 * damp * (0.4 + 0.6 * noise(u / 0.8, y / 0.5, k + 4)));
  const salt = clamp01(1 - Math.abs(y - (foot + 0.3)) / 0.45) * sm(clamp01((noise(u / 0.7, y / 0.4, k + 9) - 0.42) * 4));
  c = tint(c, PALE, 0.2 * salt);
  return tint(c, 0xe0b88a, 0.14 * clamp01((y - 2.8) / 1.0));
}

/** The skin's rows up the wall: a fraction of the height, the rammed-earth lift it belongs to (each lift sits a little further back than the one below it), and whether the strip above this row is the ledge between two lifts. */
const ROWS = /** @type {const} */ ([[0, 0, 0], [0.12, 0, 0], [0.3, 0, 1], [0.318, 1, 0], [0.55, 1, 1], [0.568, 2, 0], [0.8, 2, 1], [0.818, 3, 0], [1, 3, 0]]);
const LEDGE = 0.014; // how far each lift sits back from the one below, in metres

function emitSkin(/** @type {ReturnType<typeof createSink>} */ S, /** @type {Face} */ F, /** @type {ReturnType<typeof footing>} */ blocks) {
  const cols = Math.max(1, Math.round(F.len / F.step)), R = ROWS.length - 1;
  /** @type {{ p: V3, n: V3, c: V3, u: number, y: number, d: number }[][]} */ const V = [];
  for (let i = 0; i <= cols; i++) {
    const u = (i / cols) * F.len + (i > 0 && i < cols ? (hash01(i, F.seed, 21) - 0.5) * 0.3 * F.step : 0), foot = F.bot ?? footTop(blocks, u), yb = F.bot ?? foot - 0.05;
    /** @type {typeof V[number]} */ const colV = [];
    for (let j = 0; j <= R; j++) {
      const [fr, lift, isStrip] = ROWS[j], y = mix(yb, F.top, fr) + (j > 0 && j < R && !isStrip && !ROWS[j - 1][2] ? (hash01(i, j, F.seed + 22) - 0.5) * 0.1 : 0);
      const d = relief(F, u, y) - lift * LEDGE * sm(clamp01((F.top - y) / 1.2));
      colV.push({ p: at(F, u, y, d), n: [F.nx, 0, F.nz], c: skinColour(F, u, y, foot), u, y, d });
    }
    V.push(colV);
  }
  for (let i = 0; i <= cols; i++) { // smooth normals from the grid itself, kept inside each lift so the ledges stay crisp
    for (let j = 0; j <= R; j++) {
      const v = V[i][j], iu = V[Math.min(i + 1, cols)][j], il = V[Math.max(i - 1, 0)][j];
      const jp = j < R && ROWS[j + 1][1] === ROWS[j][1] ? j + 1 : j, jm = j > 0 && ROWS[j - 1][1] === ROWS[j][1] ? j - 1 : j;
      const ddu = (iu.d - il.d) / (iu.u - il.u || 1), ddy = jp === jm ? 0 : (V[i][jp].d - V[i][jm].d) / (V[i][jp].y - V[i][jm].y || 1);
      const nx = F.nx - ddu * F.ax, ny = -ddy, nz = F.nz - ddu * F.az, l = Math.hypot(nx, ny, nz);
      v.n = [nx / l, ny / l, nz / l];
    }
  }
  /** @type {{ v: typeof V[number][number][], ledge: boolean }[]} */ const T = [];
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < R; j++) {
      const a = V[i][j], b = V[i + 1][j], c = V[i + 1][j + 1], d = V[i][j + 1], ledge = ROWS[j][1] !== ROWS[j + 1][1];
      if (hash01(i, j, F.seed + 23) > 0.5) T.push({ v: [a, b, c], ledge }, { v: [a, c, d], ledge }); // the diagonal turns by hash, so no seam runs straight
      else T.push({ v: [a, b, d], ledge }, { v: [b, c, d], ledge });
    }
  }
  const up = /** @type {V3} */ ([F.nx * 0.85, 0.5, F.nz * 0.85]);
  T.forEach((t) => {
    if (t.ledge) { // the ledge between two lifts: a thin sloped face that catches the sky, with the lighter lime of its lip
      const lc = t.v.map((q, m) => tint(q.c, PALE, m < 2 ? 0.03 : 0.1));
      S.tri(t.v.map((q) => q.p), lc, [up, up, up]); return;
    }
    S.tri(t.v.map((q) => q.p), t.v.map((q) => q.c), t.v.map((q) => q.n));
  });
}

/** The whole skin, footing and brackets of every face as one geometry (non-indexed, position, normal, colour). */
export function rockGeometry(level = 'high') {
  const S = createSink();
  for (const F of wallFaces(level)) {
    const blocks = F.bot === undefined ? footing(F) : [];
    emitFooting(S, F, blocks);
    emitSkin(S, F, blocks);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(S.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(S.nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(S.col, 3));
  return g;
}

/** Adds the skin to a life object (souklife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addRockAndBark(/** @type {ReturnType<typeof import('./souklife.js').createSoukLife> & { rock?: THREE.Mesh }} */ life, /** @type {{ tier?: Tier } | undefined} */ ctx) {
  const level = rockLevel(ctx?.tier);
  if (level === 'lite') return life;
  const geo = rockGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, emissive: 0x4a382a }); // the walls' own warm glow of bounce light (soukstageb.js)
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'souk:rock';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    rock: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
