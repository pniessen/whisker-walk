// =============================================================================
// DOT'S WHEEL TRACKS AND THE DEPOT'S WEAR (beauty MON-2). Flat marks on the regolith, all in the kit's non-casting 'floor' bucket (no mesh, no
// material, no draw of their own): two ruts with tread bars from the charging pad beside the track's lit posts to the Far Beacon's pad, the scuffed
// arcs where Dot swings in and out of the pad, the short run to the shed's door, a darker patch where she parks and blown dust at the door.
// Static (the same on every tier and under reduced motion), no collider, no random number: the wobble is a sine of the mark's own number.
// =============================================================================

import * as THREE from 'three';
import * as P from './moonplan.js';
import { paint } from './moonparts.js';
import { DOT_WHEEL } from './moonroverparts.js';

const COL = Object.freeze({ rut: 0x3d3b3a, tread: 0x131318, patch: 0x17181d, dust: 0x9a958b });
const LIFT = Object.freeze({ rut: 0.03, tread: 0.036, patch: 0.062, dust: 0.035, scuff: 0.042 }); // m over the ground (the pad's disc is at 0.05)
const STEP = 3.2; // m, the longest piece of a rut
const BAR = 1.6; // m between tread bars

// The middle of the pair of ruts: out of the pad, then 1.5 m east of the lit posts (so no wheel runs over one), and off to the beacon's pad.
export const RUT_PATH = Object.freeze([[31, 36.8], [33.8, 32.2], [43.1, 21.6], [43.75, 17.5], [44, 6], [44.9, 2.9]].map((p) => Object.freeze(p)));
export const DOOR_PATH = Object.freeze([[25.2, 40.1], [26.4, 39.8], [27.4, 39.2]].map((p) => Object.freeze(p)));
// The turn at the pad: one arc round its south side, from where the track leaves to the way in from the shed (angles in the x/z plane).
export const SWING = Object.freeze({ r: 3.05, from: -0.7, to: -2.75, pieces: 8 });

/** A flat shape from triangles of [x, z] corners, each corner on the ground plus `lift`, wound to face up. */
function sheet(/** @type {number[][][]} */ tris, /** @type {number} */ lift, /** @type {number} */ hex) {
  const pos = [];
  for (const [a, b, c] of tris) {
    const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0;
    for (const [x, z] of up ? [a, b, c] : [a, c, b]) pos.push(x, P.moonY(x, z) + lift, z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return paint(g, hex);
}

const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ d) => [[a, b, c], [a, c, d]];

// The path cut into pieces no longer than STEP.
function cut(/** @type {readonly (readonly number[])[]} */ path) {
  const out = [path[0].slice()];
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1]; const [bx, bz] = path[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STEP));
    for (let k = 1; k <= n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  return out;
}

// The two wheels' lines beside a path of points: a mitred offset to either side, so the ruts keep their gauge through a bend.
function wheelLines(/** @type {number[][]} */ pts) {
  const normal = (/** @type {number} */ i) => {
    const [ax, az] = pts[i]; const [bx, bz] = pts[i + 1];
    const l = Math.hypot(bx - ax, bz - az);
    return [-(bz - az) / l, (bx - ax) / l];
  };
  return [-1, 1].map((s) => pts.map(([x, z], i) => {
    const a = normal(Math.max(0, i - 1)); const b = normal(Math.min(pts.length - 2, i));
    const k = (s * DOT_WHEEL.x) / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * k, z + (a[1] + b[1]) * k];
  }));
}

