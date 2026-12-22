// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS, WIND AND MOTION. A warm breeze comes over the place from the west in slow gusts that TRAVEL (the far crowns lean a moment after the near ones), and what already stands there moves:
//   - the tree CROWNS (and the vines that hang from them) lean and ripple, more at the tops than at the trunks,
//   - the banana, elephant-ear, fern, ginger, palm and monstera CLUMPS and the low ferns bend, their tips most, the stalk's foot not at all,
//   - the giant leaves held out over her head from the trunks, and the vines that hang from their tips, nod (a vine's top moves exactly as much as the leaf it hangs from),
//   - the eight big shelter leaves nod a little on their stalks,
//   - a few leaves (15 cm, one folded leaf of four triangles, drawn unlit so they are never black from below) let go of the near crowns, tumble down the breeze and lie on open ground a while.
// All of it is a small vertex sway in the shader of the meshes that already draw these things (their own material, patched in place; no new draw call for that). A vertex's sway is a pure function of where it is, so
// two pieces that meet (a stalk and its leaf, a crown lump and the limb under it, a vine and its leaf) move together. Nothing solid moves: no collider, perch, job spot or hint is touched (the canopy walk, the sloth's tree, the banana
// plant and the orchid stump are left still), no light is added. Seeded placement only; no random number, no clock read here (the walk's seconds arrive as `t`). One new mesh (the leaves, 4 triangles each, at most 56), one draw call.
// LOW sways at half strength and drops half the leaves, LITE does none of it. Reduced motion holds one still, gentle lean and the leaves already lie on the ground (nothing hangs in mid-air).
// Part of the lazy story stage (junglestagestory.js); nothing here runs at start-up. A breeze, never a storm: the biggest swing is about a metre at a tall crown's top.
// =============================================================================
import * as THREE from 'three';
import * as P from './jungleplan.js';
import { hash01 } from './hashmath.js';
import { rungOf } from './junglesparkle.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
export const TRI_CAP = 500; // this pass's own addition (the leaves), at most
export const STILL_T = 3, STILL_AMP = 0.55; // reduced motion: one fixed, gentle lean
export const LEAF_LEN = 0.15, LEAF_PERIOD = 26, LEAF_FALL = 0.8, LEAF_LIE_END = 0.97;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sst = (/** @type {number} */ v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };

/** The jungle's own rung (junglesparkle.js rungOf): 'lite' (no shadows, or the bare rung) draws none of this, 'low' half, else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (tier?.bare) return 'lite';
  return /** @type {'high' | 'low' | 'lite'} */ (rungOf(tier));
}
/** The gust at the walk's second t: 0.25 (a light air) .. 1 (the strongest puff). Pure. */
export function gust(/** @type {number} */ t) { return 0.62 + 0.23 * Math.sin(t * 0.31) + 0.15 * Math.sin(t * 0.83 + 1.7); }

// ---- what stays still ---------------------------------------------------------------------------------------------------------------
/** Round places nothing may move: [x, z, r]: the canopy walk (its perches, swing and lookout), the sloth's tree, the banana plant of the job, the orchid stump. */
export const STILL_PLACES = Object.freeze([[24, -24, 14.5], [-34.4, -15.2, 6], [13.6, -13.4, 3.2], [38, 9.2, 3]].map((k) => Object.freeze(k)));
const stillHere = (/** @type {number} */ x, /** @type {number} */ z) => STILL_PLACES.some((k) => Math.hypot(x - k[0], z - k[1]) < k[2]);

// ---- the sites: what stands there, and how far it may swing -------------------------------------------------------------------------
/** @typedef {{ kind: 'tree' | 'clump' | 'fern' | 'over' | 'vine', x: number, z: number, gy: number, r: number, [k: string]: number | string }} Site */
const CELL = 7;
/** @type {{ sites: Site[], grid: Map<number, Site[]> } | null} */ let memo = null;
/** The foliage plan, fetched when the wind starts (stage b already has it, so it costs this stage nothing to download). @type {(() => ReturnType<typeof import('./junglefoliage.js').foliagePlan>) | null} */ let foliage = null;
const loadFoliage = async () => { foliage ??= (await import('./junglefoliage.js')).foliagePlan; };
const key = (/** @type {number} */ i, /** @type {number} */ j) => (i + 512) * 4096 + (j + 512);

