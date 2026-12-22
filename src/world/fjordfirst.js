// Fjord Harbour beauty pass: THE FIRST VIEW (arrival to the first bend). The shore's chain of stones stood in one grey row against the water, and the lawns beside the paths had only the ground pass's low tussocks.
// This adds ONE merged, still mesh of real plants of a Norwegian fjord head, set where the cat looks first:
//  1. reed beds (common reed, Phragmites) and club-rush at the water's edge, in front of the row of stones: tall blades 0.9 to 1.6 m that lean and bend, dark at the root, straw-gold toward the tip,
//     each clump topped by a few feathery tan seed plumes (the plume is a small spindle of florets, not a flat shape);
//  2. meadow flowers along the lane and the arrival lawns, as a fjord meadow has them in the blue hour's season: ox-eye daisy (white heads round a yellow eye, made of many small florets), red campion (pink)
//     and meadow buttercup (yellow), in patches of five to eight on stems 35 to 55 cm, with a few leaves at the root.
// Seeded only (hash01 and mulberry32), clear of paths, water, colliders, drawn yards and the story's spots (fjordground.js standOk). Nothing moves: reduced motion shows the same still frame.
// LOW draws half of it, LITE none. It rides in the ground pass's one mesh (fjordground.js), so the world has no new draw call. Nothing at start-up: fjordstageb.js (lazy) calls drawFirstView.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './fjordharbourplan.js';
import * as LP from './fjordlifeplan.js';
import { standOk, groundScale } from './fjordground.js';

/** @typedef {import('./fjordground.js').Tier} Tier */
/** @typedef {{ x: number, z: number, s: number, yaw: number, k: number }} Spot */

export const FIRST_CAPS = Object.freeze({ reeds: 7, patches: 4, triangles: 1500 });
const ZONE = Object.freeze({ minZ: 26, maxZ: 56, maxX: 15 }); // from the arrival to the first bend
const FLOWERS = /** @type {readonly { head: number, eye: number }[]} */ ([{ head: 0xf4f1e6, eye: 0xe8b830 }, { head: 0xd2557e, eye: 0xa8305a }, { head: 0xf0c628, eye: 0xd09a10 }]);
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** @type {{ reeds: Spot[], patches: Spot[] } | null} */ let memo = null;
/** Where each reed bed and flower patch stands (cached; the same every call). Lists are in the order a tier keeps them. */
export function firstPlan() { return (memo ??= makePlan()); }

const SOLID = /** @type {{ x: number, z: number, r: number }[]} */ (P.fjordHarbourColliders());
/** A reed bed may stand here: in the bounds, off the paths, the jetty's yard, every collider and the life's spots (the shore's own rule, standOk, keeps a metre off the water: a reed bed stands at it). */
function shoreOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  if (Math.abs(x) + r > 22 || z + r > P.FJORDHARBOUR_BOUNDS.maxZ - 1.5 || P.inWater(x, z) || P.pathGap(x, z) < r + 0.5 || Math.abs(x) < 4.6 && z > 40) return false;
  return !SOLID.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r) && !LP.LIFE_POINTS.some((p) => Math.hypot(x - p.x, z - p.z) < r + 1.4);
}

function makePlan() {
  const rnd = mulberry32(0x5f1a77);
  /** @type {Spot[]} */ const reeds = [];
  for (let i = 0; i < 3000 && reeds.length < FIRST_CAPS.reeds; i++) {
    const z = 44.9 + rnd() * 1.8, side = reeds.length % 2 ? 1 : -1, x = side * (3.7 + rnd() * 9); // the head of the water, either side of the jetty
    if (!shoreOk(x, z, 0.7) || reeds.some((p) => Math.hypot(x - p.x, z - p.z) < 2.6)) continue;
    reeds.push({ x: r2(x), z: r2(z), s: r2(0.85 + rnd() * 0.5), yaw: r2(rnd() * 6.28), k: 0 });
  }
  /** @type {Spot[]} */ const patches = [];
  for (let i = 0; i < 4000 && patches.length < FIRST_CAPS.patches; i++) {
    const lawn = patches.length < 2, side = patches.length ? 1 : -1; // the first two lie on the arrival lawn, one either side of the jetty: the first thing a child sees at its feet
    const x = lawn ? side * (5.2 + rnd() * 4.5) : (rnd() * 2 - 1) * ZONE.maxX, z = lawn ? 46.6 + rnd() * 3 : ZONE.minZ + rnd() * (ZONE.maxZ - ZONE.minZ);
    const gap = P.pathGap(x, z);
    if (P.FJORDHARBOUR_GROUND.y(x, z) > 0.05 || patches.some((p) => Math.hypot(x - p.x, z - p.z) < 4) || !(lawn ? shoreOk(x, z, 0.9) : gap <= 5 && gap >= 1.3 && standOk(x, z, 0.9))) continue;
    patches.push({ x: r2(x), z: r2(z), s: r2(0.85 + rnd() * 0.4), yaw: r2(rnd() * 6.28), k: patches.length % FLOWERS.length });
  }
  return { reeds, patches };
}

