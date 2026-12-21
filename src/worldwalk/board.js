// The world map's board-game style (?mapstyle=board; boardlook.js wires it into scene.js): the map as a family board game on
// a table. A thick bevelled board with a printed sea and a gold-striped frame, the land as a raised cut-out, each place a
// chunky game token (a tiered round base in its colour, its landmark on top) beside a round paw space where the cat stands,
// the roads as chains of round coloured spaces, toy trees and printed flowers. All of it one geometry (one draw call), drawn
// cheaply for the iPad 7: flat n-gons, sides only on the half the camera can see (it always looks from the south, +z).
import { Color } from 'three';
import { Soup } from './soup.js';
import { COAST as LAND_COAST } from './terrain.js';
import { RIVER, triangulate, dryLand, riverDist, CAMP_R } from './geography.js';
import { drawLake, drawCamp } from './water.js';
import { unturnPoint } from './boardturn.js';
import { PLAZA_R, SCALE } from './graph.js';
import { drawLandmark } from './landmarks.js';
import { landAt } from '../maplands.js';

/**
 * A map style's hooks into scene.js (createWorldScene's `style`); none is today's look. boardstyle.js makes the board's.
 * @typedef {{ className?: string, catLift?: number,
 *   declutter?(crowd: { el: HTMLElement, s: { id: string, selected?: boolean, next?: boolean, open?: boolean }, x: number, y: number }[]): void,
 *   setup?(o: { scene: import('three').Scene, sea: import('three').Mesh, land: import('three').Mesh, rig: import('three').Group, camera: import('three').PerspectiveCamera }): void,
 *   ground?(x: number, z: number): number,
 *   terrain(model: ReturnType<typeof import('./model.js').walkMapModel>): import('three').BufferGeometry,
 *   catY?(x: number, z: number, h: number): number,
 *   overview?(camera: import('three').PerspectiveCamera, dir: import('three').Vector3): { at: import('three').Vector3, dist: number, land: number[][] },
 *   step?(dt: number): boolean,
 *   anchor?(s: { id: string }): { x: number, z: number, h: number } | null,
 *   tap?(px: number, py: number, w: number, h: number): string | null,
 *   dispose?(): void }} MapStyle
 */

export const COAST = LAND_COAST; // the land's outline, in scene units (terrain.js)

export { triangulate };

const MID = [92, 47];
const GRASS = [0.3, 0.72, 0.16], SAND = [0.98, 0.82, 0.42];
const TABLE = [0.42, 0.22, 0.1], TABLE2 = [0.36, 0.18, 0.08];
const FRAME = [0.62, 0.06, 0.05], FRAME_SIDE = [0.32, 0.03, 0.03], FRAME_BEVEL = [0.8, 0.14, 0.1];
export const GOLD = [0.95, 0.62, 0.05];
export const WHITE = [0.96, 0.94, 0.88];
const CREAM = [0.98, 0.86, 0.55], SEA = [0.08, 0.42, 0.82];
const SPACE_COLS = [[0.85, 0.08, 0.06], [0.98, 0.7, 0.04], [0.12, 0.6, 0.12], [0.05, 0.3, 0.85]];
export const SPACE_STEP = 3.6;
const SPACE_R = 1.35;
export const BOARD_TOP = -0.6; // the printed sea
export const BOARD_BOTTOM = -3.4; // the table
const BEVEL = 1.1, FRAME_W = 5.5;
const TOKEN_R = 3.9, TOKEN_D = 8.2; // a place's token: its base's radius, and how far it stands from the plaza's middle
const PLAZA_TOP = 3.7; // the paw space she stands on
export const SPACE_TOP = 0.42; // how high a space's face is (the cat stands on it)
const LM_SCALE = 1.25;