function build() {
  /** @type {Site[]} */ const sites = [];
  for (const k of P.scatterTrees()) {
    if (stillHere(k.x, k.z)) continue;
    const palm = k.kind === 'palm';
    const H = /** @type {{ top?: number }} */ (k).top ?? (palm ? 6.4 + 1.8 : 7.6) * k.s;
    sites.push({ kind: 'tree', x: k.x, z: k.z, gy: P.jungleY(k.x, k.z), r: (palm ? 3.4 : 4.6) * k.s, H, amp: Math.min(1.1, Math.max(0.5, 0.09 * H)) });
  }
  const { clumps, overhead, vines } = foliage ? foliage() : { clumps: [], overhead: [], vines: [] };
  for (const c of clumps) if (!stillHere(c.x, c.z)) sites.push({ kind: 'clump', x: c.x, z: c.z, gy: P.jungleY(c.x, c.z), r: 2.7 * c.s, s: c.s });
  for (const f of P.scatterFerns()) if (!stillHere(f.x, f.z)) sites.push({ kind: 'fern', x: f.x, z: f.z, gy: P.jungleY(f.x, f.z), r: 1.25 * f.s, s: f.s });
  for (const o of overhead) if (!stillHere(o.x, o.z)) sites.push({ kind: 'over', x: o.x, z: o.z, gy: o.y, r: o.len + 1.7, len: o.len });
  for (const v of vines) if (!stillHere(v.x, v.z)) sites.push({ kind: 'vine', x: v.x, z: v.z, gy: v.y, r: 0.85, len: v.len });
  /** @type {Map<number, Site[]>} */ const grid = new Map();
  for (const s of sites) {
    const i0 = Math.floor((s.x - s.r) / CELL), i1 = Math.floor((s.x + s.r) / CELL), j0 = Math.floor((s.z - s.r) / CELL), j1 = Math.floor((s.z + s.r) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const kk = key(i, j); const a = grid.get(kk); if (a) a.push(s); else grid.set(kk, [s]); }
  }
  return { sites, grid };
}
let memoFoliage = false;
const index = () => { if (!memo || memoFoliage !== !!foliage) { memoFoliage = !!foliage; memo = build(); } return memo; };
const near = (/** @type {number} */ x, /** @type {number} */ z) => index().grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [];

/** The crown's sway at (x, y, z), metres at the strongest gust: the trunk's lower half is fixed, the top moves most. 0 where no tree is. */
function treeWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  /** @type {Site | null} */ let best = null; let bd = 9;
  for (const s of near(x, z)) { if (s.kind !== 'tree') continue; const d = Math.hypot(x - s.x, z - s.z) / s.r; if (d < 1 && d < bd) { bd = d; best = s; } }
  if (!best) return 0;
  const H = /** @type {number} */ (best.H), lo = best.gy + 0.5 * H;
  return sst((y - lo) / (0.5 * H)) * /** @type {number} */ (best.amp);
}
/** An overhead leaf's sway at (x, y, z): none at the trunk, most at the tip. -1 when no overhead leaf is there. */
function overWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  for (const s of near(x, z)) {
    if (s.kind !== 'over') continue;
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < s.r && Math.abs(y - s.gy) < 1.3) return sst((d - 0.4) / (/** @type {number} */ (s.len) + 0.6)) * 0.3;
  }
  return -1;
}
/** What a vine hangs from moves by this at its top (the leaf it hangs from, or else the crown). */
function hostWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const o = overWeight(x, y + 0.5, z);
  return o >= 0 ? o : treeWeight(x, y, z);
}

/**
 * How far (metres) the vertex (x, y, z) of the named mesh may swing in a full gust: 0 where it is fixed. Pure; depends only on where the vertex is, so pieces that meet move together.
 * 'jungle:tree' and 'jungle:treeBackSoft' crowns; 'jungle:paintSoft' the clumps, ferns, overhead leaves and vines; 'jungle:paint' the eight big shelter leaves.
 */
