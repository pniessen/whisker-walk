// Scottish Highlands: the hills round the glen as ONE ground (look pass 3). A sheet laid along the glen's foot (west side, round the north, down the east)
// that rises off the floor to a single ridge line with its own skyline, cut by folds that run straight down the slope, each with its burn; a crag with its
// scree on the west side. The paint follows the shape: green at the foot, moor and heather on the gentle ground, grey rock where it is steep or high,
// pale scree below the crag. Few triangles: the sheet's columns sit on the folds (bed, flank, spur, flank), so each fold is a crease, not a smear.
// Pure numbers from hash01 and sines (the same hill every walk). scottishhighlandsstageb.js puts it in its 'slope' bucket and the crag's rocks on it.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const SIDE = 37.5, NORTH = 40, RC = 8, SOUTH = 64; // the foot (just past the walk bounds and the deer), its corner radius, how far south the sides run
const ROWS = [0, 1.2, 3, 5.5, 8.5, 12, 15.5, 19, 24, 34]; // metres out from the foot: the crest is at 19, the back falls away behind it
const RISE = 19, FOLD = 13, PER = 4; // the crest's distance out, the folds' spacing along the foot, columns per fold
const ss = THREE.MathUtils.smoothstep;
const ARC = RC * Math.PI / 2, LSIDE = SOUTH + NORTH - RC, LNORTH = 2 * (SIDE - RC), LEN = 2 * LSIDE + 2 * ARC + LNORTH;

/** The foot's spot and outward direction at arc metres s (0 at the west side's south end, LEN at the east side's). */
function foot(/** @type {number} */ s) {
  if (s < LSIDE) return { x: -SIDE, z: SOUTH - s, nx: -1, nz: 0 };
  s -= LSIDE;
  if (s < ARC) { const a = s / RC; return { x: -(SIDE - RC) - RC * Math.cos(a), z: -(NORTH - RC) - RC * Math.sin(a), nx: -Math.cos(a), nz: -Math.sin(a) }; }
  s -= ARC;
  if (s < LNORTH) return { x: -(SIDE - RC) + s, z: -NORTH, nx: 0, nz: -1 };
  s -= LNORTH;
  if (s < ARC) { const a = Math.PI / 2 - s / RC; return { x: SIDE - RC + RC * Math.cos(a), z: -(NORTH - RC) - RC * Math.sin(a), nx: Math.cos(a), nz: -Math.sin(a) }; }
  return { x: SIDE, z: -(NORTH - RC) + (s - ARC), nx: 1, nz: 0 };
}
/** The ridge line's own height at arc spot s: one skyline, higher behind the north, with its tops and cols, sinking away at the open south. */
function crestAt(/** @type {number} */ s) {
  const north = 1 - Math.abs(s - LEN / 2) / (LEN / 2);
  const tops = SUMMITS.reduce((m, t) => Math.max(m, t.h * Math.exp(-Math.abs(s - t.s) / t.w)), 0); // three pointed summits
  return 10 + 3 * Math.sin(s * 0.043 + 1.1) + 1.5 * Math.sin(s * 0.11 + 2.4) + 3 * ss(north, 0.45, 0.8) + tops + (hash01(Math.round(s * 0.3), 0, 77) - 0.5) * 2.4; // and a broken, jagged line
}
/** The ridge's real tops (arc spot, height above the line, how fast it falls off): one over the north-west corner, the highest behind the north, one on the east. */
const SUMMITS = [{ s: 98, h: 7, w: 10 }, { s: 152, h: 10, w: 12 }, { s: 214, h: 6.5, w: 9 }];
/** The crag: a steep rocky step on the west slope facing the glen, its foot where the scree spills out (arc spot and distance out). */
const CRAG_S = SOUTH + 12, CRAG_E = 6.5;
/** The ground's height at (s, e): 0 at the foot, up to the crest, down the back; the folds cut in; the crag stands out; the south end sinks. */
function heightAt(/** @type {number} */ s, /** @type {number} */ e, /** @type {number} */ x, /** @type {number} */ z) {
  const p = e / RISE, crest = crestAt(s);
  let h = p <= 1 ? crest * (0.6 * Math.pow(p, 1.7) + 0.4 * Math.sin(p * Math.PI / 2)) : crest * (1 - ss(p, 1.05, 1.75) * 1.04);
  h -= foldAt(s) * 3 * ss(p, 0.1, 0.45) * (1 - 0.75 * ss(p, 0.8, 1.05)); // the folds, deepest mid-slope, fading at the foot and the crest
  h += (hash01(Math.round(s * 0.3), Math.round(e), 78) > 0.62 ? 1.4 + h * 0.08 : 0) * (1 - foldAt(s)) * ss(p, 0.3, 0.45) * (1 - ss(p, 0.85, 1)); // outcrops: knuckles of rock on the spurs, steep-sided
  const cs = (s - CRAG_S) / 6, ce = e - CRAG_E;
  h += 3.2 * Math.exp(-cs * cs) * ss(ce, -2.5, 0.5) * (1 - ss(ce, 5, 9)); // the crag's step
  h += (hash01(Math.round(x), Math.round(z), 73) - 0.5) * 0.7 * ss(p, 0.05, 0.25) * (1 - ss(p, 1.2, 1.6)); // knobbly ground
  return h * ss(SOUTH + 4 - z, 0, 34) * ss(e, 0, 1.5); // the sides sink toward the open south
}
/** A fold's depth at arc spot s: 1 in a gully's bed (each fold's first column), 0 on the spur between. */
function foldAt(/** @type {number} */ s) {
  return Math.pow(1 - Math.abs(Math.sin(s / FOLD * Math.PI)), 5);
}
/** Where the crag's rocks sit: on the step's face, glen side. */
export const CRAG = (() => { const f = foot(CRAG_S), e = CRAG_E + 0.5, x = f.x + f.nx * e, z = f.z + f.nz * e; return { x, y: heightAt(CRAG_S, e, x, z) - 0.8, z }; })();

