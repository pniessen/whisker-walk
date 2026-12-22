// Fjord Harbour, beauty pass: THE GROUND. The meadow was one green with a soft mottle, the paths grey, the banks bare. This stage adds, with no light, no collider and no motion:
//  1. the ground's colour map (fjordgroundtex.js): one flat plane (2 triangles, one draw) laid just over the lawn, painted with turf in several greens and patches of straw, moss, heath and clover, shingle at the
//     water's edge (dark and wet where it touches), scree and damp moss at the foot of the rock, and bare worn earth along the paths and round the houses;
//  2. ONE merged mesh of small solid things: grass tussocks (curved blades, dark at the root, pale at the tip), sea-pink cushions on the bank, rounded stones and pebbles by the paths, the shore and the walls.
// Coastal facts it follows: a stony shore with a wet dark tide line, thrift (sea pink) cushions on the rocky bank, tussock grass and dry sedge in the open meadow, damp moss and scree at the foot of the rock.
// Seeded only (mulberry32 and an integer hash): the same ground every walk. Static: nothing here moves, so reduced motion shows the same still frame. LOW draws about half, LITE none.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './fjordharbourplan.js';
import * as LP from './fjordlifeplan.js';
import * as FB from '../placestory/fjord/beats.js';
import { GT, groundMapBytes, detailBytes } from './fjordgroundtex.js';

/** @typedef {{ name?: string, label?: string, shadows?: boolean, rung?: number } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, r: number }} Circle */
/** @typedef {{ x: number, z: number, s: number, yaw: number, colour: number, k: number }} Piece */

export const GROUND_CAPS = Object.freeze({ tufts: 120, cushions: 8, stones: 30, pebbles: 22, triangles: 2500 });
const B = P.FJORDHARBOUR_BOUNDS;
const FLOOR_Y = 0.006; // the map lies over the lawn (0) and under the paths' ribbon (0.01) and the water (0.05)

/** How much of the ground a tier gets: 1 full, 0.5 on LOW, 0 on LITE. */
export function groundScale(/** @type {Tier} */ tier) {
  if (!tier) return 1;
  if (tier.name === 'lite' || tier.label === 'lite' || (tier.rung ?? 0) >= 5) return 0;
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
}

// ---- where things may stand ----------------------------------------------------------------------------------------------------------------------------------------------------
const SOLID = /** @type {Circle[]} */ (P.fjordHarbourColliders());
const KEEP = /** @type {Circle[]} */ ([
  ...LP.LIFE_POINTS.map((p) => ({ x: p.x, z: p.z, r: 1.1 })),
  ...[FB.TANGLE, ...FB.FISH_SPOTS, ...FB.FLOAT_SPOTS, ...FB.RAIL, FB.CRATE_AT, ...FB.RACK_STAND, FB.LEDGE_AT].map((p) => ({ x: p.x, z: p.z, r: 1.5 })),
  ...P.FJORDHARBOUR_POIS.map((p) => ({ x: p.x, z: p.z, r: 1.4 })),
]);
/** Boxes that hold something drawn already: the houses, the boathouse, the racks' yard, the niche, the bluff, the cove, the jetty's yard. [minX, maxX, minZ, maxZ]. */
const YARDS = /** @type {number[][]} */ ([
  ...P.HOUSES.map((h) => [h.x - h.w / 2 - 0.6, h.x + h.w / 2 + 0.6, h.z - h.w / 2 - 0.6, h.z + h.w / 2 + 0.6]),
  [P.BOATHOUSE.x - P.BOATHOUSE.w / 2 - 0.6, P.BOATHOUSE.x + P.BOATHOUSE.w / 2 + 0.6, P.BOATHOUSE.z - P.BOATHOUSE.d / 2 - 0.6, P.BOATHOUSE.z + P.BOATHOUSE.d / 2 + 0.6],
  [P.RACKS.minX - 1, P.RACKS.maxX + 1, P.RACKS.minZ - 1, P.RACKS.maxZ + 1],
  [-24, -13, -31, -17], [19, 32, 9, 25], [7, 27, -46, -31], [-4.5, 4.5, 41, 47.5],
]);
const inYard = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => YARDS.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r);
const nearWater = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => {
  if (z >= P.WATER.fromZ - m && z <= P.WATER.toZ + m && Math.abs(x) < P.halfWidth(Math.min(P.WATER.toZ, Math.max(P.WATER.fromZ, z))) + m) return true;
  const C = P.COVE_WATER;
  return x > C.minX - m && x < C.maxX + m && z > C.minZ - m && z < C.maxZ + m;
};
/** A standing piece of radius r may stand here: inside the bounds, off the water, the paths (by its own size), every collider, the drawn yards, the story's spots and the life's. */
export function standOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  if (x < B.minX + 1.2 + r || x > B.maxX - 1.2 - r || z < B.minZ + 2 + r || z > B.maxZ - 1.5 - r) return false;
  if (nearWater(x, z, r + 1.05) || P.pathGap(x, z) < r + 0.3 || inYard(x, z, r)) return false;
  for (const c of SOLID) if (Math.abs(x - c.x) < c.r + r + 0.25 && Math.abs(z - c.z) < c.r + r + 0.25 && Math.hypot(x - c.x, z - c.z) < c.r + r + 0.25) return false;
  return !KEEP.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r);
}

