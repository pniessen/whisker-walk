// FLOATING MARKET: WIND AND MOTION. The place is alive when nothing is happening: a warm slow breeze comes along the canal in gusts that travel from west to east. The palm crowns and the far trees' crowns lean and
// flutter (their tips most, their middles hardly), the grey roofs' hanging cloth valances billow, the scenery boats ride a slow swell (a hand's breadth, never the boats the cat hops on, the walkways or the bridge),
// a few tufts of tall grass behind the near walk and clumps of reed at the water's edge bend with every gust, and now and then a leaf comes down out of a palm and drifts across the walk. All of it is the vertex
// shader (the stage's own meshes get a small `aWind` weight per vertex and a patched copy of their material; no collider, perch, job spot, hint or path moves, because only drawn vertices move and by a few cm).
// ONE new merged mesh (one draw call, up to 500 triangles: tufts, reeds and six leaves), clock-driven (the life's own seconds), no per-frame allocation (two uniforms are written), no light, no shadow. Reduced
// motion holds a pleasant still frame (the grass and reeds stand, nothing leans, no leaf hangs in the air); LOW draws half of what it adds; LITE none and no sway. Part of the lazy stage (floatingmarketstageb.js
// chains it after the birds); nothing here runs at start-up. No random number, no clock read: hash01 of the place.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './floatingmarketplan.js';
import { hash01 } from './hashmath.js';
import { birdsPlan } from './floatingmarketbirds.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, y?: number, h: number, blades: number, seed: number }} Tuft */
/** The pass's own ceiling: tufts, reeds and leaves together, in one mesh (high). */
export const WIND = Object.freeze({ maxTriangles: 500, seed: 83 });
const PI2 = Math.PI * 2;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The gust, 0.2..1, at second t: a slow swell with a quicker breath on it. Pure. */
export function windAt(/** @type {number} */ t) { return clamp01(0.6 + 0.28 * Math.sin(t * 0.19) + 0.12 * Math.sin(t * 0.71 + 1.1)); }

// ---- where things are (pure data) ------------------------------------------------------------------------------------------------------------------------------------------------------
const palms = P.palms(), farTrees = P.farTrees(), scenery = P.sceneryBoats(), cols = P.floatingMarketColliders();
const egrets = birdsPlan().egrets;
const offColliders = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ gap) => !cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + gap);
/** The crown of each palm: where the stage puts its six fronds' middle (floatingmarketstageb.js palm()). */
const crowns = palms.map((t) => { const lean = (hash01(t.x, t.z, 17) - 0.5) * 0.2, h = 3.6 * t.s; return { x: t.x + Math.sin(lean) * h * 0.8, y: h - 0.15, z: t.z, s: t.s }; });

/** The grass: tall tufts on the lawn behind the near walk (z 12.9 to 20) and on the far bank in front of the stilt houses (z -12.9 to -16.5), off the planks, every trunk and the egrets' feeding ground; the nearer the walk the likelier, so they show from the path. */
export function tuftPlan() {
  /** @type {Tuft[]} */ const out = [];
  for (let i = 0; i < 1400 && out.length < 24; i++) {
    const far = out.length >= 13, x = -32.5 + hash01(i, 1, 301) * 65, z = (far ? -1 : 1) * (12.9 + hash01(i, 2, 301) ** 2 * (far ? 3.6 : 7));
    if (P.pathGap(x, z) < 0.8 || !offColliders(x, z, 1.1)) continue;
    if (egrets.some((e) => Math.hypot(x - e.x, z - e.z) < 2.8)) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 2.6)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, h: 0.9 + hash01(i, 3, 301) * 0.5, blades: 8, seed: i });
  }
  return out;
}
/** The reed: clumps at the water's edge of both banks (0.5 m from the rails, clear of the bridge, the boarding steps and every boat's rectangle), taller than the grass. */
export function reedPlan() {
  /** @type {Tuft[]} */ const out = [];
  const slots = [[-31, 1], [-14.5, 1], [17.5, 1], [-27, -1], [-3, -1], [13.5, -1], [31, -1]];
  slots.forEach(([x0, side], i) => {
    const x = x0 + (hash01(i, 1, 311) - 0.5) * 3, z = side * (8.15 + hash01(i, 2, 311) * 0.3);
    if (Math.abs(x - P.BRIDGE.x) < P.BRIDGE.w / 2 + 1.5 || Math.hypot(x - P.STEPS.x, z - P.STEPS.z) < 3.5) return;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, h: 1.4 + hash01(i, 3, 311) * 0.4, blades: 4, seed: 40 + i });
  });
  return out;
}
/** The leaves: each falls from the crown of one of the palms nearest the walk (a palm's own height) and drifts east and a little to the canal; where it lands is the walk or the water, for a moment, and it is gone. */
export function leafPlan() {
  const near = crowns.filter((c) => c.z < 18).sort((a, b) => a.x - b.x);
  return Array.from({ length: Math.min(6, near.length) }, (_, i) => { const c = near[Math.floor((i + 0.5) * near.length / 6) % near.length]; return { x: c.x + (hash01(i, 1, 321) - 0.5) * 1.2, y: c.y - 0.2, z: c.z + (hash01(i, 2, 321) - 0.5) * 1.2, phase: (i + hash01(i, 3, 321) * 0.8) / 6 }; });
}

