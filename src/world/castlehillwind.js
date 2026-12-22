// CASTLE HILL, BEAUTY PASS: WIND AND MOTION. A breeze, never a storm. The things that already stand there lean in slow gusts that TRAVEL across the place (a band of stronger air crosses the meadow, so the
// trees do not all move at once): the tree crowns (the apple tree and the old trees round the meadow), the hedge, the tall cocksfoot clumps and cones of grass, and the cloth on the nooks' poles.
// All of that is the vertex shader only (each vertex carries `aSway`, 0 at the root or the trunk, up to 1 at a free tip, and `aFlap` for the cloth): no new triangle, no new draw, nothing that is
// solid or a place to stand moves (a vertex shifts a few decimetres, the colliders and the perches are untouched). Then ONE small extra mesh (one draw, at most 300 triangles): a long swallow-tailed
// banner on a pole at the Bell Tower's roof, rippling, and a few leaves of the apple and the meadow trees that come off the crowns, tumble down-wind and land (each a folded leaf of four triangles,
// loops forever, shrinks to nothing at both ends so nothing pops). LOW sways at half strength and keeps half the leaves; LITE (bare or rung 7+) none of it (the meshes are left alone).
// Reduced motion: one fixed gentle lean, the banner hangs in one fold, the leaves are not drawn. Seeded (hash01), no random number, no clock of its own (the life's `t`). Lazy: castlehillstageb.js
// wraps the life slot with addWind; nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './castlehillplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const WIND_MESHES = Object.freeze(['castlehill:treeA', 'castlehill:treeB', 'castlehill:leaves:grove','castlehill:hedge', 'castlehill:tufts', 'castlehill:tuft', 'castlehill:cloth']);
export const DRIFT_MESH = 'castlehill:breeze';
export const STILL_T = 4, STILL_AMP = 0.5; // reduced motion: one fixed, pleasant lean
export const DIR = Object.freeze({ x: 0.83, z: 0.55 }); // the way the air goes (the sun lies the other way)
export const LEAF_TRIS = 4, LEAVES_HIGH = 52, TRI_CAP = 300;

/** 'lite' (bare or rung 7+): none; 'low': half; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
export const windScale = (/** @type {'high' | 'low' | 'lite'} */ level) => (level === 'lite' ? 0 : level === 'low' ? 0.5 : 1);

/** The gust at walk second t, 0..1: a slow swell with a quicker flutter on it. Pure. (The shader adds the travelling band on top.) */
export function gustAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.73 + 1.1)); }

const POLES = [P.NOOK_GATE, P.NOOK_LOOKOUT].map((n) => ({ x: n.x + (n.x < 0 ? -1 : 1) * 1.15, sx: n.x < 0 ? -1 : 1 }));

/** How freely the point (x, y, z) of the named mesh moves: 0 fixed .. about 1 free. Pure. */
export function swayWeight(/** @type {string} */ mesh, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const g = P.hillY(x, z);
  switch (mesh) {
    case 'castlehill:treeA': case 'castlehill:treeB': case 'castlehill:leaves': case 'castlehill:leaves:grove': return clamp01((y - g - 1.2) / 3.4); // a crown: the low leaves hold, the top and the outer lumps move
    case 'castlehill:hedge': return 0.55 * clamp01((y - 0.2) / 2.6); // the hedge's top rolls a little
    case 'castlehill:tufts': return 0.55 * clamp01((y - g - 0.03) / 0.85) ** 1.2; // cocksfoot: the blade tips nod, the root stays
    case 'castlehill:tuft': return 0.5 * clamp01((y - g) / 1.2) ** 1.3;
    case 'castlehill:cloth': { const d = Math.min(...POLES.map((p) => Math.abs(x - p.x))); return 0.45 * clamp01(d / 0.7); } // a pennant: fixed at its pole, free at the far end
    default: return 0;
  }
}

