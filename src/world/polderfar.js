// =============================================================================
// TULIP POLDER, beauty pass: THE FAR VIEW AND THE AIR. A wide Dutch sky and the land that really lies beyond a polder, in layers that fade into the haze: a long low tree-mass on the horizon, a
// straight dyke, rows of Lombardy poplars, farmsteads with red roofs and a pale barn, a few far windmills and willow-and-ash copses; above them flat-bottomed cumulus; on the polder itself the soft
// shadows of those clouds, drifting. All of it is built here, beyond the walk (the pieces stand 100 to 130 m out, past the 80 m ground; the shadows lie inside the bounds and are never solid).
// TWO draw calls: `land` (opaque, unlit, haze painted into the vertex colours so each layer is paler than the one in front) and `sky` (the clouds and the shadows: one soft-edged mesh that turns
// slowly as one). No collider, no light, no map. Seeded (hash01 of the piece's own index): the same every walk. Reads no clock and draws no random number; the drift is the life's own summed dt, and
// under reduced motion it stands at one still, pleasant angle. The low rung keeps every other piece (about half); the bare rung draws nothing. Part of the lazy stage (polderstageb.js, via polderlife).
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { LOOK } from './tulippolderplan.js';

const HAZE = new THREE.Color(LOOK.horizon);
const SUN = new THREE.Vector3(0.45, 0.75, 0.4).normalize();
const TAU = Math.PI * 2;
export const FAR = Object.freeze({
  ring: Object.freeze({ min: 98, max: 132 }), // where the land stands (past the 80 m ground, inside the 135 m horizon band's foot)
  cloudRing: Object.freeze({ min: 110, max: 190 }),
  shadowRadius: 66, // the cloud shadows stay inside this circle (the bounds are 60 by 50)
  tris: 2500, // this pass's own cap
  drift: 0.006, // radians a second the sky turns (a cloud at 130 m crosses about 0.8 m a second)
  stillAngle: 0.9, // reduced motion's one frame
});

/** A growing list of coloured triangles. `alpha` makes four-number colours (the sky's soft edges). */
function createSoup(/** @type {boolean} */ alpha) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  /** Pushes one vertex: its colour is the hex, lit by `shade`, then mixed toward the haze by `haze` and (low down) by a ground mist. */
  const vert = (/** @type {number[]} */ p, /** @type {number} */ hex, /** @type {number} */ shade, /** @type {number} */ haze, /** @type {number} */ al, ground = true) => {
    c.setHex(hex).multiplyScalar(shade);
    const mist = haze + (ground ? (1 - haze) * 0.7 * Math.max(0, 1 - (p[1] + 1) / 5) : 0); // (the ground mist lies low on the far land only)
    c.lerp(HAZE, Math.min(1, mist));
    pos.push(p[0], p[1], p[2]);
    col.push(c.r, c.g, c.b);
    if (alpha) col.push(al);
  };
  return {
    pos, col,
    tris: () => pos.length / 9,
    /** One triangle of a closed piece: faced outward from `mid`, lit from the sun (lo = the darkest side's brightness). */
    face(/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r, /** @type {number[]} */ mid, /** @type {number} */ hex, /** @type {number} */ haze, lo = 0.72) {
      a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); n.crossVectors(a, b).normalize();
      const out = n.x * ((p[0] + q[0] + r[0]) / 3 - mid[0]) + n.y * ((p[1] + q[1] + r[1]) / 3 - mid[1]) + n.z * ((p[2] + q[2] + r[2]) / 3 - mid[2]);
      if (out < 0) { const t = q; q = r; r = t; n.negate(); }
      const shade = lo + (1 - lo) * (n.dot(SUN) * 0.5 + 0.5);
      for (const v of [p, q, r]) vert(v, hex, shade, haze, 1);
    },
    /** A flat card triangle (an upright cut-out: one tone, no facing). */
    flat(/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r, /** @type {number} */ hex, /** @type {number} */ haze) { for (const v of [p, q, r]) vert(v, hex, 1, haze, 1); },
    /** A soft-edged triangle: a colour and an alpha per corner. */
    soft(/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r, /** @type {number} */ hex, /** @type {number[]} */ als) { [p, q, r].forEach((v, i) => vert(v, hex, 1, 0, als[i], false)); },
    /** A soft triangle with its own colour at each corner (the clouds' white tops and bluish bellies). */
    softc(/** @type {number[]} */ p, /** @type {number[]} */ q, /** @type {number[]} */ r, /** @type {number[]} */ hexes, /** @type {number[]} */ als) { [p, q, r].forEach((v, i) => vert(v, hexes[i], 1, 0, als[i], false)); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, alpha ? 4 : 3));
      return g;
    },
  };
}
/** @typedef {ReturnType<typeof createSoup>} Soup */

