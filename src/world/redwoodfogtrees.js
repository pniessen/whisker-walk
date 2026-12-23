// REDWOOD FOG: THE REDWOODS (the look pass). A trunk is one lathe of rings round its foot, every point pushed in or out: long ridges of bark with deep
// furrows between them, buttress lobes swelling the foot, a burnt hollow on a few, moss on the side away from the light, all easing into the fog above head
// height. Buttress roots run out into the litter; a few trunks stand in family rings past the edges (outside the bounds, so no collider changes); an
// occasional low branch holds a few sprays of needles. Every number is hash01 of the trunk's own place: the same grove every walk. No clock, no Math.random.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './redwoodfogplan.js';
import { hash01 } from './hashmath.js';
import { smoothstep } from './dressing.js';

const L = P.LOOK;
const TAU = Math.PI * 2;
const H = 36; // a trunk's drawn height (the fog has it long before the top)
const NEAR = { sides: 24, rings: [-0.2, 0.25, 0.6, 1.1, 1.8, 2.7, 4, 6, 9, 14, 22, H] }; // the trunks she walks round: fine rings at the foot
const FAR = { sides: 16, rings: [-0.2, 0.8, 2.4, 6, 14, H] }; // the trunks in the fog
const MOSS_A = -Math.PI / 2; // the mossy side (the side facing -z, away from the light)
const RIDGE = 0x9a6c50, FURROW = 0x4e2a1c, CHAR = 0x2b211c, MOSS = 0x5d7d44, NEEDLE = 0x3d5a36;
const _c = new THREE.Color(), _r = new THREE.Color(), _f = new THREE.Color(), _m = new THREE.Color(), _k = new THREE.Color(), _n = new THREE.Color();

/** @typedef {{ hollow?: number | null, lobes?: number, fog?: [number, number], door?: { a: number, k: number } | null }} TrunkOpts */
/**
 * One redwood's column (non-indexed, painted, ready for the kit). `hollow`: the angle a burnt hollow faces (null for none). Radius r at the foot.
 * @param {number} x @param {number} z @param {number} r @param {number} salt @param {{ sides: number, rings: number[] }} spec @param {TrunkOpts} opts
 */
export function trunkGeometry(x, z, r, salt, spec, { hollow = null, lobes = 5, fog = [4, 24], door = null } = {}) {
  const { sides, rings } = spec;
  const pos = new Float32Array(sides * rings.length * 3), col = new Float32Array(sides * rings.length * 3);
  const lobe0 = hash01(x, z, salt + 1) * TAU, twist = (hash01(x, z, salt + 2) - 0.5) * 0.25;
  _r.setHex(RIDGE); _f.setHex(FURROW); _m.setHex(MOSS); _k.setHex(CHAR); _n.setHex(L.horizon);
  const charred = hollow !== null || hash01(x, z, salt + 3) < 0.3; // fire scars: the hollow trees, and a few more
  rings.forEach((y, j) => {
    const up = Math.max(0, y);
    const taper = 1 - 0.22 * Math.min(1, up / H), flare = 0.16 * Math.exp(-up / 1.4), buttress = 0.3 * Math.exp(-up / 1.1); // the foot stays inside the tree's collider
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU + twist * (up / H);
      const furrow = i % 2 ? 0.07 + 0.06 * hash01(i, salt, 7) : -0.02 * hash01(i, salt, 8); // long ridges: the odd columns sink, the full height
      const lb = Math.max(0, Math.cos(lobes * (a - lobe0))) ** 4; // the buttress lobes swelling the foot
      let k = taper * (1 + flare + buttress * lb - furrow * (1 + flare));
      if (door) k = Math.max(k, door.k * smoothstep(0.7, 0.3, Math.abs(Math.atan2(Math.sin(a - door.a), Math.cos(a - door.a)))) * smoothstep(1.9, 1.3, up)); // a swell of bark the little door sits in
      let burn = 0;
      if (hollow !== null) { // a burnt hollow: the wall pushed deep in, below 2.6 m, on the side it faces
        const da = Math.atan2(Math.sin(a - hollow), Math.cos(a - hollow));
        const w = smoothstep(0.75, 0.25, Math.abs(da)) * smoothstep(2.9, 1.6, up) * smoothstep(-0.3, 0.3, up);
        k *= 1 - 0.5 * w;
        burn = Math.max(w, smoothstep(0.95, 0.5, Math.abs(da)) * smoothstep(3.4, 2.4, up));
      }
      const o = (j * sides + i) * 3;
      pos[o] = x + Math.cos(a) * r * k; pos[o + 1] = y; pos[o + 2] = z + Math.sin(a) * r * k;
      _c.copy(i % 2 ? _f : _r).lerp(_f, 0.25 * hash01(i, j, salt + 9)); // the ridges weather pale, the furrows stay deep red-brown
      if (charred) burn = Math.max(burn, 0.75 * smoothstep(1.6, 0.4, up) * smoothstep(0.55, 0.8, hash01(i >> 1, salt, 10)));
      _c.lerp(_k, burn);
      const mossy = Math.max(0, Math.cos(a - MOSS_A)) ** 2 * smoothstep(6.5, 0.8, up) * (0.55 + 0.35 * hash01(i, j, salt + 11));
      _c.lerp(_m, mossy * (1 - burn));
      _c.lerp(_n, smoothstep(fog[0], fog[1], up));
      col[o] = _c.r; col[o + 1] = _c.g; col[o + 2] = _c.b;
    }
  });
  /** @type {number[]} */ const idx = [];
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + ((i + 1) % sides), c = a + sides, d = b + sides;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals(); // shared round the column: the ridges shade soft
  const out = g.toNonIndexed();
  g.dispose();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

