// =============================================================================
// WATTLE CREEK: WIND AND MOTION (beauty pass). A dry, gentle breeze from the west crosses the plain in slow gusts: the gum crowns, the tussocks, the shrubs and the north edge's tall grass lean and
// settle (in the vertex shader: each vertex carries `aSway`, 0 where it is fixed, up to 1 at a free tip; no extra draw, no extra triangle, no collider moved), the windmill's wheel turns with the
// gusts, and a few gum leaves (12 to 15 cm, grey-green lances folded on their midrib) let go of the crowns and spiral slowly down the wind. Part of the lazy stage's life (addWind, chained like the
// bark: wattlebark.js). Clock-driven (the walk's second), seeded (hash01), no random number. Reduced motion: no sway, the wheel held where it was drawn, no leaves. LOW: half the leaves. LITE: none.
// =============================================================================
import * as THREE from 'three';
import { hash01 as h } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './wattleplan.js';
import { barkLevel } from './wattlebark.js';

/** @typedef {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} Tier */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const TAU = Math.PI * 2;
const TREES = [...P.ghostGums().map((t) => ({ ...t, tall: false })), ...P.groveGums().map((t) => ({ ...t, tall: true }))];
const MILL = Object.freeze({ x: P.STATION.x - 6, y: 8.1, z: P.STATION.z - 4.4 }); // the hub of the windmill's wheel (drawn by wattleparts.js: the tower, the head, the tail vane)
export const WHEEL_REST = 0.4; // where the wheel was drawn, and where it is held in reduced motion
/** The wind blows towards +x and a little to +z (from the west). */
export const WIND_DIR = Object.freeze({ x: 0.95, z: 0.3 });

/** The gust, 0.3..1, at walk second t: a slow swell and a quicker flutter on it. Pure. */
export function windAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.12 * Math.sin(t * 0.67 + 1.1)); }
/** The wheel's angle at walk second t: it turns with the wind and never stops or runs back. Pure. */
export function wheelAngle(/** @type {number} */ t) { return WHEEL_REST + 0.55 * t + 1.1 * Math.sin(t * 0.21); }

/** How freely the point (x, y, z) of a bucket moves: 0 fixed .. 1 free. Crowns by how high they are over their trunk's top, tussock and shrub blades and the tall grass by height; all else 0. */
export function swayWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, soft = true) {
  if (y < 0.04) return 0; // the ground holds
  for (const t of TREES) {
    const th = (t.tall ? 4.4 : 2.9) * t.s;
    if (Math.abs(x - t.x) > 3.4 * t.s || Math.abs(z - t.z) > 3.4 * t.s) continue;
    if (Math.hypot(x - t.x, z - t.z) < 3.3 * t.s && y > th - 0.75 * t.s) return 0.2 + 0.8 * clamp01((y - (th - 0.75 * t.s)) / (1.6 * t.s)) ** 0.8; // the crown's middle holds, its outer leaves move
  }
  if (!soft || y > 2.4) return 0; // (the solid bucket holds all but its crowns; the Station and the windmill stand still: the wheel has its own turn)
  return 0.9 * clamp01(y / 1.4) ** 1.3; // blades, spikes and shrub tops lean more the higher the point
}

