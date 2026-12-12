import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 } from './warehouselook.js';
import { atlasCell, frontCell, ATLAS_W, ATLAS_H } from './marketparts.js';
import { STORY_SIGN_CELLS, STORY_TAG_CELLS } from './marketdetail.js';
import { STALLS, MILK_SHAFTS, AWNING, awningHeight, STALL_PROPS, RAIL_STACK, toStall, POLE_H } from './marketplan.js';

// =============================================================================
// THE MARKET'S STALLS, DRAWN (split out of market.js, docs/file-splitting.md section 6): one stall in its own group
// (drawStall), its awning, roof height, cart wheel and baskets, plus the kit and matrix helpers the rest of the
// square shares (market.js imports them from here). The plan is marketplan.js's; see market.js's header for the frame.
// =============================================================================

// A stall's shape (the plan's w x d is its footprint: counter at the front,
// the keeper behind it, the back shelf at the back).
const COUNTER_H = 0.9;
// (the awning's shape, AWNING, is the plan's: its perches stand on it)
// the stall's sign: a square board standing on the awning's front edge, `inset`
// back from it, its middle `lift` over the sheet there
const SIGN = Object.freeze({ size: 0.7, thick: 0.05, inset: 0.25, lift: 0.38 });

// Paint (vertex colours on one material).
export const WOOD = 0x8a6a48;
export const WOOD_DARK = 0x6e5038;
export const CRATE = 0xb08d5e;
const TOPBOARD = 0x7a5a3c;
const ICE = 0xdde9ee;
export const WICKER = 0xb08a52;
export const IRON = 0x34383c;

// Each stall's own look: its awning cell, its sign's picture cell, the
// painted counter front and what is on the counter.
const STALL_LOOK = Object.freeze({
  fish: { awning: 44, sign: STORY_SIGN_CELLS.fish, paint: 0x7fa3c4, goods: 'fish', valance: 50 },
  baker: { awning: 45, sign: STORY_SIGN_CELLS.baker, paint: 0xd9a03a, goods: [9], valance: 51 },
  cheese: { awning: 46, sign: STORY_SIGN_CELLS.cheese, paint: 0xe8d060, goods: [10], valance: 52 },
  milk: { awning: 47, sign: STORY_SIGN_CELLS.milk, paint: 0xa9cfe0, goods: 'churns', valance: 53 },
  flowers: { awning: 48, sign: STORY_SIGN_CELLS.flowers, paint: 0xe58fb4, goods: 'buckets', valance: 54 },
  fruit: { awning: 49, sign: STORY_SIGN_CELLS.fruit, paint: 0x7cb04e, goods: [6, 7], valance: 55 }, // beauty pass 2: bold awning cells 44-49, scalloped valances 50-55
  // 2026-11-22: atlas cells 18-21 (awnings), 22-25 (signs), 26-29 (goods)
  toys: { awning: 18, sign: 22, paint: 0x7a5aa8, goods: 'toys', front: 0, valance: 40 },
  plants: { awning: 19, sign: 24, paint: 0x3f7a5a, goods: 'plants', front: 1, valance: 41 },
  bric: { awning: 20, sign: 25, paint: 0xb87a3a, goods: 'bric', front: 2, valance: 42 },
  butcher: { awning: 21, sign: 23, paint: 0xe6d6c6, goods: 'meat', front: 3, valance: 43 },
});
// what sits in the baskets on each stall's trestle (produce cells)
const TRESTLE_GOODS = Object.freeze({ fish: 7, baker: 9, cheese: 10, milk: 6, flowers: 8, fruit: 6, toys: 26, plants: 28, bric: 39, butcher: 27 });
// the two displays the cloths go over at dusk, and the stalls whose crates are stacked
const CLOTHED = Object.freeze(['flowers', 'fruit']);
const STACKED = Object.freeze(['fish', 'baker', 'cheese']);

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
export const yawOf = (/** @type {(typeof STALLS)[number]} */ s) => Math.atan2(s.face.x, s.face.z);
export const pl = (/** @type {number} */ lx, /** @type {number} */ lz) => [-lx, lz]; // plan-local -> group-local (the header)
const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
export function mat4(/** @type {number} */ x, /** @type {number} */ y, /** @type {number | undefined} */ z, /** @type {{ yaw?: number, pitch?: number, roll?: number, sx?: number, sy?: number, sz?: number }} */ { yaw = 0, pitch = 0, roll = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  _e.set(pitch, yaw, roll, 'YXZ');
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz));
}
const stallMatrix = (/** @type {(typeof STALLS)[number]} */ s) => mat4(s.at.x, 0, s.at.z, { yaw: yawOf(s) });

// UVs squeezed into one atlas cell, inset half a texel so no neighbour bleeds in.
function intoCell(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ cell) {
  const { u0, v0, u1, v1 } = atlasCell(cell);
  const pu = 0.5 / ATLAS_W;
  const pv = 0.5 / ATLAS_H;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + pu + uv.getX(i) * (u1 - u0 - 2 * pu), v0 + pv + uv.getY(i) * (v1 - v0 - 2 * pv));
  }
  uv.needsUpdate = true;
  return g;
}

const KEEP = ['position', 'normal', 'uv', 'aFlap'];
// A clone of `geo`, moved into place, with exactly the attributes a bucket
// merges (position, normal, uv, and color for a vertex-coloured material).
// `own`: keep the geometry's own vertex colours (a flower's petals and middle).
function prep(/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Matrix4 | null} */ matrix, { color = null, cell = null, own = false } = /** @type {{ color?: number | null, cell?: number | null, own?: boolean }} */ ({})) {
  const g = geo.clone();
  for (const k of Object.keys(g.attributes)) if (!KEEP.includes(k) && !(own && k === 'color')) g.deleteAttribute(k);
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  g.clearGroups();
  if (cell != null) intoCell(g, cell);
  if (matrix) g.applyMatrix4(matrix);
  if (color != null) {
    const c = new THREE.Color(color);
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }
  return g;
}

