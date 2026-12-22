// Harvest Hollow beauty pass: rock and bark. The TEXTURE of what stands there, in two merged meshes (bark, stones), no collider, no light, no motion (so reduced motion is the same still frame).
//   Trunks (the biggest thing of this theme: the orchard's apple trunks, the oak and the ring trees nearest the paths): fissured bark as real wedges running up the trunk (dark furrows and pale ridges that
//   start and stop at different heights, following the taper and the lean), buttress roots that spread into the grass, moss on the shaded north foot, and the lichen an old orchard really wears (grey-green
//   and the orange of the wall lichen). Burrow: a doorway of fitted fieldstones (a lintel of voussoirs and two jamb stones) and mossy fieldstones lying against the mound's foot and the oak's roots, such as
//   a farm hollow's glacial stones really are. Seeded only (hash01), nothing in the way: stones keep clear of the paths and the doorstep; they lie against the mound and the oak, which already have colliders.
// Part of the lazy stage: hollowstageb.js calls draw; the life hook calls thin() with the tier (LOW keeps about half, LITE none). No random number, no clock.
import * as THREE from 'three';
import * as P from './hollowplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

export const RB = Object.freeze({ trees: 16, ridges: 8, outer: 5, rich: 8, roots: 4, lichen: 2, moss: 2, oakRidges: 16, oakRoots: 7, voussoirs: 8, fieldstones: 12, bark: 'hollow-rb:bark', stone: 'hollow-rb:stones' });

const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);
const TRUNK = 0x6b4a2e;
const tone = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const SIDES = 7; // the trunk's own number of sides (hollowkit.js autumnTree)

/** The trunks that get the texture: the oak first, then the orchard's and the ring's trees nearest the paths (they fill the picture from the walk). */
export function chosenTrunks() {
  const all = [...P.orchardTrees().map((t) => ({ x: t.x, z: t.z, s: t.s })), ...P.ringTrees().map((t) => ({ x: t.x, z: t.z, s: t.s }))];
  return all.sort((a, b) => P.pathGap(a.x, a.z) - P.pathGap(b.x, b.z)).slice(0, RB.trees);
}

/** The trunk's radius at local height `y` (the trunk is centred on its own middle: -1.2 s at the foot, +1.2 s at the top), and its polygon's radius at the angle `th` (angle as three's cylinder: x = sin, z = cos). */
function trunkR(/** @type {number} */ s, /** @type {number} */ y, /** @type {number} */ th) {
  const R = s * (0.26 - 0.05 * (y / s));
  const seg = (Math.PI * 2) / SIDES, u = ((th % seg) + seg) % seg;
  return (R * Math.cos(seg / 2)) / Math.cos(u - seg / 2);
}

/** A wedge of bark (three sides) running up the trunk from `y0` to `y1` at angle `th`, half-width `w`, standing out by `w`: hugs the taper. Local trunk coordinates. */
function ridge(/** @type {number} */ s, /** @type {number} */ th, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ w) {
  const g = new THREE.CylinderGeometry(w, w, y1 - y0, 3, 1, true);
  const p = g.attributes.position, c = Math.cos(th), sn = Math.sin(th), mid = (y0 + y1) / 2;
  for (let i = 0; i < p.count; i++) {
    const vy = p.getY(i), vx = p.getX(i), vz = p.getZ(i), yy = mid + vy, end = Math.abs(vy) > 0 ? 0.55 : 1; // the ends are narrower: a ridge dies out, it does not stop square
    const R = trunkR(s, yy, th) - w * 0.1;
    p.setXYZ(i, sn * R + (vx * c + vz * sn) * end, yy, c * R + (-vx * sn + vz * c) * end);
  }
  g.computeVertexNormals();
  return g;
}

