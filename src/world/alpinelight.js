// ALPINE VILLAGE, beauty pass "light and color": the near world made to look sunlit and solid. The walk's sun stands low in the north-west, so everything has a lit side (west, north) and a cool shaded side (east, south):
// soft, faint, dark pools where the chalets, the rock wall and the spruce meet the grass (bigger on the side away from the sun), a grimy plinth and a shaded eave on each chalet front, cool shade on the east walls and a
// little warm light on the west ones, and the rock wall's foot and face deepening toward the ground. All of it is ONE transparent mesh (one draw call, vertex colours with an alpha, no texture, no light, no shadow map).
// The grass itself takes shade pools under the trees and warm and cool patches through the painted ground's zones (LIGHT_ZONES, read by alpineground.js: no triangles at all).
// Seeded only (plan numbers, no random draw, no clock): it is still, so reduced motion is already a pleasant still frame. LOW keeps every other piece, LITE (no shadows) draws none. Part of the lazy stage; start-up does not grow.
import * as THREE from 'three';
import * as P from './alpineplan.js';
import { slopeY as gy } from './alpinevillageplan.js';
import { hash01 } from './hashmath.js';
import { crownPlan } from './alpinetrees.js';
import { stoneRung } from './alpinestone.js';

/** @typedef {number[]} V3 */
/** @typedef {number[]} RGBA */

const SHADE = 0x1c2a22, GRIME = 0x3b3226, EAVE = 0x2a2018, COOL = 0x8a7550, WARM = 0xffd9a0, ROCKSHADE = 0x262a33; // deep green-blue under the grass, brown grime, dark timber, darker cream (the shaded wall stays cream), sunlit cream
const WEST = 0.9, NORTH = 0.9, EAST = 2.2, SOUTH = 1.8; // how far a foot's shade reaches each way: little toward the sun, more away from it

const col = (/** @type {number} */ hex, /** @type {number} */ a) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b, a]; };

/** The accumulator: quads and fans into plain arrays (position and RGBA colour); LOW keeps every other piece. */
function makeAcc(/** @type {boolean} */ low) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const rgba = [];
  let unit = 0;
  /** @type {V3} */ let hint = [0, 1, 0]; // the way the pieces face (the grass: up); a triangle is wound so its front looks that way
  const vert = (/** @type {V3} */ p, /** @type {RGBA} */ c) => { pos.push(p[0], p[1], p[2]); rgba.push(c[0], c[1], c[2], c[3]); };
  const api = {
    keep() { return !(low && unit++ % 2); },
    face(/** @type {V3} */ h) { hint = h; },
    tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {RGBA} */ ca, /** @type {RGBA} */ cb, /** @type {RGBA} */ cd) {
      const nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { vert(a, ca); vert(d, cd); vert(b, cb); } else { vert(a, ca); vert(b, cb); vert(d, cd); }
    },
    quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {V3} */ e, /** @type {RGBA} */ ca, /** @type {RGBA} */ cb, /** @type {RGBA} */ cd, /** @type {RGBA} */ ce) { api.tri(a, b, d, ca, cb, cd); api.tri(a, d, e, ca, cd, ce); },
    triangles: () => pos.length / 9,
    positions: () => pos,
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rgba), 4));
      return g;
    },
  };
  return api;
}

const lift = 0.04; // a hand above the grass
/** The lawn's own height at (x, z): it is flat between its 4 m grid points (alpine.js), so a decal sits on the highest of the true slope and the four corners' blend. */
function lawnY(/** @type {number} */ x, /** @type {number} */ z) {
  const x0 = Math.floor(x / 4) * 4, z0 = Math.floor(z / 4) * 4, u = (x - x0) / 4, v = (z - z0) / 4;
  const chord = (gy(x0, z0) * (1 - u) + gy(x0 + 4, z0) * u) * (1 - v) + (gy(x0, z0 + 4) * (1 - u) + gy(x0 + 4, z0 + 4) * u) * v;
  return Math.max(gy(x, z), chord);
}
const on = (/** @type {number} */ x, /** @type {number} */ z) => [x, lawnY(x, z) + lift, z];

