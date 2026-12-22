// =============================================================================
// THE GREAT WALL (beauty pass: the ground). What a dry northern mountain ridge really wears underfoot, drawn as real shapes: a worn loess path with dry-laid flagstone steppers and fieldstones along its edges,
// tussocks of dry bunchgrass (the straw-gold Bothriochloa and Cleistogenes of those dry hills), low grey-green wormwood (Artemisia) cushions, rubble fallen from the wall's foot, and on the deck grit drifted
// against the parapets with a few grass tufts rooted in it. Plus the colour of the hillside itself (shoulderTint: lush hollows, bare ochre loess, a pale trodden path, scree under the wall, pine needles under the pines).
// The plan is pure (hash01 only: no clock, no random draw); the drawing is ONE merged, flat-shaded, vertex-coloured mesh that is built once and never moves, so reduced motion is the same picture.
// Nothing here is a light or a collider: every stone stays under 0.3 m and every tuft is a handful of thin blades (so the cat walks through them like grass), clear of every collider, stair, tower, the court and the hares' spots.
// Built by the life stage (greatwalllive.js) because only it knows the tier: all, about half on the low rung, none on the bare one. Design: docs/superpowers/specs/2026-12-09-great-wall-design.md.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';
import { HARE_SPOTS, STAND } from './greatwalllifeplan.js';

/** What the pass may cost (the test pins them): triangles in all, and the draws it adds. */
export const GROUND_CAPS = Object.freeze({ triangles: 2500, draws: 1, items: 140 });
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Smooth value noise, 0..1, features about `s` metres wide. */
const vn = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ salt) => {
  const u = x / s, v = z / s, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, a = fu * fu * (3 - 2 * fu), b = fv * fv * (3 - 2 * fv);
  const h = (/** @type {number} */ p, /** @type {number} */ q) => hash01(p, q, salt);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
};

/** The worn path's middle line along the shoulder (it wanders a little, the way a footpath does). */
export const pathZ = (/** @type {number} */ x) => 16.5 + 0.9 * Math.sin(x * 0.09 + 1);
/** Half the path's worn width. */
export const PATH_HALF = 2.6;

const C = Object.freeze({ lush: 0x4f8a45, ochre: 0xb8a070, trod: 0x8f8156, pale: 0xcdbb8c, scree: 0x9b9078, needles: 0x7c5a3a, wet: 0x4a7a46 });
const _t = new THREE.Color();
/** The shoulder's colour at (x, z), into `c` (`tmp` is scratch): the hillside a cat can see from the path, not one flat green. */
export function shoulderTint(/** @type {THREE.Color} */ c, /** @type {number} */ x, /** @type {number} */ z, /** @type {THREE.Color} */ tmp = _t) {
  const n1 = vn(x, z, 11, 11), n2 = vn(x, z, 4.5, 12), n3 = vn(x, z, 2, 13);
  c.set(P.LOOK.grass).lerp(tmp.set(P.LOOK.grassDry), clamp01(0.1 + 1.0 * n1 + 0.3 * (n2 - 0.5)));
  c.lerp(tmp.set(C.lush), smooth(0.6, 0.2, n2) * 0.65); // damp hollows
  c.lerp(tmp.set(C.ochre), smooth(0.52, 0.78, vn(x, z, 7, 15)) * 0.85); // bare loess showing through
  c.offsetHSL(0, 0, (n3 - 0.5) * 0.13);
  const d = Math.abs(z - pathZ(x)), t = clamp01(1 - d / (PATH_HALF + 0.4));
  c.lerp(tmp.set(C.trod), t * 0.55).lerp(tmp.set(C.pale), smooth(0.45, 0.85, t) * (0.65 + 0.2 * n3)); // trodden margin, pale packed middle
  c.lerp(tmp.set(C.scree), clamp01(1 - (z - 0.5) / 3.2) * 0.7); // scree and grit at the wall's foot
  for (const p of [...P.PINES, ...P.FACE_PINES]) { const e = Math.hypot(x - p.x, z - p.z); if (e < 3) c.lerp(tmp.set(C.needles), (1 - e / 3) * 0.7); } // needles under each pine
  const w = Math.hypot(x - P.COURT.pond.x, z - P.COURT.pond.z);
  if (w < 6) c.lerp(tmp.set(C.wet), (1 - w / 6) * 0.4); // the damp round the pond
  return c;
}