/** A point on the ring: radius r at angle a, height y. */
const at = (/** @type {number} */ a, /** @type {number} */ r, /** @type {number} */ y) => [Math.cos(a) * r, y, Math.sin(a) * r];

/** A five-sided lump: a foot ring, a wide middle ring, an apex (15 triangles); a column for a poplar, a round crown for a tree, a puff for a cloud (with `cap`, a flat underside of that colour: 20). */
function lump(/** @type {Soup} */ s, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ r, /** @type {number} */ foot, /** @type {number} */ midAt, /** @type {number} */ hex, /** @type {number} */ haze, /** @type {number} */ turn, cap = 0, lo = 0.72, n = 5, dome = false) {
  const ring = (/** @type {number} */ yy, /** @type {number} */ rr, /** @type {number} */ off) => Array.from({ length: n }, (_, i) => [x + Math.cos(turn + off + (i / n) * TAU) * rr, y + yy, z + Math.sin(turn + off + (i / n) * TAU) * rr]);
  const r0 = ring(0, r * foot, 0), r1 = ring(h * midAt, r, 0.31), apex = [x, y + h, z], mid = [x, y + h * 0.45, z], r2 = ring(h * 0.82, r * 0.6, 0.15);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    s.face(r0[i], r0[j], r1[i], mid, hex, haze, lo); s.face(r0[j], r1[j], r1[i], mid, hex, haze, lo); if (dome) { s.face(r1[i], r1[j], r2[i], mid, hex, haze, lo); s.face(r1[j], r2[j], r2[i], mid, hex, haze, lo); s.face(r2[i], r2[j], apex, mid, hex, haze, lo); } else s.face(r1[i], r1[j], apex, mid, hex, haze, lo);
    if (cap) s.face(r0[i], r0[j], [x, y, z], mid, cap, haze, 1);
  }
}

/** A Lombardy poplar: a tall narrow oval, three rings and a tip (25 triangles). */
function column(/** @type {Soup} */ s, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ haze, /** @type {number} */ turn) {
  const ring = (/** @type {number} */ yy, /** @type {number} */ rr, /** @type {number} */ off) => Array.from({ length: 5 }, (_, i) => [x + Math.cos(turn + off + (i / 5) * TAU) * rr, y + yy, z + Math.sin(turn + off + (i / 5) * TAU) * rr]);
  const rings = [ring(h * 0.04, r * 0.5, 0), ring(h * 0.34, r, 0.31), ring(h * 0.68, r * 0.72, 0.62)], apex = [x, y + h, z], mid = [x, y + h * 0.45, z];
  for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) { const j = (i + 1) % 5, a = rings[k], b = rings[k + 1]; s.face(a[i], a[j], b[i], mid, hex, haze, 0.86); s.face(a[j], b[j], b[i], mid, hex, haze, 0.86); }
  for (let i = 0; i < 5; i++) s.face(rings[2][i], rings[2][(i + 1) % 5], apex, mid, hex, haze, 0.86);
}