// ---- the plan: pure data -----------------------------------------------------------------------------------------------------------------------------------------------------------
const GRASS = /** @type {readonly number[]} */ ([0x6f9a4e, 0x88a85a, 0x5d8a52, 0x9aa764, 0x7aa05c, 0xb2a46a]);
const STONE = /** @type {readonly number[]} */ ([0x6c6f74, 0x777066, 0x5a5d63, 0x80776a, 0x4d5056, 0x6a6458]);
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** @type {ReturnType<typeof makePlan> | null} */ let memo = null;
/** The whole plan of the solid pieces (cached; the same every call): lists in the order they are kept when a tier takes fewer. */
export function groundPlan() { return (memo ??= makePlan()); }

function makePlan() {
  const rnd = mulberry32(0x6f6a2c);
  /** @type {Piece[]} */ const tufts = [];
  for (let i = 0; i < 6000 && tufts.length < GROUND_CAPS.tufts + 15; i++) {
    const x = -33 + rnd() * 66, z = -67 + rnd() * 134, s = 0.8 + rnd() * 0.7;
    if (rnd() > (P.pathGap(x, z) < 3.5 ? 1 : 0.5)) continue; // the edges of the paths, where she walks, get the most
    if (!standOk(x, z, 0.2 * s) || tufts.some((p) => Math.hypot(x - p.x, z - p.z) < 1.3)) continue;
    tufts.push({ x: r2(x), z: r2(z), s: r2(s), yaw: r2(rnd() * 6.28), colour: GRASS[Math.floor(rnd() * (rnd() < 0.3 ? GRASS.length : 3))], k: 0 });
  }
  tufts.length = Math.min(tufts.length, GROUND_CAPS.tufts); // fifteen are found and not kept: the world is under its triangle ceiling, and every other piece keeps its seeded place
  /** @type {Piece[]} */ const cushions = [];
  for (let i = 0; i < 1500 && cushions.length < GROUND_CAPS.cushions; i++) {
    const z = -60 + rnd() * 100, side = rnd() < 0.5 ? -1 : 1, x = side * (P.halfWidth(z) + 2.2 + rnd() * 6);
    const s = 0.8 + rnd() * 0.5;
    if (P.halfWidth(z) <= 0 || !standOk(x, z, 0.3 * s) || cushions.some((p) => Math.hypot(x - p.x, z - p.z) < 3)) continue;
    cushions.push({ x: r2(x), z: r2(z), s: r2(s), yaw: r2(rnd() * 6.28), colour: [0xc98aa8, 0xd49ab4, 0xb87c9c][cushions.length % 3], k: 0 });
  }
  /** @type {Piece[]} */ const stones = [];
  /** @type {Piece[]} */ const pebbles = [];
  const put = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) => {
    if (!standOk(x, z, 0.26 * s) || stones.some((p) => Math.hypot(x - p.x, z - p.z) < 0.5 * (s + p.s))) return;
    stones.push({ x: r2(x), z: r2(z), s: r2(s), yaw: r2(rnd() * 6.28), colour: STONE[Math.floor(rnd() * STONE.length)], k: 0 });
  };
  for (let i = 0; i < 1500 && stones.length < GROUND_CAPS.stones; i++) {
    const kind = i % 3;
    if (kind === 0) { // the shore: stones just back from the water
      const z = -62 + rnd() * 104, side = rnd() < 0.5 ? -1 : 1;
      put(side * (P.halfWidth(z) + 1.3 + rnd() * 2.2), z, 0.8 + rnd() * 1.0);
    } else if (kind === 1) { // beside the paths, a stone or two at the edge
      const g = P.PATHS[Math.floor(rnd() * P.PATHS.length)], sg = g.segs[Math.floor(rnd() * g.segs.length)], t = rnd(), side = rnd() < 0.5 ? -1 : 1;
      const dx = sg[2] - sg[0], dz = sg[3] - sg[1], len = Math.hypot(dx, dz) || 1, off = g.w / 2 + 0.5 + rnd() * 0.9;
      put(sg[0] + dx * t - (dz / len) * off * side, sg[1] + dz * t + (dx / len) * off * side, 0.6 + rnd() * 0.7);
    } else { // the foot of the walls: scree
      const side = rnd() < 0.5 ? -1 : 1;
      put(side * (29.5 + rnd() * 4.5), -66 + rnd() * 130, 0.8 + rnd() * 1.1);
    }
  }
  for (let i = 0; i < stones.length * 8 && pebbles.length < GROUND_CAPS.pebbles; i++) { // pebbles lie round the stones
    const o = stones[i % stones.length], a = rnd() * 6.28, d = 0.35 + rnd() * 0.5, x = o.x + Math.cos(a) * d, z = o.z + Math.sin(a) * d, s = 0.4 + rnd() * 0.4;
    if (standOk(x, z, 0.12 * s) && !pebbles.some((p) => Math.hypot(x - p.x, z - p.z) < 0.25)) pebbles.push({ x: r2(x), z: r2(z), s: r2(s), yaw: r2(rnd() * 6.28), colour: STONE[Math.floor(rnd() * STONE.length)], k: 1 });
  }
  return { tufts, cushions, stones, pebbles };
}