// ---- the plan (pure) -----------------------------------------------------------------------------------------------------------------------------
const COLS = P.greatwallColliders();
const SOLID_SPOTS = HARE_SPOTS.flat();
/** Free ground for a thing of radius r on the south shoulder: inside the place, off every collider, stair, tower, the court, the Gate's foot and the hares' spots. */
function freeShoulder(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, flat = false) {
  if (x < -52.2 || x > 52.2 || z < 0.7 || z > 23.2) return false;
  if (COLS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.25)) return false;
  if (P.TOWER_XS.some((cx) => Math.abs(x - cx) < 3.9 + r && z < 16.7 + r)) return false; // a tower's block and the stair's rails
  if (x > P.COURT.minX - 0.6 - r && x < P.COURT.maxX + 0.6 + r && z > P.COURT.minZ - 0.6 - r && z < P.COURT.maxZ + 0.7 + r) return false;
  if (Math.abs(x - P.GATE.x) < 7.2 + r && z < 12.4 + r) return false;
  if (!flat && SOLID_SPOTS.some((s) => Math.hypot(x - s.x, z - s.z) < 1.3 + r)) return false;
  return true;
}
const along = (/** @type {number} */ i, /** @type {number} */ n, /** @type {number} */ salt) => -51 + ((i + hash01(i, salt, 91)) / n) * 102;

/** @typedef {{ x: number, z: number, r: number, ry: number, yaw: number, tone: number, moss: boolean, seed: number }} StoneP */
/** @typedef {{ x: number, z: number, s: number, kind: 0 | 1 | 2, seed: number }} TuftP */
/** @typedef {{ stones: StoneP[], flags: StoneP[], tufts: TuftP[], cushions: StoneP[], drifts: StoneP[], pebbles: StoneP[], deckTufts: TuftP[], tiles: { x: number, z: number, w: number, d: number, tone: number, edge: number }[] }} Plan */
const STONE_TONES = Object.freeze([0x8a8678, 0xb4ab94, 0x947f70, 0x9c9784, 0x777469]); // gneiss, limestone, warm granite, grey limestone, dark gneiss

