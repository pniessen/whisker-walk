// =============================================================================
// SILVERLEAF BEAUTY PASS: LIGHT AND COLOUR (2026-12-22). Lives in the lazy stage (silverleafstageb.js); nothing here is in the start-up chunk. Two parts, neither moves, neither draws a random number:
//   1. BAKED LIGHT in the hill's own vertex colours (free: no triangle, no draw). A warm lit side and a cooler shaded side from the real sun's direction and the slope under it, brighter tops and deeper
//      hollows, and a cool soft shade on the ground where each tree's and house's shadow falls. Every change keeps the ground's own hue: pink stays pink, gold stays gold; the lit side lifts and the
//      shaded side sinks by the same few percent, so the whole view keeps the brightness it had.
//   2. ONE soft decal mesh (a draw call, no collider, no light, no shadow): a faint dark touch where each olive and cypress trunk meets the ground, a long faint strip along the east face of each house
//      and the press house (the side the sun's shadow falls on), a little leaf shade and a few warm sun patches on the path under the grove. Round soft fans of twelve sides, alpha melting to nothing at the rim.
// Plants and light are the dry Mediterranean hill's: the sun comes low from the north-west, so shade falls east and south of a thing. HIGH draws all, LOW every second decal, LITE no decal (the baked
// colour stays: it is free). Reduced motion: nothing moves, so the still frame is the same frame.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import * as H from './silverleafheight.js';
import { vnoise } from './silverleafgroundtex.js';

export const LIGHT = Object.freeze({ sides: 12, triCap: 500, draws: 1, lift: 0.07, hamlet: 5, trees: 24, pathSun: 4, pathShade: 5 });
/** The way a shadow falls on the ground (away from the sun at the north-west, rig.js SUN_POSITION -36, -24): east and a little south. Unit. */
export const SHADOW_DIR = Object.freeze({ x: 0.832, z: 0.555 });
const SUN = Object.freeze({ x: -0.832, z: -0.555, y: 0.5 }); // toward the sun, the slope's lit side (a low sun)

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const B = P.GREECE_BOUNDS;
/** The plan's trees, drawn once. */
let cached = /** @type {{ olives: ReturnType<typeof P.oliveTrees>, cypress: ReturnType<typeof P.cypressRows> } | null} */ (null);
const trees = () => (cached ??= { olives: P.oliveTrees(), cypress: P.cypressRows() });
const nlAt = (/** @type {number} */ dx, /** @type {number} */ dz) => (-dx * SUN.x - dz * SUN.z + SUN.y) / Math.hypot(dx, 1, dz); // how squarely the sun lies on a slope (dx, dz)
const NL_REF = nlAt(0, (H.surfaceY(0, 0) - H.surfaceY(0, 20)) / 20); // the open hill's own slope: lit and shaded are measured from it, so the whole hill is not shaded

/** Is (x, z) paved or built (quay, court, garden, yard, stage, cove, hamlet)? A copy of the ground pass's own test, kept here so this file reads nothing else of it. */
function paved(/** @type {number} */ x, /** @type {number} */ z) {
  const inR = (/** @type {{ x0: number, x1: number, z0: number, z1: number }} */ r, /** @type {number} */ m) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
  return z > P.QUAY.z0 - 1 || inR(P.COURT, 1.5) || inR(P.MAZE, 1.5) || inR(P.TUMBLE_YARD, 1.5) || inR(P.OVERLOOK, 1.5) || Math.hypot(x - H.BOWL.x, z - H.BOWL.z) < H.BOWL_R1 + 2.5 || Math.hypot(x - P.COVE.x, z - P.COVE.z) < P.COVE.r + 2 || (x > 18 && z > 18);
}

/** How much shadow lies on (x, z) from the trees and the houses: 0 none .. 1 full, soft-edged, thrown east and south. Pure. */
export function shadeAt(/** @type {number} */ x, /** @type {number} */ z) {
  let s = 0;
  for (const t of [...trees().olives, ...trees().cypress]) {
    const u = (x - t.x) * SHADOW_DIR.x + (z - t.z) * SHADOW_DIR.z, v = -(x - t.x) * SHADOW_DIR.z + (z - t.z) * SHADOW_DIR.x; // along and across the shadow
    const d = Math.hypot((u - 1.3 * t.s) / (2.4 * t.s), v / (1.5 * t.s));
    s = Math.max(s, 1 - smooth(0.35, 1, d));
  }
  return s;
}

/** How far (x, z) lies under a crown (0 open .. 1 under the leaves): where the light comes through in flecks. Pure. */
export function crownAt(/** @type {number} */ x, /** @type {number} */ z) {
  let s = 0;
  for (const t of trees().olives) s = Math.max(s, 1 - smooth(0.9 * t.s, 2.3 * t.s, Math.hypot(x - t.x - 0.3 * t.s, z - t.z - 0.2 * t.s)));
  return s;
}

