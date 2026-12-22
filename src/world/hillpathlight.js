// THE LONG HILL: LIGHT AND COLOR (beauty pass). The sun stands north-west and low (the walk's rig), so every slope, crown, stone and wall that turns toward it is warm and every one that turns away is cooler, and every hollow is deeper.
// Most of it is BAKED into the colours of what is already drawn (no triangle, no draw call, on every setting): the hillside (warm sunlit banks and crests, cool blue-green hollows, soft shade pools under the cedars and rocks and in the bamboo,
// dark at the tea house's foot, a few big meadow patches of yellower and bluer grass), the packed-earth path (patches of sun and cool leaf-and-gate shade along it), the cedar crowns (a lit north-west side, a cool south-east side, a dark
// underside to every tier, a bright tip), the stone rocks (pale tops, dark feet), the gate foot stones and lintels, the bamboo (a shaded foot, bright tips) and the tea house's foot.
// The only thing ADDED is one small merged non-casting mesh: a soft dark pool where each rock meets the ground, stretched away from the sun (10 triangles a rock; its rim is the ground's own colour, so it has no edge).
// Why these: a hill of granite boulders, cedars and bamboo in a low morning-or-afternoon sun is warm on one side and blue-green on the other, and damp and dark where stone and trunks meet the earth.
// Nothing solid, no collider, no light, no random draw (hash01 of the place), nothing moves, so reduced motion shows the same frame. LOW keeps every other rock pool, LITE (bare, rung 7 or more) none of the added mesh.
// Part of the lazy stage (hillpathstageb.js calls bakeLight in its draw and wraps the life slot with addLight); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './hillpathplan.js';
import { meshY, terrainY } from './hillpathground.js';
import { smoothstep } from './dressing.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {number[]} Rgb */