export const shade = (/** @type {number[]} */ c, /** @type {number} */ k) => c.map((/** @type {number} */ v) => Math.min(1, v * k));
/** A hex colour (number or '#rrggbb') as the linear rgb the vertex colours take, like scene.js's. */
export const rgb = (/** @type {number | string} */ hex) => { const c = new Color(hex); return [c.r, c.g, c.b]; };
/** A seeded random (mulberry32), so the trees and waves stand in the same place every time. */
export function rand(/** @type {number} */ seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function inside(/** @type {number[][]} */ poly, /** @type {number} */ x, /** @type {number} */ z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
export function segDist(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ x, /** @type {number} */ z) {
  const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1;
  const t = Math.min(1, Math.max(0, ((x - a[0]) * vx + (z - a[1]) * vz) / l2));
  return Math.hypot(x - (a[0] + vx * t), z - (a[1] + vz * t));
}
/** Push a colour toward a bright, saturated toy colour. */
const toy = (/** @type {number[]} */ c) => { const mid = (Math.max(...c) + Math.min(...c)) / 2; return c.map((/** @type {number} */ v) => Math.min(1, Math.max(0, mid + (v - mid) * 1.9))); };
const asItLies = (/** @type {number} */ x, /** @type {number} */ z) => [x, z]; // (a board not turned: boardturn.js)
const turned = (/** @type {number[][]} */ poly, /** @type {typeof asItLies} */ at) => poly.map((/** @type {number[]} */ p) => at(p[0], p[1]));
const grow = (/** @type {number[][]} */ poly, /** @type {number} */ kx, /** @type {number} */ kz) => poly.map((/** @type {number[]} */ p) => [MID[0] + (p[0] - MID[0]) * kx, MID[1] + (p[1] - MID[1]) * kz]);

// ---- cheap pieces --------------------------------------------------------------------------------------------------
/** A flat n-gon (a fan: n - 2 triangles). */
export function ngon(/** @type {import('./soup.js').Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ n, /** @type {number[]} */ col, turn = 0) {
  const P = (/** @type {number} */ i) => { const a = turn + (i / n) * Math.PI * 2; return [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; };
  for (let i = 1; i < n - 1; i++) soup.tri(P(0), P(i), P(i + 1), col);
}
/** The sides of an n-sided drum the camera can see (those facing south-ish): about half of them. */
export function frontSide(/** @type {import('./soup.js').Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ n, /** @type {number[]} */ col) {
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    if (Math.cos((a0 + a1) / 2) < -0.25) continue; // faces north: never seen
    const A = [x + Math.sin(a0) * r, z + Math.cos(a0) * r], B = [x + Math.sin(a1) * r, z + Math.cos(a1) * r];
    soup.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], col);
  }
}
/** A chunky round chip: a top and the sides that show. */
export function chip(/** @type {import('./soup.js').Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ n, /** @type {number[]} */ top, /** @type {number[]} */ side) { ngon(soup, x, y1, z, r, n, top); frontSide(soup, x, y0, y1, z, r, n, side); }
/** A thin flat strip along a polyline of [x, z] or [x, z, h] (no round joints: cheap). */
function strip(/** @type {import('./soup.js').Soup} */ soup, /** @type {number[][]} */ pts, /** @type {number} */ w, /** @type {number} */ lift, /** @type {number[]} */ col) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az, ah = 0] = pts[i - 1], [bx, bz, bh = 0] = pts[i], n = Math.hypot(bx - ax, bz - az) || 1;
    const px = (-(bz - az) / n) * (w / 2), pz = ((bx - ax) / n) * (w / 2);
    soup.quad([ax - px, ah + lift, az - pz], [ax + px, ah + lift, az + pz], [bx + px, bh + lift, bz + pz], [bx - px, bh + lift, bz - pz], col);
  }
}
const flatRect = (/** @type {import('./soup.js').Soup} */ soup, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number[]} */ col) => soup.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col);
/** A paw print, centred on (x, z): a pad and four toes. */
function paw(/** @type {import('./soup.js').Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ k, /** @type {number[]} */ col) {
  ngon(soup, x, y, z + 0.45 * k, 1.05 * k, 8, col);
  for (const [dx, dz] of [[-1.2, -0.45], [-0.42, -1.25], [0.42, -1.25], [1.2, -0.45]]) ngon(soup, x + dx * k, y, z + dz * k, 0.4 * k, 6, col);
}