/** The shade of the houses: on each one's east side. Pure. */
function houseShade(/** @type {number} */ x, /** @type {number} */ z) {
  let s = 0;
  for (const h of P.HAMLET) { // a house's shade lies on its east side and, a little, its south
    const hw = h.w / 2, dx = x - (h.x + hw), dz = Math.abs(z - h.z);
    if (dx > 0) s = Math.max(s, (1 - smooth(0, 2.2, dx)) * (1 - smooth(hw, hw + 1.6, dz)) * 0.9);
  }
  return s;
}

/**
 * The baked light, laid over the ground's vertex colours in place: a warm lit side and a cool shaded side from the slope against the sun, brighter tops and darker hollows, and the cool shade under trees.
 * The share lit and the share shaded are balanced, and the colour is scaled (never replaced), so the hue of every patch is kept. Free.
 */
export function bakeLight(/** @type {THREE.BufferGeometry} */ geo) {
  const pos = geo.getAttribute('position'), col = geo.getAttribute('color');
  const h = (/** @type {number} */ x, /** @type {number} */ z) => H.surfaceY(x, z);
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), z = pos.getZ(k);
    if (x < B.minX - 0.5 || x > B.maxX + 0.5 || z < B.minZ - 0.5 || z > B.maxZ + 0.5) continue; // the far hill keeps its haze colour
    const open = paved(x, z) ? 0.4 : 1;
    const e = 1.2, dx = (h(x + e, z) - h(x - e, z)) / (2 * e), dz = (h(x, z + e) - h(x, z - e)) / (2 * e);
    const nl = nlAt(dx, dz); // how squarely the sun lies on it
    const lit = Math.max(-1, Math.min(1, (nl - NL_REF) * 12)); // -1 shaded .. 1 lit
    const c = 2.2, bowl = (h(x + c, z) + h(x - c, z) + h(x, z + c) + h(x, z - c)) / 4 - h(x, z); // > 0 in a hollow, < 0 on a top
    const hol = Math.max(-1, Math.min(1, bowl * 10));
    const crown = crownAt(x, z) * open, tree = Math.max(shadeAt(x, z), crown * 0.6, houseShade(x, z)) * open;
    const fleck = (vnoise(x, z, 1.9, 41) - 0.5) * 2 * crown; // light through the leaves: warm flecks and cool leaf shade, balanced round zero
    const k1 = Math.max(0.96, 1 + 0.085 * open * (1 - tree) + 0.06 * lit * open - 0.04 * hol * open + 0.05 * fleck); // the brightness: lit up, hollows down, a small lift where no shade lies (the tree shade below takes it back)
    const warm = 0.03 * lit * open - 0.02 * hol * open + 0.05 * fleck;
    let r = k1 * (1 + warm * 0.9), g = k1 * (1 + warm * 0.2), b = k1 * (1 - warm * 1.1);
    const sh = 0.07 * tree; // the tree's shade: cooler, and at most seven in a hundred darker
    r *= 1 - sh * 1.15; g *= 1 - sh * 0.9; b *= 1 - sh * 0.7;
    col.setXYZ(k, clamp01(col.getX(k) * r), clamp01(col.getY(k) * g), clamp01(col.getZ(k) * b));
  }
  col.needsUpdate = true;
}

/** @typedef {{ x: number, z: number, rx: number, rz: number, yaw: number, a: number, rgb: number, key: string }} Decal */

/**
 * Where the soft decals go: seeded by place only (hash01 and the plan's own trees and houses), the same every time, inside the hill; a trunk's touch and a house's strip stand off every path, the
 * path's leaf shade and sun patches lie on it (that is their place). Pure.
 * @returns {Decal[]}
 */
