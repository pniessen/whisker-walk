// LAKE AND FEN AT DUSK, BEAUTY PASS: WIND AND MOTION. A breeze comes off the lake and crosses the place in slow gusts (the grass's own direction, src/render/grass.js WIND_DIR); a gust travels, so the far reeds
// nod a moment after the near ones. Nothing is added to stand there: what already stands is moved, in the vertex shader of the meshes that already draw it (no new draw call for those):
//   - the WILLOW crowns lean and ripple as one, and their hanging strands swing further than the crown they hang from (the lake's willows; the nature kit's spruces carry their own wind),
//   - the REEDS (the rims of the capes, the island and the pools, and the fen's tussocks) lean with a gust and nod back, each cattail head exactly as far as the stalk under it (a sway that depends only on height),
//   - the fen's SEDGE hummocks' long blades arch and settle (the blade's root and the mound under it stay fixed),
//   - Marn's BLANKET billows from its line: the top edge, on the line and under its pegs, is still; the hem moves most,
//   - the DARK LANTERN swings a little on its beam (the paper and its two wooden caps swing together, from the beam),
//   - the moored CANOE rocks about its own length (one rigid roll about the line of its mooring cleat, so the rope still meets it and the hull stays closed over the water).
// Not moved, on purpose: tents, posts, the lit lanterns on their posts (they stand on stakes), the jetty, the boardwalk, the lily pads and the water. Nothing solid moves (no collider, perch, job or hint is
// touched, no light is added). One new mesh: up to twelve willow-yellow LEAVES (12 to 15 cm, a pointed leaf of six triangles, drawn unlit so they are never dark from below) let go of the willows nearest the arrival trail,
// drift downwind and lie on the lawn a while (never on a trail, the water, a collider or the jetty). Seeded placement only (hash01); no random number, no clock read here (the life hands us its dt).
// LOW sways at 0.65 strength and draws half the leaves, LITE changes nothing (every mesh is left as it was). Reduced motion holds one still, pleasant lean: no sway, the canoe level, the leaves already lying on the grass.
// Part of the lazy stage (lakefenstageb.js wraps the life slot with addWind); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { WIND_DIR } from '../render/winddir.js';
import { waterClearance } from './water.js';
import * as P from './lakefenplan.js';
import { groundPlan } from './lakefenground.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ uWindT: { value: number }, uWindAmp: { value: number }, uStill: { value: number } }} Shared */
export const TRI_CAP = 500; // this pass's own addition (the leaves), at most
export const STILL_T = 3, STILL_AMP = 0.5; // reduced motion: one fixed, gentle lean
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const WX = WIND_DIR[0], WZ = WIND_DIR[1];

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): reduced; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
/** The gust at the walk's second t: 0.24 (a light air) .. 1 (the strongest puff). Pure. */
export function gust(/** @type {number} */ t) { return 0.62 + 0.23 * Math.sin(t * 0.31) + 0.15 * Math.sin(t * 0.83 + 1.7); }

// ---- the weights on what already stands -------------------------------------------------------------------------------------------------
const WILLOWS = P.ringTrees().filter((t) => t.kind !== 'pine');
const PINES = P.ringTrees().filter((t) => t.kind === 'pine');
const B = P.BLANKET_LINE, D = P.DARK_LANTERN, C = P.CANOE;
const BLANKET_TOP = 1.88, BLANKET_DROP = 1.3;
/** The tree of the list whose reach (k times its scale) holds (x, z). @template {{ x: number, z: number, s: number }} T @param {T[]} list @param {number} x @param {number} z @param {number} k @returns {T | undefined} */
const nearest = (list, x, z, k) => list.find((t) => Math.hypot(x - t.x, z - t.z) < k * t.s);

/** How far (metres) the vertex (x, y, z) of the named mesh swings in a full gust: 0 where it is fixed. 'leaves' (willow crowns and strands, and the pines the kit does not draw), 'reeds' (stalk and cattail head: a
 * function of height only), 'sedge' (the fen hummocks' blades), 'canvas' (Marn's blanket only: the tents are 0), 'paper' and 'wood' (the dark lantern only). Pure. */