// The kit: pieces by bucket (a material and whether it casts), one merged mesh each.
export function makeKit(/** @type {string} */ prefix) {
  const buckets = new Map();
  return {
    put(/** @type {string} */ key, /** @type {THREE.MeshStandardMaterial} */ mat, /** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Matrix4 | null} */ matrix, { color = null, cell = null, noCast = false, tag = null, own = false } = /** @type {{ color?: number | null, cell?: number | null, noCast?: boolean, tag?: Record<string, unknown> | null, own?: boolean }} */ ({})) {
      let k = buckets.get(key);
      if (!k) buckets.set(key, (k = { mat, noCast, tag, geos: [] }));
      k.geos.push(prep(geo, matrix, { color: mat.vertexColors && !own ? (color ?? 0xffffff) : null, cell, own }));
    },
    meshes() {
      return [...buckets.entries()].map(([key, k]) => {
        const geo = k.geos.length === 1 ? k.geos[0] : mergeGeometries(k.geos, false);
        if (!geo) throw new Error(`market: could not merge ${prefix}:${key}`);
        if (k.geos.length > 1) for (const g of k.geos) g.dispose();
        geo.computeBoundingSphere();
        const m = new THREE.Mesh(geo, k.mat);
        m.name = `${prefix}:${key}`;
        m.castShadow = !k.noCast;
        m.receiveShadow = true;
        if (k.noCast) m.userData.noCast = true;
        if (k.tag) Object.assign(m.userData, k.tag);
        return m;
      });
    },
  };
}

