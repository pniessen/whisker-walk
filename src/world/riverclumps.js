import * as THREE from 'three';
/** @typedef {import('./dressing.js').Tris} Tris */
import { hash01 } from './builder.js';
import { colorParts, lin, scale3, unit, r2 } from './dressing.js';
/** @typedef {import('../types/render.js').Bounds & { id?: string }} ClumpWater */
/** @typedef {{ x: number, z: number, r: number }} Pad */
/** @typedef {{ of(id: string): number }['of']} WaterYOf (method form, so a caller keyed by its own ids fits) */

// The bank clumps (docs/beauty-backlog.md RIV-2): at six places a cat walks
// past, a stand of fresh reeds in the margin and, further out, a raft of broad
// lily pads with one or two big open lilies. Everything goes into riverdress.js's
// `dressing` mesh (no new mesh or draw); nothing has a collider; all of it is
// still. It draws nothing from Math.random (hash01, salts 1500-1599).
//
// The reeds stand 0.15-0.45 m in from the edge; the lilies at least LILY_DEPTH
// in, past the Long Dry's mud banks (1.1 m at the widest), so they still float
// when the water is drawn low.
//
// This module must not import river.js (that would join its import cycle): the
// caller passes the waters in.

export const LILY_DEPTH = 1.3;
export const REED_TOP = 0.88;

// Where each clump is: a water, which edge of it, and how far along that edge.
const SITES = Object.freeze([
  { id: 'river-east', edge: 'maxZ', at: 23.4 }, // beside the stepping stones, near bank
  { id: 'river-east', edge: 'maxZ', at: 33 },
  { id: 'river-east', edge: 'minZ', at: 32.6 }, // far bank
  { id: 'river-east', edge: 'minZ', at: 22.6 },
  { id: 'river-west', edge: 'maxZ', at: -26.4 }, // beside the log bridge
  { id: 'river-bend', edge: 'minX', at: -20 },
]);

// A point `depth` metres into the water from the site's bank, `side` metres
// along the bank from the site.
/** @param {ClumpWater} w @param {(typeof SITES)[number]} site @param {number} depth @param {number} side */
function place(w, site, depth, side) {
  const inward = site.edge.startsWith('min') ? 1 : -1;
  const across = w[/** @type {keyof import('../types/render.js').Bounds} */ (site.edge)] + inward * depth;
  return site.edge.endsWith('Z') ? [site.at + side, across] : [across, site.at + side];
}

// The clumps as data. `tussocks` and `pads` are what is already there: a reed
// blade keeps off a tussock, a new pad off an old one.
/** @param {readonly { id?: string }[]} waters @param {readonly import('../types/render.js').XZ[]} tussocks @param {readonly Pad[]} pads */
export function riverClumps(waters, tussocks, pads) {
  return SITES.map((site, i) => {
    const w = /** @type {ClumpWater} */ (waters.find((q) => q.id === site.id));
    const reeds = [];
    for (let k = 0; k < 7; k++) {
      const h = (/** @type {number} */ s) => hash01(i, k, s);
      const [x, z] = place(w, site, 0.15 + 0.3 * h(1500), (k - 3) * 0.2 + (h(1501) - 0.5) * 0.1);
      if (tussocks.some((t) => Math.hypot(t.x - x, t.z - z) < 0.65)) continue;
      // tallest in the middle of the stand
      const height = (0.62 + 0.26 * h(1502)) * (1 - 0.05 * Math.abs(k - 3));
      reeds.push({ x: r2(x), z: r2(z), h: r2(Math.min(REED_TOP, height)) });
    }
    const lilies = [];
    for (let k = 0; k < 3; k++) {
      const h = (/** @type {number} */ s) => hash01(i, k, s);
      const r = r2(0.32 + 0.1 * h(1503));
      const [x, z] = place(w, site, LILY_DEPTH + r + [0, 0.28, 0][k], (k - 1) * 0.72 + (h(1504) - 0.5) * 0.12);
      if (pads.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r)) continue;
      lilies.push({ x: r2(x), z: r2(z), r, flower: k !== 2 });
    }
    return { y: site.id, reeds, lilies };
  });
}

const REED_ROOT = lin(0x4f6e2c);
const REED_TIP = lin(0xb4c45e);
const HEAD = lin(0x7a4a26);
const PAD = lin(0x62a640);
const PETALS = [lin(0xfbf6ea), lin(0xf59ac6)];
const HEART = lin(0xf6cc3a);
const UP = [0, 1, 0];

