// MANGROVE BOARDWALK: THE MANGROVES (stage b). The trees the world is named for: arching prop roots standing in the water, a trunk held up on them and leaning, and a glossy crown of layered leaf pads,
// the biggest close beside the walk (some lean in, so their crowns meet over the planks), smaller ones behind, and the plan's thickets drawn as mangroves too. Every fifth place is left open for the sunset.
// Two meshes (wood, leaves), built with the nature kit's mesher (natureplantgeo.js), both clearing round the cat like the kit's own trees (natureplantclear.js). Each prop root off the walk is solid (rootColliders).
import * as THREE from 'three';
import { createMesher, stream, rgb } from './natureplantgeo.js';
import { softLeaf } from './natureplantwoody.js';
import { viewClearMaterial } from './natureplantclear.js';
import { litMaterial } from '../render/materials.js';
import * as P from './mangroveboardwalkplan.js';
import * as G from './mangroveboardwalkground.js';

const TAU = Math.PI * 2;
const WATER_Y = P.WATER.low;
export const ROOT_TOP_MAX = 2.2; // m: the highest a prop root's arch rises (the thickets' rule: she sees over the roots)
export const TREE_CLEAR = 2.2; // m: a trunk stands at least this far past a path's edge
const BARK = [rgb(0x6e5e4a), rgb(0x8a7a62)], ROOT = [rgb(0x7a6a54), rgb(0x2e2a22)];
const LEAF_TOP = [rgb(0x557f32), rgb(0x4a7430), rgb(0x618a3a)], LEAF_UNDER = rgb(0x1a2a14), LEAF_CORE = rgb(0x2c4a1e), LEAF_LIT = [rgb(0xb8c858), rgb(0xa2bf4e)]; // the core in its own shade; the tips lit through

/** How far (x, z) is from a line of points (metres). @param {number} x @param {number} z @param {readonly (readonly number[])[]} pts */
export function lineGap(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L2));
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return best;
}

/** True where a mangrove may not stand (`r` its own reach): the paths, the mud-flat ribbon and its stairs, the Landing, the hut, the heron's post and the root chains in the gaps. */
export function treeBlocked(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  if (P.pathGap(x, z) < r) return true;
  if (lineGap(x, z, P.MUD_FLAT.ribbon) < G.RIBBON_W / 2 + 1 + r) return true;
  for (const [sx, sz] of P.MUD_FLAT.stairs) if (lineGap(x, z, [[sx, 0], [sx, sz + 2.2]]) < 1.2 + r) return true;
  if (Math.hypot(x - P.LANDING.x, z - P.LANDING.z) < G.LANDING_R + 1 + r) return true;
  if (Math.hypot(x - P.HUT_HOUSE.x, z - P.HUT_HOUSE.z) < G.HUT_R + 1 + r) return true;
  if (Math.hypot(x - P.HERON_BEND.post.x, z - P.HERON_BEND.post.z) < 2 + r) return true;
  for (const sp of P.SPANS) for (const [rx, rz] of [...sp.lowRoots, ...sp.highRoots]) if (Math.hypot(x - rx, z - rz) < P.ROOT_R + r) return true;
  return false;
}

/** @typedef {{ x: number, z: number, s: number, lx: number, lz: number, lean: number, near: boolean, seed: number, tight?: boolean, back?: boolean }} Stand */
/** Where the mangroves stand: along every path, both sides, the near ones big and leaning over the walk, the far ones smaller; every fifth place an opening, and the plan's thickets as mangroves. Seeded: the same each time. */
export function mangroveStands() {
  const rnd = stream(0x3a6e);
  /** @type {Stand[]} */ const out = [];
  let k = 0;
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let d = 1.5; d < L; d += 4.2 + rnd() * 2.2) for (const side of [-1, 1]) {
      const near = rnd() < 0.62, off = g.w / 2 + (near ? 2.7 + rnd() * 1.3 : 5.5 + rnd() * 4), j = rnd() - 0.5, s = near ? 1.05 + rnd() * 0.3 : 0.8 + rnd() * 0.35, lean = near ? 0.9 + rnd() * 0.9 : rnd() * 0.7, seed = Math.floor(rnd() * 1e6);
      if (++k % 5 === 0) continue; // an opening for the sunset
      const x = ax + ux * (d + j) - uz * side * off, z = az + uz * (d + j) + ux * side * off;
      if (x > 50 || treeBlocked(x, z, TREE_CLEAR) || out.some((t) => Math.hypot(t.x - x, t.z - z) < 3.8)) continue;
      out.push({ x, z, s, lx: uz * side, lz: -ux * side, lean, near, seed }); // (lx, lz): toward the path
    }
  }
  for (const t of P.thickets()) out.push({ x: t.x, z: t.z, s: t.s * 0.9, lx: 1, lz: 0, lean: 0.3, near: false, seed: Math.abs(Math.floor(t.x * 977 + t.z * 131)), tight: treeBlocked(t.x, t.z, 2.5) }); // tight: by the walk, so its roots stay inside the thicket's collider
  return out;
}

