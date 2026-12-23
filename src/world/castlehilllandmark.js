// CASTLE HILL: LANDMARK AND WALLS. The gatehouse is what the hill is known for, and from the meadow it is a plain slab with a thin hoop. It gets a tiled upper room (courses, a window with open shutters and sill, slits, eaves on
// corbels, a terracotta roof of overlapping tiles, a pennant), a ring of arch stones round the passage on both faces, quoins at the piers' outer corners, and the drawbridge gets its two chains up to the gate. The curtain walls
// get a corbelled cornice under the parapet (the shadow line a real wall has), arrow slits with dressed surrounds and sills, and rain streaks under them. Look only: ONE merged non-casting mesh (one draw), no collider, no light,
// no words, no random draw (hash01 of the place), nothing moves, so reduced motion shows the same frame. Everything stands at 0.14 m or more off the faces the rock pass already coursed, in the air above the walk, or on the gate's own
// piers; nothing is on the path or in a collider (only the two quoin stacks reach down, against the gate's pillars). LOW keeps about half (the outer faces only, wider corbel spacing, no chains, quoins or streaks), LITE (bare, rung 7 or more)
// none. Part of the lazy stage (castlehillstageb.js chains it after the rock pass); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './castlehillplan.js';
import { rockLevel } from './castlehillrock.js';

