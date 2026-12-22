// =============================================================================
// DUNE OASIS beauty pass: landmark and walls, the dressing. What the built things gain on top of their plain shapes, all at the END of the stage's merged 'solid' bucket (no mesh more, no draw call more):
//   - the tents' seam piping (a rope sewn along every seam, wall and roof) and their scalloped eave valance,
//   - the awning's front and back beams and its scalloped valance,
//   - the ruined gate's back wall: coursed blocks (running bond, chipped corners) either side of the doorway, tall by the pillar and broken down toward the door, and the sand drifted at its foot.
// The stage draws it all (it has no tier); the place's life trims the 'solid' mesh's draw range from its end: LOW shows the first group (at most half), LITE none. Nothing moves, so reduced motion is the same.
// Pieces are ordered whole groups first (piping, beams) then the rest, so a draw range never cuts a piece in two. The wall stands on the gate platform's back edge (inside the platform's own circles).
// Nature: sun-bleached canvas on a rope-sewn frame, dust gathered at the foot; sandstone ashlar laid in courses, windblown sand banked against the lee of a wall.
// Seeded by hash01 of each piece's own place; no random number, no clock, no collider, no light.
// =============================================================================
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';
import { tentPoint } from './dunescanvas.js';
import { chip, tinted } from './dunesrock.js';

/** @typedef {import('./hollowkit.js').Kit} Kit */
/** @typedef {import('./hollowkit.js').Mats} Mats */
const ground = (/** @type {number} */ x, /** @type {number} */ z) => P.duneY(x, z);
const ROPE = 0x5a3d26;
const _c = new THREE.Color();
/** Triangles of the first group (what LOW shows) and of the whole dressing, set by the last drawDress. */
export const DRESS = { low: 0, all: 0 };
/** The valances hang free (the wind lifts them, dunessway.js): their pieces, and the sway weight of every vertex of the dressing, in the order drawn (0 for all but the valances' lower edges). */
const HANG = new WeakSet();
export const CLOTH = { weights: /** @type {Float32Array} */ (new Float32Array(0)) };

