// THE ZINC QUAYS: LANDMARK AND WALLS (a beauty pass on the biggest built faces). Look only: ONE merged vertex-coloured mesh (one draw), no collider, no light, no words, no random draw (hash01 of the place), nothing moves,
// so reduced motion shows the same frame. It builds what a real quay wall has, over the plain boxes of paris.js and parisstageb.js:
//  - the three long walls (the towpath parapet, the quay's retaining wall, the river wall) get courses of cut stone, each block its own tone and depth, with joints, a darker damp course at the waterline and green at the river wall's foot;
//  - the mansard block and the bakery: a rusticated ground floor with deep grooves, corner quoins, a string course and a cornice, stone surrounds with sill and lintel at every window, rain streaks under the sills,
//    and three new windows on the block's west flank (the wall you see first from the square);
//  - the zinc roofs: standing seams every 0.9 m with alternate sheets a shade apart, and a ridge cap;
//  - the footbridge: paving joints across the deck ;
//  - the barge: a hull strake, cabin windows and two bollards.
// The far tower (the landmark) is rebuilt in parisfar.js as an open iron lattice; nothing here touches it. Part of the lazy stage (parisstageb.js wraps the life slot with addParisDetail); nothing runs at start-up.
// LOW draws about half (blocks twice as wide, seams twice as far apart, no window dress, streaks, quoins or pilasters), LITE (bare, rung 7+) none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as P from './parisplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {THREE.BufferGeometry[]} Geos */

const QY = P.LEVELS.quayY;
const CREAM_DARK = 0xb5a582, CREAM_LIGHT = 0xeadfc2, PALE = 0xf0e6cf, STREAK = 0xc9b98f, SHUTTER = 0x6f8f7a, GLASS = 0x35404a, ZINC_SEAM = 0x7f8c97, ZINC_LIGHT = 0x93a2ae, ZINC_WEATHER = 0x8a98a4;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): about half; else 'high'. */
export function parisDetailLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** A flat piece standing on y, centred on (x, z), facing 'N' (-z), 'S' (+z), 'E' (+x) or 'W' (-x). */
function face(/** @type {Geos} */ g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {string} */ dir, /** @type {number} */ hex, jit = 0) {
  const yaw = dir === 'N' ? Math.PI : dir === 'E' ? Math.PI / 2 : dir === 'W' ? -Math.PI / 2 : 0;
  g.push(K.paint(K.place(new THREE.PlaneGeometry(w, h), x, y + h / 2, z, { yaw }), hex, jit));
}
/** A box standing on y, centred on (x, z). */
function bx(/** @type {Geos} */ g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, jit = 0) {
  g.push(K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z), hex, jit));
}

/**
 * Courses of cut stone over a wall face. The face runs along `axis` ('x': fixed z; 'z': fixed x) from `from` to `to`, `rows` courses of `rowH` from y0, blocks about `bw` long (staggered, each its own length, tone
 * and depth), a 4 cm joint all round. `wear(row, k)` may return another colour for a block (damp, moss); `skip(u)` leaves a gap (a stair, the bridge).
 */
function blocks(/** @type {Geos} */ g, /** @type {{ axis: 'x' | 'z', fixed: number, from: number, to: number, y0: number, rows: number, rowH: number, bw: number, dir: string, hex: number, seed: number, skip?: (u: number) => boolean, wear?: (row: number, k: number) => number }} */ o) {
  const out = o.dir === 'S' || o.dir === 'E' ? 1 : -1;
  for (let r = 0; r < o.rows; r++) {
    let u = o.from - (r % 2 ? o.bw * 0.5 : 0), k = 0;
    while (u < o.to) {
      const w = o.bw * (0.75 + 0.5 * hash01(r, k, o.seed));
      const a = Math.max(u, o.from), b = Math.min(u + w, o.to);
      u += w;
      k++;
      if (b - a < 0.4 || (o.skip && (o.skip(a) || o.skip(b) || o.skip((a + b) / 2)))) continue;
      const hh = hash01(r + 7, k, o.seed + 1), c = (a + b) / 2, n = o.fixed + out * (0.014 + 0.012 * hash01(r, k, o.seed + 2));
      const worn = o.wear ? o.wear(r, k) : 0;
      const hex = worn || o.hex;
      const bw = b - a - 0.05, bh = o.rowH - 0.045;
      face(g, o.axis === 'x' ? c : n, o.y0 + r * o.rowH + 0.0225, o.axis === 'x' ? n : c, bw, bh, o.dir, hex, (hh - 0.5) * 2.4);
    }
  }
}