/** Every item's own numbers, from hash01 alone. Spread along the whole shoulder so a thinner tier keeps something over every stretch. @returns {Plan} */
function makePlan() {
  /** @type {Plan} */ const plan = { stones: [], flags: [], tufts: [], cushions: [], drifts: [], pebbles: [], deckTufts: [], tiles: [] };
  const stone = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ i, /** @type {number} */ salt) => {
    const ry = Math.min(0.65 + hash01(i, salt, 3) * 0.3, 0.27 / (r * 1.2));
    return /** @type {StoneP} */ ({ x: r2(x), z: r2(z), r: r2(r), ry: r2(ry), yaw: r2(hash01(i, salt, 4) * 6.28), tone: STONE_TONES[Math.floor(hash01(i, salt, 5) * STONE_TONES.length)], moss: hash01(i, salt, 6) < 0.4, seed: i * 7 + salt });
  };
  // flagstone steppers laid along the path in runs, a stone's gap between some
  for (let i = 0; i < 40; i++) {
    const x = -50 + i * 2.55 + (hash01(i, 1, 21) - 0.5) * 0.5;
    if (hash01(i, 2, 22) < 0.3) continue;
    const z = pathZ(x) + (i % 2 ? 0.4 : -0.4) + (hash01(i, 3, 23) - 0.5) * 0.4, r = 0.36 + hash01(i, 4, 24) * 0.18;
    if (freeShoulder(x, z, r, true)) plan.flags.push({ ...stone(x, z, r, i, 30), ry: 0.1, tone: hash01(i, 5, 25) < 0.5 ? 0x8f897a : 0xa49b84 });
  }
  // fieldstones along both edges of the path, in loose groups
  for (let i = 0; i < 48; i++) {
    const x = along(i, 48, 2), side = hash01(i, 1, 31) < 0.5 ? -1 : 1, z = pathZ(x) + side * (PATH_HALF - 0.1 + hash01(i, 2, 32) * 1.8), r = 0.2 + hash01(i, 3, 33) * 0.2;
    if (freeShoulder(x, z, r)) plan.stones.push(stone(x, z, r, i, 40));
  }
  // rubble fallen from the wall, along its foot
  for (let i = 0; i < 14; i++) {
    const x = along(i, 14, 3), z = 1.3 + hash01(i, 1, 41) * 2.2, r = 0.12 + hash01(i, 2, 42) * 0.14;
    if (freeShoulder(x, z, r)) plan.stones.push(stone(x, z, r, i, 50));
  }
  // dry bunchgrass tussocks: thick along the path's fringes, thinner out in the meadow and under the pines
  for (let i = 0; i < 110; i++) {
    const x = along(i, 110, 4), zone = i % 4, z = zone < 2 ? pathZ(x) + (hash01(i, 1, 61) < 0.5 ? -1 : 1) * (PATH_HALF - 0.7 + hash01(i, 2, 62) * 2.6) : zone === 2 ? 3.5 + hash01(i, 3, 63) * 9 : 19 + hash01(i, 4, 64) * 4;
    const s = 0.8 + hash01(i, 5, 65) * 0.5;
    if (freeShoulder(x, z, 0.3 * s)) plan.tufts.push({ x: r2(x), z: r2(z), s: r2(s), kind: /** @type {0 | 1 | 2} */ (hash01(i, 6, 66) < 0.55 ? 0 : hash01(i, 7, 67) < 0.5 ? 1 : 2), seed: i });
  }
  // loose gravel on the path itself: small pebbles, flush enough to walk over
  for (let i = 0; i < 26; i++) {
    const x = along(i, 26, 7), z = pathZ(x) + (hash01(i, 1, 76) - 0.5) * 2 * (PATH_HALF - 0.4), r = 0.04 + hash01(i, 2, 77) * 0.05;
    if (freeShoulder(x, z, r, true)) plan.pebbles.push({ x: r2(x), z: r2(z), r: r2(r), ry: 0.7, yaw: r2(hash01(i, 3, 78) * 6.28), tone: STONE_TONES[i % 5], moss: false, seed: i * 5 + 1 });
  }
  // wormwood cushions
  for (let i = 0; i < 12; i++) {
    const x = along(i, 12, 5), z = 4 + hash01(i, 1, 71) * 17, r = 0.3 + hash01(i, 2, 72) * 0.16;
    if (Math.abs(z - pathZ(x)) > PATH_HALF + 0.3 && freeShoulder(x, z, r)) plan.cushions.push({ ...stone(x, z, r, i, 80), ry: 0.55, tone: 0x8aa08e });
  }
  // the deck: grit drifted against both parapets, with a few pebbles and grass tufts rooted in it
  const gaps = [P.GATE.x, ...P.TOWER_XS];
  for (let i = 0; i < 18; i++) {
    const x = along(i, 18, 6) * 0.98, side = i % 2 ? 1 : -1, z = P.DECK.z + side * 1.72;
    if (gaps.some((g) => Math.abs(x - g) < 2.9) && side > 0) continue;
    if (side < 0 && Math.abs(x - STAND.x) < 1.6) continue;
    if (Math.abs(x) > 49.5 || hash01(i, 1, 81) < 0.15) continue;
    plan.drifts.push({ x: r2(x), z: r2(z), r: r2(1.0 + hash01(i, 2, 82) * 0.8), ry: 0.05, yaw: r2((hash01(i, 3, 83) - 0.5) * 0.12), tone: 0xb09a72, moss: false, seed: i });
    for (let k = 0; k < 1; k++) plan.pebbles.push({ x: r2(x + (hash01(i, k, 84) - 0.5) * 1.6), z: r2(z - side * (0.1 + hash01(i, k, 85) * 0.35)), r: r2(0.045 + hash01(i, k, 86) * 0.05), ry: 0.7, yaw: 0, tone: STONE_TONES[(i + k) % 5], moss: false, seed: i * 3 + k });
    if (hash01(i, 5, 87) < 0.55) plan.deckTufts.push({ x: r2(x + (hash01(i, 6, 88) - 0.5) * 1.4), z: r2(z + side * 0.12), s: 0.7, kind: i % 3 === 0 ? 1 : 0, seed: i });
  }
  // the garden court laid as flagstones: ten by eight, each its own tone, the outer ones greened by the grass beside them (the pond's ring is left clear)
  const cw = (P.COURT.maxX - P.COURT.minX) / 10, cd = (P.COURT.maxZ - P.COURT.minZ) / 8, pond = P.COURT.pond;
  for (let a = 0; a < 10; a++) for (let b = 0; b < 8; b++) {
    const x = P.COURT.minX + (a + 0.5) * cw, z = P.COURT.minZ + (b + 0.5) * cd;
    if (Math.hypot(x - pond.x, z - pond.z) < pond.r + 1.5) continue;
    const edge = Math.min(a, 9 - a, b, 7 - b);
    plan.tiles.push({ x: r2(x), z: r2(z), w: r2(cw - 0.1), d: r2(cd - 0.1), tone: [0xd6cbae, 0xc9bd9e, 0xcfc4a6, 0xbfb394][Math.floor(hash01(a, b, 121) * 4)], edge: edge === 0 ? 0.35 + 0.2 * hash01(a, b, 122) : 0 });
  }
  return plan;
}
/** The whole plan (the same every time). */
export const GROUND_PLAN = Object.freeze(makePlan());