export function swayWeight(/** @type {string} */ mesh, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (mesh === 'leaves') {
    const w = nearest(WILLOWS, x, z, 1.7);
    if (w) { // crown (1.8 s to 4 s up) and strands (hanging from 2.7 s): one weight by height, so a strand moves exactly as much as the crown where it hangs, then more toward its tip
      const u = y / w.s;
      return (u >= 2.7 ? 0.5 + 0.12 * clamp01((u - 2.7) / 1.3) : 0.5 + 0.5 * clamp01((2.7 - u) / 2.1)) * 0.5;
    }
    const p = nearest(PINES, x, z, 1.5);
    if (p) return clamp01((y / p.s - 1.4) / 3.3) ** 1.5 * 0.4;
    return 0;
  }
  if (mesh === 'reeds') return y > 0.02 ? Math.min(1.4, y) ** 1.4 * 0.32 : 0;
  if (mesh === 'sedge') {
    for (const h of HUMMOCKS) if (Math.abs(x - h.x) < h.r * 2.6 && Math.abs(z - h.z) < h.r * 2.6 && y > h.h + 0.005) return clamp01((y - h.h) / (h.r * 0.8)) * 0.3;
    return 0;
  }
  if (mesh === 'canvas') {
    if (Math.abs(x - B.x) > 1.6 || Math.abs(z - B.z) > 0.3 || y > BLANKET_TOP + 0.001 || y < BLANKET_TOP - BLANKET_DROP) return 0;
    return clamp01((BLANKET_TOP - y) / 1.05) ** 0.9 * 0.5;
  }
  if (mesh === 'paper' || mesh === 'wood') { // the dark lantern's paper (a sphere) and its two caps (y 1.17 to 2.38), hung from the beam's underside at 2.4
    if (y < 1.1 || y > 2.39 || Math.hypot(x - D.x, z - (D.z + 0.08)) > (mesh === 'paper' ? 0.6 : 0.3)) return 0;
    return clamp01((2.4 - y) / 1.25) * 0.1;
  }
  return 0;
}
const HUMMOCKS = groundPlan('high').hummocks;

