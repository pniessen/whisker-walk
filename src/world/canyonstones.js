// Rock Canyon: the stones on the ground. Loose sandstone the way a wadi floor really has it: scree heaped low under the cliffs where they shed, cobbles with a few pebbles round each
// (swept to the sides of the worn path by feet and flood water, never in the middle of it), a scatter in the open, and a few dark, damp cushions of moss on the seep-wet ground
// by the spring and the channel. One merged mesh (one draw call), every stone a faceted lump (an icosahedron or octahedron pushed in and out by a hash of its own corners), darker where it
// meets the ground and shaded face by face. Seeded (a stream and hash01, never a random number); nothing is higher than 0.3 m, so nothing needs a collider; off the paths, the water,
// the colliders and the story's spots. LOW draws about half, a LITE tier none. Part of the lazy stage (canyonlife.js owns it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import * as P from './canyonplan.js';
import { channelGap } from './canyonsoil.js';
import { hash01 } from './hashmath.js';
import { GLINT_SPOTS, RIM, DOOR, SHELF, JAR_SPOT, JAR_DOWN, LAMP } from '../placestory/canyon/spots.js';

export const STONES = Object.freeze({ clusters: 18, talus: 24, moss: 5, maxTris: 2500, maxHeight: 0.3 });
const WARM = Object.freeze([0xc79a62, 0xb98a55, 0xd2ab74, 0xa87f4e, 0x9c7b58, 0xb59a78]); // sandstone, iron-stained and grey-brown
const COBBLE = Object.freeze([0xcaa56f, 0xb08658, 0xa89577, 0xc2916a]);
const MOSS = 0x86964f, MOSS_DARK = 0x667a42;
const SPOTS = [...GLINT_SPOTS, RIM, DOOR, SHELF, JAR_SPOT, JAR_DOWN, LAMP];
const inRect = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z, pad = 0) => x >= r.minX - pad && x <= r.maxX + pad && z >= r.minZ - pad && z <= r.maxZ + pad;

/** @typedef {{ g: number, kind: 'ico' | 'oct' | 'moss', x: number, z: number, r: number, sy: number, yaw: number, hex: number, salt: number }} Stone */

/** Whether a stone of radius r may stand at (x, z): on the floor (not the stair or terrace), off the paths, the water, the colliders and the story's spots. */
export function stoneRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, pathPad = 0.3) {
  if (!P.onFloor(x, z) || inRect(P.STAIR_RECT, x, z, 1) || inRect(P.TERRACE, x, z, 1)) return false;
  if (!P.onFloor(x + r, z) || !P.onFloor(x - r, z) || !P.onFloor(x, z + r) || !P.onFloor(x, z - r)) return false;
  if (P.pathGap(x, z) < pathPad + r) return false;
  if (Math.hypot(x - P.SPRING.x, z - P.SPRING.z) < P.SPRING.r + 0.7 + r || channelGap(x, z) < 0.45 + r) return false;
  for (const c of P.canyonColliders()) if (Math.hypot(x - c.x, z - c.z) < c.r + r + 0.15) return false;
  for (const s of SPOTS) if (Math.hypot(x - s.x, z - s.z) < 1.4 + r) return false;
  return true;
}

