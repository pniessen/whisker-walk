// GULL CRATER ISLE: GROUND TEXTURE (a beauty pass: what the ground is made of). The lawn, the hill, the beach and the crater's shore were one flat colour each. Here the ground gets what a young volcanic island in a
// cool, windy sea really has: tussocks of wind-bent grass (six blades each, dark at the foot and pale at the tip, leaning east like the pennant, standing in drifts: thick where the soil is damp, thin and straw-
// coloured where it dries), cobbles and lapilli of dark basalt and rust-red scoria lying in loose clusters (more of them on the crater's black-gravel shore, along the path's verges and on the beach), strands of
// dark drift on the tide-line, and the windy hill re-tinted in place: sun-bleached straw on its dry shoulders, deeper clover in its damp folds and bare red scoria where the wind has stripped the turf.
// Look only: TWO merged non-casting meshes (two draws: the grass and the stones), under 2,500 triangles, every piece clear of the paths, the water, the jetty, the hut, the trees, the pole, the story's spots and the
// crater's rim; nothing taller than a paw (under 0.3 m), nothing is a collider, no light. Seeded streams only (no clock, no Math.random), nothing moves, so reduced motion shows the same frame. LOW lays every
// second piece (half) and keeps the hill's old colour, LITE (bare, rung 7 or more) lays nothing. Part of the lazy stage (windislestageb.js); nothing here runs at start-up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import { smoothstep } from './dressing.js';
import * as P from './windisleplan.js';
import { FLOATS, FLOAT_EASY, BASKET, NET_AT, PUMICE_AT } from '../placestory/windisle/spots.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, r: number, h: number, yaw: number, lo: number, hi: number, seed: number }} Tussock six blades: spread, height, yaw, and the colour at the foot and at the tips */
/** @typedef {{ x: number, z: number, r: number, h: number, yaw: number, sx: number, sz: number, lo: number, hi: number, seed: number }} Stone */
/** @typedef {{ tussocks: Tussock[], stones: Stone[] }} Plan */

export const LIMITS = Object.freeze({ tris: 2500, draws: 2, maxHeight: 0.3 });
const COUNT = Object.freeze({ tussocks: 180, clusters: 17, drift: 10 });
const TURF = [0x4a7a3c, 0x5a8944, 0x668f4d, 0x517f43], CROWN = [0x9ab863, 0xa9b86a, 0x8fb062, 0xaab56b], STRAW = 0xcdbd6c, STRAW_DARK = 0x8f8a4a, CLOVER = 0x4f8c3e;
const BASALT = [0x3f3b38, 0x4a4642, 0x57524d, 0x66605a], SCORIA = [0x8f523b, 0x7c4733, 0xa1623f], PALE = [0x9a9486, 0xa8a090];
const SOIL = 0x9c6a4c, DRIFT = 0x5f5238, DRIFT_TIP = 0x8a7a50;

/** The ground's height under (x, z): the lawn is at 0; the hill's mound follows the plan's rings a hand's breadth above them (windisle.js drawHill). */
export function surfaceY(/** @type {number} */ x, /** @type {number} */ z) {
  const d = Math.hypot(x - P.HILL.x, z - P.HILL.z);
  if (d >= P.HILL.r) return 0;
  const h = P.hillHeight(d);
  return h + 0.05 * Math.min(1, h / 0.3) + 0.004;
}

/** Smooth value noise in 0..1 with a feature size of `wl` metres (stretched along x by `sx`, the wind's way): the same everywhere, every walk. */
export function field(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ wl, /** @type {number} */ salt, sx = 1) {
  const u = x / (wl * sx), v = z / wl, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const a = hash01(i, j, salt), b = hash01(i + 1, j, salt), c = hash01(i, j + 1, salt), d = hash01(i + 1, j + 1, salt);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}
/** How dry the ground is at (x, z), 0 (damp, deep green) to 1 (bleached): broad drifts combed east-west by the wind, a finer grain on top. */
export const dryness = (/** @type {number} */ x, /** @type {number} */ z) => 0.62 * field(x, z, 9, 11, 1.8) + 0.38 * field(x, z, 3, 12);