// A blade: a leaning ribbon, wide at the root, then its point (3 triangles).
/** @param {Tris} tris @param {{ x: number, z: number, h: number }} p @param {number} k */
function blade(tris, p, k) {
  const a = hash01(p.x, p.z, 1510) * Math.PI * 2;
  const dx = Math.cos(a), dz = Math.sin(a);
  const w = 0.05;
  const lean = 0.05 + 0.12 * hash01(p.z, p.x, 1511);
  const mid = REED_TIP.map((c, i) => (c + REED_ROOT[i]) / 2);
  const n = unit(dx * 0.4, 1, dz * 0.4);
  /** @type {(along: number, side: number, y: number, col: number[]) => void} */
  const v = (along, side, y, col) => tris.v(p.x + dx * along - dz * side, y, p.z + dz * along + dx * side, n, col);
  const base = /** @type {[number, number, number, number[]][]} */ ([[0, -w, 0, REED_ROOT], [0, w, 0, REED_ROOT], [lean * 0.35, w * 0.6, p.h * 0.6, mid], [lean * 0.35, -w * 0.6, p.h * 0.6, mid]]);
  for (const j of [0, 1, 2, 0, 2, 3]) v(...base[j]);
  v(lean * 0.35, -w * 0.6, p.h * 0.6, mid);
  v(lean * 0.35, w * 0.6, p.h * 0.6, mid);
  v(lean, 0, p.h, REED_TIP);
  // every third stem carries a brown seed head
  if (k % 3 !== 1) return;
  const y = p.h * 0.84, top = Math.min(REED_TOP, y + 0.1), low = y - 0.1;
  const hx = p.x - dz * 0.06, hz = p.z + dx * 0.06;
  for (const [ux, uz] of [[0.035, 0], [0, 0.035]]) {
    const nn = unit(uz, 0.6, ux);
    for (const [px, py, pz] of [[0, low, 0], [ux, y, uz], [0, top, 0], [0, low, 0], [0, top, 0], [-ux, y, -uz]]) {
      tris.v(hx + px, py, hz + pz, nn, HEAD);
    }
  }
}

// An open lily seen from the bank: six pointed petals lifting from the middle
// and a yellow heart (7 triangles).
/** @param {Tris} tris @param {Pad} l @param {number} y @param {number[]} color */
function lily(tris, l, y, color) {
  const turn = hash01(l.x, l.z, 1520) * Math.PI;
  const at = (/** @type {number} */ a, /** @type {number} */ r, /** @type {number} */ lift) => [l.x + Math.cos(a) * r, y + lift, l.z + Math.sin(a) * r];
  const tri = (/** @type {number[][]} */ pts, /** @type {number[]} */ col) => { for (const [x, py, z] of pts) tris.v(x, py, z, UP, col); };
  for (let i = 0; i < 6; i++) {
    const a = turn + (i / 6) * Math.PI * 2;
    tri([at(a - 0.55, 0.09, 0.025), at(a, 0.27, 0.11 + (i % 2) * 0.03), at(a + 0.55, 0.09, 0.025)], scale3(color, i % 2 ? 1 : 0.9));
  }
  const third = (Math.PI * 2) / 3;
  tri([at(turn, 0.12, 0.085), at(turn + 2 * third, 0.12, 0.085), at(turn + third, 0.12, 0.085)], HEART);
}

// Reeds and flowers go into `tris`; the pads come back as parts to merge.
/** @param {Tris} tris @param {ReturnType<typeof riverClumps>} clumps @param {WaterYOf} waterY */
export function riverClumpParts(tris, clumps, waterY) {
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  clumps.forEach((c, i) => {
    c.reeds.forEach((p, k) => blade(tris, p, k));
    const y = waterY(c.y) + 0.03;
    c.lilies.forEach((l, k) => {
      const g = new THREE.CircleGeometry(l.r, 6, hash01(l.x, l.z, 1530) * Math.PI * 2, Math.PI * 2 - 0.55);
      g.rotateX(-Math.PI / 2);
      g.translate(l.x, y + k * 0.002, l.z);
      parts.push(colorParts(g, scale3(PAD, 0.9 + 0.18 * hash01(l.z, l.x, 1531))));
      if (l.flower) lily(tris, l, y, PETALS[(i + k) % 2]);
    });
  });
  return parts;
}

// Drops the triangles of a non-indexed part that `hidden` says nobody can see
// (given each corner's [x, y, z]). The clumps are paid for this way: the
// osiers' buried undersides and the under faces of the stepping stones' moss.
/** @param {THREE.BufferGeometry} part @param {(tri: number[][]) => boolean} hidden */
export function dropHidden(part, hidden) {
  const pos = part.attributes.position;
  const keep = [];
  for (let i = 0; i < pos.count; i += 3) {
    const tri = [0, 1, 2].map((j) => [pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j)]);
    if (!hidden(tri)) keep.push(i, i + 1, i + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const a = part.attributes[name];
    const data = new Float32Array(keep.length * 3);
    keep.forEach((v, k) => data.set([a.getX(v), a.getY(v), a.getZ(v)], k * 3));
    out.setAttribute(name, new THREE.BufferAttribute(data, 3));
  }
  part.dispose();
  return out;
}

export const buried = (/** @type {number[][]} */ tri) => tri.every((p) => p[1] <= 0);
// Faces turned down (counter-clockwise winding, as three builds them).
export const facesDown = (/** @type {number[][]} */ [a, b, c]) => (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0;