/** The wood behind: groups of smaller mangroves standing in the water past the walk's own trees, and saplings in the shallows by the walk, so the walk goes through a wood, not over a lake.
 * Seeded; drawn only (the water is not walked, so they need no colliders). Never in the open east (the sunset), on a path, the ribbon, the Landing or the hut, or crowding a walk tree. */
export function backStands() {
  const rnd = stream(0x6b0d), walk = mangroveStands(), /** @type {Stand[]} */ out = [];
  const grove = (/** @type {number} */ x, /** @type {number} */ z) => Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.13 - 0.4) + Math.sin(x * 0.045 - z * 0.06) * 0.6; // the groups: the wood is thick where this is high
  for (let gx = -78; gx <= 48; gx += 7) for (let gz = -54; gz <= 54; gz += 7) {
    const x = gx + (rnd() - 0.5) * 5, z = gz + (rnd() - 0.5) * 5, gap = P.pathGap(x, z), g = grove(x, z), s0 = rnd(), seed = Math.floor(rnd() * 1e6), a = rnd() * TAU;
    const sapling = gap > 2.6 && gap < 6 && s0 < 0.22, tree = gap > 8 && g > 0.35 + Math.min(1, (gap - 8) / 30) * 0.5;
    if (!sapling && !tree) continue;
    if (x > 44 && Math.abs(Math.atan2(z, x - 20)) < 0.5) continue; // the open east: the sunset over the water
    if (treeBlocked(x, z, sapling ? 1.2 : 2.2) || [...walk, ...out].some((t) => Math.hypot(t.x - x, t.z - z) < (sapling ? 2.6 : 3.6))) continue;
    out.push({ x, z, s: sapling ? 0.38 + s0 * 0.6 : 0.7 + s0 * 0.45, lx: Math.cos(a), lz: Math.sin(a), lean: rnd() * 0.5, near: false, seed, back: true, tight: sapling }); // a sapling the cat can wade to keeps its roots tight round its foot (no prop to walk through)
  }
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) { // the saplings: young mangroves in the shallows beside the walk, under the big ones
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let d = 2 + rnd() * 3; d < L; d += 5 + rnd() * 4) {
      const side = rnd() < 0.5 ? -1 : 1, off = g.w / 2 + 2.4 + rnd() * 2.6, x = ax + ux * d - uz * side * off, z = az + uz * d + ux * side * off, s = 0.36 + rnd() * 0.22, seed = Math.floor(rnd() * 1e6);
      if (x > 46 || treeBlocked(x, z, 1) || [...walk, ...out].some((t) => Math.hypot(t.x - x, t.z - z) < 2.3)) continue;
      out.push({ x, z, s, lx: -uz * side, lz: ux * side, lean: 0.15, near: false, seed, back: true, tight: true });
    }
  }
  return out;
}

/** A vector scaled to length 1 (or a sideways one, if it has none). @param {[number, number, number]} v @returns {[number, number, number]} */
const unit = (v) => { const L = Math.hypot(v[0], v[1], v[2]); return L > 1e-4 ? [v[0] / L, v[1] / L, v[2] / L] : [1, 0, 0]; };
/** A point on a quadratic curve. @param {number[]} a @param {number[]} b @param {number[]} c @param {number} t @returns {[number, number, number]} */
const quad = (a, b, c, t) => /** @type {[number, number, number]} */ ([0, 1, 2].map((i) => (1 - t) * (1 - t) * a[i] + 2 * (1 - t) * t * b[i] + t * t * c[i]));