// ---- the board -----------------------------------------------------------------------------------------------------
/** The board's rectangle, from the land and the places on it. */
export function boardBounds(/** @type {{ x: number, z: number, h: number }[]} */ stops, outline = COAST) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of outline) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (const s of stops) { x0 = Math.min(x0, s.x - 12); x1 = Math.max(x1, s.x + 12); z0 = Math.min(z0, s.z - 14); z1 = Math.max(z1, s.z + 10); }
  const m = 4 + FRAME_W;
  return { x0: x0 - m, x1: x1 + m, z0: z0 - m, z1: z1 + m };
}

/** The table, the board's slab with its bevel and frame, the printed sea with its waves. */
function drawBoard(/** @type {import('./soup.js').Soup} */ soup, /** @type {{ x0: number, z0: number, x1: number, z1: number }} */ b, at = asItLies) {
  for (let x = -400, i = 0; x < 600; x += 20, i++) flatRect(soup, x, -400, x + 20, 500, BOARD_BOTTOM - 0.02, i % 2 ? TABLE : TABLE2);
  flatRect(soup, b.x0 + 1.5, b.z0 + 2, b.x1 + 3, b.z1 + 4.5, BOARD_BOTTOM, [0.16, 0.08, 0.04]); // its shadow
  const yS = BOARD_TOP - 0.45;
  const ring = (/** @type {number} */ ins) => [[b.x0 + ins, b.z0 + ins], [b.x1 - ins, b.z0 + ins], [b.x1 - ins, b.z1 - ins], [b.x0 + ins, b.z1 - ins]];
  const outer = ring(0), bev = ring(BEVEL);
  for (let i = 1; i < 4; i++) { // (the far side, i = 0, faces away)
    const [a, c] = [outer[i], outer[(i + 1) % 4]], [ai, ci] = [bev[i], bev[(i + 1) % 4]];
    const k = i === 2 ? 1 : 0.85;
    soup.quad([a[0], BOARD_BOTTOM, a[1]], [c[0], BOARD_BOTTOM, c[1]], [c[0], yS, c[1]], [a[0], yS, a[1]], shade(FRAME_SIDE, k * 1.3));
  }
  for (let i = 0; i < 4; i++) {
    const [a, c] = [outer[i], outer[(i + 1) % 4]], [ai, ci] = [bev[i], bev[(i + 1) % 4]];
    soup.quad([a[0], yS, a[1]], [c[0], yS, c[1]], [ci[0], BOARD_TOP, ci[1]], [ai[0], BOARD_TOP, ai[1]], shade(FRAME_BEVEL, i === 2 ? 1.1 : i === 0 ? 0.8 : 0.95));
  }
  const band = (/** @type {number} */ i0, /** @type {number} */ i1, /** @type {number} */ y, /** @type {number[]} */ col) => {
    const A = ring(i0), B = ring(i1);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; soup.quad([A[i][0], y, A[i][1]], [A[j][0], y, A[j][1]], [B[j][0], y, B[j][1]], [B[i][0], y, B[i][1]], col); }
  };
  band(BEVEL, FRAME_W - 0.9, BOARD_TOP, FRAME);
  band(FRAME_W - 0.9, FRAME_W - 0.3, BOARD_TOP + 0.01, GOLD);
  band(FRAME_W - 0.3, FRAME_W, BOARD_TOP, FRAME);
  flatRect(soup, b.x0 + FRAME_W, b.z0 + FRAME_W, b.x1 - FRAME_W, b.z1 - FRAME_W, BOARD_TOP, SEA);
  for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]]) {
    paw(soup, x + Math.sign(b.x0 + b.x1 - 2 * x) * (FRAME_W / 2 + 0.3), BOARD_TOP + 0.03, z + Math.sign(b.z0 + b.z1 - 2 * z) * (FRAME_W / 2 + 0.3), 1, GOLD);
  }
  // little white waves printed on the sea
  const r = rand(7), land = turned(grow(COAST, 1.08, 1.1), at);
  for (let n = 0, tries = 0; n < 30 && tries < 900; tries++) {
    const x = b.x0 + FRAME_W + 3 + r() * (b.x1 - b.x0 - 2 * FRAME_W - 6), z = b.z0 + FRAME_W + 3 + r() * (b.z1 - b.z0 - 2 * FRAME_W - 6);
    if (inside(land, x, z)) continue;
    n++;
    for (const [ox, oz, w, segs] of [[0, 0, 1, 4], [1.9, 0.9, 0.75, 3]]) {
      const pts = [];
      for (let i = 0; i <= segs; i++) { const t = i / segs; pts.push([x + ox + (t - 0.5) * 2.6 * w, z + oz - Math.sin(t * Math.PI) * 0.55 * w]); }
      strip(soup, pts, 0.34, BOARD_TOP + 0.02, WHITE);
    }
  }
}

