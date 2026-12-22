// Bonebrook Valley: the stones and tufts on the ground. Loose pale sandstone as a river-flat under sandstone cliffs really has it: washed cobbles and gravel in bars along both banks of the brook,
// grey-buff scree heaped low at the foot of the cliffs, a few cobbles with their pebbles swept to the side of each path (never in the middle of it), and tufts of horsetail and dry sedge where the
// ground stays damp or is trodden bare. Two merged meshes (two draw calls): the stones, every one a faceted lump (an icosahedron pushed in and out by a hash of its own corners, dark where it meets
// the ground, shaded face by face), and the tufts (single-triangle blades, dark at the root and light at the tip, leaning every way). Seeded (a stream and hash01, never a random number); nothing is
// higher than 0.3 m, so nothing needs a collider; off the paths, the brook, the colliders, the footprints and the story's spots. LOW draws about half, a LITE tier none.
// Part of the lazy stage (bonebrooklife.js owns it).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import * as P from './bonebrookplan.js';
import { hash01 } from './hashmath.js';

export const STONES = Object.freeze({ bank: 24, edge: 8, scree: 16, open: 6, tufts: 52, maxTris: 2500, maxHeight: 0.3 });
const SANDSTONE = Object.freeze([0xcdb48a, 0xbf9f70, 0xd9c49b, 0xa88c64, 0xb9ab8e, 0x9a8a72]); // pale, ochre and grey-buff
const IRON = 0x7a5a42; // an iron-stained cobble now and then
const HORSETAIL = Object.freeze([0x5d9a3e, 0x6fa84a, 0x84b050]), SEDGE = Object.freeze([0xb4a45a, 0xc4b46a, 0x9aa850]);
// the story's spots (placestory/bonebrook/spots.js, kept as numbers here so the stage does not import the story): the dig, the bone, the tree, the hiding place
const SPOTS = Object.freeze([[-14.2, -25], [-13.1, -24.5], [22.6, -23.2], [26.2, -24.4], [23.7, -25.6], [P.FRAME.x, P.FRAME.z], [P.TENT.x - 2.7, P.TENT.z + 1.6]]);
const COLLIDERS = P.bonebrookColliders();

/** @typedef {{ g: number, x: number, z: number, r: number, sy: number, yaw: number, hex: number, salt: number }} Stone */
/** @typedef {{ g: number, x: number, z: number, h: number, yaw: number, hex: number, blades: number, salt: number }} Tuft */

/** Whether a thing of radius r may sit at (x, z): inside the walls, off the paths, the water, the colliders, the footprints and the story's spots. */
export function groundRoom(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, pathPad = 0.3, bankPad = 0.12) {
  const B = P.BONEBROOK_BOUNDS;
  if (x < B.minX + 4 || x > B.maxX - 4 || z < B.minZ + 5 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < pathPad + r || P.brookGap(x, z) < bankPad + r) return false;
  if (Math.hypot(x - P.BONEBROOK_SPAWN.x, z - P.BONEBROOK_SPAWN.z) < 2.5 + r) return false;
  for (const c of COLLIDERS) if (Math.hypot(x - c.x, z - c.z) < c.r + r + 0.15) return false;
  for (const f of P.FOOTPRINTS) if (Math.hypot(x - f.x, z - f.z) < 1 + r) return false;
  for (const s of SPOTS) if (Math.hypot(x - s[0], z - s[1]) < 1.8 + r) return false;
  return true;
}

