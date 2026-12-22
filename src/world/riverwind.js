import * as THREE from 'three';
import { hash01, waterGap } from './builder.js';

// THE RIVER, BEAUTY PASS: WIND AND MOTION. A breeze, never a storm. What already stands in the marsh leans in slow gusts that TRAVEL across it (a band of
// stronger air crosses the place, so no two crowns move together): the crowns of the willows, alders and pines, the willows' hanging curtains (the
// hang swings further than the crown it hangs from), the reedbeds, the cattails, the tussocks and the osier clumps. All of that is the vertex shader only: each vertex carries
// `aSway` (0 at the root, the trunk and the crown's foot, rising to the free tip), so a reed head moves with its stalk and a curtain's top with its crown by
// construction (the same function of height), no new triangle and no new draw; no collider, perch or job thing moves (a trunk below 2.2 m, the Old Willow
// and everything near the ground stay put; a bank plant's foot is fixed). Then ONE small extra mesh (one draw, 4 triangles a leaf, at most 32 leaves): a few
// willow and alder leaves come off the crowns, tumble down-wind and land on dry ground, clear of the water and every collider, lie a moment, and shrink away
// (unlit, so never black from below; 15 cm long). LOW leans at half strength and keeps half the leaves; LITE (bare or rung 7+) none of it (the meshes are
// left alone). Reduced motion: one fixed gentle lean and no leaves (nothing in mid-air). Dusk: the lean stays, the leaves are not drawn (unlit, they would glow).
// Seeded (hash01), no random number, no clock of its own (the life's `dt`). This file reads no other river file: river.js hands it the trees, the waters,
// the colliders and the plants' spots.

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, scale: number }} TreeAt */
/** @typedef {{ x: number, z: number, r: number, h: number, k: number }} SwaySpot */
/** @typedef {{ x: number, z: number, r: number }} Circle */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const WIND_AMP = 0.85; // metres of lean at weight 1 and a full gust
export const STILL_T = 4, STILL_GUST = 0.6; // reduced motion: one fixed, pleasant lean
export const DIR = Object.freeze({ x: 0.8, z: 0.6 }); // the way the air goes (the lawn's grass leans the same way)
export const LEAF_TRIS = 4, LEAVES_HIGH = 32, TRI_CAP = 140;
export const LEAF_LEN = 0.15; // metres, tip to base
export const FOOT = 2.2; // a trunk is fixed below this height (the Sure Claws forks are at most 1.9)
export const DRIFT_MESH = 'river:breeze';

/** 'lite' (bare or rung 7+): none; 'low': half; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
export const windScale = (/** @type {'high' | 'low' | 'lite'} */ level) => (level === 'lite' ? 0 : level === 'low' ? 0.5 : 1);

/** The gust at walk second t, 0..1: a slow swell with a quicker flutter on it. Pure. (The shader adds the travelling band on top.) */
export function gustAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.73 + 1.1)); }

/** How freely a crown vertex at world height wy moves: fixed under FOOT, rising to the top. Pure. */
export const crownWeight = (/** @type {number} */ wy) => 2.4 * clamp01((wy - FOOT) / 2.8) ** 1.2;
const CURTAIN_TOP = 2.9; // local y of the willow's strands' tops (plants.js willow)
/** A willow strand's weight at local y: what the crown has at its top, plus a swing that grows down the strand. Pure. */
export const curtainWeight = (/** @type {number} */ y, /** @type {number} */ scale) => crownWeight(CURTAIN_TOP * scale) + 0.7 * clamp01((CURTAIN_TOP - y) / 1.5);
/** A reed's weight at height y (0 at the foot). Pure. */
export const reedWeight = (/** @type {number} */ y) => 0.35 * clamp01(y / 1.0) ** 1.4;

const V = new THREE.Vector3();
/** The height of a vertex of `m` in its tree group's own frame (a crown or a trunk is placed by its mesh's matrix, not baked into the geometry). */
const inGroup = (/** @type {THREE.Mesh} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => V.set(x, y, z).applyMatrix4(m.matrix).y;
const isTree = (/** @type {THREE.Object3D} */ o) => !!(o.userData.canopy || o.userData.mapCrown) && o.name !== 'oldWillow';