/** A round patch of lichen or moss hugging the trunk: a low dome with its crown outward. Local trunk coordinates. */
function crust(/** @type {number} */ s, /** @type {number} */ th, /** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ k) {
  const g = new THREE.ConeGeometry(r, r * 0.55, 7, 1, true).rotateX(Math.PI / 2); // a low seven-sided dome, its crown outward: a round patch, not a diamond
  g.scale(1, 0.75 + 0.5 * k, 1).rotateY(th);
  const R = trunkR(s, y, th) + r * 0.08;
  return g.translate(Math.sin(th) * R, y, Math.cos(th) * R);
}

/** A root: a five-sided spike from the trunk's foot to the ground, `a` the way it points, `len` how far out. */
function root(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ a, /** @type {number} */ len, /** @type {number} */ r) {
  const from = new THREE.Vector3(Math.sin(a) * 0.12 * s, 0.42 * s, Math.cos(a) * 0.12 * s), to = new THREE.Vector3(Math.sin(a) * (0.3 * s + len), -0.04, Math.cos(a) * (0.3 * s + len));
  const dir = to.clone().sub(from), h = dir.length();
  const g = new THREE.ConeGeometry(r, h, 5, 1, true).rotateX(0); // tip at +y
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  const m = from.clone().add(to).multiplyScalar(0.5);
  return g.translate(x + m.x, m.y, z + m.z);
}

/** @param {K.Kit} kit @param {K.Mats} M */
function drawTrunk(kit, M, /** @type {{ x: number, z: number, s: number }} */ t, /** @type {number} */ i, oak = false) {
  const rich = i < RB.rich, { x, z, s } = t, lean = (hash01(x, z, 7) - 0.5) * 0.12, nR = oak ? RB.oakRidges : rich ? RB.ridges : RB.outer, nRoot = oak ? RB.oakRoots : RB.roots;
  const local = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, j = 0) => kit.put('bark', M.paint, K.paint(K.place(g, x, 1.2 * s, z, { roll: lean }), hex, j));
  const base = hash01(x, z, 11) * Math.PI * 2;
  for (let k = 0; k < nR; k++) {
    const th = base + (k / nR) * Math.PI * 2 + (hash01(x, z, 20 + k) - 0.5) * 0.4;
    const len = (1.1 + 0.9 * hash01(x, z, 40 + k)) * s, y0 = -1.1 * s + hash01(x, z, 60 + k) * (2.1 * s - len);
    const dark = k % 2 === 0, w = (dark ? 0.04 : 0.055) * s * (oak ? 1.3 : 1);
    local(ridge(s, th, y0, y0 + len, w), dark ? 0x2e1d12 : 0x907c64, hash01(x, z, 80 + k) - 0.5); // dark furrows, pale grey-brown ridges
    if (rich && k % 2 === 0) local(ridge(s, th + 0.2, y0 + len * 0.9, y0 + len * 0.9 + 0.8 * s, w * 0.9), dark ? 0x2e1d12 : 0x84705a); // a second length above it: the fissure carries on, shifted
  }
  for (let k = 0; k < nRoot; k++) { // buttress roots spreading into the grass
    const a = base + 0.4 + (k / nRoot) * Math.PI * 2 + (hash01(x, z, 100 + k) - 0.5) * 0.5;
    kit.put('bark', M.paint, K.paint(root(x, z, s, a, (oak ? 0.12 + 0.13 * hash01(x, z, 110 + k) : 0.2 + 0.2 * hash01(x, z, 110 + k)) * s, (oak ? 0.2 : 0.17) * s), tone(TRUNK, 0.92), hash01(x, z, 120 + k) - 0.5));
  }
  const north = Math.PI; // the shaded side: moss climbs the foot of the north face
  for (let k = 0; k < (rich ? RB.moss : 1) + (oak ? 2 : 0); k++) local(crust(s, north + (k - 0.5) * 0.7 + (hash01(x, z, 130 + k) - 0.5) * 0.4, -1.2 * s + (0.18 + 0.2 * k) * s, (0.2 + 0.07 * hash01(x, z, 140 + k)) * s, hash01(x, z, 141 + k)), k % 2 ? 0x6a8a34 : 0x55742c, hash01(x, z, 150 + k) - 0.5);
  for (let k = 0; k < (rich ? RB.lichen : 1) + (oak ? 2 : 0); k++) { // the lichen an old trunk wears, on the sunny sides and higher up
    const th = north + 1.4 + k * 1.9 + hash01(x, z, 160 + k) * 0.8, orange = k % 2 === 1;
    local(crust(s, th, (-0.2 + 0.7 * hash01(x, z, 170 + k)) * s, (orange ? 0.14 : 0.2) * s, hash01(x, z, 171 + k)), orange ? 0xd49a32 : 0xb4bea0, hash01(x, z, 180 + k) - 0.5);
  }
}