/** Every stone and tuft of the pass, as plain data: the same lists every time. `g` is the group a piece belongs to (a cluster, a bar), so LOW can keep every other group whole. */
export function groundPlan() {
  const rnd = mulberry32(0xb0ec1), stones = /** @type {Stone[]} */ ([]), tufts = /** @type {Tuft[]} */ ([]);
  let g = 0;
  const addStone = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ sy, /** @type {number} */ hex) =>
    stones.push({ g, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round(r * 1000) / 1000, sy, yaw: rnd() * 6.283, hex, salt: stones.length * 7 + 3 });
  const pick = () => (rnd() < 0.1 ? IRON : SANDSTONE[Math.floor(rnd() * SANDSTONE.length)]);
  const brook = P.BROOK.points;
  // gravel bars along both banks: a cobble or two with a spray of pebbles round it, in drifts along the water's edge
  for (let k = 0, tries = 0; k < STONES.bank && tries < 900; tries++) {
    const i = 1 + Math.floor(rnd() * (brook.length - 1)), t = rnd(), px = brook[i - 1][0] + (brook[i][0] - brook[i - 1][0]) * t, pz = brook[i - 1][1] + (brook[i][1] - brook[i - 1][1]) * t;
    const side = rnd() < 0.5 ? -1 : 1, off = P.BROOK.half + 0.25 + rnd() * 0.8, x = px, z = pz + side * off, r = 0.07 + rnd() * 0.12;
    if (!groundRoom(x, z, r + 0.1, 0.5)) continue;
    addStone(x, z, r, 0.6, pick());
    for (let j = 0; j < 2; j++) { const a = rnd() * 6.283, d = r + 0.1 + rnd() * 0.45, pr = 0.035 + rnd() * 0.045; if (groundRoom(x + Math.cos(a) * d, z + Math.sin(a) * d, pr, 0.4)) addStone(x + Math.cos(a) * d, z + Math.sin(a) * d, pr, 0.6, pick()); }
    g++; k++;
  }
  // cobbles and their pebbles swept to the sides of the paths
  for (let k = 0, tries = 0; k < STONES.edge && tries < 700; tries++) {
    const grp = P.PATHS[Math.floor(rnd() * P.PATHS.length)], s = grp.segs[Math.floor(rnd() * grp.segs.length)], t = rnd(), side = rnd() < 0.5 ? -1 : 1, len = Math.hypot(s[2] - s[0], s[3] - s[1]), off = grp.w / 2 + 0.55 + rnd() * 1;
    const x = s[0] + (s[2] - s[0]) * t - ((s[3] - s[1]) / len) * off * side, z = s[1] + (s[3] - s[1]) * t + ((s[2] - s[0]) / len) * off * side, r = 0.1 + rnd() * 0.08;
    if (!groundRoom(x, z, r + 0.3, 0.2)) continue;
    addStone(x, z, r, 0.62, pick());
    for (let j = 0; j < 2; j++) { const a = rnd() * 6.283, d = r + 0.12 + rnd() * 0.35, pr = 0.035 + rnd() * 0.04; if (groundRoom(x + Math.cos(a) * d, z + Math.sin(a) * d, pr, 0.3)) addStone(x + Math.cos(a) * d, z + Math.sin(a) * d, pr, 0.6, pick()); }
    g++; k++;
  }
  // scree at the foot of the cliffs, flat lumps lying in drifts along the wall
  for (let k = 0, tries = 0; k < STONES.scree && tries < 1200; tries++) {
    const w = P.WALLS[Math.floor(rnd() * 4)], t = rnd(), x = w.x1 + (w.x2 - w.x1) * t + w.nx * (1.9 + rnd() * 1.6), z = w.z1 + (w.z2 - w.z1) * t + w.nz * (1.9 + rnd() * 1.6), r = 0.14 + rnd() * 0.12;
    if (!groundRoom(x, z, r + 0.2, 0.5) || (w.z1 === -27 && w.z2 === -27 && x > P.PASS.minX - 1.5 && x < P.PASS.maxX + 1.5)) continue;
    addStone(x, z, r, 0.4 + rnd() * 0.1, pick());
    if (rnd() < 0.6) { const a = rnd() * 6.283, d = r + 0.15; if (groundRoom(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.07, 0.4)) addStone(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.07, 0.6, pick()); }
    g++; k++;
  }
  // a few cobbles with a pebble in the open turf
  for (let k = 0, tries = 0; k < STONES.open && tries < 500; tries++) {
    const x = -27 + rnd() * 54, z = -22 + rnd() * 46, r = 0.1 + rnd() * 0.09;
    if (!groundRoom(x, z, r + 0.3, 1.2, 1)) continue;
    addStone(x, z, r, 0.6, pick());
    addStone(x + r + 0.15, z + 0.05, 0.05, 0.6, pick());
    g++; k++;
  }
  // tufts: horsetail along the damp banks (taller, bright), dry sedge in the turf beside the paths and the cliffs (golden)
  for (let k = 0, tries = 0; k < STONES.tufts && tries < 1500; tries++) {
    const damp = k % 2 === 0;
    let x, z;
    if (damp) { const i = 1 + Math.floor(rnd() * (brook.length - 1)), t = rnd(), side = rnd() < 0.5 ? -1 : 1; x = brook[i - 1][0] + (brook[i][0] - brook[i - 1][0]) * t; z = brook[i - 1][1] + (brook[i][1] - brook[i - 1][1]) * t + side * (P.BROOK.half + 0.35 + rnd() * 1.4); }
    else { x = -28 + rnd() * 56; z = -24 + rnd() * 50; }
    if (!groundRoom(x, z, 0.3, damp ? 0.6 : 0.5, 0.2) || (!damp && P.pathGap(x, z) > 2.8 && rnd() < 0.6)) continue;
    const pal = damp ? HORSETAIL : SEDGE;
    tufts.push({ g: k, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, h: damp ? 0.3 + rnd() * 0.18 : 0.2 + rnd() * 0.16, yaw: rnd() * 6.283, hex: pal[Math.floor(rnd() * pal.length)], blades: damp ? 9 : 8, salt: k * 5 + 1 });
    k++;
  }
  return { stones, tufts };
}