/** @typedef {import('./castlehillrock.js').Level} Level */
/** @typedef {{ pos: number[], col: number[] }} Buf */
/** @typedef {{ ox: number, oz: number, ux: number, uz: number, nx: number, nz: number }} Face */
const K = (/** @type {number} */ h) => new THREE.Color(h);
const STONES = [0xbcaa88, 0xb09d7e, 0xc2ae8c, 0xb4a283, 0xa89679, 0xc6b392].map(K);
const LIGHT = K(0xcdbb98), JOINT = K(0x8a7f6b), DARK = K(0x3a362f), WOOD = K(0x7a5a3a), WOODD = K(0x5a4128), CLOTH = K(0xc2503c);
const TILES = [0xb4573c, 0xa84f37, 0xbf6240, 0xb05a3c, 0xc36c47].map(K), MOSSY = K(0x7d8a4c), PALE = K(0xcfa27c);
const Y0 = P.HILL.y, TOP = P.WALL.y;

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
/** A three- or four-cornered piece with a colour at each corner, wound so that its front looks along `out`. */
function poly(/** @type {Buf} */ B, /** @type {number[][]} */ p, /** @type {THREE.Color[]} */ c, /** @type {number[]} */ out) {
  _a.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]);
  _b.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]);
  _c.crossVectors(_a, _b);
  const flip = _c.x * out[0] + _c.y * out[1] + _c.z * out[2] < 0, o = p.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], f = flip ? o.slice().reverse() : o;
  for (const i of f) { B.pos.push(p[i][0], p[i][1], p[i][2]); B.col.push(c[i].r, c[i].g, c[i].b); }
}
const shade = (/** @type {THREE.Color} */ c, /** @type {number} */ k) => c.clone().multiplyScalar(k);
/** A face's point: `a` along it, `y` up, `d` out from it. */
const at = (/** @type {Face} */ f, /** @type {number} */ a, /** @type {number} */ y, /** @type {number} */ d) => [f.ox + f.ux * a + f.nx * d, y, f.oz + f.uz * a + f.nz * d];
/** A flat piece standing `d` off the face, darker at its foot and lighter at its top. */
function flat(/** @type {Buf} */ B, /** @type {Face} */ f, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ d, /** @type {THREE.Color} */ c, lo = 0.84, hi = 1.06) {
  poly(B, [at(f, a0, y0, d), at(f, a1, y0, d), at(f, a1, y1, d), at(f, a0, y1, d)], [shade(c, lo), shade(c, lo), shade(c, hi), shade(c, hi)], [f.nx, 0, f.nz]);
}
/** A block standing out of the face by `d`: its front, top, bottom and two ends (sides: false leaves the ends and the bottom off). */
function block(/** @type {Buf} */ B, /** @type {Face} */ f, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ d, /** @type {THREE.Color} */ c, sides = true) {
  const n = [f.nx, 0, f.nz], u = [f.ux, 0, f.uz];
  flat(B, f, a0, a1, y0, y1, d, c, 0.9, 1.04);
  poly(B, [at(f, a0, y1, 0), at(f, a1, y1, 0), at(f, a1, y1, d), at(f, a0, y1, d)], [shade(c, 1.1), shade(c, 1.1), shade(c, 1.14), shade(c, 1.14)], [0, 1, 0]);
  if (!sides) return;
  poly(B, [at(f, a0, y0, 0), at(f, a1, y0, 0), at(f, a1, y0, d), at(f, a0, y0, d)], [shade(c, 0.55), shade(c, 0.55), shade(c, 0.62), shade(c, 0.62)], [0, -1, 0]);
  poly(B, [at(f, a0, y0, 0), at(f, a0, y0, d), at(f, a0, y1, d), at(f, a0, y1, 0)], [shade(c, 0.78), shade(c, 0.8), shade(c, 0.9), shade(c, 0.88)], [-u[0], 0, -u[2]]);
  poly(B, [at(f, a1, y0, 0), at(f, a1, y0, d), at(f, a1, y1, d), at(f, a1, y1, 0)], [shade(c, 0.86), shade(c, 0.88), shade(c, 0.98), shade(c, 0.96)], [u[0], 0, u[2]]);
  void n;
}
/** A corbel: a bracket of stone under a ledge, sloping out from the face (its top at `y1`), `w` wide. */
function corbel(/** @type {Buf} */ B, /** @type {Face} */ f, /** @type {number} */ a, /** @type {number} */ w, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ d, /** @type {THREE.Color} */ c) {
  const a0 = a - w / 2, a1 = a + w / 2, u = [f.ux, 0, f.uz], low = y0 + (y1 - y0) * 0.3;
  poly(B, [at(f, a0, y0, 0), at(f, a1, y0, 0), at(f, a1, low, d), at(f, a0, low, d)], [shade(c, 0.5), shade(c, 0.5), shade(c, 0.64), shade(c, 0.64)], [f.nx, -0.7, f.nz]); // the sloping underside (in shadow)
  flat(B, f, a0, a1, low, y1, d, c, 0.86, 1.0);
  poly(B, [at(f, a0, y0, 0), at(f, a0, low, d), at(f, a0, y1, d), at(f, a0, y1, 0)], [shade(c, 0.7), shade(c, 0.78), shade(c, 0.86), shade(c, 0.82)], [-u[0], 0, -u[2]]);
  poly(B, [at(f, a1, y0, 0), at(f, a1, low, d), at(f, a1, y1, d), at(f, a1, y1, 0)], [shade(c, 0.78), shade(c, 0.86), shade(c, 0.96), shade(c, 0.9)], [u[0], 0, u[2]]);
}
/** Rain streak: a long narrow point of darker stone running down from `y` over a face. */
function streak(/** @type {Buf} */ B, /** @type {Face} */ f, /** @type {number} */ a, /** @type {number} */ y, /** @type {number} */ len, /** @type {number} */ w, /** @type {number} */ d, /** @type {THREE.Color} */ base) {
  poly(B, [at(f, a - w / 2, y, d), at(f, a + w / 2, y, d), at(f, a + w * 0.05, y - len, d)], [shade(base, 0.6), shade(base, 0.6), shade(base, 0.86)], [f.nx, 0, f.nz]);
}
const stoneAt = (/** @type {number} */ s, /** @type {number} */ n, /** @type {number} */ r) => STONES[Math.floor(hash01(s + n, r, 51) * STONES.length)].clone().multiplyScalar(0.93 + 0.14 * hash01(s + n, r, 52));

