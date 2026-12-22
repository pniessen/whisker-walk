// BONEBROOK VALLEY, BEAUTY PASS: WIND AND MOTION. A breeze, never a storm. The big crowns already lean in the nature kit's travelling gusts (bonebrookgreen.js); this pass gives the rest of the valley the SAME
// gust (the kit's own formula: a band of stronger air that crosses the valley along WIND_DIR, so the meadow does not move all at once) and the same clock: the ground ferns round the paths, the horsetail
// and sedge tufts on the banks, and the cloth (the dig flag at the tent and the red flag on the lookout) lean and flutter in the vertex shader only. Nothing solid, no perch and no path moves: a vertex
// shifts a few centimetres, the colliders are untouched. Then ONE extra mesh (one draw, under 450 triangles): tall horsetail (Equisetites, the jointed stems that really stood on a Jurassic river bank,
// with whorls of fine branches) in four clumps on the south bank of the brook, nodding in the same gusts; and 16 fallen tree-fern and conifer sprigs, each 12 to 15 cm, that come off the crowns, tumble down-wind and
// settle (they shrink to nothing at both ends of their fall, so nothing pops). LOW: half strength and half of the extra; LITE: none (the meshes stay as they were). Reduced motion: one fixed, pleasant lean
// (the kit's still frame), the horsetail stands in it, and no sprig is drawn (nothing hangs in mid-air). Seeded (hash01), no random number, no clock of its own (the life's `t`). Lazy: stage b wraps the life with addWind.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './bonebrookplan.js';
import { groundRoom } from './bonebrookstones.js';
import { bigPlants } from './bonebrookgreen.js';
import { WIND_DIR } from '../render/grass.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const WIND_MESHES = Object.freeze(['bonebrookb:ferns', 'bonebrook:ground-tufts', 'bonebrookb:canvas']);
export const DRIFT_MESH = 'bonebrook:breeze';
export const STILL_T = 7.3, STILL_AMP = 0.6; // reduced motion: the kit's own still frame and one fixed, gentle lean
export const STEMS_HIGH = 16, LEAVES_HIGH = 16, TRI_CAP = 450, LEAF_TRIS = 4, STEM_TRIS = 24;

/** 'lite' (bare, or rung 5+ as the kit has it): none; 'low': half; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || tier.name === 'lite' || (tier.rung ?? 0) >= 5) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
export const windScale = (/** @type {'high' | 'low' | 'lite'} */ level) => (level === 'lite' ? 0 : level === 'low' ? 0.5 : 1);

// the cloth: the dig flag on its pole at the tent's mouth and the red flag on the lookout (bonebrookstageb.js draws them in the 'canvas' bucket)
const T = P.TENT, L = P.LOOKOUT, DIG_X = T.x - T.l / 2 - 0.1, LOOK_X = L.x + 0.9, LOOK_Z = L.z - 0.8;

/** How freely the point (x, y, z) of the named mesh moves along the wind (sway) and how much it flutters (flap): 0 fixed .. about 1. Pure. */
export function swayWeight(/** @type {string} */ mesh, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  switch (mesh) {
    case 'bonebrookb:ferns': return { sway: 0.16 * clamp01((y - 0.05) / 0.5) ** 1.5, flap: 0 }; // a ground fern: the frond tips nod, the crown holds
    case 'bonebrook:ground-tufts': return { sway: 0.1 * clamp01(y / 0.3) ** 1.3, flap: 0 }; // sedge and horsetail tufts: the blade tips lean
    case 'bonebrookb:canvas': {
      if (Math.abs(x - DIG_X) < 0.1 && y > T.h + 0.6 && y < T.h + 1.2 && z > T.z - 0.03 && z < T.z + 0.9) return { sway: 0, flap: clamp01((z - T.z) / 0.8) }; // the dig flag: fixed at its pole, free at the far end
      if (Math.abs(z - LOOK_Z) < 0.1 && y > 4.3 && y < 5 && x > LOOK_X + 0.02 && x < LOOK_X + 1.05) return { sway: 0, flap: clamp01((x - LOOK_X) / 0.95) }; // the lookout's flag
      return { sway: 0, flap: 0 };
    }
    default: return { sway: 0, flap: 0 };
  }
}