// ---- the drawing ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ pos: number[], nor: number[], col: number[] }} Sink */
const _c = new THREE.Color();
const rgb = (/** @type {number} */ hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const NOR = [0, 1, 0];

function tri(/** @type {Sink} */ s, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[][]} */ cols, /** @type {number[]} */ n = NOR) {
  s.pos.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) s.nor.push(n[0], n[1], n[2]);
  for (const k of cols) s.col.push(k[0], k[1], k[2]);
}

/** One blade: two segments, a root width `w` tapering to a point, leaning along (dx, dz) and bending further over toward the tip. 3 sheets, 6 triangles with their backs. Returns the tip. */
/** A sheet seen from both sides: the triangle and its back (the other winding, the normal turned), so the one lit mesh needs no double-sided material. */
function tri2(/** @type {Sink} */ s, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[][]} */ cols, /** @type {number[]} */ n = NOR) {
  tri(s, a, b, c, cols, n);
  tri(s, a, c, b, [cols[0], cols[2], cols[1]], [-n[0], -n[1], -n[2]]);
}

function blade(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ w, /** @type {number} */ dx, /** @type {number} */ dz, /** @type {number[]} */ root, /** @type {number[]} */ tip, /** @type {number} */ bend) {
  const len = Math.hypot(dx, dz) || 1, ox = -dz / len * w, oz = dx / len * w;
  const mid = [x + dx * 0.4, h * 0.55, z + dz * 0.4], top = [x + dx + dx * bend, h * (1 - 0.18 * bend), z + dz + dz * bend];
  const col = mix(root, tip, 0.5), n = [dx * 0.25, 0.9, dz * 0.25];
  tri2(s, [x - ox, 0, z - oz], [x + ox, 0, z + oz], [mid[0] - ox * 0.7, mid[1], mid[2] - oz * 0.7], [root, root, col], n);
  tri2(s, [x + ox, 0, z + oz], [mid[0] + ox * 0.7, mid[1], mid[2] + oz * 0.7], [mid[0] - ox * 0.7, mid[1], mid[2] - oz * 0.7], [root, col, col], n);
  tri2(s, [mid[0] - ox * 0.7, mid[1], mid[2] - oz * 0.7], [mid[0] + ox * 0.7, mid[1], mid[2] + oz * 0.7], top, [col, col, tip], n);
  return top;
}

/** A reed plume: a spindle of florets (a six-sided pointed spindle, 12 triangles) hung from the stalk's tip, straw to violet-tan. */
function plume(/** @type {Sink} */ s, /** @type {number[]} */ at0, /** @type {number} */ len, /** @type {number} */ yaw, /** @type {number} */ lean) {
  const a = rgb(0xa8885a), b = rgb(0x6a4a50), n = 5, r = len * 0.2;
  const at = [at0[0], at0[1] - 0.14, at0[2]]; const tip = [at[0] + Math.cos(yaw) * lean, at[1] + len * 0.95, at[2] + Math.sin(yaw) * lean], base = [at[0], at[1], at[2]];
  const ring = (/** @type {number} */ i) => { const t = (i / n) * Math.PI * 2; return [at[0] + Math.cos(t) * r + Math.cos(yaw) * lean * 0.45, at[1] + len * 0.38, at[2] + Math.sin(t) * r + Math.sin(yaw) * lean * 0.45]; };
  for (let i = 0; i < n; i++) {
    const p = ring(i), q = ring((i + 1) % n), nr = [Math.cos(((i + 0.5) / n) * Math.PI * 2), 0.3, Math.sin(((i + 0.5) / n) * Math.PI * 2)];
    tri(s, base, q, p, [a, b, b], nr);
    tri(s, p, q, tip, [b, b, a], nr);
  }
}

/** A reed bed: eight stalks 0.9 to 1.6 m (the tallest bear a plume), five shorter club-rush blades in front, all leaning a little the same way as the wind comes up the fjord. */
function drawReeds(/** @type {Sink} */ s, /** @type {Spot} */ c) {
  const wind = 0.4;
  for (let k = 0; k < 10; k++) {
    const tall = k < 6, a = c.yaw + k * 2.4 + hash01(c.x, c.z + k, 61) * 1.5, d = (tall ? 0.15 + 0.5 : 0.65 + 0.3) * c.s * (0.6 + 0.8 * hash01(c.z, c.x + k, 62));
    const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
    const h = (tall ? 0.9 + 0.4 * hash01(x, z, 63) : 0.55 + 0.3 * hash01(x, z, 63)) * c.s;
    const lean = (0.12 + 0.3 * hash01(z, x, 64)) * h, la = wind + (hash01(x, z, 65) - 0.5) * 1.8;
    const root = rgb(tall ? 0x4f6f3a : 0x4a6a34), tip = rgb(tall ? 0xc4b070 : 0x8fa04a);
    const top = blade(s, x, z, h, tall ? 0.07 : 0.045, Math.cos(la) * lean, Math.sin(la) * lean, root, tip, tall ? 1.1 : 0.7);
    if (tall && k < 3) plume(s, top, 0.36 * c.s, la, 0.1);
  }
}