/** Coursed dressed stone over a plain face: bands of blocks of uneven length, a joint's gap between, darker at the foot of each. */
function dressed(/** @type {Buf} */ B, /** @type {Face} */ f, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ rows, /** @type {number} */ seed, /** @type {number} */ d) {
  const h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r++) {
    let a = a0 - hash01(seed, r, 53) * 0.8;
    for (let n = 0; a < a1 - 0.1 && n < 12; n++) {
      const len = 0.9 + 0.8 * hash01(seed + n, r, 54), b0 = Math.max(a, a0) + 0.02, b1 = Math.min(a + len, a1) - 0.02;
      a += len;
      if (b1 - b0 > 0.12) flat(B, f, b0, b1, y0 + r * h + 0.02, y0 + (r + 1) * h - 0.02, d, stoneAt(seed, n, r), 0.8, 1.08);
    }
  }
}


const SPANX = 2.45, ZF = 3.1, ZB = 0.9; // the gate span's half width and its two faces (castlehillparts.js's gate(): 4.9 wide, 2.2 deep, centred on z 2)
const ROOM = { y0: 10.0, y1: 12.1 };

/** The room over the arch: coursed walls, a window with open shutters and a sill on each face, two slits, a corbelled eave. */
function room(/** @type {Buf} */ B, /** @type {Level} */ level) {
  const faces = /** @type {Face[]} */ ([{ ox: 0, oz: ZF, ux: 1, uz: 0, nx: 0, nz: 1 }, { ox: 0, oz: ZB, ux: -1, uz: 0, nx: 0, nz: -1 }]);
  const ends = /** @type {Face[]} */ ([{ ox: SPANX, oz: 2, ux: 0, uz: -1, nx: 1, nz: 0 }, { ox: -SPANX, oz: 2, ux: 0, uz: 1, nx: -1, nz: 0 }]);
  // the core, in the colour of mortar: four walls under the roof (the stones stand 0.03 proud of it, the gaps show it as joints)
  for (const f of [...faces, ...ends]) flat(B, f, -(f.nz ? SPANX : 1.1), f.nz ? SPANX : 1.1, ROOM.y0, ROOM.y1, 0, JOINT, 0.9, 1);
  for (const [i, f] of faces.entries()) {
    if (level === 'low' && i) continue;
    block(B, f, -SPANX - 0.1, SPANX + 0.1, ROOM.y0, ROOM.y0 + 0.16, 0.14, LIGHT, false); // the ledge the room stands back on
    dressed(B, f, -SPANX, SPANX, ROOM.y0 + 0.16, ROOM.y1 - 0.3, 4, 71 + i, 0.03);
    // the window: dark opening, sill, lintel, jambs, two shutters standing open, a rain streak from the sill
    flat(B, f, -0.42, 0.42, 10.62, 11.62, 0.04, DARK, 0.7, 1);
    flat(B, f, -0.42, 0.42, 11.1, 11.62, 0.045, K(0x55565a), 0.9, 1.15); // the sky in the glass
    block(B, f, -0.62, 0.62, 10.5, 10.64, 0.2, LIGHT);
    block(B, f, -0.58, 0.58, 11.62, 11.78, 0.15, LIGHT);
    block(B, f, -0.54, -0.42, 10.64, 11.62, 0.1, LIGHT, false); block(B, f, 0.42, 0.54, 10.64, 11.62, 0.1, LIGHT, false);
    flat(B, f, -1.0, -0.56, 10.62, 11.62, 0.08, WOOD, 0.8, 1.0); flat(B, f, 0.56, 1.0, 10.62, 11.62, 0.08, WOOD, 0.8, 1.0);
    flat(B, f, -0.8, -0.76, 10.62, 11.62, 0.085, WOODD); flat(B, f, 0.76, 0.8, 10.62, 11.62, 0.085, WOODD);
    streak(B, f, 0.3, 10.5, 0.9, 0.22, 0.04, STONES[0]); streak(B, f, -0.35, 10.5, 0.6, 0.16, 0.04, STONES[0]);
    for (const s of [-1, 1]) { flat(B, f, s * 1.7 - 0.06, s * 1.7 + 0.06, 10.55, 11.4, 0.05, DARK, 0.8, 1); block(B, f, s * 1.7 - 0.14, s * 1.7 + 0.14, 11.4, 11.48, 0.09, LIGHT, false); } // the two slits
    const eave = ROOM.y1 - 0.3;
    for (let a = -SPANX + 0.2; a < SPANX; a += 0.7) corbel(B, f, a, 0.28, eave - 0.32, eave, 0.28, LIGHT); // the eave's corbels
    block(B, f, -SPANX - 0.1, SPANX + 0.1, eave, ROOM.y1, 0.3, LIGHT, true); // the eave plate
  }
  if (level === 'high') for (const f of ends) { dressed(B, f, -1.1, 1.1, ROOM.y0 + 0.16, ROOM.y1 - 0.3, 3, 81 + f.nx, 0.03); block(B, f, -1.2, 1.2, ROOM.y0, ROOM.y0 + 0.16, 0.14, LIGHT, false); }
}