const SUN_H = Object.freeze({ x: -0.8321, z: -0.5547 }); // the sun's horizontal direction (the rig puts it at -36, 15, -24): toward it is the lit side
const SUN3 = Object.freeze({ x: -0.7987, y: 0.3328, z: -0.5325 }); // the unit vector toward the sun
const WARM = Object.freeze([1.14, 1.07, 0.86]), COOL = Object.freeze([0.87, 0.94, 1.06]);
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 'lite' (bare or rung 7+): no added mesh; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function lightLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** Smooth value noise in 0..1, one cell a unit, from the place's own hash. */
function vnoise(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash01(ix, iz, salt), b = hash01(ix + 1, iz, salt), c = hash01(ix, iz + 1, salt), d = hash01(ix + 1, iz + 1, salt);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Mixes the colour factors `a` to `b` by t into `out`. */
const mix3 = (/** @type {Rgb} */ out, /** @type {readonly number[]} */ a, /** @type {readonly number[]} */ b, /** @type {number} */ t) => { for (let i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; };

// ---- the things that cast soft shade on the ground (the plan's own lists) --------------------------------------------------------------------------------------------------------------------
/** @type {{ trees: ReturnType<typeof P.hillTrees>, rocks: ReturnType<typeof P.hillRocks> } | null} */ let things = null;
const stuff = () => (things ??= { trees: P.hillTrees(), rocks: P.hillRocks() });

const _s = [1, 1, 1], _m = [1, 1, 1];

/** The colour factors (multiply the ground's own colour) at a point of the hillside: warm where it turns to the sun, cool in hollows and shade. Reads one shared array: use at once. */
export function groundLight(/** @type {number} */ x, /** @type {number} */ z) {
  const H = 1.8, y0 = meshY(x, z);
  const gx = (meshY(x + H, z) - meshY(x - H, z)) / (2 * H), gz = (meshY(x, z + H) - meshY(x, z - H)) / (2 * H), il = 1 / Math.hypot(gx, 1, gz);
  const lit = clamp01(0.5 + (-gx * il * SUN3.x + il * SUN3.y - gz * il * SUN3.z - 0.31) * 2.6); // 0 turned away, 1 turned to the sun (a flat spot: 0.5)
  mix3(_s, COOL, WARM, 0.15 + 0.85 * lit);
  let level = 0.98 + 0.2 * lit;
  // hollows are deeper and bluer, crests brighter and yellower: the height against the mean of a ring round it
  let mean = 0;
  for (let k = 0; k < 8; k++) { const a = k * 0.7854; mean += meshY(x + Math.cos(a) * 3.6, z + Math.sin(a) * 3.6); }
  const d = y0 - mean / 8, hollow = clamp01(-d / 0.5), crest = clamp01(d / 0.5);
  level *= 1 - 0.1 * hollow + 0.06 * crest;
  for (let i = 0; i < 3; i++) _s[i] *= 1 + (COOL[i] - 1) * 0.5 * hollow + (WARM[i] - 1) * 0.3 * crest;
  // big soft patches of meadow: yellower and drier on one, bluer and damper on the next (a few metres across, gone far out)
  const near = 1 - smoothstep(16, 40, P.pathGap(x, z));
  const meadow = (vnoise(x * 0.11, z * 0.11, 61) - 0.5) * 2, fleck = (vnoise(x * 0.42, z * 0.42, 62) - 0.5) * 2;
  level *= 1 + (0.13 * meadow + 0.07 * fleck) * near;
  _s[0] *= 1 + 0.1 * meadow * near; _s[2] *= 1 - 0.12 * meadow * near;
  // shade pools: cool and dark where trunks and boulders stand (shade falls away from the sun), and under the bamboo
  let pool = 0;
  const { trees, rocks } = stuff();
  for (const t of trees) {
    const dx = x - (t.x - SUN_H.x * 1.1 * t.s), dz = z - (t.z - SUN_H.z * 1.1 * t.s);
    if (dx * dx + dz * dz < 36) pool = Math.max(pool, 0.22 * (1 - smoothstep(0.8 * t.s, 2.7 * t.s, Math.hypot(dx, dz))));
  }
  for (const k of rocks) {
    const dx = x - (k.x - SUN_H.x * 0.5 * k.r), dz = z - (k.z - SUN_H.z * 0.5 * k.r);
    if (dx * dx + dz * dz < 9) pool = Math.max(pool, 0.16 * (1 - smoothstep(k.r * 0.9, k.r * 2.6, Math.hypot(dx, dz))));
  }
  const G = P.VISIBLE_GROVE, gv = 1 - smoothstep(0, 2.5, Math.max(G.minX - x, x - G.maxX, G.minZ - z, z - G.maxZ)), H2 = P.HIDDEN_GROVE, hv = 1 - smoothstep(H2.r - 1.5, H2.r + 1.5, Math.hypot(x - H2.x, z - H2.z));
  pool = Math.max(pool, Math.max(gv, hv) * (0.15 + 0.12 * vnoise(x * 0.9, z * 0.9, 63))); // dapple under the canes
  const T = P.TEAHOUSE, td = Math.max(Math.abs(x - T.x) - (T.w / 2 + 0.2), Math.abs(z - T.z) - (T.d / 2 + 0.2)); // dark where the plinth meets the earth
  pool = Math.max(pool, 0.22 * (1 - smoothstep(0, 1.8, td)));
  level *= 1 - pool;
  for (let i = 0; i < 3; i++) _m[i] = _s[i] * level * (1 + (COOL[i] - 1) * pool * 0.5);
  return _m;
}

/** The colour factors on the packed-earth path at a point: patches of sun and of cool shade along it, and a warmer face to the sun. Reads one shared array. */
export function pathLight(/** @type {number} */ x, /** @type {number} */ z) {
  const a = vnoise(x * 0.5 + 3, z * 0.5 - 5, 71), b = vnoise(x * 0.9, z * 0.9, 72);
  const sun = smoothstep(0.45, 0.72, a);
  const spots = 1 + 0.05 * (b - 0.5);
  _m[0] = (1 + 0.12 * sun) * spots; _m[1] = (1 + 0.07 * sun) * spots; _m[2] = (1 - 0.09 * sun) * spots; // the sunlit patches stay; no grey shade patches on the open path (the real shadows of the gates are enough)
  return _m;
}

// ---- baking the colours into what is drawn ------------------------------------------------------------------------------------------------------------------------------------------------
/** Runs fn over every vertex of a mesh (world position, normal) and writes the factors it returns into the mesh's own colour attribute. Marks the mesh so a second call does nothing. */
function bake(/** @type {THREE.Object3D | undefined} */ obj, /** @type {(p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color) => Rgb | null} */ fn, /** @type {boolean} */ world = true) {
  const mesh = /** @type {THREE.Mesh | undefined} */ (obj);
  const geo = mesh?.geometry;
  if (!mesh || !geo || mesh.userData.lightBaked || !geo.attributes.color || !geo.attributes.position) return;
  mesh.userData.lightBaked = true;
  const pos = geo.attributes.position, col = geo.attributes.color, nor = geo.attributes.normal;
  const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    if (world) mesh.localToWorld(p);
    if (nor) n.fromBufferAttribute(nor, i); else n.set(0, 1, 0);
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    const f = fn(p, n, c);
    if (f) col.setXYZ(i, c.r * f[0], c.g * f[1], c.b * f[2]);
  }
  col.needsUpdate = true;
}

const tmp = [1, 1, 1];
/** The tier a point of a crown or stone sits in, as a 0 (base) to 1 (tip) fraction, with how far round the sun-facing side it is (-1 away, 1 toward). */
const sideOf = (/** @type {number} */ dx, /** @type {number} */ dz) => { const l = Math.hypot(dx, dz); return l < 1e-4 ? 0 : (dx * SUN_H.x + dz * SUN_H.z) / l; };

const TIERS = /** @type {const} */ ([[1.9, 1.5, 2.3], [3.1, 1.15, 2.1], [4.2, 0.8, 1.9]]);

function bakeCedars(/** @type {THREE.Object3D | undefined} */ obj) {
  const trees = stuff().trees;
  bake(obj, (p) => {
    /** @type {ReturnType<typeof P.hillTrees>[number] | null} */ let best = null; let bd = 1e9;
    for (const t of trees) { const d = (p.x - t.x) ** 2 + (p.z - t.z) ** 2; if (d < bd) { bd = d; best = t; } }
    if (!best) return null;
    const y0 = terrainY(best.x, best.z), s = best.s, rho = Math.sqrt(bd);
    let f = 0.5, fit = 1e9; // which tier this corner belongs to, and how far up it (the radius at that height has to match)
    for (const [dy, r, h] of TIERS) {
      const ff = (p.y - y0 - dy * s) / (h * s);
      if (ff < -0.03 || ff > 1.03) continue;
      const e = Math.abs(rho - r * s * (1 - clamp01(ff)));
      if (e < fit) { fit = e; f = clamp01(ff); }
    }
    const side = sideOf(p.x - best.x, p.z - best.z) * clamp01(rho / (0.5 * s)), lit = 0.5 + 0.5 * side;
    mix3(tmp, COOL, WARM, lit);
    const up = 0.78 + 0.35 * f + 0.1 * lit; // the underside of each tier is in the shade of the one above it; the tip catches the sun
    tmp[0] *= up * 1.04; tmp[1] *= up * 1.06; tmp[2] *= up * (f > 0.7 ? 0.92 : 1.06);
    return tmp;
  });
}

/** The trunks: dark furrowed foot, a warm lit side and a cool shaded one. */
function bakeTrunks(/** @type {THREE.Object3D | undefined} */ obj) {
  const trees = stuff().trees;
  bake(obj, (p) => {
    /** @type {ReturnType<typeof P.hillTrees>[number] | null} */ let best = null; let bd = 1e9;
    for (const t of trees) { const d = (p.x - t.x) ** 2 + (p.z - t.z) ** 2; if (d < bd) { bd = d; best = t; } }
    if (!best || bd > 1) return null;
    mix3(tmp, COOL, WARM, 0.5 + 0.5 * sideOf(p.x - best.x, p.z - best.z));
    const k = 0.78 + 0.3 * clamp01((p.y - terrainY(best.x, best.z)) / (2.4 * best.s));
    tmp[0] *= k; tmp[1] *= k; tmp[2] *= k;
    return tmp;
  });
}

function bakeRocks(/** @type {THREE.Object3D | undefined} */ stone, /** @type {THREE.Object3D | undefined} */ moss) {
  const rocks = stuff().rocks;
  const one = (/** @type {number} */ mossy) => (/** @type {THREE.Vector3} */ p, /** @type {THREE.Vector3} */ n) => {
    /** @type {ReturnType<typeof P.hillRocks>[number] | null} */ let best = null; let bd = 1e9;
    for (const k of rocks) { const d = (p.x - k.x) ** 2 + (p.z - k.z) ** 2; if (d < bd) { bd = d; best = k; } }
    if (!best) return null;
    const rel = clamp01((p.y - terrainY(best.x, best.z) + 0.1) / (best.r * 1.0)); // 0 at the foot, 1 at the crown
    const lit = clamp01(0.5 + 0.5 * sideOf(p.x - best.x, p.z - best.z) * 0.7 + 0.35 * (n.y - 0.2));
    mix3(tmp, COOL, WARM, lit);
    const k = 0.75 + 0.31 * rel * (2 - rel) - 0.05 * mossy; // dark where it stands in the earth, pale on the crown
    tmp[0] *= k; tmp[1] *= k; tmp[2] *= k;
    return tmp;
  };
  bake(stone, one(0));
  bake(moss, one(1));
}

function bakeGates(/** @type {THREE.Object3D | undefined} */ obj) {
  const stone = new THREE.Color(P.LOOK.stone);
  bake(obj, (p, n, c) => {
    if (Math.abs(c.r - stone.r) + Math.abs(c.g - stone.g) + Math.abs(c.b - stone.b) < 1e-3) { // the foot stones: dark where they sit in the ground, pale and warm on top
      const t = clamp01(p.y / 0.12);
      mix3(tmp, [0.81, 0.85, 0.93], [1.03, 1.02, 0.97], t * t);
      return tmp;
    }
    if (n.y > 0.5) { mix3(tmp, [1, 1, 1], WARM, 0.4); return tmp; } // the tops of the lintels catch the sun
    if (n.y < -0.5) { tmp[0] = 0.91; tmp[1] = 0.91; tmp[2] = 0.93; return tmp; }
    const up = clamp01(p.y); // the posts: a touch deeper at the foot, warm toward the top
    mix3(tmp, [0.96, 0.95, 0.96], [1.02, 1.0, 0.98], up);
    return tmp;
  }, false);
}

function bakeBamboo(/** @type {THREE.Object3D | undefined} */ obj) {
  bake(obj, (p) => {
    const up = clamp01(p.y); // a shaded foot, brighter and yellower tips
    mix3(tmp, [0.81, 0.86, 0.81], [1.06, 1.05, 0.95], up);
    return tmp;
  }, false);
}

function bakeHouse(/** @type {THREE.Object3D | undefined} */ plaster, /** @type {THREE.Object3D | undefined} */ stone) {
  bake(plaster, (p) => { mix3(tmp, [0.88, 0.9, 0.94], [1.02, 1.01, 0.99], clamp01((p.y - 0.35) / 1.9)); return tmp; });
  bake(stone, (p) => { mix3(tmp, [0.82, 0.85, 0.91], [1.02, 1.01, 0.98], clamp01(p.y / 0.35)); return tmp; });
}

/** Bakes the light into everything drawn so far. Called once from the stage's draw, after the ground, the paths, the kit's pieces and the instanced gates and bamboo are in the scene. */
export function bakeLight(/** @type {THREE.Scene} */ scene) {
  const by = (/** @type {string} */ n) => scene.getObjectByName(n);
  bake(by('hillpath:ground'), (p) => groundLight(p.x, p.z), false);
  bake(by('hillpath:earth'), (p) => pathLight(p.x, p.z), false);
  bakeCedars(by('hillpathb:cedar'));
  bakeTrunks(by('hillpathb:bark'));
  bakeRocks(by('hillpathb:rock'), by('hillpathb:moss'));
  bakeHouse(by('hillpathb:plaster'), by('hillpathb:stone'));
  const gates = /** @type {THREE.InstancedMesh | undefined} */ (by('hillpath:posts'));
  bakeGates(gates);
  bakeBamboo(by('hillpath:bamboo'));
}

// ---- the one added mesh: a soft dark pool where each rock meets the ground ------------------------------------------------------------------------------------------------------------------
/** The rocks that get a pool: every one on high, every other on low, none on lite. */
export function lightPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, rocks: [] };
  return { level, rocks: P.hillRocks().filter((_, i) => level === 'high' || i % 2 === 0) };
}