/** One flower: a stem, two root leaves and a head of florets: a yellow or dark eye of six small facets ringed by twelve narrow petal-florets drawn as a flat-faced crown of six wedges, white (daisy), pink (campion) or yellow (buttercup). */
function drawFlower(/** @type {Sink} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ k, /** @type {number} */ yaw) {
  const F = FLOWERS[k], head = rgb(F.head), eye = rgb(F.eye), g0 = rgb(0x3f6a34), g1 = rgb(0x6f9a4a);
  const la = yaw + 1.1, lx = Math.cos(la) * 0.05 * h, lz = Math.sin(la) * 0.05 * h;
  const top = blade(s, x, z, h, 0.012, lx, lz, g0, g1, 0.2);
  for (let j = 0; j < (k + Math.round(x * 7)) % 2; j++) blade(s, x, z, 0.16 + j * 0.05, 0.03, Math.cos(yaw + j * 3) * 0.11, Math.sin(yaw + j * 3) * 0.11, g0, g1, 0.8);
  // the head: a shallow dome of petals (the crown: eight wedges that droop a little) round a raised eye (a six-sided dome); tilted toward the light
  const R = k === 1 ? 0.05 : 0.06, tilt = 0.28, tx = Math.cos(yaw) * tilt * R, tz = Math.sin(yaw) * tilt * R;
  const cx = top[0], cy = top[1] + 0.01, cz = top[2], n = 5;
  const rim = (/** @type {number} */ i, /** @type {number} */ f, /** @type {number} */ y) => { const t = (i / n) * Math.PI * 2; return [cx + Math.cos(t) * R * f + tx * Math.cos(t), cy + y + Math.sin(t) * tilt * R * 0.4, cz + Math.sin(t) * R * f + tz * Math.sin(t)]; };
  const mid = [cx, cy + R * 0.34, cz];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, shade = 0.86 + 0.14 * (i % 2);
    const pc = [head[0] * shade, head[1] * shade, head[2] * shade];
    tri(s, rim(i, 0.38, R * 0.18), rim(j, 0.38, R * 0.18), rim(i, 1, -R * 0.06), [eye, eye, pc], [0, 1, 0]);
    tri(s, rim(j, 0.38, R * 0.18), rim(j, 1, -R * 0.06), rim(i, 1, -R * 0.06), [eye, pc, pc], [0, 1, 0]);
    tri(s, mid, rim(j, 0.38, R * 0.18), rim(i, 0.38, R * 0.18), [eye, eye, eye], [0, 1, 0]);
  }
}

/** A flower patch: five to eight stems, tall in the middle, short at the edge. */
function drawPatch(/** @type {Sink} */ s, /** @type {Spot} */ p) {
  const n = 6 + Math.floor(hash01(p.x, p.z, 71) * 3);
  for (let k = 0; k < n; k++) {
    const a = p.yaw + k * 2.39996, d = Math.sqrt((k + 0.5) / n) * 0.62 * p.s;
    const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, h = (0.55 - 0.2 * (d / (0.62 * p.s))) * p.s * (0.85 + 0.3 * hash01(x, z, 72));
    drawFlower(s, x, z, h, p.k, a);
  }
}

/** The first view's reeds and flowers as one geometry (the same layout as the kit's other pieces: position, normal, uv, colour; not indexed) for the tufts bucket of the village kit, where the meadow's tufts already are,
 * so the world has no new draw call. `k` is the tier's share: 1 full, 0.5 on LOW, 0 on LITE (then null). */
export function firstGeometry(/** @type {Tier} */ tier = null) {
  const k = groundScale(tier);
  if (k <= 0) return null;
  /** @type {Sink} */ const s = { pos: [], nor: [], col: [] };
  fillFirstView(s, k);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((s.pos.length / 3) * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  return g;
}

function fillFirstView(/** @type {Sink} */ s, /** @type {number} */ k) {
  const plan = firstPlan(), take = (/** @type {Spot[]} */ list) => list.slice(0, Math.ceil(list.length * k));
  for (const c of take(plan.reeds)) drawReeds(s, c);
  for (const p of take(plan.patches)) drawPatch(s, p);
}

/** The triangles the first view adds at a tier share (the tests' and the budget's count). */
export function firstTriangles(/** @type {number} */ k) {
  /** @type {Sink} */ const s = { pos: [], nor: [], col: [] };
  fillFirstView(s, k);
  return s.pos.length / 9;
}