/** The spots her story keeps (and the points of interest): nothing is laid on them. */
const KEEP = () => [...FLOATS, ...FLOAT_EASY, BASKET, NET_AT, PUMICE_AT, ...P.WINDISLE_POIS.map((p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : p))];

/** The `ok` test for one plan: a piece of footprint radius `r` may lie at (x, z) only on dry land clear of every path and everything solid. */
export function makeRoom() {
  const solid = P.islandColliders().slice(P.COAST_ROCKS.count), keep = KEEP(), o = P.ISLAND.oval, L = P.LAKE, c = P.COVE_WATER, d = P.JETTY.deck;
  return (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => {
    if (Math.hypot((x - o.cx) / o.rx, (z - o.cz) / o.rz) > 0.965 - r / 34) return false; // the coast rocks (and the sea's edge) stay clear
    if (P.pathGap(x, z) < r + 0.1) return false;
    if (P.inWater(x, z) || Math.hypot(x - L.x, z - L.z) < L.r + r + 0.15) return false;
    const rimD = Math.hypot(x - L.x, z - L.z);
    if (Math.abs(rimD - L.rimR) < P.RIM_WIDTH / 2 + 0.7 + r) return false; // the crater's rim and its foot
    if (Math.hypot((x - c.cx) / (c.rx + 0.8 + r), (z - c.cz) / (c.rz + 0.8 + r)) < 1) return false; // the cove and its lip
    if (x > d.minX - 0.6 - r && x < d.maxX + 0.6 + r && z > d.minZ - 0.6 - r && z < d.maxZ + 0.6 + r) return false;
    if (Math.hypot(x - P.PENNANT.x, z - P.PENNANT.z) < 1.2 + r) return false;
    if (Math.hypot(x - P.WINDISLE_SPAWN.x, z - P.WINDISLE_SPAWN.z) < 2 + r) return false;
    for (const s of solid) if (Math.hypot(x - s.x, z - s.z) < s.r + r + 0.25) return false;
    for (const k of keep) if (Math.hypot(x - k.x, z - k.z) < 1.1 + r) return false;
    for (const f of P.FAR_ISLANDS) if (Math.hypot(x - f.x, z - f.z) < f.r) return false;
    return true;
  };
}

const pick = (/** @type {() => number} */ rnd, /** @type {number[]} */ list) => list[Math.floor(rnd() * list.length) % list.length];

/** Every piece of the ground, as plain numbers (pure: the same plan every time). @returns {Plan} */
export function groundPlan() {
  const ok = makeRoom(), o = P.ISLAND.oval, L = P.LAKE, H = P.HILL;
  /** @type {Plan} */
  const plan = { tussocks: [], stones: [] };
  /** Draws one random spot of a kind of place. */
  const spots = {
    lawn: (/** @type {() => number} */ r) => { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.93; return [o.cx + Math.cos(a) * d * o.rx, o.cz + Math.sin(a) * d * o.rz]; },
    hill: (/** @type {() => number} */ r) => { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * H.r * 0.95; return [H.x + Math.cos(a) * d, H.z + Math.sin(a) * d]; },
    shore: (/** @type {() => number} */ r) => { const a = r() * Math.PI * 2, d = L.r + 0.5 + r() * 2.3; return [L.x + Math.cos(a) * d, L.z + Math.sin(a) * d]; },
    beach: (/** @type {() => number} */ r) => { const a = r() * Math.PI * 2, f = 0.9 + r() * 0.05; return [o.cx + Math.cos(a) * f * o.rx, o.cz + Math.sin(a) * f * o.rz]; },
    verge: (/** @type {() => number} */ r) => {
      const g = P.PATHS[Math.floor(r() * 2)], s = g.segs[Math.floor(r() * g.segs.length)], t = r(), side = r() < 0.5 ? -1 : 1;
      const dx = s[2] - s[0], dz = s[3] - s[1], len = Math.hypot(dx, dz), off = g.w / 2 + 0.25 + r() * 0.9;
      return [s[0] + dx * t - (dz / len) * off * side, s[1] + dz * t + (dx / len) * off * side];
    },
  };
  /** Tries up to 80 spots of `kind` until one has room for radius `r` (and, if `want` is given, passes its chance by the drift). */
  const find = (/** @type {() => number} */ rnd, /** @type {keyof typeof spots} */ kind, /** @type {number} */ r, /** @type {((x: number, z: number) => number) | null} */ want = null) => {
    for (let i = 0; i < 80; i++) { const [x, z] = spots[kind](rnd); if (ok(x, z, r) && (!want || rnd() < want(x, z))) return [x, z]; }
    return null;
  };

  // the grass: tussocks in drifts (thick where it is damp, thin where it dries to straw), on the lawn, the hill and the paths' verges
  const rm = mulberry32(0x5eed1), turfKinds = /** @type {(keyof typeof spots)[]} */ (['lawn', 'hill', 'lawn', 'verge', 'lawn']);
  for (let i = 0; i < COUNT.tussocks; i++) {
    const r = 0.15 + rm() * 0.12, at = find(rm, turfKinds[i % turfKinds.length], r + 0.1, (x, z) => 0.18 + 0.82 * Math.pow(field(x, z, 6, 13, 1.6), 1.4));
    if (!at) continue;
    const dry = dryness(at[0], at[1]), dead = dry > 0.58 && rm() < 0.7 || rm() < 0.08;
    plan.tussocks.push({ x: at[0], z: at[1], r, h: 0.3 + rm() * 0.24, yaw: rm() * Math.PI * 2, lo: dead ? STRAW_DARK : dry < 0.38 ? CLOVER : pick(rm, TURF), hi: dead ? STRAW : pick(rm, CROWN), seed: i });
  }
  for (let i = 0; i < COUNT.drift; i++) { // the tide-line: strands of dark drift lying low on the beach
    const at = find(rm, 'beach', 0.35);
    if (at) plan.tussocks.push({ x: at[0], z: at[1], r: 0.3, h: 0.1 + rm() * 0.06, yaw: rm() * 6.28, lo: DRIFT, hi: DRIFT_TIP, seed: 500 + i });
  }

  // the stones: loose clusters of cobbles and lapilli (basalt; here and there rust-red scoria and a pale pumice), thicker on the crater shore, the verges and the beach
  const rs = mulberry32(0x5707e);
  const kinds = /** @type {(keyof typeof spots)[]} */ (['shore', 'verge', 'verge', 'lawn', 'hill', 'beach', 'verge', 'shore', 'lawn', 'shore', 'verge', 'beach']);
  for (let i = 0; i < COUNT.clusters; i++) {
    const kind = kinds[i % kinds.length], at = find(rs, kind, 0.7);
    if (!at) continue;
    const n = kind === 'beach' ? 3 : 3 + Math.floor(rs() * 3), warm = rs() < 0.35;
    for (let k = 0; k < n; k++) {
      const a = rs() * Math.PI * 2, dd = rs() * 0.55, r = (k === 0 ? 0.26 : 0.13) + rs() * 0.14, x = at[0] + Math.cos(a) * dd, z = at[1] + Math.sin(a) * dd;
      if (!ok(x, z, r)) continue;
      const hex = warm && k % 2 ? pick(rs, SCORIA) : rs() < 0.1 ? pick(rs, PALE) : pick(rs, BASALT);
      plan.stones.push({ x, z, r, h: r * (0.5 + rs() * 0.25), yaw: rs() * 6.28, sx: 0.85 + rs() * 0.5, sz: 0.8 + rs() * 0.4, lo: hex, hi: new THREE.Color(hex).offsetHSL(0, -0.02, 0.1).getHex(), seed: i * 16 + k });
    }
  }
  return plan;
}

/** Every second piece (LOW: half the ground). */
export function thin(/** @type {Plan} */ plan) {
  const half = /** @template T @param {T[]} a */ (a) => a.filter((_, i) => i % 2 === 0);
  return { tussocks: half(plan.tussocks), stones: half(plan.stones) };
}

/** 'lite' (bare or rung 7+): nothing; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function groundLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The plan for a level: the whole, half of it, or nothing. */
export function planFor(/** @type {'high' | 'low' | 'lite'} */ level) {
  if (level === 'lite') return /** @type {Plan} */ ({ tussocks: [], stones: [] });
  const plan = groundPlan();
  return level === 'low' ? thin(plan) : plan;
}

/** Triangles of a plan (what addGround draws). */
export const planTriangles = (/** @type {Plan} */ plan) => plan.tussocks.length * 6 + plan.stones.length * 20;

const _a = new THREE.Color(), _b = new THREE.Color();
const unit = (/** @type {THREE.BufferGeometry} */ g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };

/** One tussock: six blades (a thin triangle each) fanned from one root, bent over down-wind (east like the pennant), dark at the foot and pale at the tip; no two alike. */
function tussockGeometry(/** @type {Tussock} */ m) {
  const pos = new Float32Array(6 * 9), col = new Float32Array(6 * 9), y0 = surfaceY(m.x, m.z), foot = new THREE.Color(m.lo), tip = new THREE.Color(m.hi), c = new THREE.Color();
  for (let k = 0; k < 6; k++) {
    const a = m.yaw + (k / 6) * Math.PI * 2 + hash01(m.seed, k, 41) * 0.6, h = m.h * (0.55 + 0.5 * hash01(m.seed, k, 42)) * (k === 0 ? 1.15 : 1);
    const out = 0.08 + m.r * hash01(m.seed, k, 43), bx = Math.cos(a) * out * 0.5, bz = Math.sin(a) * out * 0.5, tx = bx + Math.cos(a) * out * 1.4 + h * 0.22, tz = bz + Math.sin(a) * out * 1.4; // leans out and to the east
    const wx = -Math.sin(a) * 0.04, wz = Math.cos(a) * 0.04, at = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ q) => { pos.set([m.x + x, y0 + y, m.z + z], k * 9 + i * 3); q.toArray(col, k * 9 + i * 3); };
    c.copy(foot).offsetHSL(0, 0, (hash01(m.seed, k, 44) - 0.5) * 0.08);
    at(0, bx - wx, -0.01, bz - wz, c); at(1, bx + wx, -0.01, bz + wz, c);
    at(2, tx, h, tz, tip);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return unit(g);
}

/** One cobble: a rough twenty-sided stone, each corner nudged by its own place, flattened and part sunk, lighter on top. */
function stoneGeometry(/** @type {Stone} */ s) {
  const g = new THREE.IcosahedronGeometry(1, 0), pos = g.attributes.position, y = surfaceY(s.x, s.z) + s.h * 0.35, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), py = pos.getY(i), z = pos.getZ(i), j = 0.78 + 0.4 * hash01(Math.round(x * 40) + s.seed, Math.round(py * 40 + z * 70), 23);
    pos.setXYZ(i, x * j * s.r * s.sx, py * j * s.h, z * j * s.r * s.sz);
  }
  g.rotateY(s.yaw);
  g.translate(s.x, y, s.z);
  g.computeVertexNormals();
  _a.setHex(s.lo); _b.setHex(s.hi);
  const jit = (hash01(s.x, s.z, 4) - 0.5) * 0.08;
  for (let i = 0; i < pos.count; i++) _a.clone().lerp(_b, Math.min(1, Math.max(0, (pos.getY(i) - (y - s.h)) / (2 * s.h)))).offsetHSL(0, 0, jit).toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return unit(g);
}