/** A window's dressing on a wall face: a pale surround, a sill and a lintel, rain streaks hanging from the sill's ends; `full` also draws the dark glass and the two shutters (a new window). */
function windowDress(/** @type {Geos} */ g, /** @type {'x' | 'z'} */ axis, /** @type {number} */ fixed, /** @type {number} */ s, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ wd, /** @type {number} */ h, /** @type {boolean} */ full, /** @type {boolean} */ streaks) {
  const dir = axis === 'z' ? (s > 0 ? 'S' : 'N') : s > 0 ? 'E' : 'W';
  const at = (/** @type {number} */ d) => fixed + s * d;
  const put = (/** @type {number} */ du, /** @type {number} */ yy, /** @type {number} */ ww, /** @type {number} */ hh, /** @type {number} */ dd, /** @type {number} */ nc, /** @type {number} */ hex) => { // width along the wall ww, depth out from it dd, centre nc out
    if (axis === 'z') bx(g, u + du, yy, at(nc), ww, hh, dd, hex);
    else bx(g, at(nc), yy, u + du, dd, hh, ww, hex);
  };
  face(g, axis === 'z' ? u : at(0.012), y - 0.15, axis === 'z' ? at(0.012) : u, wd + 0.5, h + 0.3, dir, PALE); // the surround, a pale frame on the wall
  if (full) {
    put(0, y, wd, h, 0.04, 0.035, GLASS);
    for (const q of [-1, 1]) put(q * (wd / 2 + 0.19), y - 0.05, 0.32, h + 0.1, 0.05, 0.05, SHUTTER);
  }
  put(0, y - 0.2, wd + 0.5, 0.08, 0.22, 0.11, PALE); // the sill
  put(0, y + h + 0.15, wd + 0.5, 0.12, 0.12, 0.06, PALE); // the lintel
  if (streaks) for (const q of [-1, 1]) face(g, axis === 'z' ? u + q * (wd / 2 + 0.05) : at(0.008), y - 0.8, axis === 'z' ? at(0.008) : u + q * (wd / 2 + 0.05), 0.1, 0.6, dir, STREAK, 0.4);
}

/** A standing seam roof slope: the slope runs from (zA, yA) up to (zR, yR) across x0..x1, facing north (its low edge is the north one); sheets `pitch` wide, alternate sheets a shade apart, a seam each. */
function seams(/** @type {Geos} */ g, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ zA, /** @type {number} */ yA, /** @type {number} */ zR, /** @type {number} */ yR, /** @type {number} */ pitch, /** @type {boolean} */ sheets) {
  const dz = zR - zA, dy = yR - yA, len = Math.hypot(dz, dy), a = Math.atan2(dy, dz);
  const cz = (zA + zR) / 2, cy = (yA + yR) / 2, nz = -Math.sin(a) * 0.012, ny = Math.cos(a) * 0.012;
  const n = Math.floor((x1 - x0) / pitch);
  g.push(K.paint(K.place(new THREE.PlaneGeometry(x1 - x0, len), (x0 + x1) / 2, cy + ny * 0.5, cz + nz * 0.5, { pitch: -Math.PI / 2 - a }), ZINC_LIGHT, 0)); // every sheet one blue-grey, no stripes
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * pitch;
    g.push(K.paint(K.place(new THREE.PlaneGeometry(0.035, len), x, cy + ny, cz + nz, { pitch: -Math.PI / 2 - a }), ZINC_SEAM, 0)); // a thin seam, only a little darker
  }
  if (sheets) for (let i = 0; i < 3; i++) { // slight weathering: a faint darker run down the slope
    const x = x0 + (x1 - x0) * (0.15 + 0.3 * i + 0.1 * hash01(i, n, 77));
    g.push(K.paint(K.place(new THREE.PlaneGeometry(0.3, len * 0.6), x, cy - dy * 0.1 + ny * 0.7, cz - dz * 0.1 + nz * 0.7, { pitch: -Math.PI / 2 - a }), ZINC_WEATHER, 0));
  }
}

