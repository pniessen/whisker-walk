// LAKE AND FEN AT DUSK: LIGHT AND COLOUR (a beauty pass). The near world was lit evenly: every tree stood on a bright lawn with no foot of shade, the camp's tents and log seats had no dark touch
// where they meet the grass, and the lawn was one mid-green from the path to the tree line. Two parts, no light and no shadow map added:
//   * the lawn's own vertex colours (free: no triangle, no draw) gain a low, warm-lit / cool-hollow swell and a deeper green under the tree ring and round the shore, so the open lawn reads lit and the edges read held;
//   * ONE merged vertex-coloured mesh (one draw, soft-edged fans of 12 sides, never casting, no collider) of shade pools, each laid on the side AWAY from the dusk sun (the sun stands north-west, low:
//     shadows fall south-east) of a thing that casts it (a spruce or willow, a tent, a log seat), and a few warm sun patches on open lawn where the low light gets through the trees.
// A shaded side keeps its colour: a pool is the grass colour halved at most 20% opaque (never more than 10% darker, never grey), cooler by a hair. No random draw beyond seeded streams, no clock (nothing moves:
// reduced motion shows the same frame). LOW draws every other piece and a gentler lawn; LITE (bare, rung 7+) none of it. Part of the lazy stage (lakefenstageb.js chains addLight on the life slot).
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { waterClearance } from './water.js';
import { smoothField } from './dressing.js';
import * as P from './lakefenplan.js';
import { groundLevel, findLawn } from './lakefenground.js';

export const LIGHT_TRI_CAP = 500;
const LIM = 36.5;
const SIDES = 12;
const TREES = 10; // the spruces and willows nearest where she walks get the full pool (a plateau and a soft rim: 36 triangles)
const Y = 0.024; // a hair over the lawn, under the trails' and the lake's own heights
/** Where the dusk sun's shadows fall: away from the sun at (-36, 15, -24) (rig.js), so toward +x and +z. */
export const SHADE_DIR = Object.freeze({ x: 0.83, z: 0.55 });
const SHADE = [0.05, 0.12, 0.06]; // linear colour of the shade: the grass (0x5f8a52) at about half and a hair cooler
const SUN = [1, 0.6, 0.23]; // the warm of a low sun through the trees
const SHADE_ALPHA = 0.2; // half-dark colour at 0.2 opaque is 10% darker at the centre
const SUN_ALPHA = 0.18;

/** @typedef {{ kind: 'tree' | 'tent' | 'log' | 'sun', x: number, z: number, rx: number, rz: number, rot: number, a: number, ring?: boolean }} Piece */

const waters = P.lakefenWaters();
const colliders = P.lakefenColliders();
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** A piece's centre is on dry, open ground: inside the zone, off the trails, off the water, not inside anything solid. */
function clear(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  if (Math.abs(x) > LIM || Math.abs(z) > LIM) return false;
  if (P.pathGap(x, z) < 0.35 + r * 0.25) return false;
  if (waterClearance(waters, x, z) < 0.2 + r * 0.25) return false;
  if (Math.hypot(x - P.DARK_LANTERN.x, z - P.DARK_LANTERN.z) < 1.5 + r) return false;
  return true;
}

/** Every piece's place, as plain numbers. The same every time. */
export function lightPlan(level = 'high') {
  /** @type {Piece[]} */ const pieces = [];
  if (level === 'lite') return { pieces };
  const rot = Math.atan2(SHADE_DIR.z, SHADE_DIR.x);
  // the spruces and willows nearest the places she stands, each with its pool on the shade side of the trunk
  const seen = [[4, 33], [11, 26], [-4, 26], [29, 5], [-33, 0], [0, -20], [4, 8], [-18, -20], [29, -12], [-30, 22], [30, 24], [-8, -24], [14, -21], [36, -12], [-36, 12], [-12, 27], [20, 29], [-20, -30]];
  const dist = (/** @type {{ x: number, z: number }} */ t) => Math.min(...seen.map(([x, z]) => Math.hypot(t.x - x, t.z - z)));
  const trees = P.ringTrees().map((t, i) => ({ t, i, d: dist(t) })).sort((p, q) => p.d - q.d || p.i - q.i).slice(0, TREES);
  for (const { t } of trees) {
    let k = 1; // shrink the pool until its centre clears the trail and the water (never skip a tree that has any room)
    for (; k > 0.45; k -= 0.15) {
      const rx = 2.9 * t.s * k, rz = 1.9 * t.s * k, x = t.x + SHADE_DIR.x * 1.0 * t.s * k, z = t.z + SHADE_DIR.z * 1.0 * t.s * k;
      if (clear(x, z, rz) && P.pathGap(t.x, t.z) > 1.2) { pieces.push({ kind: 'tree', x: round2(x), z: round2(z), rx: round2(rx), rz: round2(rz), rot: round2(rot), a: round2(SHADE_ALPHA * (t.kind === 'pine' ? 1 : 0.8)), ring: true }); break; }
    }
  }
  // the tents (a pool on their shade side) and the log seats (a long one along each)
  for (const t of P.TENTS) pieces.push({ kind: 'tent', x: round2(t.x + SHADE_DIR.x * 1.15), z: round2(t.z + SHADE_DIR.z * 1.15), rx: 2.5, rz: 1.8, rot: round2(rot), a: SHADE_ALPHA });
  for (const l of P.LOGS) pieces.push({ kind: 'log', x: round2(l.x + SHADE_DIR.x * 0.35), z: round2(l.z + SHADE_DIR.z * 0.35), rx: 1.15, rz: 0.55, rot: round2(-l.yaw), a: SHADE_ALPHA });
  // warm sun patches: long, along the shadows, on open lawn clear of the camp and the paths (seeded)
  const rnd = mulberry32(0x11e7);
  for (let i = 0, n = 0; i < 600 && n < 5; i++) {
    const x = -30 + rnd() * 60, z = 12 + rnd() * 22;
    if (!clear(x, z, 1.7) || P.pathGap(x, z) < 1.8 || waterClearance(waters, x, z) < 2) continue;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 2.2)) continue;
    if (Math.hypot(x - P.FIRE.x, z - P.FIRE.z) < 5 || P.TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < 4.5)) continue;
    if (pieces.some((q) => q.kind === 'sun' && Math.hypot(q.x - x, q.z - z) < 6)) continue;
    pieces.push({ kind: 'sun', x: round2(x), z: round2(z), rx: round2(3.2 + rnd() * 1.2), rz: round2(1.1 + rnd() * 0.4), rot: round2(rot + (rnd() - 0.5) * 0.3), a: SUN_ALPHA });
    n++;
  }
  if (level === 'low') return { pieces: pieces.filter((_, i) => i % 2 === 1) };
  return { pieces };
}