export function lightDecals() {
  /** @type {Decal[]} */ const out = [];
  const yaw = Math.atan2(SHADOW_DIR.x, SHADOW_DIR.z); // the long axis along the shadow
  const olives = trees().olives;
  olives.slice(0, LIGHT.trees).forEach((t, i) => { // where the trunk meets the ground: a faint dark touch, leaning east
    out.push({ x: t.x + SHADOW_DIR.x * 0.35 * t.s, z: t.z + SHADOW_DIR.z * 0.35 * t.s, rx: 1.0 * t.s, rz: 1.6 * t.s, yaw, a: 0.28 + 0.05 * hash01(i, 3, 91), rgb: 0x3d3220, key: `olive${i}` });
  });
  P.HAMLET.slice(0, LIGHT.hamlet).forEach((h, i) => { // the east face's foot: a long faint strip
    out.push({ x: h.x + h.w / 2 + 0.5, z: h.z, rx: 0.7, rz: h.w * 0.58, yaw: 0, a: 0.3, rgb: 0x3d3524, key: `house${i}` });
    out.push({ x: h.x, z: h.z + h.w / 2 + 0.45, rx: h.w * 0.58, rz: 0.6, yaw: 0, a: 0.22, rgb: 0x3d3524, key: `housesouth${i}` }); // the south foot too, fainter (it is lit)
  });
  const pr = P.PRESS_HOUSE;
  out.push({ x: pr.x + pr.w / 2 + 0.55, z: pr.z, rx: 0.7, rz: pr.d * 0.58, yaw: 0, a: 0.3, rgb: 0x3d3524, key: 'press' });
  // the path under the grove: leaf shade where a crown's shadow reaches it, a warm sun patch where light comes through the leaves
  const reach = (/** @type {{ x: number, z: number, s: number }} */ t, /** @type {number} */ dir) => { // the nearest point on a path along (dir > 0: the shadow's way, else the sun's) from a tree, 1 to 4.5 m out
    for (let d = 1; d <= 4.5; d += 0.5) { const x = t.x + SHADOW_DIR.x * d * dir, z = t.z + SHADOW_DIR.z * d * dir; if (P.pathGap(x, z) < -0.45 && !paved(x, z)) return { x, z }; }
    return null;
  };
  let nShade = 0, nSun = 0;
  for (const [i, t] of olives.entries()) {
    const sh = nShade < LIGHT.pathShade ? reach(t, 1) : null, su = nSun < LIGHT.pathSun ? reach(t, -1) : null;
    if (sh) { out.push({ x: sh.x, z: sh.z, rx: 0.9 * t.s, rz: 1.5 * t.s, yaw, a: 0.2, rgb: 0x4a4228, key: `leaf${i}` }); nShade++; }
    if (su) { out.push({ x: su.x, z: su.z, rx: 0.55 * t.s, rz: 0.95 * t.s, yaw, a: 0.22, rgb: 0xfff0c4, key: `sun${i}` }); nSun++; }
  }
  const T = P.TEMPLE; // the temple's east foot and the two benches' east side: the shadow side of a thing that stands on the ground
  out.push({ x: T.x + T.w / 2 + 1.4, z: T.z, rx: 0.8, rz: T.d * 0.6, yaw: 0, a: 0.24, rgb: 0x3d3524, key: 'temple' });
  for (const [i, [bx, bz]] of P.BENCHES.entries()) out.push({ x: bx + 0.9, z: bz + 0.1, rx: 0.5, rz: 1.1, yaw, a: 0.26, rgb: 0x3d3524, key: `bench${i}` });
  return out.filter((d) => d.x > B.minX && d.x < B.maxX && d.z > B.minZ && d.z < B.maxZ);
}

/** The decals as one geometry: twelve-sided fans (centre alpha `a`, rim 0), each point on the ground's height plus a small lift. `level`: 'high' all, 'low' every second, 'lite' none. */
export function buildLight(/** @type {string} */ level) {
  const all = lightDecals();
  const list = level === 'lite' ? [] : level === 'low' ? all.filter((_, i) => i % 2 === 1) : all;
  const p = [], c = [];
  const c0 = new THREE.Color();
  for (const d of list) {
    c0.setHex(d.rgb);
    const cs = Math.cos(d.yaw), sn = Math.sin(d.yaw);
    const at = (/** @type {number} */ u, /** @type {number} */ v) => { const x = d.x + u * cs + v * sn, z = d.z - u * sn + v * cs; return [x, H.surfaceY(x, z) + LIGHT.lift, z]; };
    const mid = at(0, 0);
    for (let i = 0; i < LIGHT.sides; i++) {
      const a0 = (i / LIGHT.sides) * Math.PI * 2, a1 = ((i + 1) / LIGHT.sides) * Math.PI * 2;
      p.push(...mid, ...at(Math.cos(a0) * d.rx, Math.sin(a0) * d.rz), ...at(Math.cos(a1) * d.rx, Math.sin(a1) * d.rz));
      c.push(c0.r, c0.g, c0.b, d.a, c0.r, c0.g, c0.b, 0, c0.r, c0.g, c0.b, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return { geo: g, triangles: p.length / 9, decals: list };
}

/** Bakes the light into the hill and lays the soft decals (one mesh). `level` is silverleafweather.js's weatherLevel. */
export function drawLight(/** @type {THREE.Scene} */ scene, /** @type {string} */ level) {
  for (const n of ['silverleaf:ground', 'silverleaf:tiers']) { const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(n)); if (m) bakeLight(m.geometry); }
  if (level === 'lite') return;
  const { geo, triangles } = buildLight(level);
  if (!triangles) return;
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'silverleaf:light';
  m.renderOrder = 1;
  Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(m);
}