const _a = new THREE.Color(), _b = new THREE.Color();
/** The paint at a corner from its height, its steepness (1 - normal.y) and its fold. Broad patches from low sines and hashes, never clouds. */
function hillPaint(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ e, /** @type {number} */ steep) {
  const u = y / crestAt(s), p = e / RISE, n = hash01(Math.round(x / 6), Math.round(z / 6), 81), fine = hash01(Math.round(x), Math.round(z), 82) - 0.5;
  _a.setHex(0x7a8a4e).lerp(_b.setHex(n > 0.5 ? 0x75694a : 0x6c6a46), ss(u + fine * 0.12, 0.05, 0.28)); // green foot into the brown moor
  const heather = ss(Math.sin(u * 11 + Math.sin(s * 0.06) * 1.4 + n * 0.9), 0.2, 0.7) * (1 - ss(steep, 0.24, 0.38)) * ss(u, 0.1, 0.22) * (1 - ss(u, 0.8, 0.95));
  _a.lerp(_b.setHex(n > 0.5 ? 0x6a4a68 : 0x5e4460), heather * 0.6); // heather in bands along the slope, purple from afar
  _a.lerp(_b.setHex(0x8d8a78), ss(u, 0.8, 1.0) * 0.45); // the tops: bleached grass and stones
  const rock = Math.max(ss(steep + fine * 0.15, 0.32, 0.5), ss(u + steep * 1.5, 1.05, 1.3)); // grey rock where it is steep, or high and steep-ish
  _a.lerp(_b.setHex(steep > 0.55 ? 0x5c5954 : n > 0.4 ? 0x847f74 : 0x6f6c66), rock); // the crag faces darker
  const sc = (s - CRAG_S) / (2.2 + Math.max(0, CRAG_E - e) * 0.6), scree = e < CRAG_E + 1 && e > 0.8 ? Math.exp(-sc * sc) : 0; // the pale fan spilling below the crag
  _a.lerp(_b.setHex(fine > 0 ? 0xa39f95 : 0x8e8a80), scree * 0.85);
  _a.lerp(_b.setHex(0x4e5a37), foldAt(s) * ss(p, 0.08, 0.2) * (1 - ss(p, 0.85, 1)) * 0.75); // the rushes and moss down each fold
  _a.multiplyScalar(1 - 0.3 * foldAt(s) * ss(p, 0.12, 0.3) * (1 - ss(p, 0.9, 1.05))); // shade down in each fold
  return _a.offsetHSL(0, 0, fine * 0.03).getHex();
}