/** Triangles a plan draws. */
export const planTriangles = (/** @type {ReturnType<typeof lightPlan>} */ p) => p.pieces.reduce((n, q) => n + (q.ring ? SIDES * 3 : SIDES), 0);

/** What the lawn's colour is multiplied by at (x, z): a low swell of warm lit and cool hollow, and a deeper green toward the tree ring and the shore. Near 1 on average. */
export function lawnLight(/** @type {number} */ x, /** @type {number} */ z, strength = 1) {
  const f = smoothField(x, z, 71, 15) * strength; // roughly -1..1
  const edge = Math.max(0, Math.min(1, (Math.max(Math.abs(x), Math.abs(z)) - 24) / 11)); // 0 on the open lawn, 1 at the tree line
  const m = 1 + 0.09 * f - 0.08 * edge * strength;
  return [m * (1 + 0.05 * f - 0.01 * edge), m * (1 + 0.01 * f), m * (1 - 0.06 * f + 0.03 * edge)]; // lit swell warm, hollow cool
}

/** The mesh's data: soft fans (alpha full at the middle, nothing at the rim), x y z in position, r g b a in color. */
export function lightGeometry(/** @type {ReturnType<typeof lightPlan>} */ plan) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color();
  for (const p of plan.pieces) {
    const [r, g, b] = p.kind === 'sun' ? SUN : SHADE;
    c.setRGB(r, g, b);
    const cr = Math.cos(p.rot), sr = Math.sin(p.rot);
    const at = (/** @type {number} */ a, /** @type {number} */ k) => { const lx = Math.cos(a) * p.rx * k * (1 + 0.06 * Math.sin(a * 3 + p.x)), lz = Math.sin(a) * p.rz * k; return [p.x + lx * cr - lz * sr, Y, p.z + lx * sr + lz * cr]; };
    const put = (/** @type {number[]} */ u, /** @type {number} */ au, /** @type {number[]} */ v, /** @type {number} */ av, /** @type {number[]} */ w, /** @type {number} */ aw) => { pos.push(...u, ...v, ...w); col.push(r, g, b, au * p.a, r, g, b, av * p.a, r, g, b, aw * p.a); };
    for (let i = 0; i < SIDES; i++) { // wound to face up
      const a0 = (i / SIDES) * Math.PI * 2, a1 = ((i + 1) / SIDES) * Math.PI * 2;
      if (p.ring) { // a plateau out to 0.55 of the radius, then a soft rim
        const m0 = at(a0, 0.55), m1 = at(a1, 0.55), o0 = at(a0, 1), o1 = at(a1, 1);
        put([p.x, Y, p.z], 1.5, m1, 1, m0, 1); // the touch at the trunk: half as dark again at the very foot
        put(m0, 1, m1, 1, o0, 0);
        put(m1, 1, o1, 0, o0, 0);
      } else put([p.x, Y, p.z], 1, at(a1, 1), 0, at(a0, 1), 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** Writes the swell into the lawn's own vertex colours (and returns how to put them back). */
function tintLawn(/** @type {THREE.Mesh} */ lawn, /** @type {number} */ strength) {
  const attr = lawn.geometry.attributes.color, pos = lawn.geometry.attributes.position;
  if (!attr || !pos) return () => {};
  const was = Float32Array.from(/** @type {ArrayLike<number>} */ (attr.array));
  lawn.updateMatrix();
  const m = lawn.matrix.elements;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    const k = lawnLight(m[0] * lx + m[4] * ly + m[8] * lz + m[12], m[2] * lx + m[6] * ly + m[10] * lz + m[14], strength);
    attr.setXYZ(i, was[i * 3] * k[0], was[i * 3 + 1] * k[1], was[i * 3 + 2] * k[2]);
  }
  attr.needsUpdate = true;
  return () => { /** @type {Float32Array} */ (attr.array).set(was); attr.needsUpdate = true; };
}

/** Chains the light onto the life object (lakefenlife.js's group): LITE adds nothing. */
export function addLight(/** @type {ReturnType<typeof import('./lakefenlife.js').createLakefenLife>} */ life, /** @type {{ scene?: THREE.Scene, tier?: Parameters<typeof groundLevel>[0] } | undefined} */ ctx) {
  const level = groundLevel(ctx?.tier);
  if (!life.group || level === 'lite') return life;
  const lawn = findLawn(ctx?.scene);
  const restore = lawn ? tintLawn(lawn, level === 'low' ? 0.6 : 1) : () => {};
  const geo = lightGeometry(lightPlan(level));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'lakefen:light';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  let done = false;
  return {
    ...life,
    light: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      restore();
      geo.dispose();
      mat.dispose();
    },
  };
}
