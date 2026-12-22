// =============================================================================
// HARVEST HOLLOW beauty pass: WIND AND MOTION. A slow breeze runs across the place (never a storm): the crowns lean and settle, long dry grass stands beside the paths and bows in the gusts,
// the scarecrow's sleeves and straw flutter, the oak's rope swing and the mound's tufts move, and the falling leaves are real small leaves (12 to 15 cm, tumbling) instead of dots.
// All the sway is in the vertex shader (each vertex carries aSway = [how free, kind]; the colliders, the perches and every hint stay exactly where they were). Grass: ONE merged mesh, 7 single-triangle
// blades a clump, about 280 triangles. Leaves: ONE mesh, 2 triangles a leaf, replacing the old Points draw (about 144 triangles). LOW keeps about half, LITE only a plain handful of leaves and no sway.
// Reduced motion: the amount stays 0 (crowns, grass and cloth stand straight) and every leaf lies on the grass where it would land. Seeded only (hash01, the life's plan): no random number, no clock.
// Part of the lazy stage (hollowstageb.js, hollowlife.js).
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './hollowplan.js';
import * as L from './hollowlifeplan.js';
import * as LM from './hollowlandmark.js';
import { APPLE_SPOTS, CART, SHELF, ACORN_SPOTS } from '../placestory/hollow/spots.js';

export const WIND = Object.freeze({ clumps: 40, blades: 7, grassName: 'hollow-wind:grass', leafName: 'hollow:leaves-falling', crownAmp: 0.14 });
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const TREES = [...P.ringTrees(), ...P.orchardTrees(), P.GREAT_OAK].map((t) => ({ x: t.x, z: t.z, s: t.s }));
const SWING_TIP = (() => { const d = Math.hypot(-0.2, 1), O = P.GREAT_OAK; return { x: O.x + (-0.2 / d) * 2.9 - (-0.2 / d) * 0.25, z: O.z + (1 / d) * 2.9 - (1 / d) * 0.25 }; })(); // the swing's seat (hollowlandmark.js)
const TUFTS = LM.tuftPlan();

/** A crown vertex's freedom: nothing at the trunk, more with height up the tree it belongs to, more for a big tree. */
export function crownWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  let best = TREES[0], bd = Infinity;
  for (const t of TREES) { const d = Math.hypot(x - t.x, z - t.z); if (d < bd) { bd = d; best = t; } }
  return clamp01((y - 1.5 * best.s) / (3.0 * best.s)) * (0.6 + 0.4 * best.s);
}
const SC = P.SCARECROW;
/** The scarecrow's cloth and straw (kind 1: a quick flutter): the sleeves' outer ends and the straw, never the coat, the head or the patches. */
function scarecrowWeight(/** @type {string} */ bucket, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const d = Math.hypot(x - SC.x, z - SC.z);
  if (bucket === 'cloth') return clamp01((d - 0.32) / 0.4);
  return y > 1.95 ? 0 : clamp01((1.95 - y) / 0.5) * (d > 0.3 || y < 1.2 ? 1 : 0);
}
/** [weight, kind] of a vertex of the landmark mesh (the oak's fringe, the tufts, the cuff straw, the swing); kind 0 leans with the wind, 1 flutters, 2 swings. */
export function landmarkWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ b) {
  if (Math.hypot(x - SC.x, z - SC.z) < 1.2 && y > 1.3 && y < 1.95) return Math.hypot(x - SC.x, z - SC.z) > 0.62 ? [0.9, 1] : [0, 0]; // the straw at the cuffs
  if (Math.hypot(x - SWING_TIP.x, z - SWING_TIP.z) < 0.55 && y < 4.7) return [clamp01((4.7 - y) / 4.1), 2]; // the ropes and the seat hang from the limb
  if (y > 3 && r > 0.1 && b / r < 0.1) return [crownWeight(x, y, z) * 0.8, 0]; // the oak's leaf fringe (warm red-gold vertex colours; bark is browner)
  for (const t of TUFTS) if (Math.hypot(x - t.x, z - t.z) < 0.4 && y - t.y > 0.03 && y - t.y < 0.7) return [clamp01((y - t.y) / 0.5), 0];
  return [0, 0];
}