export function swayWeight(/** @type {string} */ mesh, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (mesh === 'jungle:tree' || mesh === 'jungle:treeBackSoft') return treeWeight(x, y, z);
  if (mesh === 'jungle:paint') {
    for (const l of P.LEAVES) { // a shelter leaf: its cone nods on the stalk's top, the stalk (a hand's width) not at all
      const d = Math.hypot(x - l.x, z - l.z);
      if (d < l.r + 0.3 && y > P.jungleY(l.x, l.z) + l.h - 0.4) return sst((d - 0.3) / l.r) * 0.16;
    }
    return 0;
  }
  if (mesh !== 'jungle:paintSoft') return 0;
  const cands = near(x, z);
  for (const s of cands) { // a vine: its top moves with what it hangs from, its tail a little more
    if (s.kind !== 'vine') continue;
    if (Math.hypot(x - s.x, z - s.z) < s.r && y < s.gy + 0.4 && y > s.gy - /** @type {number} */ (s.len) - 0.3) return Math.min(1.1, hostWeight(s.x, s.gy, s.z) + 0.2 * clamp01((s.gy - y) / /** @type {number} */ (s.len)));
  }
  const o = overWeight(x, y, z);
  if (o >= 0) return o;
  for (const s of cands) {
    const d = Math.hypot(x - s.x, z - s.z), h = y - s.gy;
    if (s.kind === 'clump' && d < s.r && h > -0.2 && h < 2.7 * /** @type {number} */ (s.s)) { const k = /** @type {number} */ (s.s); return (0.65 * sst(h / (2.0 * k)) + 0.35 * sst(d / (2.2 * k))) * 0.6 * k; }
    if (s.kind === 'fern' && d < s.r && h > -0.2 && h < 1.4 * /** @type {number} */ (s.s)) { const k = /** @type {number} */ (s.s); return sst(h / (0.9 * k)) * 0.4 * k; }
  }
  return treeWeight(x, y, z); // the vines under the crowns
}

// ---- the leaves --------------------------------------------------------------------------------------------------------------------
/** The wind's direction on the ground (it blows toward the east and a little south). */
const DIR = Object.freeze({ x: 0.96, z: 0.28 });
const HEX = [0x9aa83c, 0xc9a73a, 0x7fae3e, 0xb5782c, 0xa8b043];
/** May a leaf lie at (x, z)? Open ground: off every collider (and half a metre round it), the river, the lodge, the stepping stones, the story's places. */
export function leafOk(/** @type {number} */ x, /** @type {number} */ z) {
  return P.clearOf(x, z, 0.5) && !stillHere(x, z) && !P.jungleColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6);
}
/** The leaves: `{ x, y, z, lx, ly, lz, ph, hex }` (where it lets go, where it lies). `level` low keeps every other one, lite none. Seeded; each landing is found by trying the breeze's drift. */
export function leafSites(level = 'high') {
  if (level === 'lite') return [];
  /** @type {{ x: number, y: number, z: number, lx: number, ly: number, lz: number, ph: number, hex: number }[]} */ const out = [];
  // the crowns nearest the start and the lodge (a child walking in sees these first); the green wall and the canopy walk never drop one
  const trees = P.scatterTrees().filter((k) => !k.rim && !stillHere(k.x, k.z) && k.shape !== 'snag').sort((a, b) => Math.hypot(a.x + 2, a.z - 18) - Math.hypot(b.x + 2, b.z - 18)).slice(0, 14);
  trees.forEach((t, i) => {
    if (level === 'low' && i % 2) return;
    const a = hash01(t.x, t.z, 80) * 6.283, x = t.x + Math.cos(a) * 1.1 * t.s, z = t.z + Math.sin(a) * 1.1 * t.s;
    const y = P.jungleY(t.x, t.z) + 0.62 * (t.top ?? 7 * t.s);
    let lx = x, lz = z;
    for (let n = 0; n < 60; n++) { // the breeze takes it east, three to seven metres, a little off line each try
      const d = 3 + hash01(x, z, 100 + n) * 4, b = (hash01(z, x, 110 + n) - 0.5) * 1.6;
      lx = x + (DIR.x * Math.cos(b) - DIR.z * Math.sin(b)) * d; lz = z + (DIR.z * Math.cos(b) + DIR.x * Math.sin(b)) * d;
      if (leafOk(lx, lz)) break;
    }
    if (!leafOk(lx, lz)) return; // nowhere clear: this crown drops none
    out.push({ x, y, z, lx, ly: P.jungleY(lx, lz) + 0.035, lz, ph: (i * 0.37 + hash01(i, 7, 3) * 0.2) % 1, hex: HEX[i % HEX.length] });
  });
  return out;
}
/** One folded leaf of four triangles, LEAF_LEN long, lying along z with its rib raised; unlit colours, a shade a face. */
function leafGeometry(/** @type {ReturnType<typeof leafSites>} */ sites) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), org = /** @type {number[]} */ ([]), land = /** @type {number[]} */ ([]), c = new THREE.Color();
  for (const s of sites) {
    const L = LEAF_LEN, w = L * 0.46;
    /** @type {(a: number, b: number, c: number) => [number, number, number]} */ const v3 = (a, b, c2) => [a, b, c2];
    const B = v3(0, 0, -L / 2), T = v3(0, 0.004, L / 2), M = v3(0, 0.016, 0), Lf = v3(-w / 2, 0, -L * 0.05), Rt = v3(w / 2, 0, -L * 0.05);
    for (const [i, j, k, shade] of /** @type {[[number, number, number], [number, number, number], [number, number, number], number][]} */ ([[B, Lf, M, 1], [Lf, T, M, 0.9], [B, M, Rt, 0.88], [M, T, Rt, 0.8]])) {
      c.setHex(s.hex).multiplyScalar(/** @type {number} */ (shade));
      for (const q of [i, j, k]) { pos.push(q[0], q[1], q[2]); col.push(c.r, c.g, c.b); org.push(s.x, s.y, s.z); land.push(s.lx - s.x, s.lz - s.z, s.ph, s.ly); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aOrigin', new THREE.Float32BufferAttribute(org, 3));
  g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 4));
  return g;
}