// A pair of ruts along a path, each `w` wide, tapering in at both ends so they fade rather than stop square.
function ruts(/** @type {number[][]} */ pts, /** @type {number} */ w, /** @type {number[][][]} */ out) {
  for (const line of wheelLines(pts)) {
    const edge = wheelEdges(line, w);
    for (let i = 0; i + 1 < line.length; i++) out.push(...quad(edge[0][i], edge[0][i + 1], edge[1][i + 1], edge[1][i]));
  }
}
function wheelEdges(/** @type {number[][]} */ line, /** @type {number} */ w) {
  return [-1, 1].map((s) => line.map(([x, z], i) => {
    const a = line[Math.max(0, i - 1)]; const b = line[Math.min(line.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const half = (w / 2) * (i === 0 || i === line.length - 1 ? 0.35 : 1);
    return [x - ((b[1] - a[1]) / l) * s * half, z + ((b[0] - a[0]) / l) * s * half];
  }));
}

// A thin bar across a wheel's line at (x, z), heading (dx, dz): one tread bite, slanted a little by its own number.
function bar(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ dx, /** @type {number} */ dz, /** @type {number} */ n) {
  const hw = DOT_WHEEL.w / 2; const hl = 0.07; const skew = 0.07 * Math.sin(n * 2.4);
  const at = (/** @type {number} */ a, /** @type {number} */ s) => [x + dx * (a + skew * s) - dz * s * hw, z + dz * (a + skew * s) + dx * s * hw];
  return quad(at(-hl, -1), at(hl, -1), at(hl, 1), at(-hl, 1));
}

function treads(/** @type {number[][]} */ pts, /** @type {number[][][]} */ out) {
  let n = 0;
  for (const [side, line] of wheelLines(pts).entries()) {
    let next = BAR * (side ? 0.9 : 0.5); // the two sides' bites do not line up
    let run = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az] = line[i]; const [bx, bz] = line[i + 1];
      const l = Math.hypot(bx - ax, bz - az);
      for (; next < run + l; next += BAR * (1 + 0.25 * Math.sin(n * 1.7))) {
        const t = (next - run) / l;
        out.push(...bar(ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / l, (bz - az) / l, n++));
      }
      run += l;
    }
  }
}

// An irregular oval patch: a fan of `n` triangles round (x, z), half-axes rx along heading `yaw` and rz across it.
function patch(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ n) {
  const fx = Math.sin(yaw); const fz = Math.cos(yaw);
  const rim = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 0.86 + 0.14 * Math.sin(i * 2.7 + rx * 9);
    const u = Math.cos(a) * rx * k; const v = Math.sin(a) * rz * k;
    return [x + fx * u - fz * v, z + fz * u + fx * v];
  });
  return rim.map((p, i) => [[x, z], p, rim[(i + 1) % n]]);
}

export function drawRoverTracks(/** @type {ReturnType<typeof import('./moonparts.js').createKit>} */ kit, /** @type {ReturnType<typeof import('./moonparts.js').moonMaterials>} */ M) {
  const put = (/** @type {number[][][]} */ tris, /** @type {number} */ lift, /** @type {number} */ hex) => kit.put('floor', M.paint, sheet(tris, lift, hex), { noCast: true });
  const rut = /** @type {number[][][]} */ ([]);
  const tread = /** @type {number[][][]} */ ([]);
  for (const path of [RUT_PATH, DOOR_PATH]) {
    const pts = cut(path);
    ruts(pts, DOT_WHEEL.w + 0.06, rut);
    treads(pts, tread);
  }
  put(rut, LIFT.rut, COL.rut);
  put(tread, LIFT.tread, COL.tread);
  // the swing: the same pair bent round the pad, and short dark skids where the outer wheels bit
  const k = P.DOT_PARK;
  const on = (/** @type {number} */ a, /** @type {number} */ r) => [k.x + Math.cos(a) * r, k.z + Math.sin(a) * r];
  const arc = Array.from({ length: SWING.pieces + 1 }, (_, i) => on(SWING.from + ((SWING.to - SWING.from) * i) / SWING.pieces, SWING.r));
  const swing = /** @type {number[][][]} */ ([]);
  ruts(arc, DOT_WHEEL.w, swing);
  put(swing, LIFT.scuff, COL.rut);
  const skids = /** @type {number[][][]} */ ([]);
  for (let i = 0; i < 6; i++) {
    const a = SWING.from - 0.2 - i * 0.3;
    const r = SWING.r + DOT_WHEEL.x + 0.12 * Math.sin(i * 2.1);
    skids.push(...patch(...(/** @type {[number, number]} */ (on(a, r))), 0.34, 0.08, -a + 0.35, 5));
  }
  put(skids, LIFT.scuff, COL.tread);
  // where she parks (on the pad, inside its ring), and the dust blown up to the shed's door
  put(patch(k.x - 0.1, k.z + 0.1, 1.65, 1.45, k.yaw, 12), LIFT.patch, COL.patch);
  const door = P.SHED.x + P.SHED.w / 2;
  put([...patch(door + 0.9, P.SHED.z, 1.5, 0.55, 0, 10), ...patch(door + 1.7, P.SHED.z + 0.6, 0.5, 0.3, 0.6, 6)], LIFT.dust, COL.dust);
}
