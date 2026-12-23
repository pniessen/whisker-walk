// Himalayan Trail, the side stream's surface (the look pass): one sheet over the stream's own rectangle, never past it. Its banks wander in a little (the painted ground's
// wet margin shows there), a deeper teal channel winds down the middle, the edges run pale over the shallows, and short white riffles cross it where the water
// breaks over stones. Flat (the water is opaque and still in the picture; ripples are the life's). Vertex colours, for hollowkit's 'water' bucket. No random number:
// every wobble is a hash or a sine of where it is.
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

/**
 * The stream's sheet at height `y`.
 * @param {{ minX: number, maxX: number, minZ: number, maxZ: number }} S
 * @param {number} y
 * @returns {THREE.BufferGeometry}
 */
export function streamSheet(S, y) {
  const along = Math.max(2, Math.round((S.maxZ - S.minZ) * PER_M)), R = riffles(S), mid = (S.minX + S.maxX) / 2, half = (S.maxX - S.minX) / 2;
  const bank = (/** @type {number} */ z, /** @type {number} */ side) => 0.08 + 0.32 * (0.5 + 0.5 * Math.sin(z * (0.7 + side * 0.23) + side * 2.1)) * (0.6 + 0.4 * hash01(Math.round(z * 2), side + 2, 92));
  /** @type {number[][]} */ const grid = [];
  /** @type {THREE.Color[][]} */ const cols = [];
  for (let k = 0; k <= along; k++) {
    const z = S.minZ + ((S.maxZ - S.minZ) * k) / along, x0 = S.minX + bank(z, 0), x1 = S.maxX - bank(z, 1);
    const ch = mid + half * 0.35 * Math.sin(z * 0.45 + 0.8); // the channel's line
    const near = R.reduce((m, r) => Math.min(m, Math.abs(z - r)), 9);
    /** @type {number[]} */ const row = [];
    /** @type {THREE.Color[]} */ const crow = [];
    for (let i = 0; i <= ACROSS; i++) {
      const x = x0 + ((x1 - x0) * i) / ACROSS, edge = Math.min(i, ACROSS - i) / (ACROSS / 2); // 0 at a bank, 1 mid-stream
      const deep = Math.max(0, 1 - Math.abs(x - ch) / (half * 0.75));
      const c = EDGE.clone().lerp(MID, Math.min(1, edge * 1.6)).lerp(DEEP, deep * 0.85);
      const w = hash01(i, k, 93);
      const rif = Math.max(0, 1 - near / (0.25 + 0.2 * w)) * (0.35 + 0.65 * edge); // a riffle: broken white across, strongest mid-stream
      c.lerp(FOAM, Math.min(0.85, rif * (0.55 + 0.45 * w)));
      c.offsetHSL(0, 0, (w - 0.5) * 0.03);
      row.push(x, y, z); crow.push(c);
    }
    grid.push(row); cols.push(crow);
  }
  /** @type {number[]} */ const pos = []; const col = /** @type {number[]} */ ([]);
  const put = (/** @type {number} */ k, /** @type {number} */ i) => { pos.push(grid[k][i * 3], grid[k][i * 3 + 1], grid[k][i * 3 + 2]); const c = cols[k][i]; col.push(c.r, c.g, c.b); };
  for (let k = 0; k < along; k++) for (let i = 0; i < ACROSS; i++) { put(k, i); put(k + 1, i); put(k, i + 1); put(k, i + 1); put(k + 1, i); put(k + 1, i + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, j) => (j % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}