/** The fieldstones round the burrow's foot and the oak's roots: seeded, off the paths and the doorstep, and against what already has a collider. */
export function stonePlan() {
  const B = P.BURROW, O = P.GREAT_OAK;
  const out = /** @type {{ x: number, z: number, r: number, yaw: number }[]} */ ([]);
  const add = (/** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ a, /** @type {number} */ d, /** @type {number} */ r, /** @type {number} */ salt) => {
    const x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d;
    if (P.pathGap(x, z) < 0.3 + r) return;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r)) return;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r, yaw: hash01(x, z, salt) * Math.PI });
  };
  for (let k = 0; k < 9; k++) { // round the mound's foot, leaving the door and its step clear (the angle is from south, which is +z)
    const side = k % 2 ? 1 : -1, a = side * (0.75 + Math.floor(k / 2) * 0.55 + (hash01(k, 1, 201) - 0.5) * 0.2);
    add(B.x, B.z, a, B.r + 0.1 + hash01(k, 2, 202) * 0.35, 0.17 + hash01(k, 3, 203) * 0.13, 210 + k);
  }
  for (let k = 0; k < 5; k++) add(O.x, O.z, 0.6 + k * 1.15 + hash01(k, 4, 204) * 0.3, 0.5 * O.s + 0.15 + hash01(k, 5, 205) * 0.5, 0.15 + hash01(k, 6, 206) * 0.15, 230 + k); // against the oak's trunk, among its roots
  return out;
}

/** @param {K.Kit} kit @param {K.Mats} M @param {number} level */
function drawStones(kit, M, level) {
  const GREY = [0x8c8574, 0x9a8c70, 0x7e7a6e, 0xa39a82];
  stonePlan().forEach((s, i) => {
    if (!keep(i, level)) return;
    const grey = GREY[Math.floor(hash01(s.x, s.z, 301) * GREY.length)], salt = Math.round(s.x * 13 + s.z * 7);
    kit.put('stones', M.paint, K.paint(K.place(K.blob(0, 0, 0, s.r, salt, { detail: 0, squash: 1 }), s.x, s.r * 0.2, s.z, { sx: 1.25, sy: 0.6, sz: 1, yaw: s.yaw }), grey, hash01(s.x, s.z, 302) - 0.5));
    kit.put('stones', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(s.r * 0.8, 0), s.x - 0.02, s.r * 0.5, s.z - s.r * 0.25, { sx: 1.3, sy: 0.4, sz: 0.9, yaw: s.yaw }), 0x5d7c30, hash01(s.x, s.z, 303) - 0.5)); // moss on the top, shifted to the shaded north
  });
}

/** The doorway: a lintel of fitted stones round the door's arch and a jamb stone at each foot (the stones reach back into the mound). */
function drawDoorway(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.BURROW, dz = B.z + B.r * 0.86, cy = B.doorR * 0.95, R = B.doorR + 0.16;
  for (let k = 0; k < RB.voussoirs; k++) {
    const a = -0.2 + (k / (RB.voussoirs - 1)) * (Math.PI + 0.4), r = 0.15 + 0.03 * hash01(k, 1, 310), keystone = k === 3 || k === 4;
    const g = K.blob(0, 0, 0, keystone ? r * 1.15 : r, 320 + k, { detail: 0, squash: 1 });
    kit.put('stones', M.paint, K.paint(K.place(g, B.x + Math.cos(a) * R, cy + Math.sin(a) * R, dz - 0.12, { sz: 2.3, yaw: 0 }), k % 2 ? 0x938a76 : 0xa59b82, hash01(k, 2, 311) - 0.5));
  }
  for (const side of [-1, 1]) { // the jamb stones at the feet of the arch, 
    kit.put('stones', M.paint, K.paint(K.place(K.blob(0, 0, 0, 0.17, 330 + side, { detail: 0, squash: 1 }), B.x + side * (R + 0.08), 0.1, dz - 0.05, { sx: 1.1, sy: 1.0, sz: 1.9 }), 0x8c8574, side * 0.3));
  }
}

/** @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const M = K.hollowMaterials(), kit = K.createKit('hollow-rb');
  chosenTrunks().forEach((t, i) => { if (keep(i, level)) drawTrunk(kit, M, t, i); });
  drawTrunk(kit, M, P.GREAT_OAK, 0, true); // the oak and the doorway keep their detail on LOW (one tree, one door)
  drawStones(kit, M, level);
  drawDoorway(kit, M);
  return kit.meshes().map((m) => { m.userData.noCast = true; m.castShadow = false; return m; });
}

/** Adds the rock-and-bark meshes to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** The tier's share: LITE (bare) none, LOW about half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** Re-draws the meshes for the tier (the life hook calls it once, when the walk starts). */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === RB.bark || o.name === RB.stone) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
