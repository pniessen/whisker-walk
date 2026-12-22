// =============================================================================
// THE NIGHT MARKET'S FIRST VIEW (beauty pass). What fills the picture on arrival is the two tenement walls of the gate lane: plain 4 m slabs with a strip of sky over them. They get a second storey that leans out over the
// lane on a timber beam (a jetty), with a tiled roof edge, brackets, lit windows and open shutters; the lit windows below get open shutters too (along the main lane's near wall as well); and the gate's two posts get stone
// footings and a rope collar so they stand on the lane instead of poking through it. Everything is a plain box or quad laid on faces that already stand (no collider, no light, no shadow), in TWO merged meshes:
// 'nightmarket:front' (lit, vertex colours) and 'nightmarket:frontglow' (the window glass, unlit, like the stage's own painted windows). The seeded hash is the only chance: no clock, so reduced motion is the same still frame.
// The pieces come in numbered SETS (one house length with its windows, or one post's dressing); LOW draws the even sets, LITE none (`frontTier`). Part of the lazy stage; nothing here runs at start-up.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './nightmarketplan.js';

/** The triangle ceiling for both meshes together (a test holds it). */
export const FRONT_MAX_TRIS = 1500;
const PLASTER = [0x54464e, 0x4a4256, 0x56463e, 0x424c56]; // the upper storeys' plaster: the blocks' own four wall colours, so a second storey is the same house, not a lighter one
const TIMBER = 0x2c2018, TILE = 0x4a3640, ROPE = 0x8a7450, STONE = 0x4e484c;
const SHUTTER = [0x2e6a5a, 0x987030, 0x723a2e, 0x3a5878, 0x587240]; // weathered teal, ochre, brick, blue, green
const GLASS = [0xffb040, 0xff9a30, 0xffc860];
const SEG = 4.8; // one house length, metres

/** @typedef {{ set: number, glow: boolean, x: number, y: number, z: number, pos: number[], nor: number[], rgb: number[] }} Piece */
/** One wall face: starts at (sx, sz), runs `len` metres along d = (nz, -nx), faces the lane along n; `upper` gives it a second storey; `win` lists the world spots of the lit windows already on it. */
const FACES = Object.freeze([
  { sx: -3.4, sz: 29.4, nx: 1, nz: 0, len: 19, upper: true, rows: [-3.4, 10.1, -3.4, 29.5, 8] }, // the gate lane's west wall (the stage's windowRow: from, to, how many)
  { sx: 3.4, sz: 10.6, nx: -1, nz: 0, len: 19, upper: true, rows: [3.4, 10.1, 3.4, 29.5, 8] }, // its east wall
  { sx: -9, sz: 2.4, nx: 0, nz: 1, len: 22, upper: false, rows: [-10.1, 2.4, 13.9, 2.4, 10] }, // the main lane's north wall, behind the stalls
]);

const _c = new THREE.Color();
const frameMatrix = (/** @type {{ sx: number, sz: number, nx: number, nz: number }} */ f) => new THREE.Matrix4().makeBasis(new THREE.Vector3(f.nz, 0, -f.nx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(f.nx, 0, f.nz)).setPosition(f.sx, 0, f.sz);

/** Adds the geometry `g` (placed in the face's frame: u along the wall, v up, w off the wall toward the lane), moved to the world by `fm`, painted `hex`, as a piece of `set`. */
function put(/** @type {Piece[]} */ out, /** @type {number} */ set, /** @type {boolean} */ glow, /** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Matrix4} */ fm, /** @type {number} */ hex, /** @type {number} */ jit = 0) {
  const ng = g.index ? g.toNonIndexed() : g;
  ng.applyMatrix4(fm);
  const p = /** @type {Float32Array} */ (ng.attributes.position.array), n = /** @type {Float32Array} */ (ng.attributes.normal.array);
  _c.setHex(hex);
  if (jit) _c.offsetHSL(0, 0, jit * 0.04);
  const k = p.length / 3;
  /** @type {number[]} */
  const rgb = [];
  for (let i = 0; i < k; i++) rgb.push(_c.r, _c.g, _c.b);
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < p.length; i += 3) { x += p[i]; y += p[i + 1]; z += p[i + 2]; }
  out.push({ set, glow, x: x / k, y: y / k, z: z / k, pos: Array.from(p, (v) => Math.round(v * 1000) / 1000), nor: Array.from(n), rgb });
  if (ng !== g) ng.dispose();
  g.dispose();
}
/** A box of size `s` centred at `at` in the face's frame, swung `yaw` about the vertical (about its own hinge edge if `pivot` is given). */
function box(/** @type {Piece[]} */ out, /** @type {number} */ set, /** @type {THREE.Matrix4} */ fm, /** @type {number[]} */ s, /** @type {number[]} */ at, /** @type {number} */ hex, /** @type {{ yaw?: number, jit?: number, pivot?: number }} */ o = {}) {
  const g = new THREE.BoxGeometry(s[0], s[1], s[2]);
  if (o.pivot) g.translate(o.pivot, 0, 0);
  g.rotateY(o.yaw ?? 0);
  g.translate(at[0], at[1], at[2]);
  put(out, set, false, g, fm, hex, o.jit ?? 0);
}
const quad = (/** @type {Piece[]} */ out, /** @type {number} */ set, /** @type {THREE.Matrix4} */ fm, /** @type {number} */ w, /** @type {number} */ h, /** @type {number[]} */ at, /** @type {number} */ hex, /** @type {boolean} */ glow, /** @type {number} */ jit = 0) =>
  put(out, set, glow, new THREE.PlaneGeometry(w, h).translate(at[0], at[1], at[2]), fm, hex, jit);