/** The shared shader patch. Lean along the wind in a travelling gust, a little across it, a dip as it bends, and a quick shimmer. */
const SWAY_GLSL = `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  mat3 toLocal = inverse(mat3(modelMatrix));
  float fr = dot(wp.xz, vec2(0.8, 0.6));
  float band = 0.5 + 0.5 * sin(fr * 0.10 - uWindT * 0.62);
  float ph = uWindT * 1.35 + fr * 0.30 + dot(wp.xz, vec2(-0.6, 0.8)) * 0.17;
  float s = aSway * uWindAmp * (0.3 + 0.7 * band);
  float lean = s * (0.6 + 0.4 * sin(ph));
  float side = s * 0.14 * cos(ph * 0.83 + 1.3);
  float fl = aSway * uWindAmp * 0.06 * sin(uWindT * 3.3 + wp.x * 2.1 + wp.z * 1.7);
  transformed += toLocal * vec3(lean * 0.8 - side * 0.6 + fl, -s * 0.06, lean * 0.6 + side * 0.8 + fl * 0.7);
}`;

/** @typedef {{ uWindT: { value: number }, uWindAmp: { value: number } }} Uniforms */

/** Patches `mesh`'s own material in place (so nothing the walk tints is left behind) and gives its geometry `aSway`. Skips a mesh that moves nowhere. @param {THREE.Mesh} mesh @param {(x: number, y: number, z: number) => number} weight @param {Uniforms} uniforms */
export function addMeshSway(mesh, weight, uniforms) {
  const g = mesh.geometry, pos = g?.attributes?.position;
  if (!pos || mesh.userData.riverWind || Array.isArray(mesh.material)) return false;
  const w = new Float32Array(pos.count);
  let any = false;
  for (let i = 0; i < pos.count; i++) { w[i] = weight(pos.getX(i), pos.getY(i), pos.getZ(i)); if (w[i] > 0) any = true; }
  if (!any) return false;
  g.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const mat = /** @type {THREE.Material} */ (mesh.material), prev = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', SWAY_GLSL);
  };
  mat.customProgramCacheKey = () => `${key ? key.call(mat) : ''}river-wind`;
  mat.needsUpdate = true;
  mesh.userData.riverWind = true;
  mesh.userData.noMerge = true;
  return true;
}

/** Every swaying thing of the scene, patched. Returns how many meshes moved. @param {THREE.Object3D} scene @param {SwaySpot[]} spots @param {Uniforms} uniforms */
export function patchScene(scene, spots, uniforms) {
  let n = 0;
  const cell = 2, grid = /** @type {Map<string, SwaySpot[]>} */ (new Map());
  for (const s of spots) {
    const k = `${Math.floor(s.x / cell)},${Math.floor(s.z / cell)}`;
    const list = grid.get(k);
    if (list) list.push(s); else grid.set(k, [s]);
  }
  /** The nearest plant's weight at a point of the dressing mesh: 0 unless the point is within a plant's reach and above its foot. */
  const plantWeight = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    if (y < 0.04) return 0;
    let best = 0, bestD = Infinity;
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grid.get(`${cx + i},${cz + j}`) ?? []) {
      const d = Math.hypot(x - s.x, z - s.z) / s.r;
      if (d < 1 && d < bestD) { bestD = d; best = s.k * clamp01((y - 0.03) / s.h) ** 1.4; }
    }
    return best;
  };
  const reeds = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('reeds'));
  if (reeds?.isMesh && addMeshSway(reeds, (_x, y) => reedWeight(y), uniforms)) n++;
  const dressing = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('dressing'));
  if (dressing?.isMesh && addMeshSway(dressing, plantWeight, uniforms)) n++;
  for (const group of scene.children) {
    if (!isTree(group)) continue;
    const s = group.scale.x || 1;
    group.updateMatrixWorld(true);
    group.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh) return;
      if (m.name === 'willowCurtain') { if (addMeshSway(m, (x, y, z) => curtainWeight(inGroup(m, x, y, z), s), uniforms)) n++; return; }
      if (addMeshSway(m, (x, y, z) => crownWeight(inGroup(m, x, y, z) * s), uniforms)) n++;
    });
  }
  return n;
}

// ---- the extra mesh: the drifting leaves ------------------------------------------------------------------------------------------------------------------------------------------
const LEAF_COLOURS = [0xd9b43a, 0xe2a23a, 0xc8c24a, 0xb8cc4e, 0xd88a32].map((h) => new THREE.Color(h));