// An awning's valance: the striped flap hanging from its front edge, so the
// stripes read from a cat's height too. A strip across x (-sx/2..sx/2) at z,
// its top following the sheet's sagging edge (yTop(x)), `h` deep, its stripes
// (UVs across one cell) running down it; scalloped along the bottom.
export function valance(/** @type {number} */ sx, /** @type {number} */ z, /** @type {(x: number) => number} */ yTop, /** @type {number} */ h, n = 8) {
  const pos = [];
  const uv = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const x = (s - 0.5) * sx;
    const y = yTop(x);
    const scallop = i % 2 ? 0.05 : 0;
    pos.push(x, y, z, x, y - h + scallop, z);
    uv.push(s, 1, s, 0);
  }
  const idx = [];
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The beauty pass's valance (the four new stalls): a flap `h` deep with a real scalloped hem, one
// scallop to each stripe (n of them, 4 segments each); its top follows the sheet's edge, three
// rows of vertices (top, the trim band's top, the hem) so the atlas cell's stripes run down it
// and its accent band follows the scallops. UVs 0..1 (the cell squeezes them: valancePixel).
function scallopValance(/** @type {number} */ sx, /** @type {number} */ z, /** @type {(x: number) => number} */ yTop, /** @type {number} */ h, n = 8, SEG = 4) {
  const cols = n * SEG;
  const depth = 0.09;
  const bandH = 0.1;
  const pos = [];
  const uv = [];
  for (let i = 0; i <= cols; i++) {
    const f = i / cols;
    const x = (f - 0.5) * sx;
    const k = i / SEG;
    const l = i === cols ? 1 : k - Math.floor(k);
    const arc = Math.sqrt(Math.max(0, 1 - (2 * l - 1) ** 2));
    const yb = yTop(x) - h + depth * (1 - arc);
    pos.push(x, yTop(x), z, x, yb + bandH, z, x, yb, z);
    uv.push(f, 1, f, 0.28, f, 0);
  }
  const idx = [];
  for (let i = 0; i < cols; i++) {
    for (let r = 0; r < 2; r++) { const a = i * 3 + r; idx.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// The awning sheet's height at a group-local point (its sag and slope, as
// marketparts.js makes it, scaled by AWNING.rise about AWNING.y).
function awningGeom(/** @type {{ w: number; d: number; }} */ s) {
  const sx = s.w + AWNING.over;
  const z0 = -s.d / 2 - AWNING.back;
  const z1 = s.d / 2 + AWNING.front;
  const sz = z1 - z0;
  const cz = (z0 + z1) / 2;
  const yAt = (/** @type {number} */ x, /** @type {number} */ z) => awningHeight(s, -x, z); // group-local x is the plan's -lx (pl)
  return { sx, sz, cz, z1, yAt };
}

// The highest point of a stall's roof: its sign's top edge, or the awning's
// back edge (the sheet's highest line) if that were higher. The lanterns and
// the valance hang below the front edge. marketlive.js floats the busy bubble
// over it (keepers[id].roof), so no awning or sign ever hides the tell.
export function stallRoof(/** @type {(typeof STALLS)[number]} */ s) {
  const awn = awningGeom(s);
  const sign = awn.yAt(0, awn.z1 - SIGN.inset) + SIGN.lift + SIGN.size / 2;
  return Math.max(sign, AWNING.y + AWNING.rise * 0.12 * 0.5);
}

// A cart's spoked wheel in a kit's frame: its centre at (x, r, z), its face
// to `side` (+1 +z, -1 -z): a dark rim, a pale disc set in it, four spokes and
// a hub. `wood` and `box` are the kit's painters, `wheel` the build's unit
// cylinder (base at 0).
export function cartWheel(/** @type {(geo: THREE.BufferGeometry, m: THREE.Matrix4, color?: number) => void} */ wood, /** @type {(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: number, o?: import('../types/worldprops.js').MatrixOpts) => void} */ box, /** @type {THREE.BufferGeometry} */ wheel, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ side, /** @type {number} */ r) {
  const face = (/** @type {number} */ dz, /** @type {number} */ rr, /** @type {number} */ t, /** @type {number} */ color) => wood(wheel, mat4(x, r, z + side * dz, { pitch: Math.PI / 2, sx: 2 * rr, sy: t, sz: 2 * rr }).multiply(mat4(0, -0.5, 0)), color);
  face(0, r, 0.06, WOOD_DARK); // the rim
  face(0.012, r * 0.8, 0.06, 0xc9a26e); // the wheel's pale face, inside the rim
  for (let k = 0; k < 4; k++) {
    box(x, r - 0.02, z + side * 0.05, 2 * r * 0.78, 0.04, 0.02, WOOD_DARK, { roll: (k * Math.PI) / 4 });
  }
  face(0.05, 0.07, 0.06, WOOD_DARK); // the hub
}

// --- one stall, in its own group at its plan spot
export function drawStall(/** @type {(typeof STALLS)[number]} */ s, /** @type {Pick<import('../types/worldprops.js').MarketBag, 'PARTS' | 'M' | 'paint' | 'barrel' | 'wheel' | 'disc' | 'quad' | 'lanterns' | 'poles' | 'basketKit' | 'packKit'>} */ { PARTS, M, paint, barrel, wheel, disc, quad, lanterns, poles, basketKit, packKit }) {
  const look = /** @type {Record<string, (typeof STALL_LOOK)[keyof typeof STALL_LOOK] & { front?: number }>} */ (STALL_LOOK)[s.id];
  const g = new THREE.Group();
  g.name = `marketStall:${s.id}`;
  g.userData.stall = s.id;
  g.position.set(s.at.x, 0, s.at.z);
  g.rotation.y = yawOf(s);
  const K = makeKit(`marketStall:${s.id}`);
  const wood = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Matrix4} */ m, color = WOOD) => K.put('paint', paint, geo, m, { color });
  const atlas = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Matrix4} */ m, /** @type {number} */ cell) => K.put('atlas', M.stall, geo, m, { cell, noCast: true });
  const metal = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Matrix4} */ m) => K.put('metal', M.metal, geo, m, { noCast: true });
  const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number | undefined} */ color, extra = {}) => wood(PARTS.crate, mat4(x, y, z, { sx: w, sy: h, sz: d, ...extra }), color);
  const W = s.w;
  const D = s.d;
  const cart = s.id === 'milk';
  const cd = cart ? 0.8 : Math.min(0.7, D * 0.4);
  const awn = awningGeom(s);
  const toWorld = stallMatrix(s);
  // small shapes for the beauty pass (the four new stalls): paint-coloured, in the stall's own kit
  const sz0 = -D / 2 + 0.15; // the back shelf's z
  // (a bulb is the kit's twenty-sided ball, 20 triangles, not the sphere's 80: the budget's)
  const bulb = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {number | undefined} */ color, extra = {}) => wood(PARTS.dome, mat4(x, y, z, { sx, sy, sz, ...extra }), color);
  // (a drum is a six-sided post unless `round`: 24 triangles, not the barrel's 48; the budget's)
  const drum = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {number | undefined} */ color, extra = {}, round = false) => wood(round ? barrel : PARTS.post, mat4(x, y, z, { sx, sy, sz, ...extra }), color);
  const dome = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {number | undefined} */ color) => wood(PARTS.dome, mat4(x, y, z, { sx, sy, sz }), color);
  // a price slate (coins, no words) leaning back on the counter's front edge at x
  const slate = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    const base = mat4(x, y, z, { pitch: -0.3 });
    wood(PARTS.crate, base.clone().multiply(mat4(0, 0, 0, { sx: 0.31, sy: 0.25, sz: 0.03 })), WOOD);
    atlas(quad, base.clone().multiply(mat4(0, 0.125, 0.018, { sx: 0.28, sy: 0.22 })), /** @type {Record<string, number>} */ (STORY_TAG_CELLS)[s.id] ?? 36); // beauty pass 4: a bright tag in each stall's own colour
  };
  // a counter lantern: a dark foot and a bulb that glows at dusk (the lantern mesh is shared)
  const glow = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    box(x, y, z, 0.12, 0.04, 0.12, WOOD_DARK);
    const p = new THREE.Vector3(x, y + 0.14, z).applyMatrix4(toWorld);
    lanterns.push({ x: p.x, y: p.y, z: p.z });
  };

  // posts: front and back at the footprint's corners; the plan's -x back post is the bunting's pole
  for (const lxs of [-1, 1]) {
    for (const lzs of [-1, 1]) {
      const [x, z] = pl(lxs * W / 2, lzs * D / 2);
      const pole = lzs < 0 && lxs < 0;
      const h = pole ? POLE_H : awn.yAt(x, z) - 0.01;
      wood(PARTS.post, mat4(x, 0, z, { sx: 0.1, sy: h, sz: 0.1 }), WOOD_DARK);
      if (pole) poles.push({ ...new THREE.Vector3(x, POLE_H, z).applyMatrix4(toWorld) });
    }
  }
  // the awning
  K.put('awning', M.awning, PARTS.awningSheet(look.awning), mat4(0, AWNING.y, awn.cz, { sx: awn.sx, sy: AWNING.rise, sz: awn.sz }), { tag: { awning: true } });
  {
    const flap = look.valance != null
      ? scallopValance(awn.sx, awn.z1, (/** @type {number} */ x) => awn.yAt(x, awn.z1) + 0.01, 0.32, 8, look.valance >= 50 ? 3 : 4)
      : valance(awn.sx, awn.z1, (/** @type {number} */ x) => awn.yAt(x, awn.z1) + 0.01, 0.26);
    K.put('awning', M.awning, flap, null, { cell: look.valance ?? look.awning });
    flap.dispose();
  }
  // the sign, standing on the awning's front edge, its picture both ways
  {
    const sz = awn.z1 - SIGN.inset;
    const sign = new THREE.BoxGeometry(SIGN.size, SIGN.size, SIGN.thick);
    atlas(sign, mat4(0, awn.yAt(0, sz) + SIGN.lift, sz), look.sign);
    sign.dispose();
  }
  // the lanterns: a string along the awning's front edge (every stall: the flower and fruit stalls' came in beauty pass 2)
  {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const lx = -W / 2 + 0.15 + (i * (W - 0.3)) / (n - 1);
      const z = awn.z1 + 0.03; // in front of the scalloped valance, hanging below its hem
      const p = new THREE.Vector3(lx, awn.yAt(lx, awn.z1) - 0.4 - 0.06 * Math.sin((Math.PI * i) / (n - 1)), z).applyMatrix4(toWorld);
      lanterns.push({ x: p.x, y: p.y, z: p.z, s: 1.9 });
    }
  }

  if (cart) {
    // the milk cart, its long side to the square (Task 6: it must read as a
    // cart from the front): a green body on four spoked wheels, two each
    // side, the shafts lying out from the end away from the hide down to the
    // cobbles (marketplan.js MILK_SHAFTS, solid), churns on top
    const bz = D / 2 - cd / 2;
    box(0, 0.42, bz, W, 0.53, cd, look.paint);
    box(0, 0.42, bz, W + 0.04, 0.05, cd + 0.04, WOOD_DARK); // the chassis rail
    box(0, 0.95, bz, W + 0.04, 0.04, cd + 0.04, TOPBOARD);
    for (const side of [-1, 1]) {
      const z = bz + side * (cd / 2 + 0.045);
      for (const wx of [-1, 1]) cartWheel(wood, box, wheel, wx * (W / 2 - 0.42), z, side, 0.36);
    }
    {
      // two poles, from the chassis at the cart's end (0.68 up) to their tips on the cobbles
      const [xm] = pl(MILK_SHAFTS.lx, 0); // their middle, over the plan's circle
      const rise = 0.62;
      const tilt = Math.sign(xm) * -Math.atan2(rise, MILK_SHAFTS.len);
      for (const dz of [-0.24, 0.24]) {
        wood(PARTS.box, mat4(xm, 0.06 + rise / 2, bz + dz, { roll: tilt, sx: Math.hypot(MILK_SHAFTS.len, rise), sy: 0.05, sz: 0.05 }), WOOD);
      }
      // the swingle-bar across their tips
      box(xm + Math.sign(xm) * (MILK_SHAFTS.len / 2 - 0.05), 0.02, bz, 0.05, 0.05, 0.6, WOOD_DARK);
    }
    for (let i = 0; i < 3; i++) {
      const x = -W / 2 + 0.45 + i * ((W - 0.9) / 2);
      metal(barrel, mat4(x, 0.99, bz, { sx: 0.3, sy: 0.42, sz: 0.3 }));
      metal(PARTS.bulb, mat4(x, 1.41, bz, { sx: 0.3, sy: 0.12, sz: 0.3 })); // the shoulder
      metal(barrel, mat4(x, 1.44, bz, { sx: 0.16, sy: 0.1, sz: 0.16 })); // the neck
      metal(barrel, mat4(x, 1.54, bz, { sx: 0.2, sy: 0.04, sz: 0.2 })); // the lid
    }
  } else {
    // the counter: a painted front with a board on top
    box(0, 0, D / 2 - cd / 2, W, COUNTER_H - 0.05, cd, look.paint);
    box(0, COUNTER_H - 0.05, D / 2 - cd / 2, W + 0.06, 0.05, cd + 0.06, TOPBOARD);
    // the beauty pass: a painted front (planks, rug, apron or cloth) in two halves of the atlas cell
    if (look.front != null) {
      const { u0, v0, u1, v1 } = frontCell(look.front);
      for (const hx of [-1, 1]) {
        const q = quad.clone();
        const uv = q.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
        K.put('front', M.front, q, mat4(hx * W / 4, (COUNTER_H - 0.05) / 2, D / 2 + 0.006, { sx: W / 2, sy: COUNTER_H - 0.05 }), { noCast: true });
        q.dispose();
      }
    }
    // the back shelf: two uprights, three boards, two crates on top
    const sz = -D / 2 + 0.15;
    for (const sx of [-1, 1]) box(sx * (W / 2 - 0.2), 0, sz, 0.06, 1.42, 0.3, WOOD);
    for (const y of [0.45, 0.95, 1.4]) box(0, y, sz, W - 0.35, 0.04, 0.3, WOOD);
    for (const sx of [-1, 1]) box(sx * (W / 4), 1.44, sz, 0.42, 0.28, 0.3, CRATE, { yaw: sx * 0.08 });
  }

  // what is on the counter
  const top = cart ? 0.97 : COUNTER_H;
  const cz = D / 2 - cd / 2;
  if (Array.isArray(look.goods)) {
    const n = Math.max(2, Math.floor((W - 0.3) / 0.6));
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + 0.15 + 0.3 + (i * (W - 0.9)) / (n - 1);
      const tilt = { yaw: 0, pitch: 0.28 };
      box(x, top, cz, 0.5, 0.16, cd - 0.15, CRATE, tilt);
      const m = mat4(x, top, cz, tilt).multiply(mat4(0, 0.15, 0, { pitch: -Math.PI / 2, sx: 0.46, sy: cd - 0.2 }));
      atlas(quad, m, look.goods[i % look.goods.length]);
    }
  } else if (look.goods === 'fish') {
    box(0, top, cz, W - 0.2, 0.05, cd - 0.1, ICE);
    for (let i = 0; i < 4; i++) {
      const x = -W / 2 + 0.5 + (i * (W - 1.0)) / 3;
      wood(PARTS.bulb, mat4(x, top + 0.08, cz + (i % 2 ? 0.08 : -0.08), { yaw: 0.3 - i * 0.2, sx: 0.36, sy: 0.08, sz: 0.11 }), 0x9aaebb);
    }
  } else if (look.goods === 'toys') {
    // a tray of toy blocks, a teddy, a pyramid of blocks, wool balls
    box(-0.55, top, cz, 0.6, 0.05, cd - 0.15, WOOD_DARK);
    atlas(quad, mat4(-0.55, top + 0.052, cz, { pitch: -Math.PI / 2 }).multiply(mat4(0, 0, 0, { sx: 0.56, sy: cd - 0.2 })), 26);
    bulb(0.02, top + 0.14, cz, 0.26, 0.28, 0.22, 0xb8793c); // the teddy: body, head, ears, snout, a bow
    bulb(0.02, top + 0.35, cz + 0.02, 0.2, 0.19, 0.18, 0xc8894a);
    for (const e of [-1, 1]) bulb(0.02 + e * 0.085, top + 0.46, cz + 0.02, 0.085, 0.085, 0.07, 0xb8793c);
    bulb(0.02, top + 0.33, cz + 0.12, 0.09, 0.07, 0.07, 0xf0dcb4);
    bulb(0.02, top + 0.255, cz + 0.1, 0.12, 0.05, 0.05, 0xd8433c);
    for (const [bx, by, bc, byaw] of [[0.5, 0, 0xd8433c, 0.2], [0.76, 0, 0x4a86b8, -0.15], [0.63, 0.19, 0xf2c94c, 0.1]]) box(bx, top + by, cz, 0.22, 0.19, 0.22, bc, { yaw: byaw });
    [[0.95, 0xc04a8a], [1.12, 0x4c9a52], [1.0, 0xf2c94c]].forEach(([bx, bc], i) => bulb(bx, top + 0.09 + (i === 2 ? 0.17 : 0), cz + (i === 2 ? 0 : (i ? -0.1 : 0.1)), 0.18, 0.18, 0.18, bc));
    slate(0.82, top, D / 2 - 0.12);
    glow(-W / 2 + 0.14, top, cz + 0.12);
    // up on the shelf: a toy drum, a duck, a small bear
    drum(-0.7, 0.99, sz0, 0.26, 0.2, 0.26, 0xd8433c);
    drum(-0.7, 1.19, sz0, 0.28, 0.025, 0.28, 0xf3ead2);
  } else if (look.goods === 'plants') {
    // pots of four sorts (leafy, flowering, a cactus, a tall one), a tray of seedlings
    const pot = (/** @type {number} */ x, /** @type {number} */ h) => { drum(x, top, cz, 0.24, h, 0.24, 0xb5622f, {}); drum(x, top + h - 0.04, cz, 0.29, 0.05, 0.29, 0xc9733a, {}); };
    pot(-1.0, 0.2);
    dome(-1.0, top + 0.34, cz, 0.3, 0.26, 0.3, 0x2f6a30);
    dome(-0.94, top + 0.42, cz + 0.02, 0.22, 0.2, 0.22, 0x3f8f4a);
    pot(-0.55, 0.18);
    dome(-0.55, top + 0.3, cz, 0.3, 0.2, 0.3, 0x3f8f4a);
    for (const [fx, fz, fc] of [[-0.07, 0.05, 0xe85a8c], [0.05, -0.04, 0xf5d142], [0, 0.08, 0xe85a8c]]) bulb(-0.55 + fx, top + 0.43, cz + fz, 0.09, 0.09, 0.09, fc);
    box(0.15, top, cz, 0.62, 0.05, cd - 0.15, WOOD_DARK);
    atlas(quad, mat4(0.15, top + 0.052, cz, { pitch: -Math.PI / 2 }).multiply(mat4(0, 0, 0, { sx: 0.58, sy: cd - 0.2 })), 28);
    pot(0.75, 0.16);
    drum(0.75, top + 0.16, cz, 0.15, 0.3, 0.15, 0x5a9a4a); // the cactus
    for (const e of [-1, 1]) bulb(0.75 + e * 0.11, top + 0.34, cz, 0.08, 0.17, 0.08, 0x5a9a4a);
    bulb(0.75, top + 0.5, cz, 0.07, 0.05, 0.07, 0xe85a8c);
    pot(1.05, 0.22);
    for (const [dy, r] of [[0.32, 0.26], [0.5, 0.2], [0.65, 0.14]]) dome(1.05, top + dy, cz, r, r * 0.9, r, 0x2f6a30);
    slate(-0.2, top, D / 2 - 0.12);
    glow(-W / 2 + 0.12, top, cz - 0.1);
    // a hook rail across the front under the valance, and a basket on two chains at each corner
    box(0, 1.98, D / 2 - 0.1, W - 0.1, 0.04, 0.04, WOOD_DARK);
    for (const hx of [-1, 1]) {
      const x = hx * (W / 2 - 0.3);
      wood(PARTS.dome, mat4(x, 1.58, D / 2 - 0.1, { sx: 0.3, sy: 0.16, sz: 0.3 }), WICKER);
      dome(x, 1.72, D / 2 - 0.1, 0.34, 0.22, 0.34, 0x3f8f4a);
      for (const dx of [-0.1, 0.1]) box(x + dx, 1.66, D / 2 - 0.1, 0.02, 0.34, 0.02, IRON);
    }
  } else if (look.goods === 'bric') {
    // a teapot, a stack of plates, a lamp, books, a vase and a painting
    bulb(-0.85, top + 0.13, cz, 0.3, 0.26, 0.3, 0x4a7fb5); // the teapot: body, lid, knob, spout, handle
    bulb(-0.85, top + 0.28, cz, 0.16, 0.06, 0.16, 0xe9dcb9);
    bulb(-0.85, top + 0.32, cz, 0.05, 0.05, 0.05, 0xe9dcb9);
    bulb(-0.66, top + 0.17, cz, 0.15, 0.06, 0.06, 0x4a7fb5, { roll: 0.7 });
    drum(-1.04, top + 0.06, cz, 0.1, 0.16, 0.05, 0x4a7fb5);
    bulb(-0.85, top + 0.13, cz + 0.141, 0.3, 0.03, 0.01, 0xf2efe6);
    for (let i = 0; i < 3; i++) drum(-0.3, top + i * 0.04, cz, 0.34 - i * 0.012, 0.035, 0.34 - i * 0.012, i % 2 ? 0xf2efe6 : 0xdfe9f2);
    drum(-0.3, top + 0.12, cz, 0.12, 0.012, 0.12, 0xc23b34);
    drum(0.15, top, cz, 0.1, 0.36, 0.1, 0xd8b072); // the lamp: a post, a shade
    drum(0.15, top, cz, 0.2, 0.025, 0.2, 0x6e4a33);
    wood(PARTS.dome, mat4(0.15, top + 0.4, cz, { sx: 0.34, sy: 0.22, sz: 0.34 }), 0xf2c94c);
    for (const [bx, by, bc, bw] of [[0.62, 0, 0x3f6fb5, 0.3], [0.64, 0.05, 0xc23b34, 0.27]]) box(bx, top + by, cz, bw, 0.05, 0.2, bc, { yaw: bx - 0.62 });
    bulb(0.95, top + 0.16, cz, 0.2, 0.24, 0.2, 0xf2efe6); // a vase with a flower
    drum(0.95, top + 0.27, cz, 0.09, 0.1, 0.09, 0xf2efe6);
    bulb(0.95, top + 0.46, cz, 0.1, 0.1, 0.1, 0xe85a8c);
    drum(0.95, top + 0.3, cz, 0.012, 0.15, 0.012, 0x4f8f3e);
    box(1.1, top, cz - 0.1, 0.05, 0.04, 0.05, WOOD);
    // the painting, leaning on the shelf; a price slate; a lantern at each end
    box(-0.15, top + 0.5, sz0 + 0.2, 0.46, 0.46, 0.04, 0xc9a040, { pitch: -0.2 });
    atlas(quad, mat4(-0.15, top + 0.5, sz0 + 0.2, { pitch: -0.2 }).multiply(mat4(0, 0.23, 0.025, { sx: 0.4, sy: 0.4 })), 29);
    slate(0.4, top, D / 2 - 0.12);
    glow(-W / 2 + 0.12, top, cz + 0.12);
    for (const [x, y, c] of [[0.5, 1.15, 0x3f6fb5], [0.62, 1.15, 0xc23b34]]) box(x, y - 0.06, sz0, 0.1, 0.28, 0.2, c); // books on the shelf
  } else if (look.goods === 'meat') {
    box(0, top, cz, W - 0.2, 0.05, cd - 0.1, 0xf6efe4);
    // a ham on the bone, a pile of sausages, a pie, a tray of chops
    bulb(-1.0, top + 0.17, cz, 0.38, 0.24, 0.26, 0xe0877d);
    bulb(-1.0, top + 0.21, cz + 0.07, 0.24, 0.12, 0.14, 0xf0b4ac);
    drum(-1.22, top + 0.16, cz, 0.05, 0.08, 0.05, 0xf3ead2);
    for (const [dx, dy, dz, c] of [[-0.12, 0.05, -0.08, 0xc0614a], [0.12, 0.05, -0.04, 0xa83a34], [0, 0.05, 0.1, 0xc0614a], [0, 0.13, 0, 0xd96a5a], [-0.1, 0.05, 0.1, 0xa83a34]]) drum(-0.5 + dx - 0.16, top + dy - 0.05 + 0.0, cz + dz, 0.1, 0.32, 0.1, c, { roll: -Math.PI / 2, yaw: dz * 1.5 });
    drum(0.05, top, cz, 0.34, 0.1, 0.34, 0xc8873c); // the pie
    wood(PARTS.dome, mat4(0.05, top + 0.09, cz, { sx: 0.32, sy: 0.12, sz: 0.32 }), 0xd9a050);
    slate(1.12, top, D / 2 - 0.12);
    glow(-W / 2 + 0.1, top, cz - 0.12);
    for (let k = 0; k < 3; k++) { // three hung meat panels along the back, two pictures alternating
      atlas(quad, mat4((k - 1) * ((W - 0.6) / 3), top + 0.4, -D / 2 + 0.31).multiply(mat4(0, 0, 0, { sx: (W - 0.6) / 3 - 0.02, sy: 0.4 })), k === 1 ? 38 : 27);
    }
    for (let k = 0; k < 3; k++) drum(-0.7 + k * 0.7, 0.99, sz0, 0.14, 0.16 + (k % 2) * 0.04, 0.14, [0xb83a34, 0xc9871a, 0x4c8a3c, 0xb83a34, 0xc9871a][k]); // jars of preserves
  } else if (look.goods === 'buckets') {
    const n = 4;
    for (let i = 0; i < n; i++) {
      const x = -W / 2 + 0.35 + (i * (W - 0.7)) / (n - 1);
      metal(PARTS.basket, mat4(x, top, cz, { sx: 0.34, sy: 0.3, sz: 0.34 }));
      atlas(disc, mat4(x, top + 0.29, cz, { sx: 0.4, sz: 0.4 }), 8);
    }
  }

  // beauty pass 2: produce piled high in strong colours on the older six stalls' counters (twenty-sided balls and
  // six-sided wheels in the paint bucket: no new mesh), each heap over its crate or bucket
  if (!cart || look.goods === 'buckets' || look.goods === 'fish') {
    const FRUITS = [[0xd6262b, 0xf08a14, 0xd6262b, 0x7ab648, 0xf2c200], [0xf08a14, 0xd6262b, 0xf2c200, 0xd6262b, 0x7ab648]];
    if (s.id === 'fruit' || s.id === 'baker' || s.id === 'cheese') {
      const n = Math.max(2, Math.floor((W - 0.3) / 0.6));
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + 0.15 + 0.3 + (i * (W - 0.9)) / (n - 1);
        const y = top + 0.2;
        const z = cz - 0.05;
        if (s.id === 'fruit') {
          const cols = FRUITS[i % 2];
          [[-0.1, 0, -0.06], [0.1, 0, -0.06], [-0.1, 0, 0.1], [0.1, 0, 0.1], [0, 0.15, 0.02]].forEach(([dx, dy, dz], j) => bulb(x + dx * 1.2, y + dy * 1.3, z + dz, 0.26, 0.26, 0.26, cols[j]));
        } else if (s.id === 'baker') {
          const cols = [0xc98a3e, 0xdca64f, 0xb87430];
          [[-0.1, 0, -0.07], [0.1, 0, -0.07], [-0.1, 0, 0.09], [0.1, 0, 0.09]].forEach(([dx, dy, dz], j) => bulb(x + dx, y - 0.02 + dy, z + dz, 0.32, 0.19, 0.19, cols[(i + j) % 3], { yaw: (j - 1.5) * 0.12 }));
          bulb(x, y + 0.11, z + 0.01, 0.28, 0.16, 0.16, cols[(i + 1) % 3], { yaw: 0.1 });
        } else {
          [[0.36, 0xf2c200], [0.28, 0xe8a93a], [0.2, 0xf5d24a]].forEach(([r, c], j) => drum(x, y - 0.04 + j * 0.09, z, r, 0.1, r, c));
        }
      }
    } else if (look.goods === 'buckets') {
      const blooms = [0xf0488a, 0xf5c542, 0xd6262b, 0xa65fd6, 0xffffff, 0xf08a14];
      for (let i = 0; i < 4; i++) {
        const x = -W / 2 + 0.35 + (i * (W - 0.7)) / 3;
        [[0, 0.38, 0, 0.4], [-0.16, 0.3, 0.05, 0.28], [0.17, 0.33, -0.04, 0.28], [0.02, 0.58, 0.0, 0.24]].forEach(([dx, dy, dz, d], j) => bulb(x + dx, top + dy, cz + dz, d, d * 0.8, d, blooms[(i * 2 + j) % blooms.length]));
      }
    }
  }

  // the treat's stand, at the counter's front corner on the hide's side
  if (s.treat) {
    const t = s.treat;
    const [x, z] = pl(s.hideSide * (W / 2 - 0.3), D / 2 + 0.35);
    if (t.kind === 'fishhead') {
      box(x, 0, z, 0.42, t.y - 0.056 - 0.04, 0.42, CRATE);
      box(x, t.y - 0.056 - 0.04, z, 0.46, 0.04, 0.46, ICE);
    } else if (t.kind === 'sausageroll') {
      box(x, 0, z, 0.36, t.y - 0.04 - 0.02, 0.36, WOOD);
      metal(PARTS.crate, mat4(x, t.y - 0.04 - 0.02, z, { sx: 0.42, sy: 0.02, sz: 0.32 }));
    } else if (t.kind === 'cheddar') {
      wood(barrel, mat4(x, 0, z, { sx: 0.46, sy: t.y - 0.04 - 0.03, sz: 0.46 }), WOOD);
      box(x, t.y - 0.04 - 0.03, z, 0.4, 0.03, 0.4, TOPBOARD);
    } else if (t.kind === 'cream') {
      box(x, 0, z, 0.5, t.y - 0.0225, 0.32, WOOD_DARK);
    } else if (t.kind === 'wool') { // a basket of yarn on a crate
      box(x, 0, z, 0.4, t.y - 0.04, 0.4, CRATE);
      box(x, t.y - 0.04, z, 0.44, 0.03, 0.44, TOPBOARD);
    } else if (t.kind === 'catnip') { // a clay planter of catnip at the end of the shelf
      box(x, 0, z, 0.4, t.y - 0.05, 0.4, 0xb5622f);
      box(x, t.y - 0.05, z, 0.46, 0.04, 0.46, 0xc9733a);
    } else if (t.kind === 'sardines') { // a crate with a cloth over its lid
      box(x, 0, z, 0.42, t.y - 0.03, 0.42, CRATE);
      box(x, t.y - 0.03, z, 0.46, 0.02, 0.46, 0xe9dcb9);
    } else if (t.kind === 'sausages') { // the butcher's block under the string, the hook rail over it
      box(x, 0, z, 0.4, 0.42, 0.4, WOOD_DARK);
      box(x, 0.42, z, 0.46, 0.05, 0.46, TOPBOARD);
      const y = 2.05; // the rail: a bar from the awning's front edge, over the string, two short hangers
      const BRASS = 0xb98a3a; // brass, so it reads against the pink houses
      box(x, t.y + 0.3, z, 0.012, y - t.y - 0.3, 0.012, IRON); // the cord the string hangs from (the links are the treat's mesh)
      box(x - 0.15, y, z, 1.2, 0.05, 0.05, BRASS);
      for (const dx of [-0.7, 0.4]) box(x + dx, y + 0.04, z, 0.03, 0.12, 0.03, BRASS);
      for (const dx of [-0.6, -0.4, 0.2]) { // a hung string of two links on a hook
        for (const [dy, c] of [[0.28, 0xc0614a], [0.08, 0xa83a34]]) wood(PARTS.post, mat4(x + dx, y - 0.4 + dy - 0.11, z, { sx: 0.11, sy: 0.22, sz: 0.11 }), c);
        box(x + dx, y - 0.02, z, 0.015, 0.1, 0.015, BRASS);
      }
      { // a lantern on the rail's end: the warm spot over the crates
        const p = new THREE.Vector3(x + 0.38, y - 0.24, z).applyMatrix4(toWorld);
        box(x + 0.38, y - 0.07, z, 0.012, 0.07, 0.012, BRASS);
        lanterns.push({ x: p.x, y: p.y, z: p.z });
      }
    }
  }

  // the trestle over the hide, its cloth and its baskets
  if (s.hide) {
    const [x, z] = pl(s.hideSide * (W / 2 + 1.2), D / 2 - 0.3);
    wood(PARTS.trestle, mat4(x, 0, z, { yaw: Math.PI / 2, sx: 1.4, sz: 1.8 }), WOOD);
    K.put('cloth', M.cloth, PARTS.box, mat4(x, 0.765, z, { sx: 0.95, sy: 0.02, sz: 1.46 }), { noCast: true });
    for (const dz of [-0.35, 0.35]) {
      const m = mat4(x, 0.775, z + dz);
      basketAt(basketKit, PARTS, paint, M, disc, toWorld.clone().multiply(m), /** @type {Record<string, number>} */ (TRESTLE_GOODS)[s.id]);
    }
  }
  // the four stalls of 2026-11-22: shelves, trunks, the chopping block and the rail's crates (plan: STALL_PROPS)
  {
    const P = /** @type {Record<string, import('../types/worldprops.js').StallProps>} */ (/** @type {unknown} */ (STALL_PROPS))[s.id];
    const side = -s.hideSide;
    const at = (/** @type {number} */ out, /** @type {number} */ lz) => pl(side * (W / 2 + out), lz);
    if (s.id === 'plants') {
      for (const [out, top] of [[P.lowOut, P.lowTop], [P.highOut, P.highTop]]) {
        const [x, z] = at(out, P.lz);
        for (const dz of [-0.5, 0.5]) box(x, 0, z + dz, 0.34, top - 0.05, 0.08, WOOD_DARK); // two trestle ends
        box(x, top - 0.05, z, 0.4, 0.05, 1.2, TOPBOARD);
      }
      { // a leafy plant in a pot on the low tier, clear of its perch (the pots stand on the tiers: knockables)
        const [x, z] = at(P.lowOut, P.lz - 0.4);
        wood(barrel, mat4(x, P.lowTop, z, { sx: 0.2, sy: 0.16, sz: 0.2 }), 0xb5622f);
        wood(PARTS.dome, mat4(x, P.lowTop + 0.26, z, { sx: 0.28, sy: 0.24, sz: 0.28 }), 0x3f8f4a);
      }
    } else if (s.id === 'bric') {
      P.outs.forEach((/** @type {number} */ out, /** @type {number} */ i) => {
        const [x, z] = at(out, P.lz);
        const top = P.tops[i];
        box(x, 0, z, 0.5, top - 0.04, 0.9, 0x6e4a33, { yaw: i * 0.05 }); // a travelling trunk
        box(x, top * 0.35, z, 0.52, 0.04, 0.92, IRON, { yaw: i * 0.05 }); // its iron bands
        box(x, top * 0.75, z, 0.52, 0.04, 0.92, IRON, { yaw: i * 0.05 });
        box(x, top - 0.04, z, 0.54, 0.04, 0.94, TOPBOARD, { yaw: i * 0.05 });
      });
    } else if (s.id === 'butcher') {
      const [x, z] = at(P.blockOut, P.lz);
      box(x, 0, z, 0.5, P.blockTop - 0.06, 0.5, WOOD); // the chopping block the bucket stands on
      box(x, P.blockTop - 0.06, z, 0.56, 0.06, 0.56, TOPBOARD);
      // the crates under the sausage string: three, as the climb stacks
      const rl = toStall(s, RAIL_STACK.x, RAIL_STACK.z);
      const [rx, rz] = pl(rl.lx, rl.lz);
      for (let i = 0; i < 3; i++) box(rx + (i % 2 ? 0.02 : -0.02), i * 0.317, rz, 0.5, 0.31, 0.5, CRATE, { yaw: i * 0.15 });
    }
  }
  // (the apples' crate at the fruit stall's end is a tippable since step 3:
  // marketfruit.js's buildAppleCrate, the record's `tippables` row)

  // morning-busy: crates stacked at the back corners, a sack on one, inside the
  // plan's r 0.3 corner colliders (a crate's half-diagonal is 0.27)
  {
    const [x0, z0] = pl(-W / 2, -D / 2);
    const n = 2 + Math.floor(hash01(s.at.x, s.at.z, 41) * 2);
    for (let i = 0; i < n; i++) box(x0 + (i % 2 ? 0.02 : -0.01), i * 0.29, z0, 0.4, 0.28, 0.36, CRATE, { yaw: (i % 3) * 0.06 });
    const [x1, z1] = pl(W / 2, -D / 2);
    box(x1, 0, z1, 0.4, 0.28, 0.36, CRATE, { yaw: -0.05 });
    wood(PARTS.bulb, mat4(x1, 0.28 + 0.21, z1, { yaw: 0.4, sx: 0.32, sy: 0.44, sz: 0.26 }), 0xc9b48a);
  }

  // the baker's flour sacks, where the nap is (marketplan.js FLOUR_SACKS, MARKET_ANCHORS.flourSacks):
  // two low sacks side by side on the cobbles, a cat's bed (the nap rests at the ground)
  if (s.id === 'baker') {
    const [x, z] = pl(-(W / 2 + 0.6), -D / 2 + 0.5);
    wood(PARTS.bulb, mat4(x - 0.17, 0.07, z + 0.03, { yaw: 0.25, sx: 0.5, sy: 0.14, sz: 0.34 }), 0xc9b48a);
    wood(PARTS.bulb, mat4(x + 0.2, 0.07, z - 0.06, { yaw: -0.35, sx: 0.5, sy: 0.14, sz: 0.34 }), 0xbfa77a);
  }

  // packing up (dusk): cloths over two displays, crates stacked behind two counters
  if (CLOTHED.includes(s.id)) {
    packKit.put('cloth', M.cloth, PARTS.box, toWorld.clone().multiply(mat4(0, top + 0.17, cz, { sx: W + 0.1, sy: 0.34, sz: cd + 0.1 })), { noCast: true });
    packKit.put('cloth', M.cloth, quad, toWorld.clone().multiply(mat4(0, top - 0.1, D / 2 + 0.06, { sx: W + 0.1, sy: 0.6 })), { noCast: true });
  }
  if (STACKED.includes(s.id)) {
    const [x, z] = pl(-(W / 2 - 0.32), -D / 2 + 0.55);
    for (let i = 0; i < 4; i++) {
      packKit.put('crates', paint, PARTS.crate, toWorld.clone().multiply(mat4(x + (i % 2 ? 0.03 : -0.02), i * 0.3, z, { yaw: (i % 3) * 0.07, sx: 0.44, sy: 0.29, sz: 0.36 })), { color: CRATE, noCast: true });
    }
  }

  for (const m of K.meshes()) g.add(m);
  return g;
}

// A basket of produce at `m` (world), into the baskets' kit: the wicker and its fill.
function basketAt(/** @type {import('../types/worldprops.js').Kit} */ kit, /** @type {import('../types/worldprops.js').MarketParts} */ PARTS, /** @type {THREE.MeshStandardMaterial} */ paint, /** @type {import('../types/worldprops.js').MarketMats} */ M, /** @type {THREE.BufferGeometry} */ disc, /** @type {THREE.Matrix4} */ m, /** @type {number} */ cell) {
  kit.put('wicker', paint, PARTS.basket, m.clone().multiply(mat4(0, 0, 0, { sx: 0.36, sy: 0.22, sz: 0.36 })), { color: WICKER, noCast: true });
  kit.put('produce', M.stall, disc, m.clone().multiply(mat4(0, 0.2, 0, { sx: 0.34, sz: 0.34 })), { cell, noCast: true });
}