/** A soft pool round a rectangle's foot: an inner rectangle (under the plinth, dark) and an outer one (clear), eight pieces, longer toward the east and south. */
function footPool(/** @type {ReturnType<typeof makeAcc>} */ acc, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ hx, /** @type {number} */ hz, /** @type {number} */ strength) {
  const xs = [cx - hx, cx, cx + hx], zs = [cz - hz, cz, cz + hz];
  const ring = (/** @type {number} */ dx, /** @type {number} */ dz, /** @type {number} */ a) => [
    [xs[0] - dx * WEST, zs[0] - dz * NORTH], [xs[1], zs[0] - dz * NORTH], [xs[2] + dx * EAST, zs[0] - dz * NORTH], [xs[2] + dx * EAST, zs[1]],
    [xs[2] + dx * EAST, zs[2] + dz * SOUTH], [xs[1], zs[2] + dz * SOUTH], [xs[0] - dx * WEST, zs[2] + dz * SOUTH], [xs[0] - dx * WEST, zs[1]],
  ].map(([x, z]) => ({ p: on(x, z), c: col(SHADE, a) }));
  const inner = ring(0, 0, strength), outer = ring(1, 1, 0);
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; acc.quad(inner[i].p, inner[j].p, outer[j].p, outer[i].p, inner[i].c, inner[j].c, outer[j].c, outer[i].c); }
}

/** A vertical gradient on a wall face: `y0` (alpha a0) up to `y1` (alpha a1) along x (face 'z') or along z (face 'x'), laid `off` metres in front of the face at `at`. */
function wallFace(/** @type {ReturnType<typeof makeAcc>} */ acc, /** @type {'x' | 'z'} */ axis, /** @type {number} */ at, /** @type {number} */ s0, /** @type {number} */ s1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {RGBA} */ c0, /** @type {RGBA} */ c1, dir = 1) {
  const pt = (/** @type {number} */ s, /** @type {number} */ y) => (axis === 'z' ? [s, y, at] : [at, y, s]);
  acc.face(axis === 'z' ? [0, 0, 1] : [dir, 0, 0]);
  acc.quad(pt(s0, y0), pt(s1, y0), pt(s1, y1), pt(s0, y1), c0, c0, c1, c1);
  acc.face([0, 1, 0]);
}

/** One chalet-like house: its foot pool, a grimy plinth and a shaded balcony and eave on the south front, cool shade on the east wall and warm light on the west one. */
function house(/** @type {ReturnType<typeof makeAcc>} */ acc, /** @type {{ x: number, z: number, bw: number, bd: number, floor: number, plasterH: number, timberH: number }} */ h) {
  const { x, z, bw, bd, floor, plasterH, timberH } = h;
  if (acc.keep()) footPool(acc, x, z, bw / 2 + 0.05, bd / 2 + 0.05, 0.255);
  const fz = z + bd / 2 + 0.07, hw = bw / 2 - 0.05; // the plaster's front (just clear of the weathering skin, behind the doors and windows)
  if (acc.keep()) wallFace(acc, 'z', fz, x - hw, x + hw, floor, floor + 1.2, col(GRIME, 0.28), col(GRIME, 0));
  if (timberH > 0) {
    if (acc.keep()) wallFace(acc, 'z', fz, x - hw, x + hw, floor + plasterH - 0.6, floor + plasterH, col(EAVE, 0), col(EAVE, 0.34)); // under the balcony
    if (acc.keep()) wallFace(acc, 'z', z + bd / 2 + 0.17, x - hw - 0.05, x + hw + 0.05, floor + plasterH + timberH - 0.8, floor + plasterH + timberH - 0.02, col(EAVE, 0), col(EAVE, 0.4)); // under the eave
  }
  const top = floor + plasterH + (timberH > 0 ? timberH - 0.1 : 0);
  if (acc.keep()) wallFace(acc, 'x', x + bw / 2 + 0.07, z - bd / 2, z + bd / 2, floor, top, col(COOL, 0.18), col(COOL, 0.08), 1); // the east wall, away from the sun
  if (acc.keep()) wallFace(acc, 'x', x - bw / 2 - 0.07, z - bd / 2, z + bd / 2, floor + 0.3, top, col(WARM, 0.0), col(WARM, 0.3), -1); // the west wall, in the low sun
}

/** The houses' numbers, read from the plan exactly as alpinebuildings.js reads them. */
export function lightHouses() {
  const list = P.CHALETS.map((h) => ({ x: h.x, z: h.z, bw: 6.4, bd: 5.0, floor: gy(h.x, h.z) + 0.3, plasterH: 2.4, timberH: 1.5 }));
  const D = P.DAIRY;
  list.push({ x: D.x, z: D.z, bw: 5.0, bd: 3.4, floor: gy(D.x, D.z) + 0.2, plasterH: 2.2, timberH: 0 });
  return list;
}

