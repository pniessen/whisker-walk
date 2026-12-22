// =============================================================================
// SILVERLEAF, WIND AND MOTION (beauty pass). A dry warm breeze off the sea (from the south-west) crosses the hill in slow gusts that travel up it: the olive crowns, the umbrella pines' pads, the flame
// cypresses (the top bends most) and the dry feather-grass tufts lean with the gust and settle again, each at its own moment; the moored boat rocks a degree or two on the slip's water; a few
// olive leaves (13 to 15 cm, silver-green lances) let go of the crowns near the path, wander down the wind and lie on the ground. Nothing is added to the plants: the sway is the vertex shader's on the
// meshes that already stand there (each vertex carries `aSway`, 0 where it is fixed, up to about 1 at a free tip; the olive limbs, pine trunks, stones and walls hold still, and a crown moves less than its
// limb's tip is inside it, so no crown comes off its limb). No collider, perch, job spot or hint moves (the sway is only drawn). Lazy stage only (life); clock-driven (the life's own seconds), seeded
// (hash01), no random number. Reduced motion: nothing is touched (the drawn, still place) and no leaf is in the air. LOW: half the leaves. LITE (bare): none of it.
// =============================================================================
import * as THREE from 'three';
import { hash01 as h } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY, surfaceY, QUAY_Y } from './silverleafheight.js';
import { clearAt } from './silverleafflowers.js';
import { birdTier } from './naturebirds.js';

/** @typedef {{ bare?: boolean, rung?: number } | null | undefined} Tier */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const TAU = Math.PI * 2;
/** The wind blows towards +x and a little towards -z (up the hill, from the sea in the south-west). */
export const WIND_DIR = Object.freeze({ x: 0.9, z: -0.44 });
export const WIND_SPEC = Object.freeze({ leaves: 24, leavesLow: 12, draws: 1, triCap: 500, leafLen: 0.14, boatRoll: 0.025 });

/** The tier's reading, the same as the life's own: 'lite' for a bare device, then the rung's. */
export function windTier(/** @type {Tier} */ tier) { return tier?.bare ? 'lite' : birdTier(tier?.rung ?? 0); }

/** The gust, 0..1, at the life's second t: a slow swell and a quicker flutter on it. Pure. */
export function windAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.23) + 0.15 * Math.sin(t * 0.71 + 1.1)); }

/** How freely the point (x, y, z) of a named bucket moves: 0 fixed .. about 1 free. Pure. Height is over the ground under the point; the crowns of olives and pines hold at their middle and move at their tips. */
export function swayWeight(/** @type {string} */ bucket, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const hgt = y - surfaceY(x, z);
  if (bucket === 'olive') return hgt < 0.9 ? 0 : 0.45 + 0.55 * clamp01((hgt - 0.9) / 2.3); // a crown: the foot of its clumps holds a little, the top moves most
  if (bucket === 'pine') return 0.45 + 0.5 * clamp01(hgt / 8); // a flat pad on a bare trunk: all of it moves, the higher the more
  if (bucket === 'cypress') return hgt < 0.4 ? 0 : 0.95 * clamp01(hgt / 8.5) ** 1.6; // a flame bends from its foot: the tip most
  if (bucket === 'tufts') return hgt < 0.03 ? 0 : 0.8 * clamp01((hgt - 0.03) / 0.45) ** 1.2; // a blade tip nods
  return 0;
}

/** The uniforms every swaying mesh shares: the second and the amplitude in metres. */
export function makeUniforms() { return { uWindT: { value: 0 }, uWindAmp: { value: 0 } }; }