// ---- the shaders -------------------------------------------------------------------------------------------------------------------
const SWAY = `
{
  vec3 wq = transformed;
  float env = 0.5 + 0.5 * sin(uWindT * 0.42 - (wq.x * 0.09 + wq.z * 0.03));
  float osc = 0.6 * sin(uWindT * 1.15 + wq.x * 0.31 + wq.z * 0.23) + 0.4 * sin(uWindT * 1.9 + wq.z * 0.5 + wq.x * 0.1);
  float mv = aSway * uWindAmp * (0.25 + 0.75 * env);
  transformed.x += mv * (0.85 + 0.5 * osc);
  transformed.z += mv * (0.25 + 0.6 * sin(uWindT * 0.9 + wq.x * 0.2 + 1.3));
  transformed.y -= abs(mv) * 0.1;
}`;
const LEAF = `
{
  float u = uStill > 0.5 ? 0.9 : fract(uWindT / ${LEAF_PERIOD.toFixed(1)} + aLand.z);
  float f = clamp(u / ${LEAF_FALL}, 0.0, 1.0);
  float fe = f * f * (3.0 - 2.0 * f) * 0.3 + f * 0.7;
  float live = smoothstep(0.0, 0.02, u) * (1.0 - smoothstep(${LEAF_LIE_END}, 1.0, u));
  float air = 1.0 - step(1.0, f);
  float s1 = sin(f * 22.0 + aLand.z * 40.0), s2 = cos(f * 17.0 + aLand.z * 23.0);
  float ay = f * 9.0 + aLand.z * 6.28, ax = s1 * air * 0.9, cz = s2 * air * 0.6;
  vec3 p = transformed;
  p = vec3(p.x * cos(ay) + p.z * sin(ay), p.y, -p.x * sin(ay) + p.z * cos(ay));
  p = vec3(p.x, p.y * cos(ax) - p.z * sin(ax), p.y * sin(ax) + p.z * cos(ax));
  p = vec3(p.x * cos(cz) - p.y * sin(cz), p.x * sin(cz) + p.y * cos(cz), p.z);
  float sway = air * sin(f * 12.0 + aLand.z * 30.0) * 0.45 * sin(f * 3.14159);
  vec3 o = aOrigin;
  transformed = p * live + vec3(o.x + aLand.x * fe + sway, mix(o.y, aLand.w, fe), o.z + aLand.y * fe + sway * 0.4);
}`;