/** The land as a raised cut-out: a sand rim, a cream edge, the grass. */
function drawLand(/** @type {import('./soup.js').Soup} */ soup, at = asItLies) {
  const coast = turned(COAST, at), tris = triangulate(coast);
  const flat = (/** @type {number[][]} */ poly, /** @type {number} */ y, /** @type {number[]} */ col) => { for (const t of tris) soup.tri([poly[t[0]][0], y, poly[t[0]][1]], [poly[t[2]][0], y, poly[t[2]][1]], [poly[t[1]][0], y, poly[t[1]][1]], col); };
  flat(turned(grow(COAST, 1.035, 1.035), at), -0.45, SAND);
  for (let i = 0; i < coast.length; i++) {
    const a = coast[i], c = coast[(i + 1) % coast.length];
    soup.quad([a[0], BOARD_TOP, a[1]], [c[0], BOARD_TOP, c[1]], [c[0], 0, c[1]], [a[0], 0, a[1]], shade(SAND, 0.8));
  }
  flat(coast, 0, GRASS);
  soup.band(turned(RIVER.filter((_, i) => i % 2 === 0 || i === RIVER.length - 1), at).map((p) => [p[0], p[1], 0]), 2.2, 0.025, [0.2, 0.62, 0.9]); // her river, lake, island and pond (water.js)
  drawLake(soup, 0, 0, at);
}

// ---- the roads -----------------------------------------------------------------------------------------------------
/** Where the spaces of a road this long go, as distances along it: evenly, clear of the plazas at both ends. */
export function spaceDistances(/** @type {number} */ len) {
  const from = PLAZA_R + 1.2, to = len - PLAZA_R - 1.2;
  if (to <= from) return [];
  const k = Math.max(1, Math.round((to - from) / SPACE_STEP));
  return Array.from({ length: k + 1 }, (_, j) => from + ((to - from) * j) / k);
}
const measure = (/** @type {number[][]} */ line) => { const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return cum; };
function along(/** @type {number[][]} */ line, /** @type {number[]} */ cum, /** @type {number} */ d) {
  let i = 1;
  while (i < line.length - 1 && cum[i] < d) i++;
  const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  return line[i - 1].map((/** @type {number} */ v, /** @type {number} */ q) => v + (line[i][q] - v) * t);
}

/**
 * The roads as chains of round spaces, with a thin printed line joining them.
 * @returns {{ pts: number[][], cum: number[], ds: number[] }[]} each road's line and the distances along it where she lands (hop.js)
 */