/** An open pair of shutters round a window centred at u, height v, `w` off the wall: two boxes hinged at the window's edges and swung out. */
function shutters(/** @type {Piece[]} */ out, /** @type {number} */ set, /** @type {THREE.Matrix4} */ fm, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ w, /** @type {number} */ hex, /** @type {number} */ hw, /** @type {number} */ h) {
  for (const s of [-1, 1]) for (const side of [1, -1]) { // each leaf is two thin plates back to back (4 triangles), the inner one a shade darker
    const g = new THREE.PlaneGeometry(0.34, h);
    g.translate(s * 0.17, 0, 0); g.rotateY(side < 0 ? Math.PI : 0); g.rotateY(-s * 0.95); g.translate(u + s * hw, v, w + (side < 0 ? -0.01 : 0));
    put(out, set, false, g, fm, hex, side < 0 ? -1.5 : s);
  }
}
/** A hanging banner on a pole standing out from the wall at height `y`: plain cloth in one colour (no writing, no picture), seen from along the lane. */
function banner(/** @type {Piece[]} */ out, /** @type {number} */ set, /** @type {THREE.Matrix4} */ fm, /** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ hex) {
  box(out, set, fm, [0.05, 0.05, 1.0], [u, y, 0.55], TIMBER); // the pole
  const sh = new THREE.Shape([new THREE.Vector2(-0.36, 0), new THREE.Vector2(0.36, 0), new THREE.Vector2(0.36, -0.8), new THREE.Vector2(0, -0.62), new THREE.Vector2(-0.36, -0.8)]); // plain cloth with a swallow-tail foot
  for (const side of [1, -1]) {
    const g = new THREE.ShapeGeometry(sh).rotateY(side * Math.PI / 2).translate(u + side * 0.005, y - 0.04, 0.55);
    put(out, set, false, g, fm, hex, side * 0.5);
    put(out, set, false, new THREE.PlaneGeometry(0.72, 0.1).rotateY(side * Math.PI / 2).translate(u + side * 0.01, y - 0.1, 0.55), fm, TIMBER); // the sleeve the pole runs through
  }
}
/** A drainpipe down the wall with two clamps: a thin tube (5 sides). */
function pipe(/** @type {Piece[]} */ out, /** @type {number} */ set, /** @type {THREE.Matrix4} */ fm, /** @type {number} */ u) {
  put(out, set, false, new THREE.CylinderGeometry(0.055, 0.055, 4.3, 5, 1, true).translate(u, 2.15, 0.1), fm, 0x2e2c32);
}

/** The post dressing at the gate: a stone footing with a cap, and a rope collar high on the post. */
function gatePosts(/** @type {Piece[]} */ out, /** @type {number} */ first) {
  const G = P.GATE, fm = new THREE.Matrix4();
  [-1, 1].forEach((s, i) => {
    const x = G.x + s * (G.wide / 2), cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ y, /** @type {number} */ hex) => put(out, first + i, false, new THREE.CylinderGeometry(rt, rb, h, 8).translate(x, y, G.z), fm, hex);
    cyl(0.33, 0.42, 0.5, 0.25, STONE); // the footing, a worn plinth of the lane's own stone
    cyl(0.235, 0.235, 0.2, 2.9, ROPE); // the rope collar
  });
}