/** The shared shader patch: lean along the wind in a travelling gust, a little across it, a dip as it bends; cloth flutters faster. */
const SWAY_GLSL = `#include <begin_vertex>
{
  float fr = dot(transformed.xz, vec2(0.83, 0.55));
  float band = 0.5 + 0.5 * sin(fr * 0.11 - uWindT * 0.55);
  float ph = uWindT * 1.25 + fr * 0.33;
  float s = aSway * uWindAmp * (0.4 + 0.6 * band);
  float lean = s * (0.7 + 0.25 * sin(ph));
  transformed.x += lean * 0.83 - s * 0.05 * cos(ph * 0.8 + 1.3) * 0.55;
  transformed.z += lean * 0.55 + s * 0.05 * cos(ph * 0.8 + 1.3) * 0.83;
  transformed.y -= s * (0.05 + 0.03 * sin(ph));
  float fl = aFlap * uWindAmp * (0.5 + 0.5 * band);
  transformed.y += sin(uWindT * 5.0 + fr * 4.0) * fl * 0.07;
  transformed.x += sin(uWindT * 4.1 + fr * 3.0 + 1.0) * fl * 0.05;
}`;

/** Gives `mesh` its `aSway` and `aFlap` attributes and its own patched copy of the material; returns the uniforms the life drives. Once only. */
export function addMeshSway(/** @type {THREE.Mesh} */ mesh) {
  if (mesh.userData.wind) return mesh.userData.wind;
  const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count), f = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    w[i] = swayWeight(mesh.name, pos.getX(i), pos.getY(i), pos.getZ(i));
    if (mesh.name === 'castlehill:cloth') f[i] = w[i] * 1.4;
  }
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  mesh.geometry.setAttribute('aFlap', new THREE.BufferAttribute(f, 1));
  const uniforms = { uWindT: { value: STILL_T }, uWindAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nattribute float aFlap;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', SWAY_GLSL);
  };
  mat.customProgramCacheKey = () => 'castlehill-wind';
  mat.needsUpdate = true;
  mesh.material = mat;
  mesh.userData.wind = uniforms;
  return uniforms;
}

// ---- the extra mesh: the banner and the drifting leaves -----------------------------------------------------------------------------------------------------------------------------
const LEAF_COLOURS = [0xc9b44a, 0xa8b84e, 0xd89a3a, 0x8fae52, 0xb9a63c].map((h) => new THREE.Color(h));
const BANNER = [0xe0624f, 0xf5d36a].map((h) => new THREE.Color(h));
const POLE_COL = new THREE.Color(0x5a4630);

const COLLIDERS = P.castleHillColliders();
/** The trees the leaves come off: the apple tree first (the one in the courtyard), then the old trees round the meadow. */
function leafTrees() {
  const A = P.APPLE_TREE;
  return [{ x: A.x, y: P.HILL.y, z: A.z, s: A.s }, ...P.meadowTrees().map((t) => ({ x: t.x, y: 0, z: t.z, s: t.s }))];
}

/** The leaf placements, a pure function of the place: { cx, cy, cz } the point on the crown it leaves from, { gy } the ground it lands on, { ph, sp, len, size, col }. @param {number} count */
export function leafPlan(count) {
  const trees = leafTrees();
  return Array.from({ length: count }, (_, i) => {
    const t = trees[i < 14 ? 0 : 1 + ((i - 14) % (trees.length - 1))];
    const r = (1.2 + hash01(i, 2, 61) * 0.5) * t.s; // the crown's edge, clear of the trunk (and its collider)
    let a = hash01(i, 1, 61) * Math.PI * 2, cx = t.x + Math.cos(a) * r, cz = t.z + Math.sin(a) * r;
    for (let k = 0; k < 8 && COLLIDERS.some((c) => Math.hypot(cx - c.x, cz - c.z) < c.r + 0.5); k++) { a += 0.8; cx = t.x + Math.cos(a) * r; cz = t.z + Math.sin(a) * r; } // (a neighbour's trunk: turn to another side)
    return { cx, cy: t.y + (2.3 + hash01(i, 3, 61) * 1.4) * t.s, cz, gy: P.hillY(cx, cz) + 0.12, ph: hash01(i, 4, 61), sp: 0.5 + hash01(i, 5, 61) * 0.5, len: 3.5 + hash01(i, 6, 61) * 3.5, size: 0.6 + hash01(i, 7, 61) * 0.15, col: Math.floor(hash01(i, 8, 61) * LEAF_COLOURS.length), y: t.y };
  });
}