/** @param {THREE.Material} mat @param {string} key @param {Record<string, { value: number }>} uni @param {string} decl @param {string} body */
function patchInPlace(mat, key, uni, decl, body) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    if (prev) prev.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uni);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${decl}\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uStill;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${body}`);
  };
  mat.customProgramCacheKey = () => `${prevKey.call(mat)}|${key}`;
  mat.needsUpdate = true;
  return () => { mat.onBeforeCompile = prev; mat.customProgramCacheKey = prevKey; mat.needsUpdate = true; };
}

/** `ctx` = { scene, tier, reducedMotion }. update(dt, t) writes this frame; everything is made once and nothing grows. Returns an inert life on LITE. */
export function createJungleWind(/** @type {{ scene: THREE.Object3D, tier?: Tier, reducedMotion?: boolean }} */ { scene, tier = null, reducedMotion = false }) {
  const level = windLevel(tier);
  const still = !!reducedMotion;
  const uni = { uWindT: { value: STILL_T }, uWindAmp: { value: 0 }, uStill: { value: still ? 1 : 0 } };
  if (level === 'lite') return { level, uniforms: uni, info: Object.freeze({ triangles: 0, drawCalls: 0, leaves: 0, swayed: 0 }), ready: Promise.resolve(), update() {}, dispose() {}, enable() {} };
  const scale = level === 'low' ? 0.5 : 1;
  /** @type {(() => void)[]} */ const undo = [];
  /** @type {THREE.BufferGeometry[]} */ const weighted = [];
  /** @type {Set<THREE.Material>} */ const done = new Set();
  let swayed = 0, gone = false;
  const apply = () => {
  for (const name of ['jungle:tree', 'jungle:treeBackSoft', 'jungle:paintSoft', 'jungle:paint']) { // the meshes that already draw the crowns, clumps, ferns, vines and shelter leaves
    const mesh = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(name));
    if (!mesh || Array.isArray(mesh.material)) continue;
    const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) { w[i] = swayWeight(name, pos.getX(i), pos.getY(i), pos.getZ(i)); if (w[i] > 0) swayed++; }
    mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
    weighted.push(mesh.geometry);
    if (!done.has(mesh.material)) { done.add(mesh.material); undo.push(patchInPlace(mesh.material, 'jungle-sway', uni, 'attribute float aSway;', SWAY)); }
  }
  };
  const ready = loadFoliage().then(() => { if (!gone) apply(); });
  const leaves = leafSites(level);
  /** @type {THREE.Mesh | null} */ let leafMesh = null;
  if (leaves.length) {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
    undo.push(patchInPlace(mat, 'jungle-leaves', uni, 'attribute vec3 aOrigin;\nattribute vec4 aLand;', LEAF));
    leafMesh = new THREE.Mesh(leafGeometry(leaves), mat);
    leafMesh.name = 'jungle:wind:leaves'; leafMesh.castShadow = false; leafMesh.receiveShadow = false; leafMesh.frustumCulled = false;
    Object.assign(leafMesh.userData, { noMerge: true, noCast: true, noContactShadow: true, wind: uni }); // (`wind`: the pictures and the tests read the clock the shaders run on)
    scene.add(leafMesh);
  }
  let on = true;
  const drive = (/** @type {number} */ t) => { uni.uWindT.value = on && !still ? t : STILL_T; uni.uWindAmp.value = on ? (still ? STILL_AMP : 0.6 + 0.4 * gust(t)) * scale : 0; if (leafMesh) leafMesh.visible = on; };
  drive(STILL_T);
  const tris = leafMesh ? leafMesh.geometry.attributes.position.count / 3 : 0;
  return {
    level, uniforms: uni, leafMesh,
    ready,
    info: Object.freeze({ triangles: tris, drawCalls: leafMesh ? 1 : 0, leaves: leaves.length, get swayed() { return swayed; } }),
    enable(/** @type {boolean} */ v) { on = v; drive(uni.uWindT.value); },
    update(/** @type {number} */ _dt, /** @type {number} */ t) { if (!still) drive(t); },
    dispose() {
      gone = true;
      for (const u of undo) u();
      for (const g of weighted) g.deleteAttribute('aSway');
      if (leafMesh) { scene.remove(leafMesh); leafMesh.geometry.dispose(); /** @type {THREE.Material} */ (leafMesh.material).dispose(); leafMesh = null; }
    },
  };
}