/** A painted non-indexed geometry from a flat list of triangles, each wound to face away from `out(centroid)`, with a colour per vertex from `hex` and a shade list. */
/** @param {number[][][]} tris @param {number} hex @param {(c: number[]) => number[]} out @param {number} [both] 1 = also the back face */
function cloth(tris, hex, out, both = 0) {
  const pos = /** @type {number[]} */ ([]);
  for (const [A, B, C] of tris) {
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]; const v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const g = out([(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3]);
    const fwd = n[0] * g[0] + n[1] * g[1] + n[2] * g[2] >= 0;
    pos.push(...(fwd ? [...A, ...B, ...C] : [...A, ...C, ...B]));
    if (both) pos.push(...(fwd ? [...A, ...C, ...B] : [...A, ...B, ...C]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  return K.paint(g, hex);
}

/** The tent's seam piping, for one tent. */
/** @param {typeof P.TENTS[number]} t */
function tentDress(t) {
  const n = 8; const y0 = ground(t.x, t.z);
  const cy = Math.cos(t.yaw); const sy = Math.sin(t.yaw);
  /** @param {number} j @param {number} row @param {number} off @param {number} side */
  const at = (j, row, off, side) => {
    const [lx, ly, lz] = tentPoint(t, n, j, row);
    const a = (j / (2 * n)) * Math.PI * 2; const up = row >= 3 ? 0.6 : 0; const rad = 1 - up * 0.2;
    const px = lx + Math.cos(a) * off * rad - Math.sin(a) * side; const pz = lz + Math.sin(a) * off * rad + Math.cos(a) * side; const py = ly + off * up;
    return [t.x + px * cy + pz * sy, y0 + py, t.z - px * sy + pz * cy];
  };
  const axis = (/** @type {number[]} */ c) => [c[0] - t.x, c[1] - (y0 + 0.4), c[2] - t.z];
  const pipe = /** @type {number[][][]} */ ([]);
  for (let m = 0; m < n; m++) {
    const j = 2 * m;
    for (const [r0, r1] of [[0, 1], [1, 2], [3, 4], [4, 5], [5, 6]]) {
      if (m === 2 && r1 <= 2) continue; // the door is on this seam
      const w = r1 === 6 ? 0.012 : 0.034;
      const a0 = at(j, r0, 0.022, -w); const a1 = at(j, r0, 0.022, w); const b0 = at(j, r1, 0.022, r1 === 6 ? 0 : -w); const b1 = at(j, r1, 0.022, r1 === 6 ? 0 : w);
      pipe.push([a0, b0, a1], [a1, b0, b1]);
    }
  }
  return cloth(pipe, ROPE, axis);
}

/** The tent's eave valance: two pennants a panel hanging from the roof's edge, in the panel's own colour. */
/** @param {typeof P.TENTS[number]} t */
function tentValance(t) {
  const n = 8; const y0 = ground(t.x, t.z);
  const cy = Math.cos(t.yaw); const sy = Math.sin(t.yaw);
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const w = (/** @type {number} */ j, /** @type {number} */ dy) => { const jj = Math.floor(j); const [lx, ly, lz] = tentPoint(t, n, jj, 3); const f = j - jj; const [mx, , mz] = tentPoint(t, n, jj + 1, 3); const px = lx + (mx - lx) * f; const pz = lz + (mz - lz) * f; return [t.x + px * cy + pz * sy, y0 + ly + dy, t.z - px * sy + pz * cy]; };
  for (let k = 0; k < n; k++) {
    const hex = k % 2 ? t.b : t.a;
    const tris = /** @type {number[][][]} */ ([[w(2 * k, 0.01), w(2 * k + 1, 0.01), w(2 * k + 0.5, -0.24)], [w(2 * k + 1, 0.01), w(2 * k + 2, 0.01), w(2 * k + 1.5, -0.24)]]);
    const g = cloth(tris, hex, (c) => [c[0] - t.x, c[1] - (y0 + 0.4), c[2] - t.z]); HANG.add(g); out.push(g);
  }
  return out;
}

/** The awning's front and back beams (each a pole lashed across the post tops) and its scalloped valance. */
function awningDress() {
  const A = P.AWNING; const y0 = ground(A.x, A.z);
  const c = Math.cos(A.yaw); const s = Math.sin(A.yaw);
  const at = (/** @type {number} */ lx, /** @type {number} */ lz) => [A.x + lx * c + lz * s, A.z - lx * s + lz * c];
  const beams = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (const [lz, y] of [[A.d / 2 - 0.2, 2.1], [-A.d / 2 + 0.2, 2.7]]) {
    const [bx, bz] = at(0, lz);
    const g = new THREE.CylinderGeometry(0.055, 0.06, A.w - 0.1, 5, 1, true); g.rotateZ(Math.PI / 2);
    beams.push(K.paint(K.place(g, bx, y0 + y + 0.03, bz, { yaw: A.yaw }), 0x5d4228, hash01(lz, y, 9)));
  }
  const stripes = 7; const cols = [0xc2563a, 0xf1e4c6]; const val = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (let k = 0; k < stripes; k++) {
    const x0 = -A.w / 2 + (A.w * k) / stripes; const x1 = -A.w / 2 + (A.w * (k + 1)) / stripes; const xm = (x0 + x1) / 2;
    const pt = (/** @type {number} */ lx, /** @type {number} */ y) => { const [wx, wz] = at(lx, A.d / 2 + 0.1); return [wx, y0 + y, wz]; };
    const vg = cloth([[pt(x0, 2.12), pt(xm, 2.12), pt((x0 + xm) / 2, 1.84)], [pt(xm, 2.12), pt(x1, 2.12), pt((xm + x1) / 2, 1.84)]], cols[k % 2], (cc) => [cc[0] - A.x, 0.2, cc[2] - A.z], 1); HANG.add(vg); val.push(vg);
  }
  return { beams, val };
}

/** The gate's back wall (courses of ashlar) and the drifts at its foot. Returns the geometries, the wall first. */
/** @param {number} y0 */
function gateWall(y0) {
  const G = P.GATE; const Pf = P.GATE_PLATFORM;
  let seq = 0;
  /** @type {THREE.BufferGeometry[]} */ const out = [];
  const tones = [0xbd9a68, 0xd8bb8a, 0xa8794a, 0xdcc296, 0x8f6c44, 0xc49866];
  const blk = (/** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex) => {
    const sq = ++seq; const [wx, wz] = P.gateToWorld(lx, lz);
    out.push(tinted(chip(w, h, d, 900 + sq, wx, y0 + ly, wz, G.yaw, 0.6), hex, sq, y0));
  };
  const lz = -Pf.d / 2 + 0.27; const ch = 0.43;
  /** @param {number} x0 @param {number} x1 @param {(x: number) => number} courses @param {number} salt */
  const wall = (x0, x1, courses, salt) => {
    for (let c = 0; c < 9; c++) {
      let x = x0 - (c % 2 ? 0.45 : 0);
      for (let i = 0; x < x1 - 0.05 && i < 12; i++) {
        const L = 0.8 + hash01(salt + c, i, 3) * 0.5; const a = Math.max(x, x0); const b = Math.min(x + L, x1); x += L;
        if (b - a < 0.35) continue;
        const mid = (a + b) / 2;
        if (courses(mid) <= c) continue; // nothing above the broken top
        const dark = c === 0 ? 0.86 : 1; // the lowest course, sand-blasted dark
        const base = tones[Math.floor(hash01(salt + c, i, 7) * tones.length)];
        _c.setHex(base); _c.multiplyScalar(dark);
        blk(mid, Pf.h + ch * (c + 0.5) - 0.02, lz, b - a - 0.035, ch - 0.02 - hash01(salt, c + i, 9) * 0.03, 0.5, _c.getHex());
      }
    }
  };
  // the doorway is 1.7 m wide and five courses high; its jambs stand to the lintel, the wall falls away from it (the left side stands tall by the pillar, the right is broken low)
  const jit = (/** @type {number} */ s, /** @type {number} */ x) => (hash01(s, Math.round(x * 3), 4) - 0.5) * 1.3 * Math.min(1, Math.max(0, (Math.abs(x) - 1.35) / 0.8));
  wall(-Pf.w / 2 + 0.1, -0.85, (x) => Math.round(8 - 3 * ((x + Pf.w / 2) / 2.3) + jit(1, x)), 31);
  wall(0.85, Pf.w / 2 - 0.1, (x) => Math.round(5 - 3.2 * ((x - 0.85) / 2.3) ** 1.2 + jit(2, x)), 61);
  blk(0, Pf.h + ch * 5 + 0.2, lz, 2.3, 0.46, 0.56, 0xcdae7d); // the lintel, still across the doorway
  return out;
}

/** The tint of a sand drift (the sand's own, a little paler where the wind sorted it). */
const DRIFT = 0xe4c48c;

/** Everything the dressing draws, into its own 'dress' bucket: group one (piping, beams), then group two (valances, wall, drifts). Sets DRESS. */
/** @param {Kit} kit @param {Mats} M */
export function drawDress(kit, M) {
  /** @type {THREE.BufferGeometry[]} */ const one = []; /** @type {THREE.BufferGeometry[]} */ const two = [];
  for (const t of P.TENTS) { one.push(tentDress(t)); two.push(...tentValance(t)); }
  const aw = awningDress(); one.push(...aw.beams); two.push(...aw.val);
  const [gx, gz] = P.gateToWorld(0, 0); const y0 = ground(gx, gz);
  const wall = gateWall(y0); one.push(...wall.slice(0, Math.ceil(wall.length * 0.3))); two.push(...wall.slice(Math.ceil(wall.length * 0.3)));
  for (const [lx, lz, r, hs] of [[-2.7, -1.35, 0.75, 0.3], [3.4, -2.2, 0.8, 0.28]]) { // sand banked in the lee of the wall, on the platform and at its foot
    const [wx, wz] = P.gateToWorld(lx, lz);
    two.push(K.paint(K.blob(wx, lx > 0 ? ground(wx, wz) + 0.05 : y0 + P.GATE_PLATFORM.h + 0.02, wz, r, 77 + Math.round(lx), { detail: 1, squash: hs }), DRIFT, lx));
  }
  let low = 0; let all = 0;
  const count = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  for (const g of one) { const k = count(g); all += k; low += k; }
  for (const g of two) all += count(g);
  const half = all / 2;
  // the first group is what LOW shows: it must be at most half (move whole pieces from it to the second group until it is)
  while (low > half && one.length) { const g = /** @type {THREE.BufferGeometry} */ (one.pop()); two.unshift(g); low -= count(g); }
  const w = /** @type {number[]} */ ([]);
  for (const g of [...one, ...two]) {
    kit.put('solid', M.paint, g); // (the end of the solid bucket)
    const p = g.attributes.position; let top = -Infinity;
    if (HANG.has(g)) for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
    for (let i = 0; i < p.count; i++) w.push(HANG.has(g) ? Math.min(1, Math.max(0, (top - p.getY(i)) / 0.24)) * 0.3 : 0); // (a valance's tip moves, its sewn top does not)
  }
  CLOTH.weights = new Float32Array(w);
  DRESS.low = low; DRESS.all = all;
}

/** How many of the dressing's triangles each rung shows: all, the first group, none. */
/** @param {'high' | 'low' | 'lite'} rung */
export function dressShown(rung) { return rung === 'lite' ? 0 : rung === 'low' ? DRESS.low : DRESS.all; }

/** Trims the drawn dressing for the rung: the dressing is the END of the 'solid' mesh, so the draw range stops short of the part the rung hides (the same mesh: no new draw). */
/** @param {THREE.Object3D} scene @param {'high' | 'low' | 'lite'} rung */
export function trimDress(scene, rung) {
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('dunes:solid'));
  if (!m) return 0;
  const n = dressShown(rung);
  m.geometry.setDrawRange(0, (m.geometry.attributes.position.count / 3 - (DRESS.all - n)) * 3);
  return n;
}
