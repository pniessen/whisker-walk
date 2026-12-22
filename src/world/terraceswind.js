// ANDEAN TERRACES: WIND AND MOTION (beauty pass). The mountain breeze moves what already stands there and a little more: the quinoa stalks lean and their plumes nod in the gust, the two rope rails of the bridge
// sway between their posts, eight small woven cloths (red, gold, teal, rose bands) hang from the upper rope and flutter, and a few dry ichu leaves (14 cm) tumble slowly across the terraces on the wind.
// Quinoa and ropes move only in the vertex shader (their own patched material copy; no geometry, collider or draw added). The cloths are one merged mesh (144 triangles), the leaves one InstancedMesh (4 triangles each).
// The gust travels: a slow band crosses the place (a sine of position and the walk's second), so it reaches the near tufts before the far ones. Seeded (hash01), no random number, no clock (the walk's second arrives in update).
// LOW draws half the cloths and leaves; LITE none of what is added (and leaves the quinoa and ropes alone). Reduced motion holds one pleasant still frame: cloths and stalks at a fixed gentle lean, no leaf in the air.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './terracesplan.js';
import { windAt } from './dunessway.js';
import { QUINOA } from './terracesquinoa.js';

export const WIND = Object.freeze({ cloth: 'terraces-wind:cloth', leaves: 'terraces-wind:leaves', quinoa: 'terraces:quinoa', rope: 'terraces:rope', cloths: 8, leafCount: 14, maxTriangles: 400 });
const STILL_T = 4, STILL_AMP = 0.5;
const PALETTE = Object.freeze([0xb8402e, 0xd9a441, 0x2f7f86, 0xa83a6e, 0xe8dcc0]);
const LEAF_HEX = Object.freeze([0xb98a46, 0xa5733a, 0xc9a05a, 0x8f6a3a]);

/** @typedef {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} Tier */
/** The strength of the added things: 1 full, 0.5 on LOW, 0 on LITE. */
export function windScale(/** @type {Tier} */ tier) {
  if (!tier) return 1;
  if (tier.name === 'lite') return 0;
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
}

/** The travelling gust, 0..1, for a point and a second (the same maths as the shader's). Pure. */
export function gustAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ t) {
  return 0.5 + 0.5 * Math.sin(t * 0.45 - (x * 0.8 + z * 0.6) * 0.09);
}

const GLSL_GUST = 'float gustW = 0.55 + 0.9 * (0.5 + 0.5 * sin(uT * 0.45 - (transformed.x * 0.8 + transformed.z * 0.6) * 0.09));';