/** The rock wall: a dark foot on the grass and a face deepening toward the ground, in long soft runs. */
function wall(/** @type {ReturnType<typeof makeAcc>} */ acc) {
  const W = P.ROCK_WALL, step = 8;
  for (let x = W.minX; x < W.maxX; x += step) {
    if (!acc.keep()) continue;
    const x1 = x + step, j = 0.7 + 0.3 * hash01(x, 5, 77);
    const a = on(x, W.z + 0.05), b = on(x1, W.z + 0.05), c = on(x1, W.z + 1.7), d = on(x, W.z + 1.7);
    acc.quad(a, b, c, d, col(SHADE, 0.3 * j), col(SHADE, 0.3 * j), col(SHADE, 0), col(SHADE, 0));
    const g0 = gy(x, W.z), g1 = gy(x1, W.z);
    acc.face([0, 0, 1]);
    acc.quad([x, g0 + 0.05, W.z + 0.07], [x1, g1 + 0.05, W.z + 0.07], [x1, g1 + 2.6, W.z + 0.07], [x, g0 + 2.6, W.z + 0.07], col(ROCKSHADE, 0.34 * j), col(ROCKSHADE, 0.34 * j), col(ROCKSHADE, 0), col(ROCKSHADE, 0)); acc.face([0, 1, 0]); // the face is turned from the sun: cool and dark at the foot
  }
}

/** A round soft pool of shade under a spruce (twelve sides, dark in the middle, clear at the rim), a little away from the sun. */
function treePool(/** @type {ReturnType<typeof makeAcc>} */ acc, /** @type {{ x: number, z: number, scale: number }} */ t, strength = 0.2) {
  const r = 2.2 * t.scale, cx = t.x + 0.4 * r, cz = t.z + 0.4 * r, mid = on(cx, cz), mc = col(SHADE, strength), rc = col(SHADE, 0);
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2;
    acc.tri(mid, on(cx + Math.cos(a0) * r, cz + Math.sin(a0) * r), on(cx + Math.cos(a1) * r, cz + Math.sin(a1) * r), mc, rc, rc);
  }
}

/** The biggest boulders: a round pool of shade on the side away from the sun (twelve sides, as the tree pools). */
export const lightRocks = () => [...P.slopeRocks()].sort((a, b) => b.r - a.r || a.x - b.x).slice(0, 6);

/** Everything, into one accumulator. */
export function lightAll(/** @type {ReturnType<typeof makeAcc>} */ acc) {
  for (const h of lightHouses()) house(acc, h);
  for (const h of P.HAY_HUTS) if (acc.keep()) treePool(acc, { x: h.x, z: h.z, scale: 0.9 }, 0.3); // the huts on their stone feet: a round pool of shade under and beside
  wall(acc);
  for (const r of lightRocks()) if (acc.keep()) treePool(acc, { x: r.x, z: r.z, scale: r.r * 0.9 }, 0.285);
  for (const t of crownPlan()) if (acc.keep()) treePool(acc, t);
}

/** Shade pools under the plan's trees and warm and cool patches across the meadow, as painted-ground zones (alpineground.js spreads them into its recipe): the grass itself is lit and shaded, at no triangles. */
export const LIGHT_ZONES = /** @type {const} */ ([
  { near: 'noise', scale: 9, within: 0.5, ground: 'straw', amount: 0.8, modeAmount: 0 }, // sunlit patches, warm
  { near: 'noise', scale: 7, within: 0.42, ground: 'moss', amount: 0.1, modeAmount: 0 }, // cool, damp hollows
]);
export const treeShadeZone = (/** @type {readonly { x: number, z: number, r: number }[]} */ trees) => ({
  near: (/** @type {number} */ x, /** @type {number} */ z) => { let d = 1e9; for (const t of trees) d = Math.min(d, Math.hypot(x - (t.x + 2.2 * t.r), z - (t.z + 2.2 * t.r)) - 4 * t.r); return d; },
  within: 2.5, ground: /** @type {const} */ ('moss'), amount: 0.22, wobble: 0.8,
}); // a pool of cool shade under each crown, a little away from the sun

/** The pass for the world's life(): one transparent mesh (or none on LITE). Still, so `update` does nothing and reduced motion is the same picture. */
export function createAlpineLight(/** @type {{ scene: THREE.Scene, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const rung = stoneRung(ctx.tier);
  if (rung === 'lite') return { update() {}, dispose() {}, triangles: 0, mesh: null };
  const acc = makeAcc(rung === 'low');
  lightAll(acc);
  const geo = acc.geometry();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'alpine:light';
  mesh.renderOrder = 2;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true, noCast: true });
  ctx.scene.add(mesh);
  return { update() {}, dispose() { ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); }, triangles: acc.triangles(), mesh };
}

/** Adds the light pass to the world's life object (same object back): its dispose also takes the shade away. */
export function withLight(/** @type {{ dispose: () => void }} */ life, /** @type {{ scene: THREE.Scene, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const light = createAlpineLight(ctx), done = life.dispose;
  life.dispose = () => { light.dispose(); done.call(life); };
  return life;
}