// ---- the weights (0 fixed .. 1 free) -------------------------------------------------------------------------------------------------------------------------------------------------------
/** A palm frond's weight: its crown's middle holds, the outer fronds' tips move. */
export function frondWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  let best = 1e9, s = 1;
  for (const c of crowns) { const d = Math.hypot(x - c.x, z - c.z); if (d < best && y > c.y - 1.4) { best = d; s = c.s; } }
  return clamp01((best - 0.2 * s) / (1.4 * s));
}
/** A far tree's crown weight: the high leaves move, the trunk and low leaves hold. */
export function crownWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  let best = 1e9, S = 1;
  for (const t of farTrees) { const d = Math.hypot(x - t.x, z - t.z); if (d < best) { best = d; S = t.s * 1.5; } }
  return 0.75 * clamp01((y / S - 1.7) / 1.8);
}
/** Inside the rectangle (and bow and stern lifts) of a scenery boat (never a pad the cat hops on): the boat rides a swell. */
export function boatWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (y < -0.3 || y > 3) return 0;
  return scenery.some((b) => Math.abs(x - b.x) <= b.w / 2 + 0.55 && Math.abs(z - b.z) <= b.d / 2 + 0.12) ? 1 : 0;
}

// ---- the shader -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const VERT_COMMON = '#include <common>\nattribute vec4 aWind;\nattribute vec4 aLeaf;\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uBob;';
const VERT_BODY = `#include <begin_vertex>
{
  float gust = 0.5 + 0.5 * sin(uWindT * 0.42 - transformed.x * 0.085 + transformed.z * 0.05); // a swell that travels east along the canal
  float amp = uWindAmp * (0.45 + 0.55 * gust);
  float ph = uWindT * 1.45 + transformed.x * 0.34 + transformed.z * 0.27;
  float lean = amp * aWind.x * 0.34;
  float flut = sin(ph) * amp * aWind.x * 0.11;
  transformed.x += lean + flut;
  transformed.z -= lean * 0.4 + sin(ph * 0.8 + 1.3) * amp * aWind.x * 0.07;
  transformed.y -= (abs(lean) + abs(flut)) * 0.3;
  float cl = aWind.y * amp;
  transformed.z += (0.6 * sin(uWindT * 1.9 + transformed.x * 1.4) + 0.4 * sin(uWindT * 0.8 + transformed.x * 0.5)) * cl * 0.1;
  transformed.x += cl * 0.07;
  transformed.y += aWind.z * uBob * sin(uWindT * 0.8 + transformed.x * 0.26 + transformed.z * 0.55) * 0.016;
#ifdef WIND_LEAF
  if (aWind.w > 0.5) {
    float rate = 0.05 + 0.02 * fract(aLeaf.w * 7.3);
    float L = fract(uWindT * rate + aLeaf.w);
    vec3 c = aLeaf.xyz;
    c.x += L * 7.0 + sin(L * 9.0 + aLeaf.w * 20.0) * 0.45;
    c.z -= L * 3.4 + sin(L * 7.0 + aLeaf.w * 31.0) * 0.4;
    c.y = mix(c.y, 0.07, L) + sin(L * 15.0 + aLeaf.w * 40.0) * 0.08 * (1.0 - L);
    float a = L * 11.0 + aLeaf.w * 6.2832;
    float ca = cos(a), sa = sin(a);
    vec3 p = position;
    p.yz = mat2(ca, sa, -sa, ca) * p.yz;
    float b = a * 0.37 + aLeaf.w * 6.2832, cb = cos(b), sb = sin(b);
    p.xz = mat2(cb, sb, -sb, cb) * p.xz;
    float s = smoothstep(0.0, 0.05, L) * (1.0 - smoothstep(0.93, 1.0, L)) * uWindAmp;
    transformed = c + p * s;
  }
#endif
}`;