/** A farmhouse: four walls and a gabled roof (14 triangles). yaw turns it; w across, d deep, h to the eaves, rh the roof's rise. */
function house(/** @type {Soup} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ h, /** @type {number} */ rh, /** @type {number} */ wall, /** @type {number} */ roof, /** @type {number} */ haze) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const P = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz) => [x + px * cs - pz * sn, py, z + px * sn + pz * cs];
  const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const mid = [x, h * 0.5, z];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
    s.face(P(ax, -1, az), P(bx, -1, bz), P(ax, h, az), mid, wall, haze, 0.8); s.face(P(bx, -1, bz), P(bx, h, bz), P(ax, h, az), mid, wall, haze, 0.8);
  }
  const ridgeA = P(0, h + rh, -d / 2 - 0.3), ridgeB = P(0, h + rh, d / 2 + 0.3);
  const e = [P(-w / 2 - 0.4, h, -d / 2 - 0.3), P(w / 2 + 0.4, h, -d / 2 - 0.3), P(w / 2 + 0.4, h, d / 2 + 0.3), P(-w / 2 - 0.4, h, d / 2 + 0.3)];
  const rmid = [x, h + rh * 0.4, z];
  s.face(e[0], ridgeA, ridgeB, rmid, roof, haze, 0.7); s.face(e[0], ridgeB, e[3], rmid, roof, haze, 0.7);
  s.face(e[1], e[2], ridgeB, rmid, roof, haze, 0.7); s.face(e[1], ridgeB, ridgeA, rmid, roof, haze, 0.7);
  s.face(e[0], e[1], ridgeA, rmid, wall, haze, 0.75); s.face(e[3], ridgeB, e[2], rmid, wall, haze, 0.75);
}

/** A far windmill: a tapering six-sided body, a cap, four sails turned to face the ring's centre (26 triangles). */
function mill(/** @type {Soup} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ face, /** @type {number} */ haze) {
  const ring = (/** @type {number} */ y, /** @type {number} */ rr) => Array.from({ length: 6 }, (_, i) => [x + Math.cos((i / 6) * TAU) * rr, y, z + Math.sin((i / 6) * TAU) * rr]);
  const r0 = ring(-1, h * 0.17), r1 = ring(h * 0.7, h * 0.09), cap = [x, h * 0.86, z], mid = [x, h * 0.4, z];
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; s.face(r0[i], r0[j], r1[i], mid, 0xe9e2d2, haze, 0.78); s.face(r0[j], r1[j], r1[i], mid, 0xe9e2d2, haze, 0.78); s.face(r1[i], r1[j], cap, mid, 0x6a4a3a, haze, 0.75); }
  const tx = -Math.sin(face), tz = Math.cos(face), px = x - Math.cos(face) * h * 0.1, pz = z - Math.sin(face) * h * 0.1, hy = h * 0.64, len = h * 0.46, wd = h * 0.05; // the sails lie across the view from the centre
  for (let k = 0; k < 4; k++) {
    const a = k * (Math.PI / 2) + 0.35, ux = Math.cos(a), uy = Math.sin(a), sx = -uy, sy = ux;
    const o = [px + tx * ux * len, hy + uy * len, pz + tz * ux * len], w1 = [tx * sx * wd * 2, sy * wd * 2, tz * sx * wd * 2], base = [px + w1[0] * 0.3, hy + w1[1] * 0.3, pz + w1[2] * 0.3];
    const o2 = [o[0] + w1[0], o[1] + w1[1], o[2] + w1[2]], b2 = [base[0] + w1[0] * 0.5, base[1] + w1[1] * 0.5, base[2] + w1[2] * 0.5];
    s.flat(base, o, o2, 0xd8d0bc, haze); s.flat(base, o2, b2, 0xd8d0bc, haze);
  }
}

/** The strip: an upright cut-out along an arc of the ring, its top ragged like a tree-mass (or flat like a dyke). Two triangles a step. */
function strip(/** @type {Soup} */ s, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ r, /** @type {number} */ steps, /** @type {number} */ base, /** @type {number} */ rise, /** @type {number} */ rag, /** @type {number} */ seed, /** @type {number} */ hex, /** @type {number} */ haze, from = 0) {
  const top = (/** @type {number} */ i) => base + rise + rag * (hash01(i + from, seed, 71) - 0.5) + rag * 0.6 * Math.sin((i + from) * 0.9 + seed);
  for (let i = 0; i < steps; i++) {
    const p = a0 + ((a1 - a0) * i) / steps, q = a0 + ((a1 - a0) * (i + 1)) / steps;
    const b0 = at(p, r, -1.5), b1 = at(q, r, -1.5), t0 = at(p, r, top(i)), t1 = at(q, r, top(i + 1));
    s.flat(b0, b1, t0, hex, haze); s.flat(t0, b1, t1, hex, haze);
  }
}