const SEG = 10;
const POOL = Object.freeze([0.1, 0.14, 0.1]); // a cool, deep green-black, laid on the grass with a soft alpha (zero at the rim: no edge)
/** The pools as one geometry (vertex colours with alpha): per rock a fan of SEG triangles, dark at the heart and clear at the rim, stretched away from the sun. */
export function lightGeometry(/** @type {ReturnType<typeof lightPlan>} */ plan) {
  /** @type {number[]} */ const pos = [], col = [], nor = [];
  /** The ground's own up direction at a point, so a pool is lit like the hillside it lies on. */
  const up = (/** @type {number} */ x, /** @type {number} */ z) => { const gx = (meshY(x + 1, z) - meshY(x - 1, z)) / 2, gz = (meshY(x, z + 1) - meshY(x, z - 1)) / 2, l = Math.hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; };
  for (const r of plan.rocks) {
    const ax = -SUN_H.x, az = -SUN_H.z, bx = -az, bz = ax; // along the shade (away from the sun) and across it
    const cx = r.x + ax * 0.45 * r.r, cz = r.z + az * 0.45 * r.r, ra = 2.1 * r.r, rb = 1.6 * r.r;
    const yc = Math.max(terrainY(cx, cz), meshY(cx, cz)) + 0.06;
    /** @type {{ x: number, y: number, z: number }[]} */ const rim = [];
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * Math.PI * 2, jit = 0.85 + 0.3 * hash01(r.x + i, r.z, 81), u = Math.cos(a) * ra * jit, v = Math.sin(a) * rb * jit, x = cx + ax * u + bx * v, z = cz + az * u + bz * v;
      rim.push({ x, y: Math.max(terrainY(x, z), meshY(x, z)) + 0.06, z });
    }
    for (let i = 0; i < SEG; i++) {
      const p = rim[i], q = rim[(i + 1) % SEG];
      pos.push(cx, yc, cz, q.x, q.y, q.z, p.x, p.y, p.z); // wound to face up
      col.push(...POOL, 0.4, ...POOL, 0, ...POOL, 0);
      nor.push(...up(cx, cz), ...up(q.x, q.z), ...up(p.x, p.z));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** Adds the rock pools to the scene and to a life object (hillpathlife.js's) as `light`, chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addLight(/** @type {{ group: THREE.Group, dispose: () => void }} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier } | undefined} */ ctx) {
  const plan = lightPlan(lightLevel(ctx?.tier)), scene = ctx?.scene;
  if (!scene || !plan.rocks.length) return life;
  const geo = lightGeometry(plan);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'hillpath:light';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh); // in the scene itself (like the far view), so the life group keeps its one rock-and-bark mesh
  let done = false;
  return {
    ...life,
    light: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