/** The roof: two slopes of overlapping terracotta tiles on a dark underlay, a ridge cap, the gable triangles, and a pole with a pennant on the east end. */
function roof(/** @type {Buf} */ B, /** @type {Level} */ level) {
  const rows = level === 'low' ? 4 : 6, cols = level === 'low' ? 6 : 10, X0 = -2.78, X1 = 2.78, zr = 2, eaveZ = 1.68, eaveY = ROOM.y1 - 0.05, ridgeY = 13.95;
  const slopes = [1, -1]; // +1: the slope looking south (the arrival's), -1: the north
  for (const s of slopes) {
    if (level === 'low' && s < 0) continue;
    const nv = new THREE.Vector3(0, eaveZ, ridgeY - eaveY).normalize(), out = [0, nv.y, s * nv.z];
    const P0 = (/** @type {number} */ x, /** @type {number} */ t, /** @type {number} */ lift) => [x, eaveY + (ridgeY - eaveY) * t + nv.y * lift, zr + s * (eaveZ * (1 - t) + 0.05 + nv.z * lift)];
    poly(B, [P0(X0, 0, -0.04), P0(X1, 0, -0.04), P0(X1, 1, -0.04), P0(X0, 1, -0.04)], [DARK, DARK, DARK, DARK], out); // the underlay: its dark shows between the tiles
    for (let r = 0; r < rows; r++) {
      const t0 = r / rows, t1 = (r + 1) / rows;
      for (let k = 0; k < cols; k++) {
        const x0 = X0 + ((X1 - X0) * k) / cols + 0.02, x1 = X0 + ((X1 - X0) * (k + 1)) / cols - 0.02, h = hash01(k + s * 7, r, 61), c = TILES[Math.floor(h * TILES.length)].clone().multiplyScalar(0.9 + 0.2 * hash01(k, r + s * 9, 62));
        if (hash01(k, r + s * 3, 63) > 0.93) c.lerp(MOSSY, 0.5); else if (hash01(k, r + s * 3, 64) > 0.95) c.copy(PALE);
        if (r === 0) c.multiplyScalar(0.92);
        poly(B, [P0(x0, t0, 0.07), P0(x1, t0, 0.07), P0(x1, t1, 0.0), P0(x0, t1, 0.0)], [shade(c, 0.78), shade(c, 0.78), shade(c, 1.08), shade(c, 1.08)], out);
      }
    }
  }
  const cap = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {THREE.Color} */ c) => { // a simple closed-on-five-sides box
    const f = { ox: 0, oz: z1, ux: 1, uz: 0, nx: 0, nz: 1 }, g = { ox: 0, oz: z0, ux: -1, uz: 0, nx: 0, nz: -1 };
    flat(B, f, x0, x1, y0, y1, 0, c, 0.85, 1); flat(B, g, -x1, -x0, y0, y1, 0, c, 0.85, 1);
    poly(B, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [shade(c, 1.1), shade(c, 1.1), shade(c, 1.1), shade(c, 1.1)], [0, 1, 0]);
    poly(B, [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [shade(c, 0.8), shade(c, 0.9), shade(c, 0.9), shade(c, 0.8)], [-1, 0, 0]);
    poly(B, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [shade(c, 0.8), shade(c, 0.9), shade(c, 0.9), shade(c, 0.8)], [1, 0, 0]);
  };
  cap(X0 - 0.05, X1 + 0.05, ridgeY - 0.06, ridgeY + 0.16, zr - 0.15, zr + 0.15, K(0xa84a32));
  for (const s of [-1, 1]) { // the gable: stone under the roof's end, and a barge board along each slope's edge
    const x = s * (SPANX + 0.02);
    poly(B, [[x, ROOM.y1 - 0.3, ZB], [x, ROOM.y1 - 0.3, ZF], [x, ridgeY - 0.05, zr]], [shade(STONES[1], 0.9), shade(STONES[1], 0.9), shade(STONES[1], 1.05)], [s, 0, 0]);
  }
  if (level === 'high') {
    const px = 2.2, py = ridgeY + 0.1; // the pole and its pennant: still (nothing here moves)
    cap(px - 0.03, px + 0.03, py, py + 1.5, zr - 0.03, zr + 0.03, WOODD);
    poly(B, [[px - 0.03, py + 1.45, zr], [px - 0.03, py + 1.05, zr], [px - 0.75, py + 1.25, zr]], [CLOTH, shade(CLOTH, 0.85), shade(CLOTH, 1.1)], [0, 0, 1]);
    poly(B, [[px - 0.03, py + 1.45, zr], [px - 0.03, py + 1.05, zr], [px - 0.75, py + 1.25, zr]], [CLOTH, shade(CLOTH, 0.85), shade(CLOTH, 1.1)], [0, 0, -1]);
  }
}