/** The same strip cut into arcs of no more than 30 degrees, each its own piece (a hair apart in radius, so none is one great wall the walk's checks would take for a solid). */
function arcs(/** @type {Soup} */ s, /** @type {number} */ a0, /** @type {number} */ a1, /** @type {number} */ count, /** @type {number} */ r, /** @type {number} */ steps, /** @type {number} */ base, /** @type {number} */ rise, /** @type {number} */ rag, /** @type {number} */ seed, /** @type {number} */ hex, /** @type {number} */ haze) {
  const per = steps / count;
  for (let k = 0; k < count; k++) strip(s, a0 + ((a1 - a0) * k) / count, a0 + ((a1 - a0) * (k + 1)) / count, r + k * 0.01, per, base, rise, rag, seed, hex, haze, k * per);
}

/** A cloud: flat-bottomed cumulus of `puffs` soft round discs (a firm middle fading to nothing at the rim, white on top, bluish grey below), stood across the view; the middle ones are the biggest (24 triangles a disc). */
function cloud(/** @type {Soup} */ s, /** @type {number} */ i, /** @type {number} */ ang, /** @type {number} */ r, /** @type {number} */ alt, /** @type {number} */ w, /** @type {number} */ puffs) {
  const x0 = Math.cos(ang) * r, z0 = Math.sin(ang) * r, tang = ang + Math.PI / 2 + (hash01(i, 5, 88) - 0.5) * 0.5, tx = Math.cos(tang), tz = Math.sin(tang), n = 8;
  for (let k = 0; k < puffs; k++) {
    const u = k / (puffs - 1) - 0.5, bell = 1 - Math.abs(u) * 1.1, rw = w * 0.3 * (0.6 + 0.6 * bell) * (0.85 + 0.3 * hash01(i, k, 89)), rh = rw * 0.62, off = u * w * 0.7, cy = alt + rh * 0.3 + hash01(i, k, 90) * rh * 0.3;
    const pt = (/** @type {number} */ j, /** @type {number} */ f) => { const a = (j / n) * TAU + 0.2, c = Math.cos(a) * rw * f, v = Math.sin(a) * rh * f * (Math.sin(a) < 0 ? 0.3 : 1); return [x0 + tx * (off + c), cy + v, z0 + tz * (off + c)]; };
    const hue = (/** @type {number[]} */ p) => (p[1] < alt + rh * 0.25 ? 0xb4c3d9 : 0xffffff), mid = [x0 + tx * off, cy, z0 + tz * off];
    for (let j = 0; j < n; j++) {
      const m = (j + 1) % n, a0 = pt(j, 0.55), a1 = pt(m, 0.55), b0 = pt(j, 1), b1 = pt(m, 1);
      s.softc(mid, a0, a1, [0xf4f7fc, hue(a0), hue(a1)], [0.95, 0.9, 0.9]);
      s.softc(a0, b0, a1, [hue(a0), hue(b0), hue(a1)], [0.9, 0, 0.9]); s.softc(a1, b0, b1, [hue(a1), hue(b0), hue(b1)], [0.9, 0, 0]);
    }
  }
}

/** A soft cloud shadow on the grass: a firm middle and a feathered rim (24 triangles). */
function shadow(/** @type {Soup} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ rot, /** @type {number} */ seed) {
  const n = 8, y = 0.07, cs = Math.cos(rot), sn = Math.sin(rot);
  const at2 = (/** @type {number} */ i, /** @type {number} */ k) => { const a = (i / n) * TAU, kk = k * (0.82 + 0.36 * hash01(i, seed, 92)), px = Math.cos(a) * rx * kk, pz = Math.sin(a) * rz * kk; return [x + px * cs - pz * sn, y, z + px * sn + pz * cs]; };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a0 = at2(i, 0.55), a1 = at2(j, 0.55), b0 = at2(i, 1.1), b1 = at2(j, 1.1);
    s.soft([x, y, z], a0, a1, 0x2a3b4c, [0.3, 0.3, 0.3]);
    s.soft(a0, b0, a1, 0x2a3b4c, [0.3, 0, 0.3]); s.soft(a1, b0, b1, 0x2a3b4c, [0.3, 0, 0]);
  }
}