/** The leaf placements: a pure function of the trees, the waters and the colliders. { cx, cy, cz } where it leaves a crown, { lx, lz } where it lands (dry, off every collider), { ph, rate, yaw, col }. @param {TreeAt[]} trees @param {readonly import('../types/water.js').WaterShape[]} waters @param {Circle[]} colliders @param {number} count @param {(x: number, z: number) => number} pathDist */
export function leafPlan(trees, waters, colliders, count, pathDist) {
  // the trees nearest a path first: those are the leaves a child on the path sees
  const order = trees.map((t) => ({ t, d: pathDist(t.x, t.z) })).sort((a, b) => a.d - b.d).map((e) => e.t);
  const out = /** @type {{ cx: number, cy: number, cz: number, lx: number, lz: number, ph: number, rate: number, yaw: number, col: number }[]} */ ([]);
  if (!order.length) return out;
  for (let i = 0; i < count * 3 && out.length < count; i++) {
    const t = order[i % Math.min(order.length, 10)], h = (/** @type {number} */ s) => hash01(i, t.x + t.z, 6100 + s);
    const a = h(1) * Math.PI * 2, r = (1.0 + h(2) * 0.5) * t.scale;
    const cx = t.x + Math.cos(a) * r, cz = t.z + Math.sin(a) * r, cy = (2.3 + h(3) * 1.1) * t.scale;
    let run = 3 + h(4) * 4, lx = 0, lz = 0, ok = false;
    for (let k = 0; k < 5 && !ok; k++, run *= 0.75) {
      lx = cx + DIR.x * run; lz = cz + DIR.z * run;
      ok = Math.abs(lx) < 48 && Math.abs(lz) < 48
        && waters.every((w) => waterGap(w, lx, lz) > 0.8)
        && colliders.every((c) => Math.hypot(lx - c.x, lz - c.z) > c.r + 0.5)
        && trees.every((q) => Math.hypot(lx - q.x, lz - q.z) > 0.9 * q.scale);
    }
    if (ok) out.push({ cx, cy, cz, lx, lz, ph: h(5), rate: 1 / (13 + h(6) * 8), yaw: h(7) * Math.PI * 2, col: Math.floor(h(8) * LEAF_COLOURS.length) });
  }
  return out;
}