/** The stones round the passage on both faces: a ring of arch stones (long and short in turn, a joint between), a bigger keystone, and quoins up the piers' outer corners. */
function archStones(/** @type {Buf} */ B, /** @type {Level} */ level) {
  const cy = Y0 + 1.5, N = 15, rIn = 1.98, faces = /** @type {Face[]} */ ([{ ox: 0, oz: ZF, ux: 1, uz: 0, nx: 0, nz: 1 }, { ox: 0, oz: ZB, ux: -1, uz: 0, nx: 0, nz: -1 }]);
  for (const [fi, f] of faces.entries()) {
    if (level === 'low' && fi) continue;
    for (let i = 0; i < N; i++) {
      const k = i === (N - 1) / 2, a0 = Math.PI * (i / N) + 0.012, a1 = Math.PI * ((i + 1) / N) - 0.012, ro = k ? 2.6 : i % 2 ? 2.34 : 2.46, c = k ? LIGHT.clone() : stoneAt(90 + fi, i, 3).lerp(LIGHT, 0.35), d = 0.13;
      const pt = (/** @type {number} */ ang, /** @type {number} */ r, /** @type {number} */ dd) => at(f, r * Math.cos(ang), cy + r * Math.sin(ang), dd);
      poly(B, [pt(a0, rIn, d), pt(a1, rIn, d), pt(a1, ro, d), pt(a0, ro, d)], [shade(c, 0.92), shade(c, 0.92), shade(c, 1.06), shade(c, 1.06)], [f.nx, 0, f.nz]);
      poly(B, [pt(a0, ro, 0), pt(a1, ro, 0), pt(a1, ro, d), pt(a0, ro, d)], [shade(c, 1), shade(c, 1), shade(c, 1.1), shade(c, 1.1)], [Math.cos((a0 + a1) / 2) * 0.3, 1, 0]); // the stone's thickness on its outer edge
      if (level === 'high') poly(B, [pt(a0, rIn, 0), pt(a1, rIn, 0), pt(a1, rIn, d), pt(a0, rIn, d)], [shade(c, 0.84), shade(c, 0.84), shade(c, 0.92), shade(c, 0.92)], [-Math.cos((a0 + a1) / 2), -Math.sin((a0 + a1) / 2), 0]); // its underside (the passage's inner edge)
    }
  }
  if (level !== 'high') return;
  for (const s of [-1, 1]) for (const [fi, f] of faces.entries()) { // quoins up the outer corner of each pier on the approach face, long and short in turn (the courtyard face has the crossing path at its foot)
    if (fi) continue;
    const x = s * (SPANX - 0.02) * (f.ux), top = TOP + 0.9; // along the face: the outer corner of the pier; f.ux flips on the back face
    let y = Y0 + 0.05, i = 0;
    while (y < top - 0.2) {
      const h = 0.42 + 0.14 * hash01(fi + s, i, 91), l = i % 2 ? 0.34 : 0.6, c = stoneAt(95 + fi, i + s * 20, 4).lerp(LIGHT, 0.3);
      const a1 = x, a0 = x - Math.sign(x) * l;
      block(B, f, Math.min(a0, a1), Math.max(a0, a1), y + 0.015, Math.min(y + h, top) - 0.015, 0.1, c, false);
      y += h; i++;
    }
  }
}