/** The geometry of the whole pass; `lod` 1 (high) or 2 (low: blocks twice as wide and no small trim). */
export function parisDetailGeometry(/** @type {1 | 2} */ lod) {
  /** @type {Geos} */ const g = [];
  const B = P.PARIS_BOUNDS, Mn = P.MANSARD, Bk = P.BAKERY, Z = P.ZINC_ROOF, trim = lod === 1;
  const stairX = P.LEVELS.stairs.map((s) => s.x);
  const gapN = P.NORTH_WALL.gap, gapP = P.PARAPET.gap;

  // the three long walls
  const nearStair = (/** @type {number} */ u) => stairX.some((sx) => Math.abs(u - sx) < P.LEVELS.stairW / 2 + 0.7);
  const parapetFace = P.PARAPET.z - 1.45 / 2 + 0.35 + 1.45 / 2;
  for (const [x0, x1] of [[-42, gapP[0] - 0.6], [gapP[1] + 0.6, 42]]) blocks(g, { axis: 'x', fixed: parapetFace, from: x0, to: x1, y0: 0, rows: 3, rowH: P.SHELF.h / 3, bw: 2.8 * lod, dir: 'S', hex: 0xa59a84, seed: 11, wear: (r, k) => (r === 0 && hash01(r, k, 13) > 0.7 ? 0x948a74 : 0) });
  blocks(g, { axis: 'x', fixed: P.LEVELS.quayEdgeZ, from: -42, to: 42, y0: 0, rows: 3, rowH: QY / 3, bw: 3.2 * lod, dir: 'N', hex: 0xc6b99c, seed: 21, skip: nearStair, wear: (r, k) => (r === 0 && hash01(r, k, 23) > 0.55 ? 0xa59b80 : 0) });
  for (const [x0, x1] of [[-42, gapN[0] - 0.6], [gapN[1] + 0.6, 42]]) blocks(g, { axis: 'x', fixed: P.NORTH_WALL.z + 0.4, from: x0, to: x1, y0: 0.08, rows: 2, rowH: 0.45, bw: 3.4 * lod, dir: 'S', hex: 0xc2b496, seed: 31, wear: (r, k) => (r === 0 ? (hash01(r, k, 33) > 0.5 ? 0x9aa07e : 0xaaa488) : r === 1 && hash01(r, k, 35) > 0.8 ? 0xb4ac90 : 0) });

  // the mansard block: a rusticated ground floor, quoins, a string course and a cornice
  const x0 = Mn.x - Mn.w / 2, x1 = Mn.x + Mn.w / 2, z0 = Mn.z - Mn.d / 2, z1 = Mn.z + Mn.d / 2, base = 1.2;
  face(g, Mn.x, QY, z0 - 0.004, Mn.w, base, 'N', CREAM_DARK);
  face(g, x0 - 0.004, QY, Mn.z, Mn.d, base, 'W', CREAM_DARK);
  blocks(g, { axis: 'x', fixed: z0, from: x0 + 0.1, to: x1 - 0.1, y0: QY, rows: 3, rowH: base / 3, bw: 1.7 * lod, dir: 'N', hex: CREAM_LIGHT, seed: 41 });
  blocks(g, { axis: 'z', fixed: x0, from: z0 + 0.1, to: z1 - 0.1, y0: QY, rows: 3, rowH: base / 3, bw: 1.7 * lod, dir: 'W', hex: CREAM_LIGHT, seed: 43 });
  bx(g, Mn.x, QY + base, z0 - 0.03, Mn.w + 0.1, 0.12, 0.1, PALE); // the string course
  bx(g, x0 - 0.03, QY + base, Mn.z, 0.1, 0.12, Mn.d + 0.1, PALE);
  bx(g, Mn.x, QY + Z.terraceY - 0.22, z0 - 0.07, Mn.w + 0.2, 0.22, 0.2, PALE); // the cornice under the terrace
  bx(g, x0 - 0.07, QY + Z.terraceY - 0.22, Mn.z, 0.2, 0.22, Mn.d + 0.2, PALE);
  if (trim) for (const [qx, qs] of [[x0, -1], [x1, 1]]) for (let i = 0; i < 4; i++) face(g, qx - qs * (i % 2 ? 0.25 : 0.4), QY + base + 0.14 + i * 0.4, z0 - 0.03, i % 2 ? 0.5 : 0.8, 0.36, 'N', PALE, (i - 1.5) * 0.4); // the quoins at the two front corners
  if (trim) for (let i = 0; i < 6; i++) windowDress(g, 'z', z0, -1, Mn.x - (Mn.w - 1.6) / 2 + ((i + 0.5) * (Mn.w - 1.6)) / 6, QY + 1.4, 1.0, 1.4, false, trim); // the front's own windows get their dress
  if (trim) for (const z of [-4.8, -1.6, 1.6, 4.8]) bx(g, x0 - 0.04, QY + base + 0.12, Mn.z + z, 0.08, 1.55, 0.36, PALE); // pilasters between them
  for (const z of [Mn.z - 3.2, Mn.z, Mn.z + 3.2]) windowDress(g, 'x', x0, -1, z, QY + 1.4, 1.0, 1.4, true, trim); // three new windows on the west flank

  // the bakery: a rusticated floor, a door surround, sills and lintels
  const bx0 = Bk.x - Bk.w / 2, bx1 = Bk.x + Bk.w / 2, bz0 = Bk.z - Bk.d / 2, bz1 = Bk.z + Bk.d / 2, bbase = 1.0;
  face(g, Bk.x, QY, bz0 - 0.004, Bk.w, bbase, 'N', CREAM_DARK);
  face(g, bx0 - 0.004, QY, Bk.z, Bk.d, bbase, 'W', CREAM_DARK);
  blocks(g, { axis: 'x', fixed: bz0, from: bx0 + 0.1, to: bx1 - 0.1, y0: QY, rows: 3, rowH: bbase / 3, bw: 1.5 * lod, dir: 'N', hex: CREAM_LIGHT, seed: 51, skip: (u) => Math.abs(u - Bk.x) < 1 });
  blocks(g, { axis: 'z', fixed: bx0, from: bz0 + 0.1, to: bz1 - 0.1, y0: QY, rows: 3, rowH: bbase / 3, bw: 1.5 * lod, dir: 'W', hex: CREAM_LIGHT, seed: 53 });
  bx(g, Bk.x, QY + 2.1, bz0 - 0.04, 1.6, 0.14, 0.14, PALE); // the door's lintel
  for (const q of [-1, 1]) bx(g, Bk.x + q * 0.68, QY, bz0 - 0.03, 0.2, 2.1, 0.1, PALE); // its jambs
  bx(g, Bk.x, QY, bz0 - 0.3, 1.5, 0.08, 0.6, 0xcfc3a4); // its step
  bx(g, Bk.x, QY + 3.4, bz0 - 0.03, Bk.w + 0.1, 0.18, 0.1, PALE); // the cornice under the eave
  bx(g, bx0 - 0.03, QY + 3.4, Bk.z, 0.1, 0.18, Bk.d + 0.1, PALE);
  if (trim) for (const wx of [Bk.x + 2.3, Bk.x - 2.6]) windowDress(g, 'z', bz0, -1, wx, QY + 1.4, 1.0, 1.4, false, trim);
  if (trim) windowDress(g, 'x', bx0, -1, Bk.z, QY + 1.4, 1.0, 1.4, true, trim);

  // the zinc roofs
  const mz0 = z0 + 2.6, mzR = (z0 + 2.6 + z1) / 2 - 0.5;
  seams(g, x0 - 0.1, x1 + 0.1, mz0, QY + Z.terraceY + 0.1, mzR, QY + Z.ridgeY, 1.2 * lod, trim);
  bx(g, Mn.x, QY + Z.ridgeY - 0.04, mzR, Mn.w + 0.3, 0.12, 0.22, ZINC_SEAM); // the ridge cap
  seams(g, bx0 - 0.3, bx1 + 0.3, bz0 - 0.3, QY + 3.6, Bk.z, QY + 5.2, 1.2 * lod, trim);
  bx(g, Bk.x, QY + 5.16, Bk.z, Bk.w + 0.9, 0.1, 0.18, ZINC_SEAM);

  // the footbridge: paving joints across the deck
  const prof = P.BRIDGE_PROFILE, cx = P.FOOTBRIDGE.x, dw = P.FOOTBRIDGE.deck.maxX - P.FOOTBRIDGE.deck.minX;
  for (let i = 1; i < prof.length; i++) {
    const za = prof[i - 1][0], ya = prof[i - 1][1], zb = prof[i][0], yb = prof[i][1], len = Math.hypot(zb - za, yb - ya), a = Math.atan2(yb - ya, zb - za), step = 1.5 * lod;
    for (let t = step / 2; t < len; t += step) {
      const zc = za + Math.cos(a) * t, yc = ya + Math.sin(a) * t;
      g.push(K.paint(K.place(new THREE.PlaneGeometry(dw - 0.1, 0.07), cx, yc + 0.012, zc, { pitch: -Math.PI / 2 - a }), 0x9f927a, 0)); // a joint across the deck (the plane's normal tilts up with the slope)
    }
  }

  // the barge: a hull strake, cabin windows
  const Bg = P.BARGE;
  if (trim) for (const s of [-1, 1]) {
    bx(g, Bg.x, 0.55, Bg.z + s * 1.21, 9.05, 0.12, 0.06, 0x24383a);
    if (trim) for (let i = 0; i < 3; i++) face(g, Bg.x - 1.4 + i * 0.9, 1.35, Bg.z + s * 0.91, 0.5, 0.5, s > 0 ? 'S' : 'N', GLASS);
  }
  const out = mergeGeometries(g) ?? new THREE.BufferGeometry();
  for (const p of g) p.dispose();
  return out;
}

/** Adds the pass to a life object (parislife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addParisDetail(/** @type {{ dispose(): void }} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier } | undefined} */ ctx) {
  const level = parisDetailLevel(ctx?.tier);
  const scene = ctx?.scene;
  if (level === 'lite' || !scene) return life;
  const geo = parisDetailGeometry(level === 'low' ? 2 : 1), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.94 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'paris:detail';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return {
    ...life,
    detail: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