/** Gives `mesh` its own copy of the material, patched to read `aWind` (and the leaves' `aLeaf` where `leaf`), driven by the shared `uniforms`. Returns the original material (to put back). */
function patch(/** @type {THREE.Mesh} */ mesh, /** @type {{ uWindT: { value: number }, uWindAmp: { value: number }, uBob: { value: number } }} */ uniforms, leaf = false) {
  const orig = /** @type {THREE.Material} */ (mesh.material);
  const mat = /** @type {THREE.MeshStandardMaterial} */ (orig.clone());
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', VERT_COMMON).replace('#include <begin_vertex>', VERT_BODY);
    if (mat.side === THREE.DoubleSide) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif'); // (the blade is lit the same from both sides: the flip undone)
  };
  if (leaf) mat.defines = { ...mat.defines, WIND_LEAF: '' };
  mat.customProgramCacheKey = () => (leaf ? 'floatingmarket-wind-leaf' : 'floatingmarket-wind');
  mesh.material = mat;
  return orig;
}

/** The weights of a stage mesh by its name (`aWind`: plant, cloth, boat, leaf), or null if the mesh does not move. Cloth: the hanging valances (their own colours) of the scenery boats' roofs, more towards the hem. */
export function windWeights(/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo) {
  const pos = geo.attributes.position, n = pos.count, out = new Float32Array(n * 4);
  const boats = ['floatingmarketb:hulls', 'floatingmarketb:gunwale', 'floatingmarketb:posts', 'floatingmarketb:roofs', 'floatingmarketb:baskets', 'floatingmarketb:fruit'];
  if (name === 'floatingmarketb:fronds') for (let i = 0; i < n; i++) out[i * 4] = frondWeight(pos.getX(i), pos.getY(i), pos.getZ(i));
  else if (name === 'floatingmarketb:leaves') for (let i = 0; i < n; i++) out[i * 4] = crownWeight(pos.getX(i), pos.getY(i), pos.getZ(i));
  else if (boats.includes(name)) for (let i = 0; i < n; i++) out[i * 4 + 2] = boatWeight(pos.getX(i), pos.getY(i), pos.getZ(i));
  else if (name === 'floatingmarket:landmark') {
    const col = geo.attributes.color, cloth = [0xc47a56, 0x7fae8c, 0xd9a441, 0xb86f6a].map((h) => new THREE.Color(h)), hem = new Map();
    const isCloth = (/** @type {number} */ i) => pos.getY(i) > 0.8 && cloth.some((c) => Math.abs(c.r - col.getX(i)) < 1e-4 && Math.abs(c.g - col.getY(i)) < 1e-4 && Math.abs(c.b - col.getZ(i)) < 1e-4);
    const key = (/** @type {number} */ i) => { let k = 0, best = 1e9; scenery.forEach((b, j) => { const d = Math.hypot(pos.getX(i) - b.x, pos.getZ(i) - b.z); if (d < best) { best = d; k = j * 2 + (pos.getZ(i) > b.z ? 1 : 0); } }); return k; };
    for (let i = 0; i < n; i++) if (isCloth(i)) { const k = key(i), h = hem.get(k) ?? [1e9, -1e9]; h[0] = Math.min(h[0], pos.getY(i)); h[1] = Math.max(h[1], pos.getY(i)); hem.set(k, h); }
    for (let i = 0; i < n; i++) {
      out[i * 4 + 2] = boatWeight(pos.getX(i), pos.getY(i), pos.getZ(i)) * (pos.getY(i) > 0.8 ? 1 : 0);
      if (isCloth(i)) { const [lo, hi] = hem.get(key(i)); out[i * 4 + 1] = hi - lo > 1e-4 ? clamp01((hi - pos.getY(i)) / (hi - lo)) : 0; }
    }
  } else return null;
  return out;
}