const SPEED = 1.9, WIND = `vec2(${WIND_DIR[0].toFixed(2)}, ${WIND_DIR[1].toFixed(2)})`;
/** The shared gust (the kit's formula: phase from where the thing stands along the wind, a second harmonic) as GLSL; `aSway` is the lean in metres at the strongest gust, `aFlap` the cloth's flutter. */
const SWAY_GLSL = `#include <begin_vertex>
{
  vec2 wd = ${WIND};
  float ph = dot(transformed.xz, wd) * 0.23 - uWindT * ${SPEED.toFixed(2)};
  float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);
  float fl = sin(uWindT * 3.4 + transformed.x * 1.9 + transformed.z * 1.3 + transformed.y * 5.0);
  vec2 off = (wd * gust + vec2(-wd.y, wd.x) * fl * 0.16) * aSway * uWindAmp;
  transformed.xz += off;
  transformed.y -= length(off) * 0.25;
  float f2 = aFlap * uWindAmp * (0.4 + 0.6 * gust);
  transformed.y += sin(uWindT * 5.0 + dot(transformed.xz, wd) * 4.0) * f2 * 0.09;
  transformed.xz += vec2(wd.y, -wd.x) * sin(uWindT * 4.1 + transformed.x * 3.0 + 1.0) * f2 * 0.07 + wd * f2 * 0.05;
}`;

/** Gives `mesh` its `aSway` and `aFlap` attributes and its own patched copy of the material; returns the uniforms the life drives. Once only. */
export function addMeshSway(/** @type {THREE.Mesh} */ mesh) {
  if (mesh.userData.wind) return mesh.userData.wind;
  const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count), f = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { const o = swayWeight(mesh.name, pos.getX(i), pos.getY(i), pos.getZ(i)); w[i] = o.sway; f[i] = o.flap; }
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
  mat.customProgramCacheKey = () => 'bonebrook-wind';
  mat.needsUpdate = true;
  mesh.material = mat;
  mesh.userData.wind = uniforms;
  return uniforms;
}

// ---- the extra mesh: horsetail and falling sprigs ---------------------------------------------------------------------------------------------------------------------------------------
const STEM_COLOURS = [0x7f9a4e, 0x8fa857, 0x73904a].map((h) => new THREE.Color(h));
const WHORL = [0x5f8e3e, 0x6c9a45].map((h) => new THREE.Color(h));
const SPRIGS = [0x6d9a46, 0x7fa84c, 0xa9a24a, 0x8c8a3c, 0x2f6a48, 0x3a7a4c].map((h) => new THREE.Color(h)); // tree-fern pinnae going yellow, conifer sprigs green
const COLLIDERS = P.bonebrookColliders();

/** The horsetail clumps: four on the south bank of the brook between x -13 and 13 (where the trail crosses it), 6.5 m or more apart, off paths, colliders, stones and spots; four stems each, 1.0 to 1.7 m tall. Pure. */
export function horsetailPlan() {
  const clumps = /** @type {{ x: number, z: number }[]} */ ([]), pts = P.BROOK.points;
  for (let k = 0; k < 600 && clumps.length < 4; k++) {
    const i = 1 + Math.floor(hash01(k, 1, 77) * (pts.length - 1)), t = hash01(k, 2, 77);
    const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t + P.BROOK.half + 0.5 + hash01(k, 3, 77) * 1.0;
    if (Math.abs(x) > 13 || !groundRoom(x, z, 0.7, 0.8, 0.3) || clumps.some((c) => Math.hypot(c.x - x, c.z - z) < 6.5)) continue;
    clumps.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 });
  }
  const stems = /** @type {{ x: number, z: number, h: number, lean: number, ang: number, col: number }[]} */ ([]);
  clumps.forEach((c, ci) => {
    for (let j = 0; j < STEMS_HIGH / 4; j++) {
      const a = hash01(ci, j, 78) * 6.283, d = 0.12 + hash01(ci, j, 79) * 0.28, n = ci * 4 + j;
      stems.push({ x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, h: 1.0 + hash01(ci, j, 80) * 0.7, lean: 0.03 + hash01(ci, j, 81) * 0.08, ang: hash01(ci, j, 82) * 6.283, col: n % STEM_COLOURS.length });
    }
  });
  return { clumps, stems };
}