function drawSpaces(/** @type {import('./soup.js').Soup} */ soup, /** @type {ReturnType<typeof import('./model.js').walkMapModel>} */ model) {
  const at = new Map(model.stops.map((/** @type {{ id: string, x: number, z: number, h: number }} */ s) => [s.id, s]));
  const hops = [];
  let n = 0;
  for (const l of model.links) {
    const line = l.pts.map((/** @type {number[]} */ p) => [p[0], p[1], p[2] ?? 0]);
    strip(soup, line, 0.55, 0.04, l.kind === 'beam' ? WHITE : CREAM);
    const cum = measure(line), len = cum[cum.length - 1];
    const ds = [0];
    for (const d of spaceDistances(len)) {
      const p = along(line, cum, d);
      // (a road that passes another place: no space on its plaza)
      if (model.stops.some((/** @type {{ id: string, x: number, z: number, h: number }} */ s) => s.id !== l.a && s.id !== l.b && Math.hypot(p[0] - s.x, p[1] - s.z) < PLAZA_R + 0.8)) continue;
      const col = l.kind === 'beam' ? [0.7, 0.62, 0.95] : SPACE_COLS[n++ % SPACE_COLS.length];
      ngon(soup, p[0], p[2] + SPACE_TOP - 0.06, p[1], SPACE_R, 10, WHITE);
      frontSide(soup, p[0], p[2] - 0.1, p[2] + SPACE_TOP - 0.06, p[1], SPACE_R, 10, shade(WHITE, 0.82));
      ngon(soup, p[0], p[2] + SPACE_TOP - 0.04, p[1], SPACE_R * 0.74, 10, col);
      ds.push(d);
    }
    ds.push(len);
    if (at.has(l.a) && at.has(l.b)) hops.push({ pts: line, cum, ds });
  }
  return hops;
}

// ---- the places ----------------------------------------------------------------------------------------------------
/** The direction (angle from +z, toward +x) around a stop that is farthest from its roads, leaning toward the back. */
export function freeAngle(/** @type {{ id: string, x: number, z: number, h: number, color?: string, selected?: boolean }} */ s, /** @type {{ a: string, b: string, pts: number[][] }[]} */ links) {
  const dirs = [];
  for (const l of links) {
    for (const [id, p] of /** @type {[string, number[]][]} */ ([[l.a, l.pts[1]], [l.b, l.pts[l.pts.length - 2]]])) if (id === s.id && p) dirs.push(Math.atan2(p[0] - s.x, p[1] - s.z));
  }
  let best = Math.PI, score = -Infinity;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const gap = dirs.length ? Math.min(...dirs.map((d) => Math.abs(Math.atan2(Math.sin(a - d), Math.cos(a - d))))) : Math.PI;
    const sc = Math.min(gap, 1.4) - Math.cos(a) * 0.45; // a token behind the plaza (-z) hides less of it
    if (sc > score) { score = sc; best = a; }
  }
  return best;
}

/** A place: the paw space she stands on, and its token beside it with its landmark on top. Returns the token's spot. */
function drawPlace(/** @type {import('./soup.js').Soup} */ soup, /** @type {{ id: string, x: number, z: number, h: number, color?: string, selected?: boolean }} */ s, /** @type {{ a: string, b: string, pts: number[][] }[]} */ links) {
  const land = toy(rgb(s.color ?? '#b9dc8f'));
  chip(soup, s.x, s.h - 0.15, s.h + SPACE_TOP - 0.02, s.z, PLAZA_TOP, 14, WHITE, shade(WHITE, 0.8));
  ngon(soup, s.x, s.h + SPACE_TOP, s.z, PLAZA_TOP - 0.7, 14, shade(land, 1.08));
  paw(soup, s.x, s.h + SPACE_TOP + 0.02, s.z, 1, WHITE);
  if (s.selected) soup.ring(s.x, s.h + 0.05, s.z, PLAZA_TOP - 0.1, PLAZA_TOP + 0.9, GOLD, 16);
  if (s.id === 'moon') soup.cone(s.x, s.h - 6, s.z, PLAZA_R + 1, 6, shade(rgb(0xb7bad0), 0.9), 8);
  if (s.id === 'skyreach') soup.cone(s.x, s.h - 6, s.z, PLAZA_R + 1, 6, shade(rgb(0xe4edf8), 0.9), 8);
  const a = freeAngle(s, links);
  const tx = s.x + Math.sin(a) * TOKEN_D, tz = s.z + Math.cos(a) * TOKEN_D;
  ngon(soup, tx + 0.6, s.h + 0.03, tz + 0.9, TOKEN_R + 0.4, 10, [0.2, 0.3, 0.12]); // its shadow
  chip(soup, tx, s.h, s.h + 1.1, tz, TOKEN_R, 12, land, shade(land, 0.62));
  chip(soup, tx, s.h + 1.1, s.h + 1.45, tz, TOKEN_R - 0.3, 12, WHITE, shade(WHITE, 0.85));
  chip(soup, tx, s.h + 1.45, s.h + 1.8, tz, TOKEN_R - 0.55, 12, shade(land, 1.12), shade(land, 0.78));
  const top = s.h + 1.8, from = soup.p.length;
  drawLandmark(soup, { ...s, x: tx, z: tz + 1.4, h: top - 0.2 }, rgb);
  for (let i = from; i < soup.p.length; i += 3) {
    soup.p[i] = tx + (soup.p[i] - tx) * LM_SCALE; soup.p[i + 1] = top + (soup.p[i + 1] - top) * LM_SCALE; soup.p[i + 2] = tz + (soup.p[i + 2] - tz) * LM_SCALE;
  }
  return { x: tx, z: tz, h: s.h, r: TOKEN_R };
}