// ---- the leaves ---------------------------------------------------------------------------------------------------------------------------
const FALL = 0.55, LIE_END = 0.95, PERIOD = 17;
const LEAF_COLOURS = [0xd2b84a, 0xc9a640, 0xb8b04a, 0xa4b052];
/** May a leaf lie at (x, z)? On the lawn, off every trail, the water, the jetty and every solid. */
export function leafOk(/** @type {number} */ x, /** @type {number} */ z) {
  const J = P.JETTY;
  return Math.abs(x) < 36 && Math.abs(z) < 36 && P.pathGap(x, z) > 0.4 && waterClearance(P.lakefenWaters(), x, z) > 0.6
    && !(x > J.minX - 0.8 && x < J.maxX + 0.8 && z > J.minZ - 0.8 && z < J.maxZ + 0.8)
    && !P.lakefenColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5) && Math.hypot(x - D.x, z - D.z) > 2.5;
}
/** The leaves: `{ x, y, z, lx, lz, ph, len, hex }` (where it lets go, where it lies, its phase in the round, its length in metres). Up to twelve; `level` low keeps every other one, lite none. The three willows nearest the arrival trail give them. */
export function leafSites(level = 'high') {
  if (level === 'lite') return [];
  /** @type {{ x: number, y: number, z: number, lx: number, lz: number, ph: number, len: number, hex: number }[]} */ const out = [];
  const trees = [...WILLOWS].sort((a, b) => Math.hypot(a.x - 2, a.z - 30) - Math.hypot(b.x - 2, b.z - 30)).slice(0, 3); // the willows nearest the arrival trail (the cat's first sight of them)
  trees.forEach((t, i) => {
    for (let k = 0; k < [5, 4, 3][i]; k++) {
      const a = hash01(t.x, t.z, 80 + k) * 6.283, x = t.x + Math.cos(a) * 1.0 * t.s, z = t.z + Math.sin(a) * 1.0 * t.s, y = (2.0 + hash01(t.z, t.x, 90 + k) * 0.8) * t.s;
      let lx = x, lz = z, ok = false;
      for (let n = 0; n < 60 && !ok; n++) { // the breeze takes it downwind, two to five metres, a little off line each try
        const d = 2 + hash01(x, z, 100 + n) * 3 + n * 0.05, b = (hash01(z, x, 110 + n) - 0.5) * 1.6, c = Math.cos(b), s = Math.sin(b);
        lx = x + (WX * c - WZ * s) * d; lz = z + (WX * s + WZ * c) * d;
        ok = leafOk(lx, lz);
      }
      if (!ok) continue;
      out.push({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, z: Math.round(z * 100) / 100, lx: Math.round(lx * 100) / 100, lz: Math.round(lz * 100) / 100, ph: ((i * 5 + k) * 0.083 + hash01(i, k, 7) * 0.05) % 1, len: 0.12 + hash01(k, i, 8) * 0.03, hex: LEAF_COLOURS[(i + k) % LEAF_COLOURS.length] });
    }
  });
  return level === 'low' ? out.filter((_, n) => n % 2 === 0) : out;
}
/** One pointed leaf of six triangles (a midrib, a widest point a third of the way up), `len` long, laid along z, flat, its rib raised a hair; unlit colours. */
function leafGeometry(/** @type {ReturnType<typeof leafSites>} */ sites) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), org = /** @type {number[]} */ ([]), land = /** @type {number[]} */ ([]), c = new THREE.Color();
  for (const s of sites) {
    const L = s.len, w = L * 0.2;
    /** @type {(a: number, b: number, c: number) => [number, number, number]} */ const v3 = (a, b, c) => [a, b, c];
    const base = v3(0, 0, -L / 2), tip = v3(0, 0.006, L / 2), mid = v3(0, 0.012, -L * 0.05), lw = v3(-w, 0, -L * 0.12), rw = v3(w, 0, -L * 0.12), lu = v3(-w * 0.55, 0.003, L * 0.22), ru = v3(w * 0.55, 0.003, L * 0.22);
    for (const [i, j, k, shade] of /** @type {[[number, number, number], [number, number, number], [number, number, number], number][]} */ ([[base, lw, mid, 1], [lw, lu, mid, 0.94], [lu, tip, mid, 0.9], [base, mid, rw, 0.92], [mid, ru, rw, 0.86], [mid, tip, ru, 0.82]])) {
      c.setHex(s.hex).multiplyScalar(0.9 * shade);
      for (const q of [i, j, k]) { pos.push(q[0], q[1], q[2]); col.push(c.r, c.g, c.b); org.push(s.x, s.y, s.z); land.push(s.lx - s.x, s.lz - s.z, s.ph); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aOrigin', new THREE.Float32BufferAttribute(org, 3));
  g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 3));
  return g;
}