/** The tier's share of the plan: all of it, every other item on the low rung, none on the bare one. @param {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} tier @returns {Plan} */
export function planFor(tier) {
  const keys = /** @type {(keyof Plan)[]} */ (Object.keys(GROUND_PLAN));
  const none = !!tier && (tier.bare === true || (tier.rung ?? 0) >= 7);
  const half = !!tier && (tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3);
  return /** @type {Plan} */ (Object.fromEntries(keys.map((k) => [k, none || (half && k === 'tiles') ? [] : half ? GROUND_PLAN[k].filter((_, i) => i % 2 === 0) : GROUND_PLAN[k]])));
}

// ---- the drawing -----------------------------------------------------------------------------------------------------------------------------------
const col = new THREE.Color();
const rgb = (/** @type {number} */ hex, /** @type {number} */ k = 1) => { col.set(hex); return [col.r * k, col.g * k, col.b * k]; };
const ICO = new THREE.IcosahedronGeometry(1, 0).attributes.position.array;

/** Triangles gathered flat, each corner its own colour. */
function createSink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const cs = [];
  return {
    tri(/** @type {number[][]} */ p, /** @type {number[][]} */ c) { for (let k = 0; k < 3; k++) { pos.push(...p[k]); cs.push(...c[k]); } },
    get triangles() { return pos.length / 9; },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cs), 3));
      g.computeVertexNormals(); // not indexed, so every face is flat
      return g;
    },
  };
}
/** @typedef {ReturnType<typeof createSink>} Sink */

/** A rough stone: the 20-face solid, each corner pushed in or out by its own hash, flattened, turned, set on the ground with its lower half buried (faces that look down are never drawn). Top faces are lit, moss on the shaded ones. */
function drawStone(/** @type {Sink} */ s, /** @type {StoneP} */ st, /** @type {number} */ y0, aspect = 0) {
  const flat = aspect > 0, cy =Math.cos(st.yaw), sy = Math.sin(st.yaw), rx = st.r, rz = st.r * (flat ? aspect : 0.85 + hash01(st.seed, 1, 9) * 0.35), ry = flat ? st.ry : st.r * st.ry;
  const pt = (/** @type {number} */ k) => {
    const x = ICO[k * 3], y = ICO[k * 3 + 1], z = ICO[k * 3 + 2], j = 0.82 + hash01(x * 5 + st.seed, z * 7 + y, 17) * 0.4;
    const lx = x * rx * j, lz = z * rz * j;
    return [st.x + lx * cy + lz * sy, y0 + (flat ? (y > 0.3 ? 1 : 0.2) * ry * 1.4 - ry * 0.35 : y * ry * j - st.r * 0.12), st.z - lx * sy + lz * cy];
  };
  for (let f = 0; f < ICO.length / 9; f++) {
    const p = [pt(f * 3), pt(f * 3 + 1), pt(f * 3 + 2)];
    const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
    const ny = (u[2] * v[0] - u[0] * v[2]) / (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) || 1);
    if (ny < -0.15) continue; // faces that look down are buried
    const top = clamp01(ny), shade = 0.8 + 0.24 * top + (hash01(st.seed, f, 19) - 0.5) * 0.1;
    const c = st.moss && ny > 0.35 && !flat ? rgb(st.tone, shade).map((v, k) => v * 0.45 + [0.30, 0.34, 0.20][k] * 0.55 * shade) : rgb(st.tone, shade);
    s.tri(p, p.map((q) => { const k = 0.7 + 0.3 * clamp01((q[1] - y0 + 0.06) / (ry * 1.3 + 0.04)); return c.map((v) => v * k); })); // darker at the foot, where it meets the soil
  }
}