/** The clans' camps, each stepped aside from any place's token it would stand in. */
function drawCamps(/** @type {import('./soup.js').Soup} */ soup, /** @type {ReturnType<typeof import('./model.js').walkMapModel>} */ model, /** @type {Map<string, { x: number, z: number, r: number }>} */ tokens, at = asItLies) {
  for (const c of model.camps ?? []) {
    let [x, z] = at(c.x, c.z);
    for (const t of tokens.values()) {
      const d = Math.hypot(x - t.x, z - t.z) || 1, need = t.r + 2.2;
      if (d < need) { x = t.x + ((x - t.x) / d) * need; z = t.z + ((z - t.z) / d) * need; }
    }
    drawCamp(soup, c, x, 0.25, z, rgb(c.color), true);
  }
}

// ---- the scenery ---------------------------------------------------------------------------------------------------
/** Toy trees and printed flowers on the empty land, away from the places and the roads. */
function drawScenery(/** @type {import('./soup.js').Soup} */ soup, /** @type {ReturnType<typeof import('./model.js').walkMapModel>} */ model, at = asItLies) {
  const r = rand(21);
  const shrunk = turned(grow(COAST, 0.95, 0.92), at);
  const nearRoad = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => model.links.some((/** @type {{ pts: number[][] }} */ l) => l.pts.some((/** @type {number[]} */ p, /** @type {number} */ i) => i > 0 && segDist(l.pts[i - 1], p, x, z) < d));
  const nearStop = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => model.stops.some((/** @type {{ id: string, x: number, z: number, h: number }} */ s) => Math.hypot(s.x - x, s.z - z) < d);
  const wet = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => { // (not in her water, nor on a camp: asked in the map's own frame)
    const [mx, mz] = at === asItLies ? [x, z] : unturnPoint(x, z);
    return !dryLand(mx, mz, r) || riverDist(mx, mz) < 1.2 + r || (model.camps ?? []).some((c) => Math.hypot(c.x - mx, c.z - mz) < CAMP_R + r);
  };
  const dots = [[1, 0.95, 0.4], [1, 1, 1], [0.95, 0.45, 0.6]];
  for (let n = 0, tries = 0; n < 80 && tries < 2000; tries++) {
    const [x, z] = at(14 + r() * 172, 4 + r() * 90);
    if (!inside(shrunk, x, z) || nearStop(x, z, 7) || nearRoad(x, z, 2) || wet(x, z, 0.8)) continue;
    const c = dots[n++ % dots.length];
    for (const [dx, dz, k] of [[0, 0, 0.42], [0.7, 0.35, 0.3]]) soup.quad([x + dx - k, 0.05, z + dz], [x + dx, 0.05, z + dz + k], [x + dx + k, 0.05, z + dz], [x + dx, 0.05, z + dz - k], c);
  }
  const leaf = [[0.1, 0.55, 0.12], [0.2, 0.68, 0.1], [0.05, 0.45, 0.2], [0.55, 0.75, 0.05]];
  for (let n = 0, tries = 0; n < 48 && tries < 2000; tries++) {
    const [x, z] = at(14 + r() * 172, 4 + r() * 90);
    if (!inside(shrunk, x, z) || nearStop(x, z, 15) || nearRoad(x, z, 3.4) || wet(x, z, 2)) continue;
    n++;
    const k = 0.8 + r() * 0.5, c = leaf[Math.floor(r() * leaf.length)];
    ngon(soup, x + 0.4, 0.03, z + 0.5, 1.5 * k, 5, [0.25, 0.45, 0.12]);
    frontSide(soup, x, 0, 1.3 * k, z, 0.35 * k, 4, [0.42, 0.21, 0.08]);
    if (r() < 0.5) { soup.cone(x, 1 * k, z, 1.7 * k, 2.6 * k, c, 6); soup.cone(x, 2.4 * k, z, 1.25 * k, 2.2 * k, shade(c, 1.15), 5); }
    else { frontSide(soup, x, 1.1 * k, 2.9 * k, z, 1.55 * k, 6, c); soup.cone(x, 2.9 * k, z, 1.55 * k, 0.9 * k, shade(c, 1.2), 6); soup.cone(x, 1.1 * k, z, 1.55 * k, -0.6 * k, shade(c, 0.8), 6); }
  }
}

