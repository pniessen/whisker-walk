// Harvest Hollow beauty pass: rock and bark. The TEXTURE of what stands there, in two merged meshes (bark, stones), no collider, no light, no motion (so reduced motion is the same still frame).
//   Trunks (the biggest thing of this theme): the orchard trees, the oak and the ring trees nearest the paths each get their own skin, one round tube a hair outside the plain trunk: furrows and ridges in its shape and
//   vertex colour, rounded root flares sinking into the grass, a damp mossy north foot and grey-green and orange lichen on the sunny ridges, such as an old orchard really wears. No strips or spikes stuck on. Burrow: a doorway
//   of fitted fieldstones and mossy fieldstones against the mound and the oak, as a farm hollow glacial stones really are. Seeded only (hash01), nothing in the way.
// Part of the lazy stage: hollowstageb.js calls draw; the life hook calls thin() with the tier (LOW keeps about half, LITE none). No random number, no clock.
import * as THREE from 'three';
import * as P from './hollowplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js'; import * as LM from './hollowlandmark.js';

export const RB = Object.freeze({ trees: 21, rich: 6, oakAround: 16, oakRings: 8, richAround: 12, richRings: 7, plainAround: 9, plainRings: 4, fieldstones: 12, voussoirs: 8, bark: 'hollow-rb:bark', stone: 'hollow-rb:stones' });

