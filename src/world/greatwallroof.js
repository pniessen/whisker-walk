// THE GREAT WALL: THE TILED ROOFS (a beauty pass: the landmark). The Gate's roof and the towers' corner roofs were plain boxes and cones; here each is a real hip roof of the old kind: eaves that sweep out past the walls
// and curl up at the corners, a concave slope (flat at the eave, steeper to the ridge), a painted fascia under the edge, a dark soffit, a ridge cap with curled ends. One tile colour; the thin seams are laid on
// by greatwalllandmark.js. These REBUILD what was there (the old boxes are gone), so they stay on every setting. Plain numbers and hash01 of a place: no random draw, nothing timed, nothing moves.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {[number, number, number]} V3 */
/** Triangles gathered with one colour each (non-indexed, flat shaded: low-poly like the rest of the place). */
export class Soup {
  constructor() { /** @type {number[]} */ this.pos = []; /** @type {number[]} */ this.col = []; /** @type {V3[][]} */ this.tris = []; }
  /** One triangle; `ref` (a point inside a convex-ish solid) flips it so it faces away from it. */
  tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {number} */ hex, /** @type {V3 | null} */ ref = null) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(n[0], n[1], n[2]) < 1e-7) return;
    if (ref && n[0] * ((a[0] + b[0] + c[0]) / 3 - ref[0]) + n[1] * ((a[1] + b[1] + c[1]) / 3 - ref[1]) + n[2] * ((a[2] + b[2] + c[2]) / 3 - ref[2]) < 0) [b, c] = [c, b];
    const k = new THREE.Color(hex);
    for (const p of [a, b, c]) { this.pos.push(p[0], p[1], p[2]); this.col.push(k.r, k.g, k.b); }
    this.tris.push([a, b, c]);
  }
  quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {number} */ hex, /** @type {V3 | null} */ ref = null) { this.tri(a, b, c, hex, ref); this.tri(a, c, d, hex, ref); }
  /** An axis-aligned box from its centre and size, outward faces (12 triangles). */
  box(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, /** @type {number} */ topHex = hex) {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2, ref = /** @type {V3} */ ([x, y, z]);
    this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], topHex, ref);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex, ref);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex, ref);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], hex, ref);
    this.quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], hex, ref);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex, ref);
  }
  /** The merged geometry in the shape the kit's pieces have (position, normal, uv, colour). */
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    return g;
  }
}

const shade = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
export const ROOF = Object.freeze({ tile: 0x4f6f6a, fascia: 0xa84a3c, soffit: 0x2d3f3c, ridge: 0x8e4234, seam: 0x3b5652 });

/** One hip roof's rings, outer to ridge: half length, half depth, height over the eave line, and how far the corners curl up. */
const RINGS = Object.freeze([
  { hx: 1, hz: 1, y: 0, curl: 0.3 },
  { hx: 0.86, hz: 0.66, y: 0.18, curl: 0.14 },
  { hx: 0.65, hz: 0.34, y: 0.55, curl: 0.04 },
  { hx: 0.4, hz: 0, y: 1.05, curl: 0 },
]);
const SIDE = 4; // points a side of a ring