/**
 * The whole board for a map model: its geometry, where each place's token stands (for its name), the board's rectangle
 * (for the overview camera) and the roads' landing spots (for the hop).
 * @param {ReturnType<typeof import('./model.js').walkMapModel>} model
 * @param {typeof asItLies} [at] where a point of the land is drawn (boardturn.js; the model is turned already)
 */
export function buildBoard(model, at = asItLies) {
  const soup = new Soup();
  // Filter to only the land the cat is in (the selected stop). Which land a place is in is a fact of the map, so it is
  // read where the place lies, not where a turned board draws it (`at` is turnPoint then): unturnPoint takes it back.
  const flat = (/** @type {{ x: number, z: number }} */ p) => (at === asItLies ? [p.x, p.z] : unturnPoint(p.x, p.z));
  const landOf = (/** @type {{ x: number, z: number }} */ p) => { const [x, z] = flat(p); return landAt(x / SCALE, z / SCALE); };
  // Coordinates are in scene units (SCALE of map units), so convert back for landAt.
  const selected = model.stops.find((s) => s.selected);
  const currentLand = selected ? landOf(selected) : 'homeLand';
  const landStops = model.stops.filter((s) => landOf(s) === currentLand);
  const landLinks = model.links.filter((l) => {
    const aLand = model.stops.find((s) => s.id === l.a);
    const bLand = model.stops.find((s) => s.id === l.b);
    return aLand && bLand && landAt(flat(aLand)[0], flat(aLand)[1]) === currentLand && landAt(flat(bLand)[0], flat(bLand)[1]) === currentLand;
  });
  const board = boardBounds(landStops, turned(COAST, at));
  drawBoard(soup, board, at);
  drawLand(soup, at);
  for (const s of landStops) if (s.afar && s.id === 'reef') ngon(soup, s.x, -0.5, s.z, 9.5, 12, rgb(0x3fd0d8));
  drawScenery(soup, { ...model, stops: landStops }, at);
  const hops = drawSpaces(soup, { ...model, stops: landStops, links: landLinks });
  /** @type {Map<string, { x: number, z: number, h: number, r: number }>} */
  const tokens = new Map();
  for (const s of landStops) tokens.set(s.id, drawPlace(soup, s, landLinks));
  drawCamps(soup, { ...model, stops: landStops }, tokens, at);
  return { soup, board, tokens, hops };
}

/** The cat's game piece: a round base in red and gold under her paws. Returns how tall it is. */
export function drawPawnBase(/** @type {import('./soup.js').Soup} */ soup) {
  chip(soup, 0, -0.05, 0.5, 0, 2.7, 14, [0.85, 0.12, 0.08], [0.6, 0.06, 0.04]);
  chip(soup, 0, 0.5, 0.75, 0, 2.35, 14, GOLD, shade(GOLD, 0.75));
  return 0.75;
}