/** A low lens of drifted grit: two overlapping humps of eight triangles, a lighter crest, laid along the parapet. */
function drawDrift(/** @type {Sink} */ s, /** @type {StoneP} */ st, /** @type {number} */ y0) {
  const edge = rgb(st.tone, 0.85), crest = rgb(st.tone, 1.2);
  for (const [k, dx, len] of [[0, -0.28, 0.62], [1, 0.3, 0.45]]) {
    const cx = st.x + dx * st.r, ring = [];
    for (let a = 0; a < 8; a++) ring.push([cx + Math.cos(a * 0.785) * st.r * len * (0.85 + hash01(st.seed, a + k * 8, 111) * 0.3), y0, st.z + Math.sin(a * 0.785) * 0.26 * (0.85 + hash01(st.seed, a + k * 8, 112) * 0.3)]);
    const top = [cx, y0 + 0.05 - k * 0.015, st.z];
    for (let a = 0; a < 8; a++) s.tri([ring[a], ring[(a + 1) % 8], top], [edge, edge, crest]);
  }
}

/** A tussock of bunchgrass: twelve leaning blades from a ring, each one thin triangle, dark green at the root to straw at the tip. */
function drawTuft(/** @type {Sink} */ s, /** @type {TuftP} */ t, /** @type {number} */ y0) {
  const tones = [[0x5f7438, 0xdcc880], [0x4d7440, 0xaec26c], [0x6d6a38, 0xd2b468]][t.kind];
  const n = 12, base = rgb(tones[0], 0.85), tip = rgb(tones[1]);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + hash01(t.seed, i, 101) * 0.5, rr = 0.02 + hash01(t.seed, i, 102) * 0.09 * t.s, h = (0.3 + hash01(t.seed, i, 103) * 0.22) * t.s, lean = h * (0.25 + hash01(t.seed, i, 104) * 0.5);
    const ca = Math.cos(a), sa = Math.sin(a), w = 0.03 * t.s, bx = t.x + ca * rr, bz = t.z + sa * rr;
    const tn = a + 1.57;
    s.tri([[bx - Math.cos(tn) * w, y0 - 0.02, bz - Math.sin(tn) * w], [bx + Math.cos(tn) * w, y0 - 0.02, bz + Math.sin(tn) * w], [bx + ca * lean, y0 + h, bz + sa * lean]], [base, base, tip]);
  }
}

/** The drawing of a plan: one mesh. @param {Plan} plan @param {(x: number, z: number) => number} ground */
export function drawGround(plan, ground) {
  const s = createSink();
  for (const st of plan.flags) drawStone(s, st, ground(st.x, st.z) + 0.03, 1.25);
  for (const st of [...plan.stones, ...plan.pebbles]) drawStone(s, st, st.z < -1 ? P.deckY(st.x) : ground(st.x, st.z)); // (the deck's pebbles lie at z -4)
  for (const st of plan.cushions) drawStone(s, st, ground(st.x, st.z));
  for (const st of plan.drifts) drawDrift(s, st, P.deckY(st.x) - 0.01);
  for (const t of plan.tiles) { // each flagstone a flat quad just over the court's paving (which shows as the joints), the colour a little different each
    const c = rgb(t.tone, 0.97 + 0.06 * hash01(t.x, t.z, 123)), g = rgb(0x93a066, 0.9), k = t.edge, mix = c.map((v, i) => v * (1 - k) + g[i] * k);
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const x = t.x + (u * t.w) / 2, z = t.z + (v * t.d) / 2; return [x, P.shoulderY(x) + 0.085 + 0.006 * hash01(x, z, 124), z]; });
    s.tri([q[0], q[2], q[1]], [mix, mix, mix]);
    s.tri([q[0], q[3], q[2]], [mix, mix, mix]);
  }
  for (const t of plan.tufts) drawTuft(s, t, ground(t.x, t.z));
  for (const t of plan.deckTufts) drawTuft(s, t, P.deckY(t.x));
  return s;
}

/** Builds the ground's detail into the scene for this tier: `{ mesh, triangles, dispose }`, or null when the tier draws none. @param {import('three').Scene} scene @param {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} tier */
export function createGroundDetail(scene, tier) {
  const plan = planFor(tier);
  if (!Object.values(plan).some((a) => a.length)) return null;
  const sink = drawGround(plan, P.terrainY);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, flatShading: true });
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(sink.geometry(), mat);
  mesh.name = 'greatwall:groundtex';
  mesh.castShadow = false; // small pieces; a shadow of their own would only speckle the flat tops, and it saves a shadow-pass draw
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  scene.add(mesh);
  return { mesh, triangles: sink.triangles, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); mat.dispose(); } };
}
