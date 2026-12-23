// Himalayan Trail, the side stream's surface (the look passes): one sheet over the stream's own rectangle, never past it, plus the same kind of sheet for the pool under the
// fall and the run-out to the boulder choke (himalayantrailbrook.js). The water winds inside its rectangle (wet banks show on both sides), a deeper teal channel follows
// it, the edges run pale over the shallows, short white riffles cross it where it breaks over stones, and it breaks white where it comes out from under the trail's rock.
// Flat (the water is opaque and still in the picture; ripples are the life's). Vertex colours, for hollowkit's 'water' bucket. No random number: every wobble is a hash or
// a sine of where it is.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const DEEP = new THREE.Color(0x3d7378), MID = new THREE.Color(0x66a09c), EDGE = new THREE.Color(0xa6c9bd), FOAM = new THREE.Color(0xe8f2ee);
const ACROSS = 10, PER_M = 2.2;

/** Where the riffles cross the stream (z), a few metres apart. */
export function riffles(/** @type {{ minZ: number, maxZ: number }} */ S) {
  /** @type {number[]} */ const out = [];
  for (let z = S.minZ + 2.2; z < S.maxZ - 1.5; z += 3.2 + hash01(Math.round(z), 3, 91) * 1.6) out.push(z);
  return out;
}

/** The water's two edges at `z`, inside the rectangle: it wanders from side to side and narrows and widens, so the course winds and the wet banks show. */
export function streamEdges(/** @type {{ minX: number, maxX: number }} */ S, /** @type {number} */ z) {
  const mid = (S.minX + S.maxX) / 2, c = mid + 0.62 * Math.sin(z * 0.37 + 0.5) + 0.15 * Math.sin(z * 1.1), hw = 1.12 + 0.26 * Math.sin(z * 0.8 + 1.3);
  const j = (/** @type {number} */ side) => 0.12 * hash01(Math.round(z * 2), side + 2, 92);
  return { x0: Math.max(S.minX + 0.02, c - hw + j(0)), x1: Math.min(S.maxX - 0.02, c + hw - j(1)), c };
}

/**
 * A sheet of moving water over `rows` (each { z, x0, x1, c }: its edges and the channel's line at that z), at height `y`. `R` the riffles' z; `white` the z where the
 * water breaks white across (the strength 0..1 with each, and how far it reaches).
 * @param {{ z: number, x0: number, x1: number, c: number }[]} rows
 * @param {number} y
 * @param {number[]} R
 * @param {{ z: number, s: number, reach: number }[]} white
 * @returns {THREE.BufferGeometry}
 */
export function waterRibbon(rows, y, R, white) {
  /** @type {number[][]} */ const grid = [];
  /** @type {THREE.Color[][]} */ const cols = [];
  rows.forEach(({ z, x0, x1, c }, k) => {
    const half = Math.max(0.3, (x1 - x0) / 2), ch = c + half * 0.35 * Math.sin(z * 0.9 + 0.8);
    const near = R.reduce((m, r) => Math.min(m, Math.abs(z - r)), 9);
    const wh = white.reduce((m, w) => Math.max(m, w.s * Math.max(0, 1 - Math.abs(z - w.z) / w.reach)), 0);
    /** @type {number[]} */ const row = [];
    /** @type {THREE.Color[]} */ const crow = [];
    for (let i = 0; i <= ACROSS; i++) {
      const x = x0 + ((x1 - x0) * i) / ACROSS, edge = Math.min(i, ACROSS - i) / (ACROSS / 2); // 0 at a bank, 1 mid-stream
      const deep = Math.max(0, 1 - Math.abs(x - ch) / (half * 0.75));
      const col = EDGE.clone().lerp(MID, Math.min(1, edge * 1.6)).lerp(DEEP, deep * 0.85);
      const w = hash01(i, k + Math.round(z * 7), 93);
      const rif = Math.max(0, 1 - near / (0.25 + 0.2 * w)) * (0.35 + 0.65 * edge); // a riffle: broken white across, strongest mid-stream
      col.lerp(FOAM, Math.min(0.85, rif * (0.55 + 0.45 * w)));
      col.lerp(FOAM, Math.min(0.92, wh * (0.45 + 0.55 * w) * (0.5 + 0.5 * edge))); // white water: broken, never a flat white band
      col.offsetHSL(0, 0, (w - 0.5) * 0.03);
      row.push(x, y, z); crow.push(col);
    }
    grid.push(row); cols.push(crow);
  });
  /** @type {number[]} */ const pos = []; const col = /** @type {number[]} */ ([]);
  const put = (/** @type {number} */ k, /** @type {number} */ i) => { pos.push(grid[k][i * 3], grid[k][i * 3 + 1], grid[k][i * 3 + 2]); const c = cols[k][i]; col.push(c.r, c.g, c.b); };
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < ACROSS; i++) { put(k, i); put(k + 1, i); put(k, i + 1); put(k, i + 1); put(k + 1, i); put(k + 1, i + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, j) => (j % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/**
 * The stream's sheet at height `y`, inside its rectangle. `white` the places it breaks white (where it leaves the pool and comes out from under the trail).
 * @param {{ minX: number, maxX: number, minZ: number, maxZ: number }} S
 * @param {number} y
 * @param {{ z: number, s: number, reach: number }[]} [white]
 * @returns {THREE.BufferGeometry}
 */
export function streamSheet(S, y, white = []) {
  const along = Math.max(2, Math.round((S.maxZ - S.minZ) * PER_M));
  const rows = Array.from({ length: along + 1 }, (_, k) => { const z = S.minZ + ((S.maxZ - S.minZ) * k) / along; return { z, ...streamEdges(S, z) }; });
  return waterRibbon(rows, y, riffles(S), white);
}