/** The banner's place: a pole on the Bell Tower's roof tip (the cone's apex), a swallow-tailed cloth on it. Pure. */
export function bannerPlan() { const T = P.BELL_TOWER, top = T.floorY + 3.3 + 0.7; return { x: T.x, z: T.z, y0: top - 0.15, y1: top + 2.6, len: 2.6, h: 1.0 }; }

/** The extra geometry. Attributes: position (the leaf's centre, or the banner's own point), aLocal (the leaf corner's offset, or the banner's weight in x), aInfo (phase, speed, length, kind: 1 leaf, 0 fixed) and aEnd (where it lands, x y z + size), colour. @param {'high' | 'low' | 'lite'} level */
export function driftGeometry(level) {
  const pos = /** @type {number[]} */ ([]), loc = /** @type {number[]} */ ([]), info = /** @type {number[]} */ ([]), land = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const push = (/** @type {number[]} */ p, /** @type {number[]} */ l, /** @type {number[]} */ inf, /** @type {number[]} */ ln, /** @type {THREE.Color} */ c) => { pos.push(...p); loc.push(...l); info.push(...inf); land.push(...ln); col.push(c.r, c.g, c.b); };
  if (level === 'lite') return build();
  const B = bannerPlan();
  for (let k = 0; k < 4; k++) { // the pole: a thin four-sided shaft (8 triangles)
    const a0 = (k * Math.PI) / 2, a1 = ((k + 1) * Math.PI) / 2, r = 0.035;
    const p = (/** @type {number} */ a, /** @type {number} */ y) => [B.x + Math.cos(a) * r, y, B.z + Math.sin(a) * r];
    for (const v of [p(a0, B.y0), p(a1, B.y0), p(a1, B.y1), p(a0, B.y0), p(a1, B.y1), p(a0, B.y1)]) push(v, [0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], POLE_COL);
  }
  const N = 8; // the banner: eight strips along its length (16 triangles); the free end is cut into a swallow's tail
  for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, c = BANNER[i < 6 ? 0 : 1];
    const tail = (/** @type {number} */ u) => (u > 0.78 ? Math.min(0.5, (u - 0.78) * 2.3) * B.h : 0); // the notch's depth at u: the lower edge rises towards the free end
    const q = (/** @type {number} */ u, /** @type {number} */ top) => { const d = 0.05 + u * B.len; return [B.x + DIR.x * d, top ? B.y1 - 0.05 : B.y1 - 0.05 - B.h + tail(u), B.z + DIR.z * d]; };
    const quad = [q(u0, 1), q(u1, 1), q(u1, 0), q(u0, 1), q(u1, 0), q(u0, 0)];
    quad.forEach((v, j) => { const u = j === 0 || j === 3 || j === 5 ? u0 : u1; push(v, [u, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], c); });
  }
  const n = level === 'low' ? LEAVES_HIGH / 2 : LEAVES_HIGH;
  const plan = leafPlan(LEAVES_HIGH);
  for (let i = 0; i < LEAVES_HIGH; i += level === 'low' ? 2 : 1) {
    const L = plan[i], c = LEAF_COLOURS[L.col];
    // a folded leaf: a diamond bent along its long axis (4 triangles), in the leaf's own space (x along, y up, z across), 0.2 x 0.12 m at size 1
    const tip = [0.1, 0, 0], base = [-0.1, 0, 0], l = [0, 0.012, -0.06], r = [0, 0.012, 0.06], mid = [0, -0.012, 0];
    for (const tri of [[tip, l, mid], [mid, l, base], [tip, mid, r], [mid, base, r]]) for (const v of tri) push([L.cx, L.cy, L.cz], v.map((e) => e * L.size), [L.ph, L.sp, L.len, 1], [L.cx, L.gy, L.cz, 0], c);
  }
  return build(n);
  function build(/** @type {number} */ _n = 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 3));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
    g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 4));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); // lit from above, like a leaf in the sun
    return g;
  }
}