/** Every piece, ordered by set. Same numbers every call. */
export function frontPieces() {
  /** @type {Piece[]} */
  const out = [];
  let set = 0;
  for (const f of FACES) {
    const fm = frameMatrix(f), n = Math.round(f.len / SEG), seg = f.len / n, dx = f.nz, dz = -f.nx, base = set;
    for (let h = 0; h < n; h++) {
      const u0 = h * seg, cloth = [0x8a4a2c, 0x2c5668, 0x907030, 0x7e3c56][Math.floor(hash01(f.sx + 1, f.sz + h, 19) * 4)];
      box(out, base + h, fm, [seg - 0.06, 0.12, 0.12], [u0 + seg / 2, 3.5, 0.06], TIMBER); // the storey rail across the plain wall, under the banners
      banner(out, base + h, fm, u0 + seg * (0.35 + 0.3 * hash01(f.sz, h, 23)), 3.5, cloth);
      if (h % 2 === 1) pipe(out, base + h, fm, u0);
      if (!f.upper) continue;
      const uc = h * seg + seg / 2, s0 = base + h, tint = PLASTER[Math.floor(hash01(f.sx + f.nx, f.sz + h, 11) * PLASTER.length)];
      box(out, s0, fm, [seg - 0.06, 0.34, 0.62], [uc, 4.62, 0.27], TIMBER); // the jetty beam, over the old eaves
      box(out, s0, fm, [seg - 0.06, 2.4, 0.46], [uc, 6.0, 0.19], tint, { jit: (h % 3) - 1 }); // the upper storey, leaning out over the lane
      box(out, s0, fm, [seg + 0.1, 0.1, 1.15], [uc, 7.34, 0.5], TILE); // the roof's eave
      box(out, s0, fm, [0.1, 0.5, 0.42], [uc + seg / 2 - 0.35, 4.28, 0.2], TIMBER); // a bracket under the beam
      for (const s of [-1, 1]) {
        const uw = uc + s * 1.15, v = 5.9, w = 0.43;
        quad(out, s0, fm, 0.98, 1.22, [uw, v, w], TIMBER, false); // the dark frame behind the glass
        quad(out, s0, fm, 0.78, 1.0, [uw, v, w + 0.01], GLASS[(h + (s > 0 ? 1 : 0)) % GLASS.length], true, hash01(uw, f.sz, 5) - 0.5); // the lit window
        shutters(out, s0, fm, uw, v, w + 0.04, SHUTTER[Math.floor(hash01(uw, f.sz + h, 13) * SHUTTER.length)], 0.4, 1.18);
      }
    }
    const [ax, az, bx, bz, cnt] = f.rows; // the lit windows already on the wall below (the stage's windowRow: the same numbers), each with open shutters
    for (let i = 0; i < cnt; i++) {
      const t = (i + 0.5) / cnt, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (hash01(x, z, 7) <= 0.18) continue; // a dark one
      const u = (x - f.sx) * dx + (z - f.sz) * dz;
      if (u < 0.5 || u > f.len - 0.5) continue;
      shutters(out, base + Math.min(n - 1, Math.floor(u / seg)), fm, u, 2.3, 0.1, SHUTTER[Math.floor(hash01(x, z, 17) * SHUTTER.length)], 0.4, 1.0);
    }
    set += n;
  }
  gatePosts(out, set);
  return out;
}

export const triCount = (/** @type {Piece[]} */ pieces) => pieces.reduce((n, p) => n + p.pos.length / 9, 0);

const geometryOf = (/** @type {Piece[]} */ list) => {
  const g = new THREE.BufferGeometry(), pos = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), rgb = /** @type {number[]} */ ([]);
  for (const p of list) { pos.push(...p.pos); nor.push(...p.nor); rgb.push(...p.rgb); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
};
const tag = (/** @type {THREE.Mesh} */ m, /** @type {string} */ name, /** @type {number} */ even, /** @type {number} */ all) => {
  m.name = name; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
  Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true, front: { half: even, all } });
  return m;
};

/** Adds the two meshes to the scene: the pieces of the even sets first, then the odd ones, so LOW draws the first half of each. */
export function addFront(/** @type {THREE.Scene} */ scene) {
  const pieces = frontPieces();
  for (const [name, glow, mat] of /** @type {[string, boolean, THREE.Material][]} */ ([
    ['nightmarket:front', false, litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, emissive: 0x2a1e24 })],
    ['nightmarket:frontglow', true, new THREE.MeshBasicMaterial({ vertexColors: true })],
  ])) {
    const mine = pieces.filter((p) => p.glow === glow), even = mine.filter((p) => p.set % 2 === 0), odd = mine.filter((p) => p.set % 2 === 1);
    const g = geometryOf([...even, ...odd]);
    scene.add(tag(new THREE.Mesh(g, mat), name, even.reduce((n, p) => n + p.pos.length / 3, 0), g.attributes.position.count));
  }
}

/** What a tier draws: LITE (bare or rung 7 and up) none, LOW (name 'low' or rung 3 and up) the even sets, else all. Returns the fraction. */
export function frontTier(/** @type {THREE.Scene} */ scene, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  const k = !tier ? 1 : tier.bare === true || (tier.rung ?? 0) >= 7 ? 0 : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
  for (const name of ['nightmarket:front', 'nightmarket:frontglow']) {
    const m = scene.getObjectByName(name);
    if (!(m instanceof THREE.Mesh)) continue;
    m.visible = k > 0;
    m.geometry.setDrawRange(0, k === 0.5 ? m.userData.front.half : m.userData.front.all);
  }
  return k;
}