// ---- the shaders --------------------------------------------------------------------------------------------------------------------------
/** Wind: a lean downwind (the gust's strength travels with the wind), a ripple on top, a little flutter across it. aSway is metres of travel at a full gust. */
const SWAY = `
{
  vec2 wd = vec2(${WX.toFixed(2)}, ${WZ.toFixed(2)});
  float along = dot(transformed.xz, wd);
  float env = 0.5 + 0.5 * sin(uWindT * 0.45 - along * 0.14);
  float ph = uWindT * uFreq - along * 0.3 + transformed.y * 0.5;
  float rip = uStill > 0.5 ? 0.0 : sin(ph) + 0.35 * sin(ph * 2.3 + transformed.x * 0.7);
  float k = aSway * uWindAmp * (uStill > 0.5 ? 1.0 : 0.45 + 0.55 * env);
  vec2 off = wd * ((0.55 + 0.6 * rip) * k) + vec2(-wd.y, wd.x) * (0.25 * rip * k);
  transformed.xz += off;
  transformed.y -= length(off) * 0.12;
}`;
/** The blanket: it billows off its line, a swell that comes and goes; its hem lifts as it swings. */
const CLOTH = `
{
  vec2 wd = vec2(${WX.toFixed(2)}, ${WZ.toFixed(2)});
  float env = 0.5 + 0.5 * sin(uWindT * 0.45 - dot(transformed.xz, wd) * 0.14);
  float ph = uWindT * uFreq + transformed.x * 1.3;
  float rip = uStill > 0.5 ? 0.0 : sin(ph) + 0.4 * sin(ph * 2.1 + 1.1);
  float k = aSway * uWindAmp * (uStill > 0.5 ? 1.0 : 0.45 + 0.55 * env);
  transformed.z += ((0.5 + 0.6 * rip) * 0.8 + 0.25 * sin(transformed.x * 4.0 - uWindT * 2.3) * (uStill > 0.5 ? 0.0 : 1.0)) * k;
  transformed.x += (0.35 + 0.5 * rip) * k * 0.9;
  transformed.y += (0.3 + 0.5 * abs(rip)) * k * 0.3;
}`;
/** A pendulum swing: the lantern leans with the gust and swings back, weight aSway (metres) at the bottom. */
const SWING = `
{
  vec2 wd = vec2(${WX.toFixed(2)}, ${WZ.toFixed(2)});
  float env = 0.5 + 0.5 * sin(uWindT * 0.45 - dot(transformed.xz, wd) * 0.14);
  float s = uStill > 0.5 ? 0.0 : sin(uWindT * uFreq);
  float k = aSway * uWindAmp * (uStill > 0.5 ? 1.0 : 0.4 + 0.6 * env);
  transformed.xz += wd * ((0.6 + 0.7 * s) * k);
  transformed.y -= abs(0.6 + 0.7 * s) * k * 0.08;
}`;
/** The canoe: one rigid roll about the line through its cleat (the long axis at y 0.4), in an angle that follows the lake's slow swell; none while still. */
const ROCK = `
{
  float a = uStill > 0.5 ? 0.0 : (sin(uWindT * 0.95) * 0.8 + sin(uWindT * 1.7 + 1.3) * 0.35) * uWindAmp * 0.07;
  vec3 ax = vec3(${Math.sin(C.yaw).toFixed(5)}, 0.0, ${Math.cos(C.yaw).toFixed(5)});
  vec3 pv = vec3(${C.x}, 0.4, ${C.z});
  vec3 r = transformed - pv;
  float ca = cos(a), sa = sin(a);
  transformed = pv + r * ca + cross(ax, r) * sa + ax * dot(ax, r) * (1.0 - ca);
}`;
const LEAF = `
{
  float u = uStill > 0.5 ? 0.88 : fract(uWindT / ${PERIOD.toFixed(1)} + aLand.z);
  float f = clamp(u / ${FALL}, 0.0, 1.0);
  float fe = f * f * (3.0 - 2.0 * f) * 0.35 + f * 0.65;
  float live = smoothstep(0.0, 0.02, u) * (1.0 - smoothstep(${LIE_END}, 1.0, u));
  float air = 1.0 - step(1.0, f);
  float s1 = sin(f * 15.0 + aLand.z * 40.0), s2 = cos(f * 11.0 + aLand.z * 23.0);
  float ay = f * 6.0 + aLand.z * 6.28, ax = s1 * air * 0.9, cz = s2 * air * 0.55;
  vec3 p = transformed;
  p = vec3(p.x * cos(ay) + p.z * sin(ay), p.y, -p.x * sin(ay) + p.z * cos(ay));
  p = vec3(p.x, p.y * cos(ax) - p.z * sin(ax), p.y * sin(ax) + p.z * cos(ax));
  p = vec3(p.x * cos(cz) - p.y * sin(cz), p.x * sin(cz) + p.y * cos(cz), p.z);
  vec3 o = aOrigin;
  float sway = air * sin(f * 9.0 + aLand.z * 30.0) * 0.3 * sin(f * 3.14159);
  transformed = p * live + vec3(o.x + aLand.x * fe + sway, mix(o.y, 0.03, fe), o.z + aLand.y * fe + sway * 0.5);
}`;