// ---- the new mesh: tufts, reeds and leaves ----------------------------------------------------------------------------------------------------------------------------------------------
const GRASS = { base: new THREE.Color(0x3c7a30), tip: new THREE.Color(0x9cc450) }, REED = { base: new THREE.Color(0x58853a), tip: new THREE.Color(0xc9bd7a) };
const LEAVES = [0x7fae4a, 0x9bb84a, 0xc9a43a, 0x6f9c3e, 0xb8a040, 0x8dbb52];

/** Collects vertices. */
function sink() {
  const pos = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), wind = /** @type {number[]} */ ([]), leaf = /** @type {number[]} */ ([]);
  const c = new THREE.Color();
  return {
    pos, nor, col, wind, leaf,
    tri(/** @type {number[][]} */ v, /** @type {THREE.Color[]} */ cs, /** @type {number[]} */ w, /** @type {number[]} */ normal, /** @type {number[]} */ lf = [0, 0, 0, 0], flag = 0) {
      for (let k = 0; k < 3; k++) { pos.push(...v[k]); nor.push(...normal); c.copy(cs[k]); col.push(c.r, c.g, c.b); wind.push(w[k], 0, 0, flag); leaf.push(...lf); }
    },
  };
}
/** One blade: a leaning strip of two triangles, wide at its foot and drawn out to a narrow point, its colour running from the dark base to the pale tip. */
function blade(/** @type {ReturnType<typeof sink>} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ dir, /** @type {number} */ h, /** @type {number} */ wd, /** @type {number} */ bend, /** @type {{ base: THREE.Color, tip: THREE.Color }} */ look, /** @type {number} */ tone) {
  const dx = Math.cos(dir), dz = Math.sin(dir), tx = -dz, tz = dx;
  const top = look.tip.clone().offsetHSL(0.01 * tone, 0, tone * 0.05), base = look.base.clone().offsetHSL(0.01 * tone, 0, tone * 0.03);
  const bt = bend * h, pn = 0.16;
  const p0 = [x - tx * wd / 2, 0, z - tz * wd / 2], p1 = [x + tx * wd / 2, 0, z + tz * wd / 2];
  const t0 = [x + dx * bt - tx * wd * pn / 2, h, z + dz * bt - tz * wd * pn / 2], t1 = [x + dx * bt + tx * wd * pn / 2, h, z + dz * bt + tz * wd * pn / 2];
  const up = [dx * 0.3, 0.9, dz * 0.3];
  s.tri([p0, p1, t1], [base, base, top], [0, 0, 1], up);
  s.tri([p0, t1, t0], [base, top, top], [0, 1, 1], up);
}
/** One leaf: a narrow pointed leaf (two triangles, 14 cm by 5 cm) about its own centre; the shader carries it down and away. */
function leafShape(/** @type {ReturnType<typeof sink>} */ s, /** @type {{ x: number, y: number, z: number, phase: number }} */ l, /** @type {number} */ i) {
  const col = new THREE.Color(LEAVES[i % LEAVES.length]), lf = [l.x, l.y, l.z, l.phase], L = 0.07, W = 0.025;
  const a = [-L, 0, 0], b = [0, 0, -W], c = [L, 0, 0], d = [0, 0, W];
  s.tri([a, b, c], [col, col, col], [0, 0, 0], [0, 1, 0], lf, 1);
  s.tri([a, c, d], [col, col, col], [0, 0, 0], [0, 1, 0], lf, 1);
}