/** The leaves' geometry. Attributes: position (the leaf's start), aLocal (the corner's offset in the leaf's own space), aInfo (phase, rate, yaw, 1), aLand (where it lands). @param {ReturnType<typeof leafPlan>} plan */
export function leafGeometry(plan) {
  const pos = /** @type {number[]} */ ([]), loc = /** @type {number[]} */ ([]), info = /** @type {number[]} */ ([]), land = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  // a folded leaf: a diamond bent along its long axis (4 triangles); x along, y up, z across; LEAF_LEN long, 0.55 as wide
  const L = LEAF_LEN / 2, tip = [L, 0, 0], base = [-L, 0, 0], l = [0, 0.006, -0.045], r = [0, 0.006, 0.045], mid = [0, -0.006, 0];
  for (const p of plan) {
    const c = LEAF_COLOURS[p.col];
    for (const tri of [[tip, l, mid], [mid, l, base], [tip, mid, r], [mid, base, r]]) {
      for (const v of tri) { pos.push(p.cx, p.cy, p.cz); loc.push(...v); info.push(p.ph, p.rate, p.yaw, 1); land.push(p.lx, 0.03, p.lz, 0); col.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 3));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// A leaf's life, 0..1 (a cycle of 13 to 21 s): it falls and tumbles for the first 0.8 (drifting down-wind, swinging across), lies flat on the ground until 0.93, and shrinks away.
const DRIFT_VERT = `#include <begin_vertex>
{
  float tt = fract(uDriftT * aInfo.y + aInfo.x);
  float fall = clamp(tt / 0.8, 0.0, 1.0);
  float seen = smoothstep(0.0, 0.04, tt) * (1.0 - smoothstep(0.93, 1.0, tt)) * uDriftOn;
  float e = fall * fall * (3.0 - 2.0 * fall);
  vec3 c = position;
  c.xz += (aLand.xz - position.xz) * fall;
  c.xz += vec2(-0.6, 0.8) * 0.55 * sin(fall * 7.0 + aInfo.x * 30.0) * (1.0 - fall);
  c.y = mix(position.y, aLand.y, e) + 0.1 * sin(fall * 15.0 + aInfo.x * 40.0) * (1.0 - fall);
  float tumble = 1.0 - smoothstep(0.82, 1.0, fall);
  float a = aInfo.z + fall * (7.0 + aInfo.y * 60.0) * tumble, b = (fall * 5.0 + aInfo.x * 7.0) * 0.9 * tumble;
  vec3 l = aLocal * seen;
  l = vec3(l.x * cos(a) - l.z * sin(a), l.y, l.x * sin(a) + l.z * cos(a));
  l = vec3(l.x, l.y * cos(b) - l.z * sin(b), l.y * sin(b) + l.z * cos(b));
  transformed = c + l;
}`;

/** The leaves' material: unlit (so never black from below), vertex colours, both faces, fog; its vertex shader moves them. */
function driftMaterial() {
  const uniforms = { uDriftT: { value: STILL_T }, uDriftOn: { value: 0 } };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLocal;\nattribute vec4 aInfo;\nattribute vec4 aLand;\nuniform float uDriftT;\nuniform float uDriftOn;')
      .replace('#include <begin_vertex>', DRIFT_VERT);
  };
  mat.customProgramCacheKey = () => 'river-breeze';
  return { mat, uniforms };
}

/** @typedef {{ trees: TreeAt[], waters: readonly import('../types/water.js').WaterShape[], colliders: Circle[], spots: SwaySpot[], pathDist: (x: number, z: number) => number }} Plan */
/** @typedef {{ update: (dt: number, t: number, cat?: unknown) => void, dispose: () => void } & Record<string, unknown>} Life */

/** The life wrapped: the sway on the standing things and the leaves, driven by the life's own `dt`. @param {Life} life @param {{ scene?: THREE.Object3D, tier?: Tier, reducedMotion?: boolean, dusk?: boolean } | undefined} ctx @param {Plan} plan */
export function addRiverWind(life, ctx, plan) {
  const level = windLevel(ctx?.tier);
  if (level === 'lite' || !ctx?.scene) return life;
  const still = !!ctx.reducedMotion, scale = windScale(level);
  const winds = /** @type {Uniforms} */ ({ uWindT: { value: STILL_T }, uWindAmp: { value: WIND_AMP * STILL_GUST * scale } });
  patchScene(ctx.scene, plan.spots, winds);
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {{ uDriftT: { value: number }, uDriftOn: { value: number } } | null} */ let drift = null;
  /** @type {THREE.BufferGeometry | null} */ let geo = null;
  /** @type {THREE.Material | null} */ let mat = null;
  if (!still && !ctx.dusk) {
    const all = leafPlan(plan.trees, plan.waters, plan.colliders, LEAVES_HIGH, plan.pathDist);
    const keep = level === 'low' ? all.filter((_, i) => i % 2 === 0) : all;
    if (keep.length) {
      const d = driftMaterial();
      geo = leafGeometry(keep); mat = d.mat; drift = d.uniforms;
      mesh = new THREE.Mesh(geo, mat);
      mesh.name = DRIFT_MESH;
      mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
      Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
      ctx.scene.add(mesh);
    }
  }
  let clock = 0, done = false;
  const update = life.update;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat) => {
    update(dt, t, cat);
    if (still || done || !(dt > 0)) return;
    clock += Math.min(dt, 0.1);
    winds.uWindT.value = clock;
    winds.uWindAmp.value = WIND_AMP * (0.3 + 0.7 * gustAt(clock)) * scale;
    if (drift) { drift.uDriftT.value = clock; drift.uDriftOn.value = Math.min(1, clock / 2); }
  };
  const dispose = life.dispose;
  life.dispose = () => {
    dispose();
    if (done) return;
    done = true;
    winds.uWindAmp.value = 0;
    mesh?.removeFromParent();
    geo?.dispose();
    mat?.dispose();
  };
  /** What the wind shows now (a test reads it). */
  life.sway = () => ({ t: winds.uWindT.value, amp: winds.uWindAmp.value, leaves: drift?.uDriftOn.value ?? 0, mesh });
  return life;
}