let barkMap = /** @type {THREE.DataTexture | null} */ (null);
/** The small painted bark map (64 x 128, tiling): long fissures that break and restart, pale plates between them, a little grain. Made from numbers, no canvas, no random. */
function barkTexture() {
  if (barkMap) return barkMap;
  const W = 64, Ht = 128, d = new Uint8Array(W * Ht * 4);
  for (let y = 0; y < Ht; y++) for (let x = 0; x < W; x++) {
    const col = Math.floor(x / 8), within = x % 8, seg = Math.floor((y + hash01(col, 1, 401) * 40) / 32) % 4;
    const live = hash01(col, seg, 402) > 0.28; // a fissure runs here for this length, then stops
    const wob = Math.round((hash01(col, Math.floor(y / 6) % 21, 403) - 0.5) * 2); // it wanders a texel either way
    const crack = live && Math.abs(within - 3 - wob) <= (hash01(col, seg, 404) > 0.5 ? 1 : 0);
    let v = 0.78 + 0.22 * (hash01(col, seg, 405) - 0.5) + 0.12 * (hash01(x, y, 406) - 0.5);
    if (crack) v = 0.3 + 0.1 * hash01(x, y, 407);
    else if (within === 2 || within === 4) v *= 0.82; // the shadowed lips of a fissure
    const i = (y * W + x) * 4;
    d[i] = Math.round(255 * v); d[i + 1] = Math.round(255 * v * 0.94); d[i + 2] = Math.round(255 * v * 0.86); d[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(d, W, Ht, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return (barkMap = tex);
}

const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);
const FURROW = new THREE.Color(0x4a3220), RIDGE = new THREE.Color(0xc4a37c), MOSS = new THREE.Color(0x5a7a2e), GREY = new THREE.Color(0xa8b296), ORANGE = new THREE.Color(0xc99a3a), DAMP = new THREE.Color(0x2c2016);

/** The trunks that get the new skin: the oak first, then the orchard's and the ring's trees nearest the paths (they fill the picture from the walk). */
export function chosenTrunks() {
  const all = [...P.orchardTrees().map((t) => ({ x: t.x, z: t.z, s: t.s })), ...P.ringTrees().map((t) => ({ x: t.x, z: t.z, s: t.s }))];
  return all.sort((a, b) => P.pathGap(a.x, a.z) - P.pathGap(b.x, b.z)).slice(0, RB.trees);
}

/**
 * The trunk's own surface: one round tube, a hair outside the plain trunk, with the bark in its shape and colour. Furrows and ridges alternate round it (and change places as it climbs, so the fissures
 * wander and fork), the foot spreads into rounded root flares that sink into the grass, the shaded north foot is damp and mossy, and a few ridges wear grey-green and orange lichen. Local coordinates (the trunk's middle at the origin).
 * @param {number} s @param {number} x @param {number} z @param {number} around @param {number} rings
 */
function trunkSkin(s, x, z, around, rings) {
  const H = rings === 4 ? [-0.06, 0.22, 1.1, 2.4] : rings === 7 ? [-0.06, 0.16, 0.5, 1.0, 1.55, 2.05, 2.4] : [-0.06, 0.12, 0.34, 0.65, 1.05, 1.5, 1.95, 2.4];
  const base = hash01(x, z, 11) * Math.PI * 2, lobes = 4 + Math.floor(hash01(x, z, 12) * 2), lobeAt = hash01(x, z, 13) * Math.PI * 2;
  const pos = [], col = [], idx = [], uvs = [], c = new THREE.Color();
  for (let r = 0; r < H.length; r++) {
    const h = H[r] * s, R = s * (0.32 - 0.12 * (Math.max(h, 0) / (2.4 * s)));
    const shift = hash01(Math.floor(H[r] * 2.5), Math.round(x * 3 + z * 7), 14) < 0.5 ? 0 : 1; // the fissure pattern changes place with height
    for (let i = 0; i < around; i++) {
      const th = base + (i / around) * Math.PI * 2;
      const lobe = Math.pow(Math.max(0, Math.cos(lobes * 0.5 * (th - lobeAt))), 2), flare = 1 + 0.38 * lobe * Math.exp(-Math.max(h, 0) / (0.5 * s)) + 0.14 * Math.exp(-Math.max(h, 0) / (0.2 * s));
      const furrow = (i + shift + (hash01(i, r, Math.round(x * 5 + z * 3)) < 0.18 ? 1 : 0)) % 3 === 0 && r > 0; // the odd run where two ridges meet
      const wob = 0.015 * (hash01(i, r, 15 + Math.round(x + z)) - 0.5);
      const k = (r === 0 ? 1.0 : furrow ? 0.995 : 1.16) + wob;
      pos.push(Math.sin(th) * R * flare * k, h - 1.2 * s, Math.cos(th) * R * flare * k);
      c.copy(furrow ? FURROW : RIDGE).lerp(RIDGE, furrow ? 0.12 * hash01(i, r, 16) : 0).multiplyScalar(0.92 + 0.16 * hash01(i, r, 17));
      const north = Math.max(0, -Math.cos(th)); // the shaded side (-z)
      const low = Math.max(0, 1 - h / (0.5 * s));
      c.lerp(DAMP, 0.3 * low); // damp, dark foot
      c.lerp(MOSS, Math.min(0.85, north * north * low * 1.05) * (0.7 + 0.3 * hash01(i, r, 18)));
      if (!furrow && north < 0.4 && h > 0.5 * s && h < 2.0 * s && hash01(i, r, Math.round(x * 2 + z)) < 0.2) c.lerp(hash01(i, r, 19) < 0.65 ? GREY : ORANGE, 0.55); // lichen on the sunny ridges
      col.push(c.r, c.g, c.b);
    }
  }
  for (let r = 0; r < H.length - 1; r++) {
    for (let i = 0; i < around; i++) {
      const a = r * around + i, b = r * around + ((i + 1) % around), d = (r + 1) * around + i, e = (r + 1) * around + ((i + 1) % around);
      idx.push(a, b, d, b, e, d);
      const u0 = (i / around) * 2, u1 = ((i + 1) / around) * 2, v0 = H[r] * 1.1, v1 = H[r + 1] * 1.1; // two turns of the bark map round the trunk, a turn of it per 0.9 m of height
      uvs.push(u0, v0, u1, v0, u0, v1, u1, v0, u1, v1, u0, v1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const out = g.toNonIndexed();
  g.dispose();
  out.setAttribute('color', new THREE.Float32BufferAttribute(col.length ? expand(col, idx) : [], 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return out;
}

/** Vertex colours for a non-indexed copy: one per index entry, in order. */
function expand(/** @type {number[]} */ col, /** @type {number[]} */ idx) {
  const out = /** @type {number[]} */ ([]);
  for (const v of idx) out.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]);
  return out;
}

/** @param {K.Kit} kit @param {THREE.Material} mat */
function drawTrunk(kit, mat, /** @type {{ x: number, z: number, s: number }} */ t, /** @type {number} */ i, oak = false) {
  const { x, z, s } = t, lean = (hash01(x, z, 7) - 0.5) * 0.12;
  const rich = i < RB.rich;
  const g = oak ? trunkSkin(s, x, z, RB.oakAround, RB.oakRings) : rich ? trunkSkin(s, x, z, RB.richAround, RB.richRings) : trunkSkin(s, x, z, RB.plainAround, RB.plainRings);
  kit.put('bark', mat, K.place(g, x, 1.2 * s, z, { roll: lean }));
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
  const F = LM.doorFrame(), R = F.R + 0.16; // on the door's own slope (hollowlandmark.js)
  for (let k = 0; k < RB.voussoirs; k++) {
    const a = -0.2 + (k / (RB.voussoirs - 1)) * (Math.PI + 0.4), r = 0.15 + 0.03 * hash01(k, 1, 310), keystone = k === 3 || k === 4;
    const g = K.blob(0, 0, 0, keystone ? r * 1.15 : r, 320 + k, { detail: 0, squash: 1 });
    kit.put('stones', M.paint, K.paint(K.place(g, ...LM.onDoor(Math.cos(a) * R, Math.sin(a) * R, -0.12), { sz: 1.05, pitch: -F.phi }), k % 2 ? 0x938a76 : 0xa59b82, hash01(k, 2, 311) - 0.5));
  }
  for (const side of [-1, 1]) { // the jamb stones at the feet of the arch, 
    kit.put('stones', M.paint, K.paint(K.place(K.blob(0, 0, 0, 0.17, 330 + side, { detail: 0, squash: 1 }), ...LM.onDoor(side * (R + 0.06), -0.5, -0.1), { sx: 1.1, sy: 1.0, sz: 1.0, pitch: -F.phi }), 0x8c8574, side * 0.3));
  }
}

/** @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const M = K.hollowMaterials(), kit = K.createKit('hollow-rb'), bm = /** @type {THREE.MeshStandardMaterial} */ (M.paint).clone();
  bm.map = barkTexture(); // the bark map: it multiplies the vertex colours
  chosenTrunks().forEach((t, i) => { if (keep(i, level)) drawTrunk(kit, bm, t, i); });
  drawTrunk(kit, bm, P.GREAT_OAK, 0, true); // the oak and the doorway keep their detail on LOW (one tree, one door)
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
    if (o.name === RB.bark || o.name === RB.stone) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); if (o.name === RB.bark) /** @type {THREE.Material} */ (m.material).dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