/** The faces of the curtain wall that look out (away from the courtyard), as { face, a0, a1 } of the level pieces. */
function* outerFaces(/** @type {Level} */ level) {
  for (const p of P.castlePieces()) {
    if (p.kind !== 'wall' || p.y0 !== TOP || p.y1 !== TOP) continue;
    const dx = p.x1 - p.x0, dz = p.z1 - p.z0, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    for (const s of [-1, 1]) {
      const nx = -uz * s, nz = ux * s, mx = (p.x0 + p.x1) / 2, mz = (p.z0 + p.z1) / 2;
      if (nx * mx + nz * (mz + 13) <= 0) continue; // looking into the courtyard: the walk's side
      if (nz < -0.5) continue; // the north wall is far from every path (the walk never looks at its outside)
      if (len < 3) continue;
      const south = p.z0 === P.WALL.ring.maxZ - 1 && p.z1 === p.z0;
      yield { f: /** @type {Face} */ ({ ox: p.x0 + nx * (p.width / 2 + 0.01), oz: p.z0 + nz * (p.width / 2 + 0.01), ux, uz, nx, nz }), a0: south ? 2.65 : 0.4, a1: len - 0.3, seed: Math.round(p.x0 * 5 + p.z0 * 11) };
    }
  }
}

/** The cornice under the parapet: corbels in a row with a ledge on top, an arrow slit or two with a dressed surround and sill, and rain streaks from the corbels and sills. */
function walls(/** @type {Buf} */ B, /** @type {Level} */ level) {
  const step = level === 'low' ? 3.8 : 2.15;
  for (const { f, a0, a1, seed } of outerFaces(level)) {
    block(B, f, a0 - 0.1, a1 + 0.1, TOP - 0.2, TOP - 0.04, 0.36, LIGHT, true); // the ledge on the corbels: its underside is the dark line the eye reads
    for (let a = a0 + 0.3, n = 0; a < a1 - 0.2; a += step * (0.9 + 0.2 * hash01(seed, n, 101)), n++) {
      corbel(B, f, a, 0.36, TOP - 0.85, TOP - 0.2, 0.32, stoneAt(seed, n, 5).lerp(LIGHT, 0.3));
      if (level === 'high' && hash01(seed, n, 102) > 0.45) streak(B, f, a, TOP - 0.85, 0.9 + 1.1 * hash01(seed, n, 103), 0.2, 0.14, STONES[4]);
    }
    const slits = Math.max(0, Math.floor((a1 - a0) / (level === 'low' ? 9 : 5.2)));
    for (let k = 0; k < slits; k++) {
      const a = a0 + ((k + 0.5 + (hash01(seed, k, 104) - 0.5) * 0.3) * (a1 - a0)) / slits, y = Y0 + 1.05 + 0.4 * hash01(seed, k, 105), h = 1.25;
      block(B, f, a - 0.3, a + 0.3, y - 0.12, y + h + 0.14, 0.17, LIGHT, level === 'high'); // the dressed surround
      flat(B, f, a - 0.075, a + 0.075, y, y + h, 0.185, DARK, 0.75, 1);
      block(B, f, a - 0.4, a + 0.4, y - 0.2, y - 0.1, 0.24, LIGHT, false); // the sill, a little wider
      if (level === 'high') { streak(B, f, a - 0.08, y - 0.2, 1.0, 0.13, 0.145, STONES[4]); streak(B, f, a + 0.14, y - 0.2, 0.6, 0.09, 0.145, STONES[4]); }
    }
  }
}