/** Gives a mesh its own patched copy of its material: the vertex shader reads `aSway` (0 fixed .. 1 free), `uT`, `uAmp`, and runs `body`. Returns the uniforms. */
function patch(/** @type {THREE.Mesh} */ mesh, /** @type {string} */ key, /** @type {string} */ body, /** @type {Float32Array} */ weights) {
  if (mesh.userData.windU) return mesh.userData.windU;
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(weights, 1));
  const u = { uT: { value: STILL_T }, uAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uT;\nuniform float uAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{\n${GLSL_GUST}\n${body}\n}`);
  };
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
  mesh.material = mat;
  mesh.userData.windU = u;
  return u;
}

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The quinoa: weight by height over the row's floor (0 at the foot, 1 at the plume's tip); the stalk bows with the gust, the plume nods. */
export function quinoaWeights(/** @type {Float32Array | ArrayLike<number>} */ pos) {
  const n = pos.length / 3, w = new Float32Array(n);
  for (let i = 0; i < n; i++) w[i] = clamp01((pos[i * 3 + 1] - QUINOA.y) / 1.0) ** 1.6;
  return w;
}
const QUINOA_BODY = `
  float ph = uT * 1.2 + transformed.x * 0.9 + transformed.z * 1.3;
  float rip = sin(ph) + 0.4 * sin(ph * 2.1 + 1.0);
  transformed.x += (0.5 + rip * 0.5) * aSway * uAmp * gustW * 0.16;
  transformed.z += sin(ph * 0.7 + 0.8) * aSway * uAmp * gustW * 0.06;
  transformed.y -= aSway * aSway * uAmp * gustW * 0.03;`;

/** The bridge's ropes: weight 0 at the posts and the ends, 1 midway between them (a parabola along x per span); they sway across the bridge. */
export function ropeWeights(/** @type {Float32Array | ArrayLike<number>} */ pos) {
  const n = pos.length / 3, w = new Float32Array(n), B = P.BRIDGE;
  const posts = [B.x0 + 0.2, P.GAP.x0 - 0.2, P.GAP.x1 + 0.2, B.x1 - 0.2]; // the rails' posts (terracesparts.js drawBridge): the ropes are tied there
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    for (let k = 0; k < 3; k++) if (x >= posts[k] - 1e-6 && x <= posts[k + 1] + 1e-6) w[i] = clamp01((4 * (x - posts[k]) * (posts[k + 1] - x)) / (posts[k + 1] - posts[k]) ** 2);
  }
  return w;
}
const ROPE_BODY = `
  float ph = uT * 0.9 + transformed.x * 0.6;
  transformed.z += sin(ph) * aSway * uAmp * gustW * 0.035;
  transformed.y += sin(ph * 1.3 + 0.7) * aSway * uAmp * 0.012;`;

/** How far the rope hangs below its posts at x (terraceswalls.js drawBridgeWork's sag, the same sum). Pure. */
export function ropeSag(/** @type {number} */ x) {
  const B = P.BRIDGE, posts = [B.x0 + 0.2, P.GAP.x0 - 0.2, P.GAP.x1 + 0.2, B.x1 - 0.2];
  for (let k = 0; k < 3; k++) if (x >= posts[k] && x <= posts[k + 1]) return Math.min(0.1, 0.03 * (posts[k + 1] - posts[k])) * Math.sin((Math.PI * (x - posts[k])) / (posts[k + 1] - posts[k])) * 1.4;
  return 0;
}

/** The cloths' plan: eight pieces hanging from the upper rope, four to a rail, one in each outer span and one each side of the middle; seeded. Pure. */
export function clothPlan(low = false) {
  const B = P.BRIDGE, out = [];
  let k = 0;
  for (const s of [-1, 1]) {
    for (const x of [-2.8, -1.0, 1.0, 2.8]) {
      if (low && ((k++) % 2)) continue;
      /** @type {number} */ const i = out.length;
      out.push({ x: x + (hash01(x, s, 301) - 0.5) * 0.2, z: B.z + s * B.railZ, y: B.y + 0.9 - ropeSag(x) + 0.02, w: 0.7 + hash01(x, s, 302) * 0.18, h: 0.4 + hash01(x, s, 303) * 0.08, yaw: 0, bands: [i % PALETTE.length, (i + 1 + Math.floor(hash01(x, s, 304) * 3)) % PALETTE.length, (i + 3) % PALETTE.length], phase: hash01(x, s, 305) * 6.28 });
    }
  }
  return out;
}

/** One merged cloth mesh: each cloth a 3 x 3 grid of quads (three bands across, the middle band a different colour), `aSway` growing down from the rope, `aPhase` the cloth's own. */
function clothGeometry(/** @type {ReturnType<typeof clothPlan>} */ plan) {
  const pos = [], col = [], sway = [], phase = [], idx = [];
  const c = new THREE.Color();
  for (const p of plan) {
    const cols = 3, rows = 3, base = pos.length / 3;
    for (let r = 0; r <= rows; r++) for (let q = 0; q <= cols; q++) {
      const u = q / cols - 0.5, v = r / rows;
      const px = p.x + u * p.w * Math.cos(p.yaw), top = p.y + ropeSag(p.x) - ropeSag(px); // the whole top edge touches the rope: it follows the rope's sag
      pos.push(px, top - v * p.h + Math.sin(u * 5 + p.phase) * 0.01 * v, p.z + u * p.w * Math.sin(p.yaw) + v * 0.02);
      sway.push(v * v); phase.push(p.phase);
      c.set(PALETTE[p.bands[Math.min(2, Math.floor(v * 3 - 1e-6))]]);
      col.push(c.r, c.g, c.b);
    }
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const a = base + r * (cols + 1) + q, b = a + 1, d = a + cols + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
  g.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A dry leaf, 14 cm by 5, folded along its midrib (four triangles), lying in the xz plane, long axis z. */
export function leafGeometry() {
  const g = new THREE.BufferGeometry();
  const v = [0, 0, -0.07, -0.026, 0.006, -0.012, 0.026, 0.006, -0.012, 0, 0, 0.07, 0, 0.012, 0.0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex([0, 1, 4, 0, 4, 2, 1, 3, 4, 4, 3, 2]);
  g.computeVertexNormals();
  return g;
}

/** The leaves' lanes: one on a terrace's top, a height over it, a speed along +x, and a start along the lane. Seeded. Pure. */
export function leafPlan(count = /** @type {number} */ (WIND.leafCount)) {
  const lanes = ['t2', 't3w', 't3e', 't4', 't5', 't2'].map((id) => /** @type {NonNullable<ReturnType<typeof P.slabOf>>} */ (P.slabOf(id)));
  return Array.from({ length: count }, (_, i) => {
    const k = lanes[i % lanes.length];
    const x0 = k.x0 + 0.5, x1 = k.x1 - 0.5;
    return { slab: k.id, y: k.y, x0, x1, z: k.z0 + 1.2 + hash01(i, 1, 311) * (k.z1 - k.z0 - 2.4), h: 0.5 + hash01(i, 2, 312) * 1.0, speed: 0.45 + hash01(i, 3, 313) * 0.5, start: hash01(i, 4, 314), spin: 0.6 + hash01(i, 5, 315) * 1.4, hex: LEAF_HEX[i % LEAF_HEX.length] };
  });
}

/** A leaf's place at second `t`: along its lane (wrapping), with a slow bob and drift in z. Pure. */
export function leafAt(/** @type {ReturnType<typeof leafPlan>[number]} */ L, /** @type {number} */ t, /** @type {number} */ i) {
  const span = L.x1 - L.x0, f = (((L.start + (t * L.speed) / span) % 1) + 1) % 1;
  return { x: L.x0 + f * span, y: L.y + L.h + Math.sin(t * 0.9 + i * 1.7) * 0.18, z: L.z + Math.sin(t * 0.35 + i * 2.3) * 0.8 };
}

/** @param {{ scene: THREE.Object3D, tier?: Tier, reducedMotion?: boolean }} opts */
export function createTerracesWind({ scene, tier = null, reducedMotion = false }) {
  const scale = windScale(tier);
  const added = /** @type {THREE.Object3D[]} */ ([]);
  const owned = /** @type {{ dispose(): void }[]} */ ([]);
  /** @type {{ uAmp: { value: number }, uT: { value: number } }[]} */
  const movers = [];
  if (scale > 0) {
    const quinoa = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(WIND.quinoa));
    if (quinoa) movers.push(patch(quinoa, 'terraces-quinoa-wind', QUINOA_BODY, quinoaWeights(quinoa.geometry.attributes.position.array)));
    const rope = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(WIND.rope));
    if (rope) movers.push(patch(rope, 'terraces-rope-wind', ROPE_BODY, ropeWeights(rope.geometry.attributes.position.array)));
  }
  /** @type {{ uT: { value: number }, uAmp: { value: number } } | null} */ let clothU = null;
  /** @type {THREE.InstancedMesh | null} */ let leaves = null;
  /** @type {ReturnType<typeof leafPlan>} */ let lp = [];
  if (scale > 0) {
    const geo = clothGeometry(clothPlan(scale < 1));
    const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    const cloth = new THREE.Mesh(geo, mat);
    cloth.name = WIND.cloth;
    cloth.castShadow = false;
    cloth.receiveShadow = true;
    cloth.frustumCulled = true;
    Object.assign(cloth.userData, { noMerge: true, noCast: true, noContactShadow: true });
    const u = { uT: { value: STILL_T }, uAmp: { value: 0 } };
    const m = /** @type {THREE.Material} */ (cloth.material);
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aSway;\nattribute float aPhase;\nuniform float uT;\nuniform float uAmp;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n{\n${GLSL_GUST}\n  float ph = uT * 2.1 + aPhase + transformed.x * 2.0;\n  transformed.z += (0.35 + 0.65 * sin(ph)) * aSway * uAmp * gustW * 0.1;\n  transformed.x += sin(ph * 0.8 + 1.0) * aSway * uAmp * gustW * 0.03;\n  transformed.y += cos(ph) * aSway * uAmp * 0.012;\n}`);
    };
    m.customProgramCacheKey = () => 'terraces-cloth-wind';
    m.needsUpdate = true;
    clothU = u;
    cloth.userData.windU = u;
    scene.add(cloth);
    added.push(cloth);
    owned.push(geo, mat);
    if (!reducedMotion) { // leaves in the air: none held still
      lp = leafPlan(Math.round(WIND.leafCount * scale));
      const lg = leafGeometry();
      const lm = litMaterial(0xffffff, { roughness: 0.9, side: THREE.DoubleSide });
      leaves = new THREE.InstancedMesh(lg, lm, lp.length);
      leaves.name = WIND.leaves;
      leaves.castShadow = false;
      leaves.receiveShadow = false;
      leaves.frustumCulled = false;
      Object.assign(leaves.userData, { noMerge: true, noCast: true, noContactShadow: true });
      const c = new THREE.Color();
      lp.forEach((L, i) => leaves?.setColorAt(i, c.set(L.hex)));
      scene.add(leaves);
      added.push(leaves);
      owned.push(lg, lm);
    }
  }
  const dummy = new THREE.Object3D();
  const setLeaves = (/** @type {number} */ t) => {
    if (!leaves) return;
    lp.forEach((L, i) => {
      const p = leafAt(L, t, i);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(Math.sin(t * L.spin + i) * 0.7, t * L.spin * 0.5 + i * 1.3, Math.cos(t * L.spin * 0.8 + i) * 0.6);
      dummy.updateMatrix();
      /** @type {THREE.InstancedMesh} */ (leaves).setMatrixAt(i, dummy.matrix);
    });
    /** @type {THREE.InstancedMesh} */ (leaves).instanceMatrix.needsUpdate = true;
  };
  const drive = (/** @type {number} */ t, /** @type {number} */ amp) => {
    for (const u of movers) { u.uT.value = t; u.uAmp.value = amp * scale; }
    if (clothU) { clothU.uT.value = t; clothU.uAmp.value = amp * scale; }
  };
  drive(STILL_T, STILL_AMP);
  let disposed = false;
  return {
    update(/** @type {number} */ _dt, /** @type {number} */ t) {
      if (reducedMotion || scale === 0) return;
      drive(t, 0.4 + 0.8 * windAt(t));
      setLeaves(t);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const o of added) scene.remove(o);
      for (const o of owned) o.dispose();
      drive(STILL_T, 0);
    },
    /** What moves now (a test reads it). */
    state: () => ({ scale, cloths: clothU ? clothPlan(scale < 1).length : 0, leaves: lp.length, amp: clothU ? clothU.uAmp.value : 0, t: clothU ? clothU.uT.value : 0, patched: movers.length }),
    meshes: () => added,
  };
}