/** Where the cloud shadows lie at the still frame: open grass east, south and north of the fields (the first at the spawn's end). */
const SHADOW_SPOTS = [[34, 24], [8, 30], [-26, 14], [46, -8], [-18, -40], [26, -42]];

/** The plan: every piece with its group (g), so the low rung keeps the even ones. */
export function farPlan() {
  /** @type {{ g: number, kind: string, land: boolean, put: (s: Soup, low: boolean) => void }[]} */ const out = [];
  let g = 0;
  const add = (/** @type {string} */ kind, /** @type {boolean} */ land, /** @type {(s: Soup, low: boolean) => void} */ put) => out.push({ g: g++, kind, land, put });
  // the far tree-mass (kept whole, coarser, on the low rung) and the straight dyke (every other arc)
  add('mass', true, (s, low) => arcs(s, 0, TAU, 12, 126, low ? 12 : 36, 0, 6.5, 3.2, 3, 0x5f8650, 0.6));
  for (let q = 0; q < 4; q++) add('dyke', true, (s) => arcs(s, q * (TAU / 4) + 0.2 + hash01(q, 1, 61) * 0.3, q * (TAU / 4) + 1.2 + hash01(q, 2, 61) * 0.2, 2, 118, 8, 0, 3.0, 0.5, q, 0x88a05e, 0.5));
  for (let k = 0; k < 6; k++) { // poplar rows: five trees along a line at right angles to the view from the centre
    const a = ((k + 0.15 + hash01(k, 1, 62) * 0.7) / 6) * TAU, r = 104 + (k % 2) * 9 + hash01(k, 2, 62) * 4, haze = 0.28 + (k % 2) * 0.14;
    add('poplars', true, (s) => { for (let i = 0; i < 5; i++) { const aa = a + (i - 2) * (5.4 / r), rr = r + (hash01(k, i, 63) - 0.5) * 1.6, p = at(aa, rr, 0), h = 13 + hash01(k, i, 64) * 5; column(s, p[0], -1, p[2], h, 2.1 + hash01(k, i, 65) * 0.7, i % 2 ? 0x4f7d3a : 0x5b8a40, haze, hash01(k, i, 66) * TAU); } });
  }
  for (let k = 0; k < 6; k++) { // a farmstead: a red-roofed house and a long pale barn, its yard
    const a = ((k + 0.3 + hash01(k, 3, 62) * 0.4) / 6) * TAU + 0.2, r = 103 + hash01(k, 4, 62) * 9, p = at(a, r, 0), yaw = a + (hash01(k, 5, 62) - 0.5) * 0.5;
    add('farm', true, (s) => { house(s, p[0], p[2], yaw, 8, 5.5, 3.6, 3, 0xece3cf, 0xa8452a, 0.32); const q = at(a + 11 / r, r + 1, 0); house(s, q[0], q[2], yaw + 0.1, 12, 7, 4.2, 3.2, 0xd9cdae, 0x6c4638, 0.34); });
  }
  for (let k = 0; k < 4; k++) { // far windmills
    const a = ((k + 0.5 + hash01(k, 6, 62) * 0.3) / 4) * TAU + 0.7, r = 112 + hash01(k, 7, 62) * 10, p = at(a, r, 0);
    add('mill', true, (s) => mill(s, p[0], p[2], 17 + hash01(k, 8, 62) * 4, a, 0.4));
  }
  for (let k = 0; k < 4; k++) { // copses of low round trees (ash and willow): three crowns each
    const a = ((k + 0.1 + hash01(k, 9, 62) * 0.8) / 4) * TAU + 0.45, r = 100 + hash01(k, 10, 62) * 10;
    add('copse', true, (s) => { for (let i = 0; i < 3; i++) { const p = at(a + (i - 1) * (8 / r), r + (hash01(k, i, 67) - 0.5) * 4, 0), h = 4 + hash01(k, i, 68) * 2.5; lump(s, p[0], -1, p[2], h, h * 0.85, 0.8, 0.42, i % 2 ? 0x4f7d3c : 0x628f48, 0.34, hash01(k, i, 69) * TAU, 0, 0.88, 7, true); } });
  }
  for (let k = 0; k < 8; k++) { // cumulus: spread round the sky, high and low
    const a = ((k + hash01(k, 11, 62) * 0.8) / 8) * TAU, r = 140 + hash01(k, 12, 62) * 45, alt = 13 + hash01(k, 13, 62) * 9, w = 46 + hash01(k, 14, 62) * 26;
    add('cloud', false, (s) => cloud(s, k, a, r, alt, w, 4));
    if (k % 4 !== 3) { // a shadow for six of the eight clouds, on open grass at the still frame (turned back by the angle the sky starts at)
      const [tx, tz] = SHADOW_SPOTS[k - Math.floor(k / 4)], c = Math.cos(FAR.stillAngle), n = Math.sin(FAR.stillAngle);
      add('cloudshadow', false, (s) => shadow(s, tx * c - tz * n, tx * n + tz * c, 17 + hash01(k, 1, 93) * 9, 12 + hash01(k, 2, 94) * 6, hash01(k, 3, 95) * Math.PI, k));
    }
  }
  return out;
}