const mergeParts = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };

/** The windy hill's colours, changed in place (the landing drew it one grass colour): dry shoulders go to straw, damp folds to clover, and where the wind has stripped the turf the red scoria shows, more of it up high. Returns a function that puts the old colours back. */
function tintHill(/** @type {THREE.Scene} */ scene) {
  const mesh = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('windisle:hill'));
  const att = mesh?.geometry?.attributes?.color, pos = mesh?.geometry?.attributes?.position;
  if (!att || !pos) return () => {};
  const old = Float32Array.from(/** @type {Float32Array} */ (att.array)), c = new THREE.Color(), straw = new THREE.Color(STRAW), clover = new THREE.Color(CLOVER), soil = new THREE.Color(SOIL);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), keep = smoothstep(0.1, 1.0, P.pathGap(x, z)); // the worn path's own colour is left alone
    const dry = dryness(x, z), high = Math.min(1, P.hillHeight(Math.hypot(x - P.HILL.x, z - P.HILL.z)) / P.HILL.h);
    c.fromArray(old, i * 3);
    c.lerp(clover, keep * 0.55 * (1 - smoothstep(0.34, 0.5, dry)));
    c.lerp(straw, keep * 0.62 * smoothstep(0.6, 0.76, dry + (field(x, z, 1.3, 16) - 0.5) * 0.22));
    c.lerp(clover, keep * 0.25 * (1 - smoothstep(0.42, 0.58, field(x, z, 1.6, 17))));
    c.lerp(soil, keep * 0.7 * smoothstep(0.8, 0.9, field(x, z, 2.4, 14) * 0.55 + field(x, z, 7, 15, 1.6) * 0.45 + high * 0.12));
    c.toArray(/** @type {Float32Array} */ (att.array), i * 3);
  }
  att.needsUpdate = true;
  return () => { /** @type {Float32Array} */ (att.array).set(old); att.needsUpdate = true; };
}