/** @param {THREE.Material} base @param {string} key @param {Shared & Record<string, { value: number }>} uni @param {string} decl @param {string} body */
function patched(base, key, uni, decl, body) {
  const mat = base.clone();
  const prev = base.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(base, shader, renderer);
    Object.assign(shader.uniforms, uni);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${decl}\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uStill;\nuniform float uFreq;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${body}`);
  };
  const prevKey = base.customProgramCacheKey;
  mat.customProgramCacheKey = () => `${prevKey.call(base)}|${key}`;
  mat.needsUpdate = true;
  return mat;
}

/** Wraps a built life with the breeze. Returns it unchanged on LITE. Adds `wind` ({ enable(on), seek(t), uniforms, info }) for the pictures and the tests. */
export function addWind(/** @type {ReturnType<typeof import('./lakefenlife.js').createLakefenLife>} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const level = windLevel(ctx?.tier);
  if (level === 'lite' || !ctx?.scene) return life;
  const scale = level === 'low' ? 0.65 : 1, still = !!ctx.reducedMotion, scene = ctx.scene;
  /** @type {Shared} */ const shared = { uWindT: { value: STILL_T }, uWindAmp: { value: STILL_AMP * scale }, uStill: { value: still ? 1 : 0 } };
  const unis = (/** @type {number} */ freq) => ({ ...shared, uFreq: { value: freq } });
  /** @type {{ mesh: THREE.Mesh, was: THREE.Material | THREE.Material[], mine: THREE.Material }[]} */ const swapped = [];
  const find = (/** @type {string} */ n) => /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(n) ?? life.group.getObjectByName(n));
  /** Gives the mesh its weights (when `weigh` is a mesh key) and its wind shader. */
  const take = (/** @type {string} */ name, /** @type {string | null} */ weigh, /** @type {string} */ key, /** @type {number} */ freq, /** @type {string} */ body, decl = 'attribute float aSway;') => {
    const mesh = find(name);
    if (!mesh || Array.isArray(mesh.material)) return;
    if (weigh) {
      const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count);
      let any = false;
      for (let i = 0; i < pos.count; i++) { w[i] = swayWeight(weigh, pos.getX(i), pos.getY(i), pos.getZ(i)); any = any || w[i] > 0; }
      if (!any) return;
      mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
    }
    const mine = patched(mesh.material, key, unis(freq), decl, body);
    swapped.push({ mesh, was: mesh.material, mine });
    mesh.material = mine;
  };
  take('lakefen:leaves', 'leaves', 'lfw-crowns', 0.85, SWAY);
  take('lakefenb:reeds', 'reeds', 'lfw-reeds', 1.7, SWAY);
  take('lakefen:ground', 'sedge', 'lfw-sedge', 1.35, SWAY);
  take('lakefenb:canvas', 'canvas', 'lfw-cloth', 1.25, CLOTH);
  take('lakefenb:paper', 'paper', 'lfw-lantern', 1.9, SWING);
  take('lakefenb:wood', 'wood', 'lfw-lantern', 1.9, SWING);
  take('lakefenb:canoe', null, 'lfw-canoe', 0, ROCK, '');
  const leaves = leafSites(level);
  /** @type {THREE.Mesh[]} */ const added = [];
  /** @type {THREE.Material[]} */ const mats = [];
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  if (leaves.length) {
    const geo = leafGeometry(leaves);
    const basic = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const mat = patched(basic, 'lfw-leaves', unis(0), 'attribute vec3 aOrigin;\nattribute vec3 aLand;', LEAF);
    basic.dispose();
    const m = new THREE.Mesh(geo, mat);
    m.name = 'lakefen:wind:leaves'; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    life.group.add(m); added.push(m); mats.push(mat); geos.push(geo);
  }
  let T = STILL_T, on = true, done = false;
  const drive = () => { shared.uWindT.value = on && !still ? T : STILL_T; shared.uWindAmp.value = on ? (still ? STILL_AMP : 0.3 + 0.7 * gust(T)) * scale : 0; for (const m of added) m.visible = on; };
  drive();
  const tris = added.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ cam) {
      life.update(dt, t, cat, cam);
      if (!still) { T += Math.min(dt, 0.1); drive(); }
    },
    wind: {
      enable(/** @type {boolean} */ v) { on = v; drive(); },
      seek(/** @type {number} */ t) { T = t; drive(); },
      uniforms: shared, level, still,
      swapped: swapped.map((s) => /** @type {string} */ (s.mesh.name)),
      info: Object.freeze({ triangles: tris, drawCalls: added.length, leaves: leaves.length }),
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const s of swapped) { s.mesh.material = /** @type {THREE.Material} */ (s.was); s.mine.dispose(); s.mesh.geometry.deleteAttribute('aSway'); }
      for (const m of added) life.group.remove(m);
      for (const m of mats) m.dispose();
      for (const g of geos) g.dispose();
    },
  };
}