/** Which pieces a tier draws: all, every other group on the low rung, none on the bare one. */
export function pieceFilter(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return { none: true, low: false };
  return { none: false, low: !!tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3) };
}

/** The two soups for a tier: { land, sky } (empty on the bare rung). */
export function farSoups(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  const land = createSoup(false), sky = createSoup(true), f = pieceFilter(tier);
  if (!f.none) for (const p of farPlan()) if (!f.low || p.g % 2 === 0 || p.kind === 'mass') p.put(p.land ? land : sky, f.low);
  return { land, sky };
}


/** The far view of one scene: drawn once with the place (the full set, still), then set to the life's tier and motion by `tune`. Its group `polder:far` is the scene's own (the life's budget is not its). */
export function createPolderFar(/** @type {{ scene: THREE.Scene }} */ ctx) {
  const { scene } = ctx;
  const group = new THREE.Group();
  group.name = 'polder:far';
  const mats = [new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, forceSinglePass: true })]; // (one pass, not the two a see-through double-sided mesh gets)
  const meshes = mats.map((m, i) => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m);
    mesh.name = i ? 'polder:far-sky' : 'polder:far-land';
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    group.add(mesh);
    return mesh;
  });
  meshes[1].renderOrder = -2;
  let still = true, T = 0, disposed = false, lastK = -1, tris = 0, tierKey = '';
  const lum = (/** @type {THREE.Color} */ c) => 0.299 * c.r + 0.587 * c.g + 0.114 * c.b, day = lum(HAZE);
  /** Sets the tier (the geometry is rebuilt only when the rung changes) and whether the sky holds still. */
  function tune(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier, /** @type {boolean} */ reducedMotion) {
    still = reducedMotion;
    const f = pieceFilter(tier), key = f.none ? 'none' : f.low ? 'low' : 'full';
    if (key === tierKey || disposed) return;
    tierKey = key;
    const { land, sky } = farSoups(tier);
    [land, sky].forEach((s, i) => { meshes[i].geometry.dispose(); meshes[i].geometry = s.geometry(); });
    tris = land.tris() + sky.tris();
    group.visible = !f.none;
  }
  function update(/** @type {number} */ dt) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    meshes[1].rotation.y = FAR.stillAngle + (still ? 0 : T * FAR.drift);
    const fog = /** @type {THREE.Fog | null} */ (scene.fog), k = fog ? Math.min(1, Math.max(0.12, lum(fog.color) / day)) : 1; // dusk and night darken the unlit far view with the sky
    if (Math.abs(k - lastK) > 0.004) { lastK = k; for (const m of mats) m.color.setScalar(k); }
  }
  tune(null, true);
  update(0);
  return {
    group,
    tune,
    update,
    tris: () => tris,
    dispose() { // (the group stays in its scene, which goes with the area; only the graphics memory is let go)
      if (disposed) return;
      disposed = true;
      group.visible = false;
      for (const m of meshes) m.geometry.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