/** Every stone of the pass, as plain data: the same list every time. `g` is the group it belongs to (a cluster, a block of scree, a cushion), so LOW can keep every other group whole. */
export function stonePlan() {
  const rnd = mulberry32(0x50e11), out = /** @type {Stone[]} */ ([]);
  let g = 0;
  const walk = P.PATHS[0].segs;
  const add = (/** @type {Stone['kind']} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ sy, /** @type {number} */ hex) =>
    out.push({ g, kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round(r * 1000) / 1000, sy, yaw: rnd() * 6.283, hex, salt: out.length * 7 + 3 });
  // cobbles with their pebbles: along the path's two verges, and out in the open
  for (let k = 0, tries = 0; k < STONES.clusters && tries < 600; tries++) {
    const edge = k % 3 !== 2;
    let x, z;
    if (edge) {
      const s = walk[Math.floor(rnd() * walk.length)], t = rnd(), side = rnd() < 0.5 ? -1 : 1, len = Math.hypot(s[2] - s[0], s[3] - s[1]), off = P.PATHS[0].w / 2 + 0.5 + rnd() * 1.1;
      x = s[0] + (s[2] - s[0]) * t - ((s[3] - s[1]) / len) * off * side; z = s[1] + (s[3] - s[1]) * t + ((s[2] - s[0]) / len) * off * side;
    } else { x = -53 + rnd() * 76; z = -7 + rnd() * 14; }
    const r = 0.11 + rnd() * 0.07;
    if (!stoneRoom(x, z, r + 0.45)) continue;
    add('ico', x, z, r, 0.62, COBBLE[Math.floor(rnd() * COBBLE.length)]);
    const n = 3;
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = r + 0.12 + rnd() * 0.4, pr = 0.035 + rnd() * 0.04; if (stoneRoom(x + Math.cos(a) * d, z + Math.sin(a) * d, pr)) add('ico', x + Math.cos(a) * d, z + Math.sin(a) * d, pr, 0.62, WARM[Math.floor(rnd() * WARM.length)]); }
    g++; k++;
  }
  // scree heaped low at the foot of the walls: flat lumps lying in rows along the outline, bigger at the bottom of the heap
  const loop = P.outline();
  for (let k = 0, tries = 0; k < STONES.talus && tries < 1500; tries++) {
    const a = loop[Math.floor(rnd() * loop.length)], b = loop[(loop.indexOf(a) + 1) % loop.length], t = rnd(), inward = 0.25 + rnd() * 0.75;
    const x = a.x + (b.x - a.x) * t - a.nx * inward, z = a.z + (b.z - a.z) * t - a.nz * inward, r = 0.2 + rnd() * 0.14;
    if (Math.abs(P.canyonY(x, z) - P.relief(x, z)) > 1e-6 || !stoneRoom(x, z, r, 0.5)) continue;
    add('ico', x, z, r, 0.36 + rnd() * 0.08, WARM[Math.floor(rnd() * WARM.length)]);
    g++; k++;
  }
  // moss cushions on the damp ground by the spring and along the channel (a sedge-and-moss seep, as a desert spring has)
  const pts = P.CHANNEL.pts;
  for (let k = 0, tries = 0; k < STONES.moss && tries < 400; tries++) {
    const at = k < 4 ? [P.SPRING.x, P.SPRING.z] : pts[1 + Math.floor(rnd() * 8)], a = rnd() * 6.283, d = (k < 4 ? P.SPRING.r + 1.2 : 1.1) + rnd() * 1.3;
    const x = at[0] + Math.cos(a) * d, z = at[1] + Math.sin(a) * d, r = 0.2 + rnd() * 0.12;
    if (!stoneRoom(x, z, r + 0.3)) continue;
    for (let i = 0; i < 3; i++) { // a cushion is three overlapping humps, the middle one tallest and lightest
      const b = i * 2.1 + a, o = i === 0 ? 0 : r * 0.75, mr = i === 0 ? r : r * (0.6 + 0.2 * rnd());
      add('moss', x + Math.cos(b) * o, z + Math.sin(b) * o, mr, i === 0 ? 0.52 : 0.42, i === 0 ? MOSS : MOSS_DARK);
    }
    g++; k++;
  }
  return out;
}

/** The shape of one stone, unplaced: a low-poly lump, its corners pushed in and out by a hash of where each one is, coloured dark below and light above, face by face. */
function lump(/** @type {Stone} */ s) {
  const base = s.kind === 'oct' ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0);
  const g = base.index ? base.toNonIndexed() : base;
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = 0.78 + 0.4 * hash01(p.getX(i) * 9 + s.salt, p.getZ(i) * 9 - s.salt, Math.round(p.getY(i) * 9) + s.salt)));
    p.setXYZ(i, p.getX(i) * k * s.r * (s.kind === 'moss' ? 1.15 : 1.25), p.getY(i) * k * s.r * s.sy, p.getZ(i) * k * s.r);
  }
  g.rotateY(s.yaw);
  g.rotateZ((hash01(s.salt, 1, 5) - 0.5) * 0.35);
  g.translate(s.x, P.relief(s.x, s.z) + s.r * s.sy * 0.55, s.z); // (its top is then at most 1.75 r sy above the ground) sunk a little into the ground
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  const base0 = new THREE.Color(s.hex), c = new THREE.Color(), col = new Float32Array(p.count * 3), y0 = P.relief(s.x, s.z), top = s.r * s.sy * 1.6;
  for (let i = 0; i < p.count; i++) {
    const face = 0.9 + 0.2 * hash01(Math.floor(i / 3), s.salt, 9), up = Math.min(1, Math.max(0, (p.getY(i) - y0) / top)), shade = (0.58 + 0.5 * up) * face;
    c.copy(base0).multiplyScalar(shade);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** How much of the pass the tier gets: none for a LITE/bare tier, half for LOW, else all. */
export function stoneShare(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** The stones as one mesh in `scene` (null on a LITE tier). */
export function createGroundStones(/** @type {{ scene: THREE.Object3D, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const share = stoneShare(ctx.tier);
  if (share === 0) return null;
  const plan = stonePlan().filter((s) => share === 1 || s.g % 2 === 0);
  const parts = plan.map(lump), geo = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'canyon:ground-stones';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  ctx.scene.add(mesh);
  let disposed = false;
  return { mesh, count: plan.length, dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