const UT = { value: 0 }; // the shared breeze clock
/** Gives a mesh its sway: aSway (weight, kind) per vertex and its own copy of the material, patched. Returns a handle (amount 0 to 1) and a restore. */
export function addSway(/** @type {THREE.Mesh} */ mesh, /** @type {(x: number, y: number, z: number, r: number, b: number) => number | number[]} */ weigh, amp = 0) {
  const pos = mesh.geometry.attributes.position, col = mesh.geometry.attributes.color, w = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { const v = weigh(pos.getX(i), pos.getY(i), pos.getZ(i), col ? col.getX(i) : 0, col ? col.getZ(i) : 0); if (typeof v === 'number') w[i * 2] = v; else { w[i * 2] = v[0]; w[i * 2 + 1] = v[1]; } }
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 2));
  const uAmp = { value: amp }, orig = mesh.material, mat = /** @type {THREE.Material} */ (orig).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uWindT: UT, uWindAmp: uAmp });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aSway;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
if (aSway.x > 0.0) {
  vec2 wd = vec2(0.83, 0.55);
  float front = dot(transformed.xz, wd);
  float gust = 0.5 + 0.5 * sin(uWindT * 0.42 - front * 0.11);
  gust = 0.35 + 0.65 * gust * gust;
  float k = aSway.y, spd = k < 0.5 ? 1.1 : (k < 1.5 ? 3.4 : 0.8);
  float ph = uWindT * spd + transformed.x * 0.37 + transformed.z * 0.29;
  float lean = gust * uWindAmp * aSway.x * (k < 0.5 ? 1.0 : (k < 1.5 ? 0.5 : 0.6));
  transformed.xz += wd * lean * (0.75 + 0.25 * sin(ph));
  transformed.xz += vec2(-wd.y, wd.x) * lean * 0.3 * sin(ph * 0.77 + 1.7);
  transformed.y += lean * (k < 0.5 ? -0.12 : 0.35 * sin(ph * 1.3));
}`);
  };
  mat.customProgramCacheKey = () => 'hollow-wind';
  mesh.material = mat;
  return {
    set(/** @type {number} */ a) { uAmp.value = a; },
    restore() { mesh.material = orig; mat.dispose(); mesh.geometry.deleteAttribute('aSway'); },
  };
}

// ---- the long grass --------------------------------------------------------------------------------------------------------------------------
const KEEP_OUT = [...APPLE_SPOTS, ...ACORN_SPOTS, CART, SHELF, ...P.HOLLOW_POIS];
const COLL = P.hollowColliders();
/** Where the clumps stand (a seeded search): beside the paths and in the orchard grass, off the paths, the colliders, the patch, the green, the story's spots and the points of interest. */
export function grassPlan() {
  const out = /** @type {{ x: number, z: number, h: number, tone: number }[]} */ ([]), B = P.HOLLOW_BOUNDS, Q = P.PATCH;
  for (let i = 0; i < 900 && out.length < WIND.clumps; i++) {
    const x = (hash01(i, 11, 801) * 2 - 1) * (B.maxX - 3), z = (hash01(i, 12, 802) * 2 - 1) * (B.maxZ - 3), gap = P.pathGap(x, z);
    if (gap < 1.0 || gap > 7 || hash01(i, 13, 803) > (gap < 3.5 ? 1 : 0.3)) continue;
    if (x > Q.minX - 1.5 && x < Q.maxX + 1.5 && z > Q.minZ - 1.5 && z < Q.maxZ + 1.5) continue;
    if (Math.hypot(x - P.GREEN.x, z - P.GREEN.z) < P.GREEN.r + 1.2 || Math.hypot(x - P.BURROW.x, z - P.BURROW.z) < P.BURROW.r + 1.8) continue;
    if (COLL.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.9) || KEEP_OUT.some((k) => Math.hypot(x - k.x, z - k.z) < 1.6)) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 2.2)) continue;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, h: 0.6 + hash01(i, 14, 804) * 0.3, tone: hash01(i, 15, 805) });
  }
  return out;
}

const _c = new THREE.Color();
/** One merged mesh of long-grass clumps (single-triangle blades fanned out, dark at the foot, pale gold at the tip). `level` 1 all, 0.5 about half. */
function makeGrass(/** @type {number} */ level) {
  const plan = grassPlan().filter((_, i) => level >= 1 || i % 2 === 0), nb = WIND.blades, n = plan.length * nb * 3;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let v = 0;
  plan.forEach((g, ci) => {
    for (let b = 0; b < nb; b++) {
      const a = (b / nb) * Math.PI * 2 + hash01(ci, b, 810) * 1.0, r0 = hash01(ci, b, 811) * 0.03, h = g.h * (0.6 + hash01(ci, b, 812) * 0.5), lean = 0.12 + hash01(ci, b, 813) * 0.3;
      const bx = g.x + Math.cos(a) * r0, bz = g.z + Math.sin(a) * r0, w = 0.03 + hash01(ci, b, 814) * 0.02, ta = a + (hash01(ci, b, 815) - 0.5) * 0.8;
      const tx = bx + Math.cos(ta) * lean * h, tz = bz + Math.sin(ta) * lean * h, px = -Math.sin(ta) * w, pz = Math.cos(ta) * w;
      const tri = [[bx - px, 0, bz - pz], [bx + px, 0, bz + pz], [tx, h, tz]];
      const lo = _c.setHex(g.tone < 0.5 ? 0x8a8a38 : 0xa08a3c).clone(), hi = _c.setHex(g.tone < 0.5 ? 0xd8c46a : 0xe6cf80).clone();
      for (let k = 0; k < 3; k++, v++) {
        pos.set(tri[k], v * 3);
        nor.set([Math.cos(ta) * 0.5, 0.8, Math.sin(ta) * 0.5], v * 3); // soft: mostly up, like the ground, so a blade never lights flat
        const c = k === 2 ? hi : lo;
        col.set([c.r, c.g, c.b], v * 3);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); // unlit, as the old points were: a single-triangle blade never goes dark on its back
  mesh.name = WIND.grassName; mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  return mesh;
}
/** The grass blade's freedom: the height up the blade, so the foot is fixed (a plain function of the vertex's height: the blades are single triangles). */
const grassWeight = (/** @type {number} */ _x, /** @type {number} */ y) => 1.7 * clamp01(y / 0.8) ** 1.4;

/** Adds the long grass (full) to the scene. */
export function draw(/** @type {THREE.Scene} */ scene) { scene.add(makeGrass(1)); }
/** The tier's share, once when the walk starts: LOW about half the clumps, LITE none. */
export function thin(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof LM.tierLevel>[0]} */ tier) {
  const level = LM.tierLevel(tier);
  if (level >= 1) return;
  const old = scene.getObjectByName(WIND.grassName);
  if (old) { scene.remove(old); const m = /** @type {THREE.Mesh} */ (old); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
  if (level > 0) scene.add(makeGrass(level));
}

// ---- the falling leaves: real small leaves, tumbling ---------------------------------------------------------------------------------------
const LEAF_Y = 0.035;
/** The leaves as ONE mesh (named hollow:leaves-falling): a kite of 2 triangles, 12 to 15 cm long, a seeded colour each. 72 at full, 36 at LOW, 24 at LITE (a plain handful, never a hole). */
export function leafCount(/** @type {Parameters<typeof LM.tierLevel>[0]} */ tier) { const lv = LM.tierLevel(tier); return lv >= 1 ? L.LEAVES.count : lv > 0 ? L.LEAVES.count >> 1 : L.LEAVES.count / 3; }
export function createLeafFall(/** @type {number} */ n, /** @type {boolean} */ still) {
  const pos = new Float32Array(n * 18), nor = new Float32Array(n * 18), col = new Float32Array(n * 18), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    c.setHex(L.LEAF_PLAN[i].colour);
    for (let k = 0; k < 6; k++) { col.set([c.r, c.g, c.b], i * 18 + k * 3); nor.set([0, 1, 0], i * 18 + k * 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); // unlit: the back faces are never black
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = WIND.leafName; mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const lp = { x: 0, y: 0, z: 0 };
  const pts = [[0, -0.5, 0], [-0.34, 0.1, 0.05], [0, 0.5, 0], [0.34, 0.1, 0.05]]; // the kite's corners (across, along, up): the midrib is raised a touch so it reads folded
  return {
    mesh,
    update(/** @type {number} */ T) {
      for (let i = 0; i < n; i++) {
        L.leafPose(i, T, lp);
        const f = (T / L.LEAF_PLAN[i].period + L.LEAF_PLAN[i].phase) % 1, down = still ? 1 : Math.min(1, f / 0.92);
        let x = lp.x, y = Math.max(LEAF_Y, lp.y - 0.065), z = lp.z;
        if (still) { x = L.LEAF_PLAN[i].x + L.LEAVES.wind * L.LEAF_PLAN[i].period; z = L.LEAF_PLAN[i].z; y = LEAF_Y; } // reduced motion: every leaf lies on the grass
        const size = 0.12 + 0.03 * ((i * 0.618) % 1), air = down < 1 ? 1 : 0, ph = L.LEAF_PLAN[i].ph2;
        const yaw = ph + (still ? 0 : T * 0.9 * air), roll = air * Math.sin(T * L.LEAF_PLAN[i].rate * 2.1 + ph) * 0.9, pitch = air * Math.cos(T * L.LEAF_PLAN[i].rate * 1.7 + ph) * 0.6;
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch);
        let o = i * 18;
        for (const t of [[0, 1, 2], [0, 2, 3]]) for (const k of t) {
          const lx = pts[k][0] * size * 1.0, lz = pts[k][1] * size, ly = pts[k][2] * size;
          const x1 = lx * cr - ly * sr, y1 = lx * sr + ly * cr; // roll about the leaf's long axis
          const y2 = y1 * cp - lz * sp, z2 = y1 * sp + lz * cp; // pitch
          pos[o++] = x + x1 * cy + z2 * sy; pos[o++] = y + y2; pos[o++] = z - x1 * sy + z2 * cy;
        }
      }
      geo.attributes.position.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

// ---- the breeze: patches the standing meshes and drives them -------------------------------------------------------------------------------
/** Gives the crowns, the grass, the scarecrow's cloth and the landmark mesh their sway (not on LITE). Returns update(T) and dispose(). Under reduced motion the amount is 0: held straight. */
export function createWind(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: Parameters<typeof LM.tierLevel>[0] }} */ ctx) {
  const hooks = /** @type {{ set(a: number): void, restore(): void }[]} */ ([]);
  const still = !!ctx.reducedMotion;
  if (LM.tierLevel(ctx.tier) > 0) {
    ctx.scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh || !m.geometry?.attributes?.position || m.geometry.attributes.aSway) return;
      const amp = still ? 0 : 1;
      if (m.name === 'hollow:leaves' || m.name === 'hollowb:leaves' || m.name === 'hollowb:apples') hooks.push(addSway(m, crownWeight, amp * WIND.crownAmp));
      else if (m.name === 'hollowb:cloth' || m.name === 'hollowb:straw') { const b = m.name.slice(8); hooks.push(addSway(m, (x, y, z) => [scarecrowWeight(b, x, y, z), 1], amp * 0.16)); }
      else if (m.name === LM.LM.name) hooks.push(addSway(m, landmarkWeight, amp * WIND.crownAmp));
      else if (m.name === WIND.grassName) hooks.push(addSway(m, grassWeight, amp * 0.13));
    });
  }
  return {
    update(/** @type {number} */ T) { if (!still) UT.value = T; },
    dispose() { for (const h of hooks) h.restore(); hooks.length = 0; },
  };
}