/** The points of a ring round its rectangle (front, east, back, west), the corners curled up. */
function ring(/** @type {number} */ k, /** @type {number} */ hx, /** @type {number} */ hz, /** @type {number} */ s) {
  const r = RINGS[k], out = /** @type {V3[]} */ ([]), ex = r.hx * hx, ez = r.hz * hz, y = r.y * s;
  for (let side = 0; side < 4; side++) for (let i = 0; i < SIDE; i++) {
    const t = i / SIDE, curl = r.curl * s * Math.pow(Math.max(0, 1 - Math.min(t, 1 - t) / 0.4), 2);
    const a = [[-ex, ez], [ex, ez], [ex, -ez], [-ex, -ez]][side], b = [[ex, ez], [ex, -ez], [-ex, -ez], [-ex, ez]][side];
    out.push([a[0] + (b[0] - a[0]) * t, y + curl, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/**
 * A hip roof centred on (cx, cz) whose eave line is at height `y` (the fascia hangs under it), `hx` by `hz` at the eave, `s` the height scale (1 is a gate's).
 * Returns the soup (tile, fascia, soffit, ridge cap and curled ends) and a function giving the tile surface's height at (x, z) (null off the roof) for the seams.
 */
export function hipRoof(/** @type {number} */ cx, /** @type {number} */ y, /** @type {number} */ cz, /** @type {number} */ hx, /** @type {number} */ hz, s = 1) {
  const soup = new Soup(), ref = /** @type {V3} */ ([0, 0.3 * s, 0]), fall = 0.2 * s, rings = RINGS.map((_, k) => ring(k, hx, hz, s));
  for (let k = 0; k < RINGS.length - 1; k++) {
    for (let i = 0; i < rings[k].length; i++) {
      const j = (i + 1) % rings[k].length, a = rings[k][i], b = rings[k][j], c = rings[k + 1][j], d = rings[k + 1][i];
      const col = shade(ROOF.tile, (k === 0 ? 0.9 : 1) * (0.97 + 0.06 * hash01(i, k, 11)));
      soup.quad(a, b, c, d, col, ref);
    }
  }
  const nTile = soup.tris.length;
  const eave = rings[0], fasciaDown = eave.map((p) => /** @type {V3} */ ([p[0], p[1] - fall, p[2]]));
  for (let i = 0; i < eave.length; i++) { const j = (i + 1) % eave.length; soup.quad(eave[i], eave[j], fasciaDown[j], fasciaDown[i], shade(ROOF.fascia, 0.95 + 0.1 * hash01(i, 2, 12)), ref); }
  for (let i = 0; i < eave.length; i++) soup.tri(fasciaDown[i], fasciaDown[(i + 1) % eave.length], [0, -fall, 0], ROOF.soffit, [0, 0.3 * s, 0]);
  // the ridge cap and its curled ends
  const rl = RINGS[3].hx * hx, ry = RINGS[3].y * s;
  soup.box(0, ry + 0.07 * s, 0, rl * 2 + 0.3 * s, 0.2 * s, 0.3 * s, ROOF.ridge, shade(ROOF.ridge, 1.12));
  for (const e of [-1, 1]) {
    soup.box(e * (rl + 0.22 * s), ry + 0.22 * s, 0, 0.26 * s, 0.34 * s, 0.26 * s, ROOF.ridge, shade(ROOF.ridge, 1.12));
    soup.box(e * (rl + 0.34 * s), ry + 0.46 * s, 0, 0.2 * s, 0.22 * s, 0.2 * s, ROOF.ridge, shade(ROOF.ridge, 1.12));
  }
  // the surface's height at (x, z), by the triangles that make the tile (so a seam laid on it never sinks or floats)
  const tile = soup.tris.slice(0, nTile);
  const heightAt = (/** @type {number} */ x, /** @type {number} */ z) => {
    for (const [a, b, c] of tile) {
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, w = 1 - u - v;
      if (u >= -1e-6 && v >= -1e-6 && w >= -1e-6) return u * a[1] + v * b[1] + w * c[1];
    }
    return null;
  };
  for (let i = 0; i < soup.pos.length; i += 3) { soup.pos[i] += cx; soup.pos[i + 1] += y; soup.pos[i + 2] += cz; } // to its place (the eave line at `y`)
  /** The tile surface's height in the world at (x, z). */
  const worldHeight = (/** @type {number} */ x, /** @type {number} */ z) => { const h = heightAt(x - cx, z - cz); return h === null ? null : h + y; };
  return { soup, heightAt: worldHeight, fall };
}

/** The Gate's roof: eave line 5.45 m over the shoulder at the arch (the lintel's top is 4.9, the brackets fill the gap), 8.3 m long and 2.9 m deep at the eave. */
export const GATE_ROOF = Object.freeze({ rise: 5.45, hx: 4.15, hz: 1.45 });
export const gateRoof = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ z0) => hipRoof(x0, y0 + GATE_ROOF.rise, z0, GATE_ROOF.hx, GATE_ROOF.hz);
export const gateRoofSoup = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ z0) => gateRoof(x0, y0, z0).soup;

/** A small tower's corner roof: an eight-point pyramid with its corners curled up (the old one was a four-sided cone). Returns the soup, already moved to place. */
export function cornerRoof(/** @type {number} */ cx, /** @type {number} */ y, /** @type {number} */ cz, /** @type {number} */ r, /** @type {number} */ h) {
  const soup = new Soup(), ref = /** @type {V3} */ ([cx, y + h * 0.3, cz]), pts = /** @type {V3[]} */ ([]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 4, corner = i % 2 === 0, rr = corner ? r * 1.0 : r * 0.82;
    pts.push([cx + Math.cos(a) * rr * (corner ? 1.2 : 1), y + (corner ? 0.2 : -0.02) * h, cz + Math.sin(a) * rr * (corner ? 1.2 : 1)]);
  }
  const mid = pts.map((p, i) => /** @type {V3} */ ([cx + (p[0] - cx) * 0.52, y + (i % 2 === 0 ? 0.36 : 0.4) * h, cz + (p[2] - cz) * 0.52]));
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, col = shade(ROOF.tile, 0.95 + 0.08 * hash01(cx + i, cz, 13));
    soup.quad(pts[i], pts[j], mid[j], mid[i], col, ref);
    soup.tri(mid[i], mid[j], [cx, y + h, cz], shade(col, 1.04), ref);
  }
  const under = (/** @type {number} */ i) => /** @type {V3} */ ([pts[i][0], y - 0.03 * h, pts[i][2]]); // the underside, closed (a square from the four corners, level with the lowest eave points)
  soup.quad(under(0), under(2), under(4), under(6), ROOF.soffit, ref);
  return soup;
}