/** Buttress roots running out of the foot and down into the litter (they end inside her ring path's inner edge, low enough to read as ground). */
function roots(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt) {
  const n = 6 + Math.floor(hash01(x, z, salt + 20) * 3), a0 = hash01(x, z, salt + 1) * TAU;
  for (let k = 0; k < n; k++) {
    const a = a0 + (k * TAU) / n + (hash01(k, salt, 21) - 0.5) * 0.5, len = 0.9 + r * 0.25 + hash01(k, salt, 22) * 0.7, thick = 0.22 + r * 0.06;
    const g = new THREE.ConeGeometry(thick, len, 5, 1);
    g.rotateZ(-Math.PI / 2 - 0.16); // lying out along +x, its tip dipping under the litter
    g.translate(r * 0.86 + len / 2, 0.06, 0);
    g.rotateY(-a);
    g.translate(x, 0, z);
    g.computeBoundingBox();
    g.translate(0, 0.28 - (g.boundingBox?.max.y ?? 0), 0); // sunk so its back stays paw-high: a ridge she steps over, not a log she stands in
    kit.put('trunks', M.paint, K.paint(g, k % 3 ? FURROW : 0x6a4a30, hash01(k, salt, 23) * 2 - 1), { noCast: true });
  }
}

/** An occasional low branch: a crooked limb out of the trunk with a few flat sprays of needles drooping from it. */
function branch(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ salt) {
  const len = 2.6 + hash01(x, z, salt + 30) * 1.6, droop = 0.18;
  const g = new THREE.CylinderGeometry(0.05, 0.14, len, 5, 1, true);
  g.rotateZ(-Math.PI / 2 + droop);
  g.translate(r * 0.78 + len / 2, y, 0);
  g.rotateY(-a);
  g.translate(x, 0, z);
  const fade = smoothstep(4, 26, y) * 0.8;
  _c.setHex(0x5e3f2a).lerp(_n.setHex(L.horizon), fade);
  kit.put('trunks', M.paint, K.paint(g, _c.getHex(), 0), { noCast: true });
  _c.setHex(NEEDLE).lerp(_n.setHex(L.horizon), fade);
  for (let k = 0; k < 4; k++) { // sprays along the limb, flat and drooping
    const t = 0.35 + k * 0.2, d = r * 0.78 + len * t, sy = y - Math.sin(droop) * len * t - 0.15;
    const s = K.blob(0, 0, 0, 0.55 + 0.25 * hash01(k, salt, 31), salt + k * 3, { detail: 0, squash: 0.28 });
    s.scale(1.5, 1, 1.1);
    s.rotateY(-a + (hash01(k, salt, 32) - 0.5) * 0.6);
    s.translate(x + Math.cos(a) * d, sy, z + Math.sin(a) * d);
    kit.put('trunks', M.paint, K.paint(s, _c.getHex(), hash01(k, salt, 33) * 2 - 1), { noCast: true });
  }
}

/** A near trunk (one she walks round): the fine column, its roots, and now and then a low branch. */
export function nearTrunk(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, /** @type {number | null} */ hollow = null, /** @type {number | null} */ doorA = null) {
  kit.put('trunks', M.paint, trunkGeometry(x, z, r * 0.76, salt, NEAR, { hollow, door: doorA === null ? null : { a: doorA, k: 1 / 0.76 } })); // drawn thinner than her collider, so the buttressed foot reaches it and never past it
  roots(kit, M, x, z, r, salt);
  if (hash01(x, z, salt + 40) < 0.5) branch(kit, M, x, z, r * 0.82, 6 + hash01(x, z, salt + 41) * 3, hash01(x, z, salt + 42) * TAU, salt);
}

/** A far trunk (in the fog past the edges): a coarser column; a hollow on some, a low branch on fewer. */
export function farTrunk(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt) {
  const hollow = hash01(x, z, salt + 50) < 0.2 ? hash01(x, z, salt + 51) * TAU : null;
  kit.put('trunks', M.paint, trunkGeometry(x, z, r, salt, FAR, { hollow, lobes: 4, fog: [2, 18] }));
  if (hash01(x, z, salt + 52) < 0.22) branch(kit, M, x, z, r * 0.85, 5 + hash01(x, z, salt + 53) * 4, Math.atan2(-z, -x) + (hash01(x, z, salt + 54) - 0.5), salt);
}

/** The family rings: young trunks grown in a circle round where an old one stood (its burnt stump still in the middle), all past the bounds' edges. */
export const FAMILY_RINGS = Object.freeze([
  Object.freeze({ x: -56, z: 12, r: 3.4, n: 6 }), // west, beyond the landing
  Object.freeze({ x: 8, z: 46, r: 3.0, n: 5 }), // north, beyond the Big Trees
  Object.freeze({ x: 56, z: -16, r: 3.6, n: 7 }), // east, beyond the cabin's trail
  Object.freeze({ x: -22, z: -46, r: 3.2, n: 6 }), // south, beyond the door tree
]);
export function familyRings(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  FAMILY_RINGS.forEach((f, ri) => {
    for (let k = 0; k < f.n; k++) {
      const a = (k * TAU) / f.n + hash01(ri, k, 60) * 0.5, rr = f.r * (0.85 + 0.3 * hash01(ri, k, 61));
      farTrunk(kit, M, f.x + Math.cos(a) * rr, f.z + Math.sin(a) * rr, 0.65 + 0.5 * hash01(ri, k, 62), 300 + ri * 10 + k);
    }
    const stump = new THREE.CylinderGeometry(f.r * 0.55, f.r * 0.62, 0.9, 10, 1, true); // the parent's ring of charred wood, open in the middle
    kit.put('trunks', M.paint, K.paint(K.place(stump, f.x, 0.4, f.z), CHAR, 0.4), { noCast: true });
  });
}