/** Gives `mesh` its sway: the `aSway` attribute and its own copy of the material, patched. Returns false when nothing of it moves. */
export function addSway(/** @type {THREE.Mesh} */ mesh, /** @type {string} */ bucket, /** @type {ReturnType<typeof makeUniforms>} */ uniforms) {
  const pos = mesh.geometry.attributes.position;
  const w = new Float32Array(pos.count);
  let moves = false;
  for (let i = 0; i < pos.count; i++) { w[i] = swayWeight(bucket, pos.getX(i), pos.getY(i), pos.getZ(i)); if (w[i] > 0) moves = true; }
  if (!moves) return false;
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float along = transformed.x * ${WIND_DIR.x.toFixed(2)} + transformed.z * ${WIND_DIR.z.toFixed(2)};
  float gust = 0.5 + 0.5 * sin(along * 0.11 - uWindT * 0.75);
  float ph = uWindT * 1.3 + transformed.x * 0.42 + transformed.z * 0.37;
  float lean = (0.35 + 0.65 * gust) * (0.62 + 0.38 * sin(ph));
  float s = aSway * uWindAmp;
  transformed.x += lean * s * ${WIND_DIR.x.toFixed(2)};
  transformed.z += lean * s * ${WIND_DIR.z.toFixed(2)} + sin(ph * 1.7 + 1.3) * s * 0.12;
  transformed.y -= lean * s * 0.14 + sin(uWindT * 2.3 + transformed.x * 1.1 + transformed.z) * s * 0.03;
}`);
  };
  mat.customProgramCacheKey = () => 'silverleaf-sway';
  mesh.material = mat;
  mesh.userData.wind = uniforms;
  return true;
}

// ---- the boat: rocks about its own middle (one mesh, no new triangle) ------------------------------------------------------------------------------------------------------------------
const BOAT_PIVOT = Object.freeze({ x: P.BOAT.x, y: QUAY_Y - 0.12 + 0.2, z: P.BOAT.z - 0.1 });
/** The boat's roll, pitch and bob at the life's second t: a gentle two-beat rock, a touch more in a gust. Pure. */
export function boatAt(/** @type {number} */ t, /** @type {number[]} */ out = [0, 0, 0]) {
  const g = windAt(t);
  out[0] = WIND_SPEC.boatRoll * (0.7 + 0.5 * g) * Math.sin(t * 0.95) + 0.006 * Math.sin(t * 2.1 + 0.8); // roll
  out[1] = 0.014 * (0.7 + 0.5 * g) * Math.sin(t * 0.7 + 2.0); // pitch
  out[2] = 0.006 * Math.sin(t * 1.3); // bob, metres
  return out;
}
/** Moves the boat's geometry so its pivot is the mesh's origin (the mesh then holds the same place at rest). Returns the mesh, or null when there is none. */
export function prepareBoat(/** @type {THREE.Scene} */ scene) {
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('silverleaf:boat'));
  if (!m || m.userData.rocks) return null;
  m.geometry.translate(-BOAT_PIVOT.x, -BOAT_PIVOT.y, -BOAT_PIVOT.z);
  m.geometry.computeBoundingSphere();
  m.geometry.computeBoundingBox();
  m.position.set(BOAT_PIVOT.x, BOAT_PIVOT.y, BOAT_PIVOT.z);
  m.userData.rocks = true;
  return m;
}

// ---- the leaves --------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const GROVE_TREES = P.oliveTrees().filter((t) => t.z > 5 && P.pathGap(t.x, t.z) < 6);
const REST = 0.86, GONE = 0.97; // the share of its time a leaf falls, then lies, then is gone into the litter

/** Leaves for the tier: all on full, half on LOW, none on LITE or in reduced motion. */
export function leafCount(/** @type {Tier} */ tier, /** @type {boolean} */ still) {
  const q = windTier(tier);
  return still || q === 'lite' ? 0 : q === 'low' ? WIND_SPEC.leavesLow : WIND_SPEC.leaves;
}

/** One leaf's path at its age (seconds) and the falling share: where it is (x, z). Pure. */
function drift(/** @type {{ x: number, z: number, vx: number, wob: number, spin: number }} */ l, /** @type {number} */ age) {
  return [l.x + WIND_DIR.x * l.vx * age + Math.sin(age * 0.8 + l.wob) * 0.4, l.z + WIND_DIR.z * l.vx * age + Math.cos(age * 0.6 + l.wob) * 0.3];
}

/** The seeded leaves: a crown of the grove each lets go of, its place there, its height, its fall time, its phase; each one lands on open ground (checked along its last third), never in a wall, a trunk or a collider. Pure. */
export function leafPlan(/** @type {number} */ n) {
  /** @type {{ x: number, z: number, y0: number, period: number, phase: number, vx: number, wob: number, spin: number, len: number }[]} */
  const out = [];
  if (!GROVE_TREES.length) return out;
  for (let i = 0; out.length < n && i < n * 40; i++) {
    const t = GROVE_TREES[Math.floor(h(i, 3, 91) * GROVE_TREES.length)];
    const a = h(i, 4, 92) * TAU, r = h(i, 5, 93) * 0.9 * t.s;
    const period = 16 + 8 * h(i, 6, 94);
    const l = { x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r, y0: 2.1 * t.s + 0.3, period, phase: h(i, 7, 95), vx: 0.32 + 0.22 * h(i, 8, 96), wob: h(i, 9, 97) * TAU, spin: 1.3 + 1.7 * h(i, 10, 98), len: WIND_SPEC.leafLen * (0.9 + 0.1 * h(i, 11, 99)) };
    let ok = true;
    for (const u of [0.6, 0.7, 0.8, REST]) { const [x, z] = drift(l, u * period); if (!clearAt(x, z, 0, false)) ok = false; }
    if (ok) out.push(l);
  }
  return out;
}

/** One olive leaf: a narrow lance of four triangles folded along its midrib, 1 m long and 0.24 m wide (scaled per leaf to 13 to 15 cm), silver-green above the rib and paler at the edge. */
export function leafGeometry() {
  const V = [[0, 0.012, -0.5], [0.12, 0.05, -0.16], [0.12, 0.05, 0.14], [0, 0.012, 0.5], [-0.12, 0.05, 0.14], [-0.12, 0.05, -0.16]];
  const idx = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5];
  const col = idx.flatMap((i) => (i === 0 || i === 3 ? [0.30, 0.42, 0.24] : [0.62, 0.74, 0.50]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => V[i]), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Where leaf `l` is at second t, into `out` (x, y, z, yaw, tumble, scale). It falls, tumbling less and less, lies flat on the ground a few seconds, and is gone. No allocation. */
export function leafAt(/** @type {ReturnType<typeof leafPlan>[number]} */ l, /** @type {number} */ t, /** @type {number[]} */ out) {
  const life = t / l.period + l.phase, u = life - Math.floor(life), fall = Math.min(u, REST), age = fall * l.period;
  const x = l.x + WIND_DIR.x * l.vx * age + Math.sin(age * 0.8 + l.wob) * 0.4, z = l.z + WIND_DIR.z * l.vx * age + Math.cos(age * 0.6 + l.wob) * 0.3;
  const down = fall / REST, air = 1 - down * down * (3 - 2 * down); // smooth to rest
  const ground = greeceY(x, z) + 0.014;
  out[0] = x;
  out[1] = ground + l.y0 * air * (0.9 + 0.1 * Math.cos(age * 1.9 + l.wob)); // a slow fall, bobbing a little, and at rest on the ground
  out[2] = z;
  out[3] = l.wob + age * l.spin * (0.3 + 0.7 * air);
  out[4] = Math.sin(age * 2.2 + l.wob) * 1.0 * air; // the tumble dies away to a flat leaf
  out[5] = u < 0.03 ? u / 0.03 : u > GONE ? (1 - u) / (1 - GONE) : 1;
  return out;
}

/** Adds the wind to a life object: the sway on the crowns and tufts, the boat's rock and the leaves; chains update and dispose, keeps every other member. */
export function addWind(/** @type {{ update?: (dt: number, t: number, cat?: unknown) => unknown, dispose: () => void }} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  if (!ctx?.scene || ctx.reducedMotion || windTier(ctx.tier) === 'lite') return life;
  const scene = ctx.scene, uniforms = makeUniforms();
  /** @type {THREE.Material[]} */ const mats = [];
  for (const [name, bucket] of [['silverleaf:olive', 'olive'], ['silverleaf:pine', 'pine'], ['silverleaf:cypress', 'cypress'], ['silverleaf:tufts', 'tufts']]) {
    const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(name));
    if (m && !m.userData.wind && addSway(m, bucket, uniforms)) mats.push(/** @type {THREE.Material} */ (m.material));
  }
  const boat = prepareBoat(scene), bo = [0, 0, 0];
  const n = leafCount(ctx.tier, false), plan = leafPlan(n);
  const lgeo = leafGeometry(), lmat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); // unlit: a leaf is never black from below
  const leaves = plan.length ? new THREE.InstancedMesh(lgeo, lmat, plan.length) : null;
  const tmp = new THREE.Object3D(), out = [0, 0, 0, 0, 0, 0];
  if (leaves) {
    leaves.name = 'silverleaf:leaves';
    leaves.castShadow = false;
    leaves.receiveShadow = false;
    leaves.frustumCulled = false;
    Object.assign(leaves.userData, { noMerge: true, noCast: true, noContactShadow: true });
    scene.add(leaves);
  }
  const frame = (/** @type {number} */ t) => {
    uniforms.uWindT.value = t;
    uniforms.uWindAmp.value = 0.26 + 0.42 * windAt(t);
    if (boat) { boatAt(t, bo); boat.rotation.set(bo[1], 0, bo[0]); boat.position.y = BOAT_PIVOT.y + bo[2]; }
    if (!leaves) return;
    plan.forEach((l, i) => {
      leafAt(l, t, out);
      tmp.position.set(out[0], out[1], out[2]);
      tmp.rotation.set(out[4] * 0.7, out[3], out[4] * 0.5);
      tmp.scale.setScalar(l.len * out[5]);
      tmp.updateMatrix();
      leaves.setMatrixAt(i, tmp.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
  };
  let T = 0, done = false;
  frame(0);
  return {
    ...life,
    wind: { uniforms, boat, leaves, plan },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat) {
      life.update?.(dt, t, cat);
      T += Math.min(dt, 0.1);
      frame(T);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const m of mats) m.dispose();
      if (leaves) { scene.remove(leaves); leaves.dispose(); }
      lgeo.dispose();
      lmat.dispose();
    },
  };
}