// ---- the drawing ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ pos: number[], nor: number[], col: number[] }} Sink */
const _c = new THREE.Color();
const rgb = (/** @type {number} */ hex) => { _c.setHex(hex); return [_c.r, _c.g, _c.b]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (/** @type {number[]} */ a, /** @type {number} */ f) => [a[0] * f, a[1] * f, a[2] * f];

function tri(/** @type {Sink} */ s, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[][]} */ cols, /** @type {number[] | null} */ normal = null) {
  let n = normal;
  if (!n) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    n = [nx / l, ny / l, nz / l];
  }
  s.pos.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) s.nor.push(n[0], n[1], n[2]);
  for (const k of cols) s.col.push(k[0], k[1], k[2]);
}

/** A tussock: blades that lean out from the root, dark at the foot and pale at the tip, each drawn from both sides (it is lit like the lawn, from above). */
function drawTuft(/** @type {Sink} */ s, /** @type {Piece} */ t) {
  const tip = rgb(t.colour), root = shade(tip, 0.5), n = 6;
  for (let k = 0; k < n; k++) {
    const a = t.yaw + (k / n) * Math.PI * 2 + (hash01(t.x, t.z + k, 96) - 0.5) * 0.7;
    const ox = Math.cos(a), oz = Math.sin(a), r0 = (0.02 + 0.05 * hash01(t.x + k, t.z, 97)) * t.s;
    const h = (0.26 + 0.24 * hash01(t.z, t.x + k, 98)) * t.s * (k === 0 ? 1.15 : 1), lean = (0.1 + 0.16 * hash01(k, t.x, 99)) * t.s, w = 0.045 * t.s;
    const bx = t.x + ox * r0, bz = t.z + oz * r0;
    const A = [bx - oz * w, 0, bz + ox * w], Bp = [bx + oz * w, 0, bz - ox * w], T = [bx + ox * lean, h, bz + oz * lean];
    const nor = [ox * 0.35, 0.9, oz * 0.35];
    const cols = [root, root, mix(tip, [1, 1, 0.7], 0.12)];
    tri(s, A, Bp, T, cols, nor);
    tri(s, Bp, A, T, [root, root, cols[2]], nor);
  }
}

/** A sea-pink cushion: a low green dome with a pink crown. Seven sides: 21 triangles. */
function drawCushion(/** @type {Sink} */ s, /** @type {Piece} */ c) {
  const n = 7, g = rgb(0x587f50), pink = rgb(c.colour), R = 0.4 * c.s, H = 0.2 * c.s;
  const ring = (/** @type {number} */ f, /** @type {number} */ y, /** @type {number} */ i) => { const a = c.yaw + (i / n) * Math.PI * 2; return [c.x + Math.cos(a) * R * f, y, c.z + Math.sin(a) * R * f]; };
  const top = [c.x, H, c.z], edge = mix(pink, g, 0.55);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(s, top, ring(0.66, H * 0.8, j), ring(0.66, H * 0.8, i), [pink, edge, edge]);
    tri(s, ring(0.66, H * 0.8, i), ring(0.66, H * 0.8, j), ring(1, 0, j), [edge, edge, g]);
    tri(s, ring(0.66, H * 0.8, i), ring(1, 0, j), ring(1, 0, i), [edge, g, g]);
  }
}