/** A stand's seeded trunk and prop roots (each root out at angle (ca, sa), reaching R from the trunk); `r` goes on to the crown. @param {Stand} t */
function standShape(t) {
  const r = stream(t.seed), s = t.s, foot = Math.min(1.75, (1.4 + r() * 0.4) * s), top = (3.2 + r() * 0.9) * s, n = t.near ? 7 : t.back ? 3 : 5, roots = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.7, ca = Math.cos(a), sa = Math.sin(a), from = foot * (0.6 + r() * 0.4);
    let R = t.tight ? 0.38 * s : (1.3 + r() * 1.1) * s;
    if (P.pathGap(t.x + ca * R, t.z + sa * R) < 0.5) R *= 0.55; // a root never reaches under the planks
    roots.push({ ca, sa, from, R });
  }
  return { r, top, y0: foot * 0.6, roots };
}

/** The prop roots are solid: one collider in the middle of each root that stands off the walk (the trunks stand over her head; a tight stand's roots are inside its thicket's collider). Never on the planks, the ribbon or the stairs. */
export function rootColliders() {
  const out = [];
  for (const t of [...mangroveStands(), ...backStands()]) if (!t.tight) for (const { ca, sa, R } of standShape(t).roots) { // the back wood stands in water she can wade, so its roots are solid too
    const x = t.x + ca * R * 0.55, z = t.z + sa * R * 0.55, r = Math.round(Math.max(0.2, 0.3 * R - 0.2) * 100) / 100;
    if (!treeBlocked(x, z, r + 0.4)) out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r });
  }
  return out;
}

/** One mangrove into the two meshers. @param {ReturnType<typeof createMesher>} wood @param {ReturnType<typeof createMesher>} leaf @param {Stand} t */
function mangrove(wood, leaf, t) {
  const { r, top, y0, roots } = standShape(t), s = t.s;
  /** @type {[number, number, number][]} */ const trunk = [];
  for (let i = 0; i < 5; i++) { const u = i / 4, b = t.lean * u * u; trunk.push([t.x + t.lx * b, y0 + (top - y0) * u, t.z + t.lz * b]); }
  wood.tube(trunk, (u) => (0.3 - 0.13 * u) * s, t.back ? 4 : 5, BARK[0], BARK[1], 0);
  for (const { ca, sa, from, R } of roots) {
    const p0 = [t.x + ca * 0.1 * s, from, t.z + sa * 0.1 * s], p1 = [t.x + ca * R * 0.55, Math.min(ROOT_TOP_MAX, from + 0.35 * s), t.z + sa * R * 0.55], p2 = [t.x + ca * R, WATER_Y - 0.4, t.z + sa * R];
    wood.tube([0, 1, 2, 3].map((q) => quad(p0, p1, p2, q / 3)), (u) => (0.055 + 0.035 * u) * s, t.back ? 3 : 4, ROOT[0], ROOT[1], 0);
  }
  crown(wood, leaf, t, trunk, r);
}

/** The crown: short branches round the trunk's top, each holding a dark shaded core, and over every core a shell of the nature kit's soft leaves (softLeaf) pointing out and drooping,
 * dark at the stalk and pale at the tip, so the sunset shows through the crown's edge and its outline is leaves, not a lump (the far trees have fewer: they are small on screen).
 * @param {ReturnType<typeof createMesher>} wood @param {ReturnType<typeof createMesher>} leaf @param {Stand} t @param {[number, number, number][]} trunk @param {() => number} r */