/** The mesh's geometry for a level (high: everything; low: every other one of each; lite: none), with its triangle count. Pure. */
export function windGeometry(/** @type {'high' | 'low' | 'lite'} */ level, still = false) {
  const g = new THREE.BufferGeometry();
  if (level === 'lite') return { geometry: g, triangles: 0 };
  const half = (/** @type {number} */ odd) => (level === 'low' ? (/** @type {number} */ i) => i % 2 === odd : () => true), s = sink();
  /** @param {Tuft[]} list @param {{ base: THREE.Color, tip: THREE.Color }} look @param {number} wd @param {number} odd */
  const clumps = (list, look, wd, odd) => list.filter((_, i) => half(odd)(i)).forEach((t) => {
    for (let k = 0; k < t.blades; k++) {
      const a = (k / t.blades) * PI2 + hash01(t.seed, k, 331) * 1.2, r = 0.05 + hash01(t.seed, k, 333) * 0.16, hh = t.h * (0.65 + hash01(t.seed, k, 335) * 0.5);
      blade(s, t.x + Math.cos(a) * r, t.z + Math.sin(a) * r, a + (hash01(t.seed, k, 337) - 0.5) * 0.6, hh, wd, 0.28 + hash01(t.seed, k, 339) * 0.3, look, hash01(t.seed, k, 341) - 0.5);
    }
  });
  clumps(tuftPlan(), GRASS, 0.13, 0);
  clumps(reedPlan(), REED, 0.09, 1);
  if (!still) leafPlan().filter((_, i) => half(0)(i)).forEach((l, i) => leafShape(s, l, i));
  g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3));
  g.setAttribute('aWind', new THREE.Float32BufferAttribute(s.wind, 4));
  g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(s.leaf, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((s.pos.length / 3) * 2), 2));
  return { geometry: g, triangles: s.pos.length / 9 };
}

/** Wraps the life: the stage's crowns, cloth and scenery boats get their sway, and the new mesh (grass, reeds, leaves) joins the life's group. LITE adds and changes nothing; reduced motion adds the still grass and reeds only. */
export function addWind(/** @type {ReturnType<typeof import('./floatingmarketlife.js').createFloatingMarketLife> & { landmark?: THREE.Mesh }} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = windLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  if (level === 'lite' || !life.group) return life;
  const uniforms = { uWindT: { value: 0 }, uWindAmp: { value: 0.8 }, uBob: { value: 1 } };
  const { geometry, triangles } = windGeometry(level, still);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = 'floatingmarket:wind';
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  /** @type {{ mesh: THREE.Mesh, orig: THREE.Material, mat: THREE.Material }[]} */ const patched = [];
  const grassMat = mesh.material;
  if (!still) {
    const meshes = /** @type {THREE.Mesh[]} */ ([]);
    ctx?.scene?.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh && (o.name.startsWith('floatingmarketb:') || o === life.landmark)) meshes.push(/** @type {THREE.Mesh} */ (o)); });
    for (const m of meshes) {
      const w = windWeights(m.name, m.geometry);
      if (!w) continue;
      m.geometry.setAttribute('aWind', new THREE.BufferAttribute(w, 4));
      m.geometry.setAttribute('aLeaf', new THREE.BufferAttribute(new Float32Array(w.length), 4));
      const orig = patch(m, uniforms);
      patched.push({ mesh: m, orig, mat: /** @type {THREE.Material} */ (m.material) });
    }
    patch(mesh, uniforms, true);
    mesh.userData.wind = uniforms;
  }
  let T = 0, done = false;
  const set = (/** @type {number} */ t) => { uniforms.uWindT.value = t; uniforms.uWindAmp.value = 0.35 + 0.65 * windAt(t); };
  if (!still) set(0);
  return {
    ...life,
    wind: mesh,
    windStats: Object.freeze({ triangles, drawCalls: 1 }),
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ at) {
      life.update(dt, t, at);
      if (done || still) return;
      T += Math.min(dt, 0.1);
      set(T);
    },
    dispose() {
      if (done) return;
      done = true;
      for (const p of patched) { if (p.mesh.material === p.mat) p.mesh.material = p.orig; p.mat.dispose(); }
      life.group.remove(mesh);
      geometry.dispose();
      grassMat.dispose();
      if (mesh.material !== grassMat) /** @type {THREE.Material} */ (mesh.material).dispose();
      life.dispose();
    },
  };
}