/** A rounded stone: a base ring, a shoulder ring and a crown, uneven, lighter on top, darker at the foot (pebbles: the crown and four sides only). Under 0.3 m tall, so it is walked over, not into. */
function drawStone(/** @type {Sink} */ s, /** @type {Piece} */ st, /** @type {number} */ n) {
  const base = rgb(st.colour), lo = shade(base, 0.55), hi = shade(base, 1.2);
  const Rr = (st.k ? 0.13 : 0.26) * st.s, H = (st.k ? 0.07 : 0.14) * st.s;
  const ring = (/** @type {number} */ f, /** @type {number} */ y, /** @type {number} */ i) => {
    const a = st.yaw + (i / n) * Math.PI * 2, jr = 0.75 + 0.5 * hash01(st.x + i, st.z, 100 + Math.round(f * 10));
    return [st.x + Math.cos(a) * Rr * f * jr * 1.25, y, st.z + Math.sin(a) * Rr * f * jr];
  };
  const top = [st.x + (hash01(st.x, st.z, 101) - 0.5) * Rr * 0.5, H, st.z + (hash01(st.z, st.x, 102) - 0.5) * Rr * 0.5];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(s, top, ring(0.72, H * 0.78, j), ring(0.72, H * 0.78, i), [hi, base, base]);
    if (!st.k) {
      tri(s, ring(0.72, H * 0.78, i), ring(0.72, H * 0.78, j), ring(1, 0, j), [base, base, lo]);
      tri(s, ring(0.72, H * 0.78, i), ring(1, 0, j), ring(1, 0, i), [base, lo, lo]);
    }
  }
}

/** The fine layer: a small repeating tile of grain and flecks (about 1 m across, read at two scales so the repeat is not seen) multiplies the map where the map's alpha says so, so close to her feet the ground is not a soft blur. */
function addDetail(/** @type {THREE.MeshStandardMaterial} */ mat) {
  const { n, data } = detailBytes(128);
  const tile = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.magFilter = THREE.LinearFilter;
  tile.minFilter = THREE.LinearMipmapLinearFilter;
  tile.generateMipmaps = true;
  tile.anisotropy = 4;
  tile.needsUpdate = true;
  const rx = ((GT.maxX - GT.minX) / 1.07).toFixed(2), rz = ((GT.maxZ - GT.minZ) / 1.07).toFixed(2), sx = ((GT.maxX - GT.minX) / 2.9).toFixed(2), sz = ((GT.maxZ - GT.minZ) / 2.9).toFixed(2);
  mat.onBeforeCompile = (/** @type {import('three').WebGLProgramParametersWithUniforms} */ shader) => {
    shader.uniforms.fjDetail = { value: tile };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D fjDetail;')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
  { vec3 fa = texture2D( fjDetail, vMapUv * vec2( ${rx}, ${rz} ) ).rgb; vec3 fb = texture2D( fjDetail, vMapUv * vec2( ${sx}, ${sz} ) + 0.37 ).rgb;
    diffuseColor.rgb *= mix( vec3( 1.0 ), fa * fb * 4.0, sampledDiffuseColor.a ); }
#endif`);
  };
  mat.customProgramCacheKey = () => 'fjordground';
}

/** The colour map as a plane lying just over the lawn: two triangles, one draw. `scale` shrinks the map for LOW (a quarter of the texels at one half). */
function drawFloor(/** @type {THREE.Scene} */ scene, /** @type {number} */ scale) {
  const { w, h, data } = groundMapBytes(scale);
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  addDetail(mat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(GT.maxX - GT.minX, GT.maxZ - GT.minZ), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set((GT.minX + GT.maxX) / 2, FLOOR_Y, (GT.minZ + GT.maxZ) / 2);
  m.name = 'fjordg:floor';
  m.castShadow = false;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(m);
}

/** Draws the ground's texture into the scene: the colour map and one mesh of small solid pieces. `tier` is the quality rung the walk was built for (null: full). Returns the pieces' mesh, or null when the tier takes none. */
export function drawGround(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier = null) {
  const k = groundScale(tier);
  if (k <= 0) return null;
  drawFloor(scene, k < 1 ? 0.5 : 1);
  const plan = groundPlan(), take = (/** @type {Piece[]} */ list) => list.slice(0, Math.floor(list.length * k));
  /** @type {Sink} */ const s = { pos: [], nor: [], col: [] };
  for (const t of take(plan.tufts)) drawTuft(s, t);
  for (const c of take(plan.cushions)) drawCushion(s, c);
  for (const t of take(plan.stones)) drawStone(s, t, 6);
  for (const t of take(plan.pebbles)) drawStone(s, t, 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }));
  m.name = 'fjordg:ground';
  m.castShadow = false;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: true });
  scene.add(m);
  return m;
}