/** Where the sprigs come off. The crowns: a tree fern's rosette is on its trunk's top, a conifer's boughs fill the middle of its height; the sprig lands 3 to 6 m down-wind (shortened until it lands off the paths and off the colliders). Pure. @param {number} count */
export function leafPlan(count) {
  const plants = bigPlants();
  return Array.from({ length: count }, (_, i) => {
    const p = plants[i % plants.length], fern = p.kind === 'fern';
    const cx0 = fern ? p.x + p.lean[0] : p.x, cz0 = fern ? p.z + p.lean[1] : p.z;
    const r = (fern ? 0.28 : 0.35) * p.crown * (0.5 + hash01(i, 2, 61) * 0.7), a = hash01(i, 1, 61) * Math.PI * 2;
    const cx = cx0 + Math.cos(a) * r, cz = cz0 + Math.sin(a) * r;
    const cy = fern ? p.trunk + 0.05 - hash01(i, 3, 61) * 0.3 : p.crown * (1.6 + hash01(i, 3, 61) * 2.2);
    let len = 3 + hash01(i, 6, 61) * 3;
    const lands = (/** @type {number} */ l) => { const x = cx + WIND_DIR[0] * l, z = cz + WIND_DIR[1] * l; return !(P.pathGap(x, z) < 0.3 || P.brookGap(x, z) < 0.1 || COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.25)); };
    while (len > 0.4 && !lands(len)) len -= 0.5;
    return { cx, cy, cz, lx: cx + WIND_DIR[0] * len, lz: cz + WIND_DIR[1] * len, ph: hash01(i, 4, 61), sp: 0.5 + hash01(i, 5, 61) * 0.5, len, size: 0.9 + hash01(i, 7, 61) * 0.17, col: Math.floor(hash01(i, 8, 61) * SPRIGS.length) };
  });
}

/** The extra geometry. Attributes: position (a stem's own point, or a sprig's start), aLocal (a sprig corner's offset in metres, or x = a stem point's lean weight), aInfo (phase, speed, length, kind: 1 sprig, 0 stem) and aLand (where it settles), colour.
 * @param {'high' | 'low' | 'lite'} level */
export function driftGeometry(level) {
  const pos = /** @type {number[]} */ ([]), loc = /** @type {number[]} */ ([]), info = /** @type {number[]} */ ([]), land = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const push = (/** @type {number[]} */ p, /** @type {number[]} */ l, /** @type {number[]} */ inf, /** @type {number[]} */ ln, /** @type {THREE.Color} */ c) => { pos.push(...p); loc.push(...l); info.push(...inf); land.push(...ln); col.push(c.r, c.g, c.b); };
  if (level !== 'lite') {
    const { stems } = horsetailPlan(), low = level === 'low';
    stems.forEach((s, si) => {
      if (low && si % 2) return;
      const lx = Math.cos(s.ang) * s.lean, lz = Math.sin(s.ang) * s.lean;
      // a stem: a three-sided shaft in two joints (12 triangles), narrower at the top, bowing a little; `w` is how freely a ring moves
      const ring = (/** @type {number} */ u) => ({ y: s.h * u, x: s.x + lx * u * u, z: s.z + lz * u * u, r: 0.032 * (1 - 0.5 * u), w: u * u });
      const rings = [ring(0), ring(0.6), ring(1)];
      for (let j = 0; j < 2; j++) for (let k = 0; k < 3; k++) {
        const a0 = (k * 2 * Math.PI) / 3, a1 = ((k + 1) * 2 * Math.PI) / 3, A = rings[j], B = rings[j + 1], c = STEM_COLOURS[s.col];
        const v = (/** @type {typeof A} */ q, /** @type {number} */ a) => [[q.x + Math.cos(a) * q.r, q.y, q.z + Math.sin(a) * q.r], q.w];
        const a = v(A, a0), b = v(A, a1), cc = v(B, a1), d = v(B, a0);
        for (const [p, w] of [a, b, cc, a, cc, d]) push(/** @type {number[]} */ (p), [/** @type {number} */ (w), 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], c);
      }
      // three whorls of fine branches (four thin blades each, 12 triangles): drooping at the lower joints, rising at the top
      for (const [u, up, ln] of [[0.4, -0.3, 0.32], [0.7, -0.1, 0.28], [1, 0.45, 0.2]]) {
        const q = ring(u);
        for (let k = 0; k < 4; k++) {
          const a = s.ang + (k * 2 * Math.PI) / 4 + u * 2, tip = [q.x + Math.cos(a) * ln, q.y + up * ln, q.z + Math.sin(a) * ln], sd = [-Math.sin(a) * 0.022, 0, Math.cos(a) * 0.022];
          const base = [q.x, q.y, q.z];
          for (const v of [[base[0] + sd[0], base[1], base[2] + sd[2]], [base[0] - sd[0], base[1], base[2] - sd[2]], tip]) push(v, [q.w + 0.15, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], WHORL[k % 2]);
        }
      }
    });
    const plan = leafPlan(LEAVES_HIGH);
    for (let i = 0; i < LEAVES_HIGH; i += low ? 2 : 1) {
      const Lf = plan[i], c = SPRIGS[Lf.col];
      // a folded sprig, 14 cm by 5 cm at size 1 (four triangles), in its own space (x along, y up, z across)
      const tip = [0.07, 0, 0], base = [-0.07, 0, 0], l = [0, 0.006, -0.025], r = [0, 0.006, 0.025], mid = [0, -0.006, 0];
      for (const tri of [[tip, l, mid], [mid, l, base], [tip, mid, r], [mid, base, r]]) for (const v of tri) push([Lf.cx, Lf.cy, Lf.cz], v.map((e) => e * Lf.size), [Lf.ph, Lf.sp, Lf.len, 1], [Lf.lx, 0.06, Lf.lz, 0], c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 3));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); // lit from above, like a leaf in the sun
  return g;
}