const IRONS = [0x6a6a70, 0x5e5d63, 0x74706b, 0x66584d].map(K);
/** One iron link centred on `c`, lying along `d` and across `e` (both unit, at right angles): a ring of four flat strips (a hole to see through), or with `solid` a flat diamond (the link seen edge-on from the side). Drawn on both faces. */
function link(/** @type {Buf} */ B, /** @type {number[]} */ c, /** @type {number[]} */ d, /** @type {number[]} */ e, /** @type {number} */ hl, /** @type {number} */ hw, /** @type {number} */ w, /** @type {THREE.Color} */ col, solid = false) {
  const at3 = (/** @type {number} */ x, /** @type {number} */ y) => [c[0] + d[0] * x + e[0] * y, c[1] + d[1] * x + e[1] * y, c[2] + d[2] * x + e[2] * y];
  const O = [at3(hl, 0), at3(0, hw), at3(-hl, 0), at3(0, -hw)], I = [at3(hl - w * 2.4, 0), at3(0, hw - w), at3(-hl + w * 2.4, 0), at3(0, -hw + w)];
  const n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
  for (const sgn of [1, -1]) {
    const out = [n[0] * sgn, n[1] * sgn, n[2] * sgn];
    if (solid) { poly(B, O, [shade(col, 1.1), shade(col, 0.9), shade(col, 1.1), shade(col, 0.9)], out); continue; }
    for (let i = 0; i < 4; i++) poly(B, [O[i], O[(i + 1) % 4], I[(i + 1) % 4], I[i]], [shade(col, 1.15), shade(col, 1.15), shade(col, 0.6), shade(col, 0.6)], out);
  }
}

/** The drawbridge's two chains, each a run of linked iron links (rings and flat ones in turn) from an iron ring on the top of the outer end post up to a ring set in the pier beside the arch, sagging a little. */
function chains(/** @type {Buf} */ B) {
  const D = P.DRAWBRIDGE, n = 14, up = [0, 1, 0];
  for (const s of [-1, 1]) {
    const post = [D.x + s * (D.w / 2 - 0.06), D.y + 1.0 + 0.19, D.z + D.d / 2 - 0.1], wall = [s * 2.15, TOP + 0.15, ZF + 0.2];
    const along = [0, 1, 0], across = [0, 0, 1]; // both rings stand in the plane the chain pulls in (up and along the bridge)
    link(B, post, along, across, 0.17, 0.13, 0.06, IRONS[0]);
    link(B, wall, along, across, 0.17, 0.13, 0.06, IRONS[1]);
    const a = [post[0], post[1] + 0.08, post[2]], b = [wall[0], wall[1] - 0.08, wall[2]];
    const pos = (/** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.38 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, p0 = pos(t - 0.01), p1 = pos(t + 0.01), d = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize();
      const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(...up)).normalize(), top = new THREE.Vector3().crossVectors(side, d);
      const c = pos(t), e = i % 2 ? side : top; // a ring in the plane of the chain's rise, a flat link across it
      link(B, c, [d.x, d.y, d.z], [e.x, e.y, e.z], 0.4, 0.14, 0.06, IRONS[i % IRONS.length], i % 2 === 1);
    }
  }
}

/** Every piece, merged: vertex colours, no index, flat-shaded by its own triangles. */
export function landmarkGeometry(/** @type {Level} */ level = 'high') {
  /** @type {Buf} */ const B = { pos: [], col: [] };
  if (level === 'lite') return new THREE.BufferGeometry();
  room(B, level);
  roof(B, level);
  archStones(B, level);
  walls(B, level);
  if (level === 'high') chains(B);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Adds the landmark to the life object (castlehilllife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing.
 * @template {{ group: THREE.Object3D, dispose: () => void }} L
 */
export function addLandmark(/** @type {L} */ life, /** @type {{ tier?: Parameters<typeof rockLevel>[0] } | undefined} */ ctx) {
  const level = rockLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const geo = landmarkGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'castlehill:landmark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const parent = life.group;
  parent.add(mesh);
  let done = false;
  return {
    ...life,
    landmark: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      parent.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