/** The shape of one stone, unplaced: a low-poly lump, its corners pushed in and out by a hash of where each one is, coloured dark below and light above, face by face. */
function lump(/** @type {Stone} */ s) {
  const g = s.r < 0.06 ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0); // (already a triangle soup: its own corners per face, so every face shades flat; a pebble is eight faces)
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = 0.8 + 0.38 * hash01(p.getX(i) * 9 + s.salt, p.getZ(i) * 9 - s.salt, Math.round(p.getY(i) * 9) + s.salt)));
    p.setXYZ(i, p.getX(i) * k * s.r * 1.25, p.getY(i) * k * s.r * s.sy, p.getZ(i) * k * s.r);
  }
  g.rotateY(s.yaw);
  g.rotateZ((hash01(s.salt, 1, 5) - 0.5) * 0.35);
  g.translate(s.x, s.r * s.sy * 0.55, s.z); // (its top is then at most 1.75 r sy above the ground) sunk a little into the ground
  g.computeVertexNormals();
  const base = new THREE.Color(s.hex), c = new THREE.Color(), col = new Float32Array(p.count * 3), top = s.r * s.sy * 1.6;
  for (let i = 0; i < p.count; i++) {
    const face = 0.9 + 0.2 * hash01(Math.floor(i / 3), s.salt, 9), up = Math.min(1, Math.max(0, p.getY(i) / top)), shade = (0.62 + 0.5 * up) * face;
    c.copy(base).multiplyScalar(shade);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return g;
}

/** One tuft, unplaced: single-triangle blades fanned out from a root, leaning every way, dark at the root and light at the tip. */
function tuft(/** @type {Tuft} */ t) {
  const pos = [], col = [], root = new THREE.Color(t.hex).multiplyScalar(0.55), tip = new THREE.Color(t.hex).multiplyScalar(1.15);
  for (let i = 0; i < t.blades; i++) {
    const a = t.yaw + (i / t.blades) * 6.283 + hash01(i, t.salt, 3) * 0.6, lean = 0.12 + 0.5 * hash01(i, t.salt, 4), h = t.h * (0.6 + 0.4 * hash01(i, t.salt, 5)), w = 0.016 + 0.01 * hash01(i, t.salt, 6);
    const ox = Math.cos(a) * 0.03, oz = Math.sin(a) * 0.03, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    pos.push(t.x + ox - px, 0, t.z + oz - pz, t.x + ox + px, 0, t.z + oz + pz, t.x + ox + Math.cos(a) * lean * h, h, t.z + oz + Math.sin(a) * lean * h);
    col.push(root.r, root.g, root.b, root.r, root.g, root.b, tip.r, tip.g, tip.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** How much of the pass the tier gets: none for a LITE/bare tier, half for LOW, else all. */
export function groundShare(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** The stones and the tufts as two meshes in `scene` (null on a LITE tier). */
export function createGroundStones(/** @type {{ scene: THREE.Object3D, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const share = groundShare(ctx.tier);
  if (share === 0) return null;
  const plan = groundPlan(), keep = (/** @type {{ g: number }} */ s) => share === 1 || s.g % 2 === 0;
  const stones = plan.stones.filter(keep), tufts = plan.tufts.filter(keep);
  const sparts = stones.map(lump), tparts = tufts.map(tuft);
  const sgeo = mergeGeometries(sparts) ?? new THREE.BufferGeometry(), tgeo = mergeGeometries(tparts) ?? new THREE.BufferGeometry();
  for (const p of [...sparts, ...tparts]) p.dispose();
  const smat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }), tmat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(sgeo, smat), blades = new THREE.Mesh(tgeo, tmat);
  mesh.name = 'bonebrook:ground-stones'; blades.name = 'bonebrook:ground-tufts';
  for (const m of [mesh, blades]) {
    m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    ctx.scene.add(m);
  }
  let disposed = false;
  return {
    mesh, blades, count: stones.length, tufts: tufts.length,
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh, blades); sgeo.dispose(); tgeo.dispose(); smat.dispose(); tmat.dispose(); },
  };
}