function crown(wood, leaf, t, trunk, r) {
  const s = t.s, tip = trunk[4], ring = t.near ? 4 : t.back ? (t.s < 0.6 ? 0 : 1) : 3, a0 = r() * TAU, per = t.near ? 16 : t.back ? 7 : 10;
  for (let i = 0; i <= ring; i++) {
    const top = i === ring, ang = a0 + (i / Math.max(1, ring)) * TAU + r() * 0.5, off = top ? 0.2 * s : (1.15 + r() * 0.5) * s, rad = (top ? 1.55 : 1.15 + r() * 0.3) * s, ry = (top ? 0.85 : 0.75) * s, rz = rad * (0.8 + r() * 0.3);
    const at = /** @type {[number, number, number]} */ ([tip[0] + Math.cos(ang) * off, tip[1] + (top ? 0.6 : -0.45 + r() * 0.4) * s, tip[2] + Math.sin(ang) * off]);
    if (!top) wood.tube([trunk[3], at], (u) => (0.08 - 0.04 * u) * s, 3, BARK[0], BARK[1], 0);
    leaf.blob(at, [rad * 0.62, ry * 0.55, rz * 0.62], t.seed + i, LEAF_TOP[(i + t.seed) % 3], LEAF_CORE, 0, { detail: 0, jitter: 0.3, lowest: 0.35 });
    for (let k = 0; k < per; k++) {
      const a = k * 2.39996 + r() * 0.6, up = 1 - (2 * (k + 0.5)) / per * 0.8 - 0.15, ring2 = Math.sqrt(Math.max(0, 1 - up * up)), dx = Math.cos(a) * ring2, dz = Math.sin(a) * ring2;
      const p = /** @type {[number, number, number]} */ ([at[0] + dx * rad * 0.82, at[1] + up * ry * 0.82, at[2] + dz * rz * 0.82]);
      const dir = /** @type {[number, number, number]} */ ([dx, up * 0.6 - 0.35, dz]), side = /** @type {[number, number, number]} */ ([-dz, 0.2 * (r() - 0.5), dx]), c = LEAF_TOP[(k + i) % 3], tipc = LEAF_LIT[(k + t.seed) % 2];
      const [b, lc, lt, rc] = softLeaf(p, unit(dir), unit(side), (0.26 + r() * 0.08) * s, (0.95 + r() * 0.3) * s), mid = c;
      leaf.tri(b, lc, rc, LEAF_CORE, mid, mid, 0);
      leaf.tri(lc, lt, rc, mid, tipc, mid, 0);
    }
  }
}

/** The small shoots in the mud: a stem and a few glossy leaves, standing where `spots` say. @param {ReturnType<typeof createMesher>} wood @param {ReturnType<typeof createMesher>} leaf @param {[number, number, number][]} spots */
export function shoots(wood, leaf, spots) {
  const r = stream(0x5b0);
  for (const [x, y, z] of spots) {
    const h = 0.35 + r() * 0.35;
    wood.tube([[x, y - 0.05, z], [x, y + h, z]], () => 0.025, 3, ROOT[0], BARK[1], 0);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.6 + r(), c = Math.cos(a), sn = Math.sin(a), up = y + h - k * 0.05;
      leaf.ribbon([[x, up, z], [x + c * 0.14, up + 0.05, z + sn * 0.14], [x + c * 0.28, up + 0.02, z + sn * 0.28]], (u) => 0.11 * Math.sin(Math.PI * (0.15 + u * 0.85)), [-sn, c], LEAF_TOP[k % 3], LEAF_TOP[(k + 1) % 3], 0);
    }
  }
}

/** The mangroves' two meshes (and any `shootSpots` growing in the mud), into the scene. Both cast shadows on the water and clear round the cat. */
export function drawMangroves(/** @type {THREE.Scene} */ scene, /** @type {[number, number, number][]} */ shootSpots = []) {
  const wood = createMesher(), leaf = createMesher();
  for (const t of [...mangroveStands(), ...backStands()]) mangrove(wood, leaf, t);
  shoots(wood, leaf, shootSpots);
  const parts = /** @type {const} */ ([['wood', wood, 0.85], ['leaves', leaf, 0.42]]);
  for (const [name, m, roughness] of parts) {
    const mesh = new THREE.Mesh(m.build(), viewClearMaterial(litMaterial(0xffffff, { vertexColors: true, roughness, side: THREE.DoubleSide })));
    mesh.name = 'mangroveboardwalk:mangrove-' + name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