/** Gives `mesh` its sway: the `aSway` attribute and its own copy of the material, patched. Returns the uniforms the live drives. A gust travels across the place (a wave along the wind's direction). */
export function addSway(/** @type {THREE.Mesh} */ mesh, soft = true) {
  const pos = mesh.geometry.attributes.position;
  const w = new Float32Array(pos.count);
  let moves = false;
  for (let i = 0; i < pos.count; i++) { w[i] = swayWeight(pos.getX(i), pos.getY(i), pos.getZ(i), soft); if (w[i] > 0) moves = true; }
  if (!moves) return null;
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const uniforms = { uWindT: { value: 0 }, uWindAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float along = transformed.x * ${WIND_DIR.x.toFixed(2)} + transformed.z * ${WIND_DIR.z.toFixed(2)};
  float gust = 0.5 + 0.5 * sin(along * 0.07 - uWindT * 0.55);
  float ph = uWindT * 1.5 + transformed.x * 0.9 + transformed.z * 0.7;
  float s = aSway * uWindAmp * (0.35 + 0.65 * gust);
  transformed.x += (0.55 + 0.45 * sin(ph)) * s * ${WIND_DIR.x.toFixed(2)};
  transformed.z += (0.55 + 0.45 * sin(ph)) * s * ${WIND_DIR.z.toFixed(2)} + sin(ph * 0.8 + 1.3) * s * 0.18;
  transformed.y -= (0.55 + 0.45 * sin(ph)) * s * 0.12;
}`);
  };
  mat.customProgramCacheKey = () => 'wattle-sway';
  mesh.material = mat;
  mesh.userData.wind = uniforms;
  return uniforms;
}

// ---- the windmill's wheel: eight tapering vanes round a hub, turning (one mesh) ----------------------------------------------------------------------------------------------------------
/** The wheel's geometry, centred on its hub and facing +z: eight blades (each a thin tapering plate, 1.55 m long) and a hub block. Painted by vertex colour. */
export function wheelGeometry() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number} */ hex) => { pos.push(...a, ...b, ...c); const k = new THREE.Color(hex); for (let i = 0; i < 3; i++) col.push(k.r, k.g, k.b); };
  for (let k = 0; k < 8; k++) {
    const a = (k * TAU) / 8, ca = Math.cos(a), sa = Math.sin(a);
    const at = (/** @type {number} */ r, /** @type {number} */ side, /** @type {number} */ z) => [ca * r - sa * side, sa * r + ca * side, z];
    const hex = k % 2 ? 0xc4c8c2 : 0xd6d9d3;
    // a plate from 0.25 m to 1.55 m out, 0.34 m wide at the foot and 0.16 m at the tip, twisted a little (one edge forward), so it catches the wind like a real vane
    const f0 = at(0.25, -0.17, 0.03), f1 = at(0.25, 0.17, -0.03), t0 = at(1.55, -0.08, 0.03), t1 = at(1.55, 0.08, -0.03);
    tri(f0, f1, t0, hex); tri(f1, t1, t0, hex); tri(f0, t0, f1, 0x9a9e98); tri(f1, t0, t1, 0x9a9e98); // both faces
  }
  const hubR = 0.22, n = 8;
  for (let i = 0; i < n; i++) {
    const a0 = (i * TAU) / n, a1 = ((i + 1) * TAU) / n;
    const p = (/** @type {number} */ a, /** @type {number} */ z) => [Math.cos(a) * hubR, Math.sin(a) * hubR, z];
    tri(p(a0, 0.12), p(a1, 0.12), [0, 0, 0.2], 0x6a6e6c); tri(p(a0, -0.12), [0, 0, -0.2], p(a1, -0.12), 0x6a6e6c);
    tri(p(a0, -0.12), p(a1, -0.12), p(a0, 0.12), 0x7a7e7c); tri(p(a1, -0.12), p(a1, 0.12), p(a0, 0.12), 0x7a7e7c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ---- drifting gum leaves ----------------------------------------------------------------------------------------------------------------------------------------------------------------
/** Leaves for the tier: 12 on full, 6 on LOW, none on LITE (barkLevel's reading of the tier). */
export function leafCount(/** @type {Tier} */ tier, /** @type {boolean} */ still) {
  const lv = barkLevel(tier);
  return still || lv === 'lite' ? 0 : lv === 'low' ? 6 : 12;
}
/** The seeded leaves: which crown each lets go from, its height, its fall time, its phase, its spin. Pure. */
export function leafPlan(/** @type {number} */ n) {
  return Array.from({ length: n }, (_, i) => {
    const t = TREES[Math.floor(h(i, 3, 91) * TREES.length)];
    const th = (t.tall ? 4.4 : 2.9) * t.s;
    return { x: t.x + (h(i, 4, 92) - 0.5) * 2.4 * t.s, z: t.z + (h(i, 5, 93) - 0.5) * 2.4 * t.s, y: th + 0.2 * t.s, period: 16 + 10 * h(i, 6, 94), phase: h(i, 7, 95), spin: 1.2 + 1.6 * h(i, 8, 96), len: 0.12 + 0.03 * h(i, 9, 97), wob: h(i, 10, 98) * TAU };
  });
}
/** One gum leaf: a lance of four triangles folded along its midrib, 1 m long (scaled per leaf to 12 to 15 cm), the tip drawn out to a point, the midrib darker. */
export function leafGeometry() {
  const P2 = [[0, 0, -0.5], [0.16, 0.05, -0.2], [0.14, 0.05, 0.15], [0, 0, 0.5], [-0.14, 0.05, 0.15], [-0.16, 0.05, -0.2]], mid = [0, 0.012, -0.5], midEnd = [0, 0.012, 0.5];
  const v = [mid, P2[1], P2[2], midEnd, P2[4], P2[5]];
  const idx = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5];
  const pos = idx.flatMap((i) => v[i]);
  const col = idx.flatMap((i) => (i === 0 || i === 3 ? [0.38, 0.45, 0.28] : [0.52, 0.6, 0.38]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Where leaf `l` is at walk second t, written into `out` (x, y, z, spin about the fall, tumble, scale 0..1). No allocation. */
export function leafAt(/** @type {ReturnType<typeof leafPlan>[number]} */ l, /** @type {number} */ t, /** @type {number[]} */ out) {
  const life = t / l.period + l.phase, u = life - Math.floor(life), age = u * l.period, gust = windAt(t);
  const fall = 1 - u;
  out[0] = l.x + WIND_DIR.x * age * (0.55 + 0.5 * gust) + Math.sin(age * 0.9 + l.wob) * 0.35;
  out[1] = Math.max(0.03, l.y * fall + Math.sin(age * 1.7 + l.wob) * 0.08 * fall); // a slow fall, bobbing a little
  out[2] = l.z + WIND_DIR.z * age * (0.55 + 0.5 * gust) + Math.cos(age * 0.7 + l.wob) * 0.3;
  out[0] = Math.min(P.WATTLE_BOUNDS.maxX - 1.5, Math.max(P.WATTLE_BOUNDS.minX + 1.5, out[0])); // never out of the place
  out[2] = Math.min(P.WATTLE_BOUNDS.maxZ - 1.5, Math.max(P.WATTLE_BOUNDS.minZ + 1.5, out[2]));
  out[3] = age * l.spin;
  out[4] = Math.sin(age * 2.1 + l.wob) * 0.9;
  out[5] = u < 0.04 ? u / 0.04 : u > 0.94 ? (1 - u) / 0.06 : 1; // out of the leaves, and gone into the litter
  return out;
}

/** Adds the wind to a life object: the sway on the soft and solid buckets, the turning wheel and the leaves; chains update and dispose, keeps every other member. */
export function addWind(/** @type {{ update?: (dt: number, t: number, cat?: unknown) => unknown, dispose: () => void }} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  if (!ctx?.scene) return life;
  const scene = ctx.scene, still = !!ctx.reducedMotion;
  /** @type {{ uWindT: { value: number }, uWindAmp: { value: number } }[]} */
  const winds = [];
  scene.traverse((o) => { if (o instanceof THREE.Mesh && (o.name === 'wattle:soft' || o.name === 'wattle:solid') && !o.userData.wind) { const u = addSway(o, o.name === 'wattle:soft'); if (u) winds.push(u); } });
  // the wheel: drawn once, turned by the clock
  const wgeo = wheelGeometry(), wmat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
  const wheel = new THREE.Mesh(wgeo, wmat);
  wheel.name = 'wattle:wheel';
  wheel.position.set(MILL.x, MILL.y, MILL.z);
  wheel.rotation.z = WHEEL_REST;
  wheel.castShadow = false;
  wheel.receiveShadow = false;
  Object.assign(wheel.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(wheel);
  // the leaves
  const n = leafCount(ctx.tier, still), plan = leafPlan(n);
  const lgeo = leafGeometry(), lmat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const leaves = n ? new THREE.InstancedMesh(lgeo, lmat, n) : null;
  const tmp = new THREE.Object3D(), out = [0, 0, 0, 0, 0, 0];
  if (leaves) {
    leaves.name = 'wattle:leaves';
    leaves.castShadow = false;
    leaves.receiveShadow = false;
    leaves.frustumCulled = false;
    Object.assign(leaves.userData, { noMerge: true, noCast: true, noContactShadow: true });
    scene.add(leaves);
  }
  const frame = (/** @type {number} */ t) => {
    for (const u of winds) { u.uWindT.value = t; u.uWindAmp.value = 0.14 + 0.3 * windAt(t); }
    wheel.rotation.z = -wheelAngle(t) + 2 * WHEEL_REST;
    if (!leaves) return;
    plan.forEach((l, i) => {
      leafAt(l, t, out);
      tmp.position.set(out[0], out[1], out[2]);
      tmp.rotation.set(out[4], out[3], out[4] * 0.6);
      tmp.scale.setScalar(l.len * out[5]);
      tmp.updateMatrix();
      leaves.setMatrixAt(i, tmp.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
  };
  if (!still) frame(0);
  let done = false;
  return {
    ...life,
    wind: { winds, wheel, leaves },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat) {
      life.update?.(dt, t, cat);
      if (!still) frame(t);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(wheel);
      wgeo.dispose();
      wmat.dispose();
      if (leaves) { scene.remove(leaves); leaves.dispose(); }
      lgeo.dispose();
      lmat.dispose();
    },
  };
}