const DRIFT_VERT = `#include <begin_vertex>
{
  vec2 wd = ${WIND};
  if (aInfo.w > 0.5) { // a sprig: falls down-wind along its own path, tumbling, and is gone (size 0) at both ends of it
    float tt = fract(uDriftT * aInfo.y * 0.045 + aInfo.x);
    float seen = sin(3.14159 * tt) * uDriftOn;
    vec3 c = position;
    c.xz = mix(position.xz, aLand.xz, tt) + vec2(-wd.y, wd.x) * 0.5 * sin(tt * 9.0 + aInfo.x * 30.0);
    c.y = position.y - (position.y - aLand.y) * tt * tt * (3.0 - 2.0 * tt) + 0.12 * sin(tt * 18.0 + aInfo.x * 40.0) * (1.0 - tt);
    float a = tt * (9.0 + aInfo.y * 6.0) + aInfo.x * 20.0, b = tt * 5.0 + aInfo.x * 7.0;
    vec3 l = aLocal * seen;
    l = vec3(l.x * cos(a) - l.z * sin(a), l.y, l.x * sin(a) + l.z * cos(a));
    l = vec3(l.x, l.y * cos(b) - l.z * sin(b), l.y * sin(b) + l.z * cos(b));
    transformed = c + l;
  } else { // horsetail: the same gust as the crowns, strongest at the top joint
    float ph = dot(position.xz, wd) * 0.23 - uWindT * ${SPEED.toFixed(2)};
    float gust = 0.62 + 0.38 * sin(ph) + 0.16 * sin(ph * 2.3 + 1.7);
    float fl = sin(uWindT * 3.4 + position.x * 1.9 + position.z * 1.3 + position.y * 5.0);
    vec2 off = (wd * gust + vec2(-wd.y, wd.x) * fl * 0.16) * aLocal.x * 0.2 * uWindAmp;
    transformed.xz += off;
    transformed.y -= length(off) * 0.3;
  }
}`;

/** The material: lit from above (Lambert), vertex colours, both faces, fog; its vertex shader moves the horsetail and the sprigs. */
function driftMaterial() {
  const uniforms = { uWindT: { value: STILL_T }, uWindAmp: { value: STILL_AMP }, uDriftT: { value: STILL_T }, uDriftOn: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLocal;\nattribute vec4 aInfo;\nattribute vec4 aLand;\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uDriftT;\nuniform float uDriftOn;')
      .replace('#include <begin_vertex>', DRIFT_VERT);
  };
  mat.customProgramCacheKey = () => 'bonebrook-breeze';
  return { mat, uniforms };
}

/** The gust's strength at walk second t (the shared one swells and falls; the shader adds the travelling band): 0.55..1. Pure. */
export const gustAt = (/** @type {number} */ t) => clamp01(0.75 + 0.15 * Math.sin(t * 0.21) + 0.1 * Math.sin(t * 0.73 + 1.1));

/** The life wrapped: the sway on the standing things, the horsetail and the sprigs, driven by the life's own `t` (the same clock as the crowns, so the gusts agree). @param {{ update: (dt: number, t: number, cat?: { x: number, z: number, y?: number }) => void, dispose: () => void, group?: THREE.Object3D } & Record<string, unknown>} life @param {{ scene: THREE.Object3D, tier?: Tier, reducedMotion?: boolean } | undefined} ctx */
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
  let done = false;
  const update = life.update;
  return {
    ...life,
    breeze: mesh,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number, y?: number } | undefined} */ cat) {
      update(dt, t, cat);
      if (still || done) return;
      const amp = gustAt(t) * scale;
      for (const w of winds) { w.uWindT.value = t; w.uWindAmp.value = amp; }
      uniforms.uWindT.value = t; uniforms.uWindAmp.value = amp; uniforms.uDriftT.value = t; uniforms.uDriftOn.value = 1;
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