const DRIFT_VERT = `#include <begin_vertex>
{
  if (aInfo.w > 0.5) { // a leaf: falls along its own path, tumbling, and is gone (size 0) at both ends of it
    float tt = fract(uDriftT * aInfo.y * 0.045 + aInfo.x);
    float seen = sin(3.14159 * tt) * uDriftOn;
    float run = aInfo.z * tt;
    float fallH = max(position.y - aLand.y, 0.0);
    vec3 c = position + vec3(0.83, 0.0, 0.55) * run;
    c.y = position.y - fallH * tt * tt * (3.0 - 2.0 * tt) + 0.15 * sin(tt * 18.0 + aInfo.x * 40.0);
    c.xz += vec2(-0.55, 0.83) * 0.7 * sin(tt * 9.0 + aInfo.x * 30.0);
    float a = tt * (9.0 + aInfo.y * 6.0) + aInfo.x * 20.0, b = tt * 5.0 + aInfo.x * 7.0;
    vec3 l = aLocal * seen;
    l = vec3(l.x * cos(a) - l.z * sin(a), l.y, l.x * sin(a) + l.z * cos(a));
    l = vec3(l.x, l.y * cos(b) - l.z * sin(b), l.y * sin(b) + l.z * cos(b));
    transformed = c + l;
  } else if (aLocal.x > 0.0) { // the banner: free along its length, held at the pole
    float u = aLocal.x;
    float w = sin(uWindT * 3.2 - u * 6.0) * u * u * uWindAmp;
    transformed.x -= w * 0.28;
    transformed.z += w * 0.42;
    transformed.y += sin(uWindT * 2.3 - u * 4.0 + 1.0) * u * 0.06 * uWindAmp - u * u * 0.1 * (1.0 - uWindAmp);
  }
}`;

/** The material: lit from above (Lambert), vertex colours, both faces, fog; its vertex shader moves the leaves and the banner. */
function driftMaterial() {
  const uniforms = { uWindT: { value: STILL_T }, uWindAmp: { value: STILL_AMP }, uDriftT: { value: STILL_T }, uDriftOn: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLocal;\nattribute vec4 aInfo;\nattribute vec4 aLand;\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uDriftT;\nuniform float uDriftOn;')
      .replace('#include <begin_vertex>', DRIFT_VERT);
  };
  mat.customProgramCacheKey = () => 'castlehill-breeze';
  return { mat, uniforms };
}

/** The life wrapped: the sway on the standing things, the banner and the leaves, driven by the life's own clock. @param {{ update: (dt: number, t: number, cat?: { x: number, z: number, y?: number }) => void, dispose: () => void, group?: THREE.Object3D } & Record<string, unknown>} life @param {{ scene: THREE.Scene, tier?: Tier, reducedMotion?: boolean } | undefined} ctx */
export function addWind(life, ctx) {
  const level = windLevel(ctx?.tier);
  if (level === 'lite' || !ctx?.scene || !life.group) return life;
  const still = !!ctx.reducedMotion, scale = windScale(level);
  const winds = /** @type {{ uWindT: { value: number }, uWindAmp: { value: number } }[]} */ ([]);
  for (const name of WIND_MESHES) {
    const m = /** @type {THREE.Mesh | undefined} */ (ctx.scene.getObjectByName(name));
    if (m) { const w = addMeshSway(m); w.uWindT.value = STILL_T; w.uWindAmp.value = STILL_AMP * scale; winds.push(w); }
  }
  const geo = driftGeometry(level), { mat, uniforms } = driftMaterial();
  uniforms.uWindAmp.value = STILL_AMP * scale;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = DRIFT_MESH;
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const parent = life.group;
  parent.add(mesh);
  let clock = 0, done = false;
  const update = life.update;
  return {
    ...life,
    breeze: mesh,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number, y?: number } | undefined} */ cat) {
      update(dt, t, cat);
      if (still || done) return;
      clock += Math.min(dt, 0.1);
      const amp = (0.3 + 0.6 * gustAt(clock)) * scale;
      for (const w of winds) { w.uWindT.value = clock; w.uWindAmp.value = amp; }
      uniforms.uWindT.value = clock; uniforms.uWindAmp.value = amp; uniforms.uDriftT.value = clock; uniforms.uDriftOn.value = 1;
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const w of winds) w.uWindAmp.value = 0;
      parent.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
    /** What the wind shows now (a test reads it). */
    sway: () => ({ t: uniforms.uWindT.value, amp: uniforms.uWindAmp.value, leaves: uniforms.uDriftOn.value }),
  };
}