/** A sheet of rows by columns: positions from `at(i, j)`, two triangles a cell, shared corners (indexed). */
function sheet(/** @type {number} */ nc, /** @type {number} */ nr, /** @type {(i: number, j: number) => number[]} */ at) {
  const pos = new Float32Array(nc * nr * 3);
  for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) pos.set(at(i, j), (j * nc + i) * 3);
  /** @type {number[]} */ const idx = [];
  for (let j = 0; j < nr - 1; j++) for (let i = 0; i < nc - 1; i++) { const a = j * nc + i, b = a + 1, c = a + nc, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
/** Finishes a sheet for the kit: normals, colours from `paint(k, normalY)`, blank uvs, non-indexed (so it merges). */
function finish(/** @type {THREE.BufferGeometry} */ g, /** @type {(k: number, ny: number) => number} */ paint) {
  g.computeVertexNormals();
  const n = g.attributes.position.count, nrm = g.attributes.normal, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let k = 0; k < n; k++) { c.setHex(paint(k, nrm.getY(k))); col.set([c.r, c.g, c.b], k * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const out = g.toNonIndexed();
  g.dispose();
  return out;
}

/** The hills as one ground, and a white burn down each fold's bed. */
export function ridgeGeometry() {
  const nc = Math.round(LEN / FOLD) * PER + 1, ds = LEN / (nc - 1), nr = ROWS.length;
  /** @type {number[][]} */ const se = [];
  const g = sheet(nc, nr, (i, j) => {
    const s = i * ds, e = ROWS[j], f = foot(s), wob = Math.sin(e * 0.21 + s * 0.05) * 1.2 * ss(e, 3, 10); // the folds wander a little as they climb
    const x = f.x + f.nx * e - f.nz * wob, z = f.z + f.nz * e + f.nx * wob, y = j === 0 ? -0.08 : heightAt(s, e, x, z);
    se.push([s, e]);
    return [x, Math.max(y, -0.08), z];
  });
  const p = g.attributes.position, hills = finish(g, (k, ny) => hillPaint(p.getX(k), p.getY(k), p.getZ(k), se[k][0], se[k][1], 1 - ny));
  const hp = hills.attributes.position; // one piece per fold: each fold's cells sit 3 mm lower on its bed column, so no box of one piece spans the glen
  for (let q = 0; q < hp.count / 6; q++) if ((q % (nc - 1)) % PER === 0 && q % (nc - 1) > 0) for (const v of [0, 3, 5]) hp.setY(q * 6 + v, hp.getY(q * 6 + v) - 0.003);
  hills.computeVertexNormals(); // flat: each facet lit on its own, so the slope reads as rock and turf, not a smooth bowl
  /** @type {THREE.BufferGeometry[]} */ const burns = [];
  for (let i = PER; i < nc - PER; i += PER) { // each fold's bed column (ds apart from its flanks), from the foot up to under the crest
    if (hash01(i, 5, 91) < 0.3) continue; // not every fold runs with water
    const s = i * ds, top = 5 + Math.floor(hash01(i, 6, 92) * 2), fall = burns.length === 2 || burns.length === 7 ? 3 : -9; // two small falls, on the steeper rows
    const b = sheet(2, top, (side, j) => {
      const k = j * nc + i, f = foot(s), w = (side - 0.5) * (0.05 + Math.pow(1 - j / (top - 1), 1.5) * 0.3 + (Math.abs(j - fall - 0.5) < 1 ? 0.35 : 0)); // a white thread widening down
      return [p.getX(k) - f.nz * w, p.getY(k) + 0.06, p.getZ(k) + f.nx * w];
    });
    burns.push(finish(b, (k) => (Math.abs((k >> 1) - fall - 0.5) < 1 ? 0xe8eeee : hash01(i, k, 93) > 0.6 ? 0xb8c4c8 : 0x9eacb2)));
  }
  return [hills, ...burns];
}