/** The lawn's colours, changed in place: the ground's plane carries a colour multiplier at each corner (builder.js applyMacroVariation); here it follows the drifts too, so dry stretches go to straw, damp ones to deep clover and a few spots to red scoria. */
function tintLawn(/** @type {THREE.Scene} */ scene) {
  const mesh = /** @type {THREE.Mesh | undefined} */ (scene.children.find((o) => o.userData.ground && /** @type {THREE.Mesh} */ (o).geometry?.attributes?.color));
  const att = mesh?.geometry?.attributes?.color, pos = mesh?.geometry?.attributes?.position;
  if (!mesh || !att || !pos) return () => {};
  const old = Float32Array.from(/** @type {Float32Array} */ (att.array)), o = P.ISLAND.oval, v = new THREE.Vector3(), c = new THREE.Color();
  const DRY = [1.22, 1.05, 0.52], WET = [0.62, 0.86, 0.6], BARE = [1.28, 0.7, 0.54], CIND = [0.6, 0.58, 0.56], L = P.LAKE;
  mesh.updateMatrix();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix);
    const edge = 1 - smoothstep(0.8, 0.92, Math.hypot((v.x - o.cx) / o.rx, (v.z - o.cz) / o.rz)), dry = dryness(v.x, v.z); // (the beach's own sand is left alone)
    c.fromArray(old, i * 3);
    const mix = (/** @type {number[]} */ m, /** @type {number} */ w) => { c.r *= 1 + (m[0] - 1) * w; c.g *= 1 + (m[1] - 1) * w; c.b *= 1 + (m[2] - 1) * w; };
    mix(WET, edge * (1 - smoothstep(0.36, 0.52, dry)));
    mix(DRY, edge * 0.9 * smoothstep(0.5, 0.64, dry));
    mix(BARE, edge * 0.8 * smoothstep(0.74, 0.84, field(v.x, v.z, 3.2, 14) * 0.55 + field(v.x, v.z, 9, 15, 1.6) * 0.45));
    mix(CIND, 0.9 * (1 - smoothstep(L.r + 0.3, L.r + 3.6, Math.hypot(v.x - L.x, v.z - L.z)))); // the crater's shore: black cinder gravel, damp
    c.toArray(/** @type {Float32Array} */ (att.array), i * 3);
  }
  att.needsUpdate = true;
  return () => { /** @type {Float32Array} */ (att.array).set(old); att.needsUpdate = true; };
}

/** Lays the ground on a scene; returns what to give back (`dispose`) or null when LITE lays nothing. */
export function addGround(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier) {
  const level = groundLevel(tier), plan = planFor(level);
  if (!plan.tussocks.length && !plan.stones.length) return null;
  const made = /** @type {THREE.Object3D[]} */ ([]), owned = /** @type {{ dispose(): void }[]} */ ([]);
  /** @param {THREE.BufferGeometry[]} parts @param {string} name @param {THREE.Material} mat */
  const mesh = (parts, name, mat) => {
    const geo = mergeParts(parts), m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    scene.add(m); made.push(m); owned.push(geo, mat);
  };
  if (plan.tussocks.length) mesh(plan.tussocks.map(tussockGeometry), 'windisle:grass', litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
  if (plan.stones.length) mesh(plan.stones.map(stoneGeometry), 'windisle:stones', litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }));
  const [untintHill, untintLawn] = [tintHill(scene), tintLawn(scene)];
  let done = false;
  return { dispose() { if (done) return; done = true; untintHill(); untintLawn(); for (const m of made) scene.remove(m); for (const o of owned) o.dispose(); } };
}
