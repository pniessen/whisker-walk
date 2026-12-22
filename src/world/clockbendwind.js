// CLOCKBEND beauty pass "wind and motion". The place's crowns already sway in the nature kit's gusts (clockbendtrees.js) and five chimneys smoke (clockbendsmoke.js); what stood dead still were the pond's
// edge and the lawns under the planes. Here: (1) two stands of reeds standing in the pond at its north rim and its south-east corner (the kit's own reeds: blades arch downwind, a gust wave runs through them along the
// world's wind, roots stay put); (2) plane leaves, 12 to 15 cm, that let go of the six planes' crowns one by one, tumble down the breeze and settle on the lawn, then sink into the grass and let go again.
// Two instanced meshes (reeds, leaves), no light, no collider, seeded (hash01 only: no random number, no clock; the walk's time comes in through tickWind). Leaves land off the paths, out of the water and
// clear of every solid. LOW keeps half of each, LITE draws none of it. Under reduced motion no leaf hangs in the air: each lies flat where it would land, and the reeds hold the kit's still frame.
import * as THREE from 'three';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { crownPlan, crownKit } from './clockbendtrees.js';
import { makeReeds } from './natureplantflora.js';
import { rockLevel } from './clockbendrock.js';
import { WIND_DIR } from '../render/winddir.js';

/** @typedef {{ x: number, z: number, scale: number, yaw: number }} Stand */
/** @typedef {{ x0: number, z0: number, y0: number, x1: number, z1: number, yaw: number, spin: number, life: number, phase: number, colour: number }} Leaf */

export const WIND_SEED = 17, LEAVES = 28, LEAF_LEN = 0.13, LEAF_REST_Y = 0.09, MAX_TRIANGLES = 500;
const CROWN_AMP = 0.34;
const REED_GREENS = [0x6f9a50, 0x7aa35a, 0x62894a];
const LEAF_COLOURS = [0xc9a23c, 0xb8742e, 0x9a8a3a, 0x7d9a45, 0xa65c2a, 0xd0b050];
export const REED_STANDS = Object.freeze([[-31.5, -27.2], [-25.3, -21.1]]);
const [WX, WZ] = WIND_DIR;
const TAU = Math.PI * 2;

/** The reed stands, pure: inside the pond's rim (a reed grows from the water), each turned and sized by hash01. */
export function reedPlan() {
  return REED_STANDS.map(([x, z], i) => /** @type {Stand} */ ({ x, z, scale: 1.55 + 0.25 * hash01(x, z, WIND_SEED + 1), yaw: hash01(x, z, WIND_SEED + 2) * TAU + i }));
}

/** Whether a leaf may lie at (x, z): on the ground, off every path and out of the water, not on any solid. */
function openGround(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.CLOCKBEND_BOUNDS;
  if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1) return false;
  if (P.pathGap(x, z) <= 0.4 || P.inWater(x, z)) return false;
  if (P.WATERS.some((w) => x > w.minX - 0.6 && x < w.maxX + 0.6 && z > w.minZ - 0.6 && z < w.maxZ + 0.6)) return false; // not on a kerb
  return !P.clockbendSolids().some((s) => ('r1' in s ? Math.hypot(x - s.x, z - s.z) < s.r1 + 0.4 : x > s.x0 - 0.4 && x < s.x1 + 0.4 && z > s.z0 - 0.4 && z < s.z1 + 0.4));
}

/** Every leaf, pure and seeded: it lets go inside one of the six planes' crowns and lands a breeze's drift downwind, on open ground (a landing that would be a path or the water is tried again further round). */
export function leafPlan() {
  const trees = crownPlan().plane, out = /** @type {Leaf[]} */ ([]);
  for (let i = 0; i < LEAVES; i++) {
    const t = trees[i % trees.length], k = t.scale;
    for (let tryN = 0; tryN < 12; tryN++) {
      const a = hash01(i, tryN, WIND_SEED + 3) * TAU, r = (0.25 + 0.75 * hash01(i, tryN, WIND_SEED + 4)) * 1.3 * k;
      const x0 = t.x + Math.cos(a) * r, z0 = t.z + Math.sin(a) * r, drift = 1.6 + 3.4 * hash01(i, tryN, WIND_SEED + 5) + 0.4 * k;
      const slew = (hash01(i, tryN, WIND_SEED + 6) - 0.5) * 0.9, x1 = x0 + (WX * Math.cos(slew) - WZ * Math.sin(slew)) * drift, z1 = z0 + (WZ * Math.cos(slew) + WX * Math.sin(slew)) * drift;
      if (!openGround(x1, z1)) continue;
      out.push({ x0, z0, y0: (2.4 + 1.4 * hash01(i, tryN, WIND_SEED + 7)) * k, x1, z1, yaw: hash01(i, tryN, WIND_SEED + 8) * TAU, spin: (hash01(i, tryN, WIND_SEED + 9) - 0.5) * 5, life: 9 + 6 * hash01(i, 0, WIND_SEED + 10), phase: hash01(i, 0, WIND_SEED + 11), colour: LEAF_COLOURS[i % LEAF_COLOURS.length] });
      break;
    }
  }
  return out;
}

/** One plane leaf, 14 cm long and about as wide: five points (base, two side lobes, the tip) and a crease down the middle, four triangles, cupped a little upward. */
export function leafGeometry() {
  const B = [0, 0, -0.5], L = [-0.55, 0.07, -0.02], R = [0.55, 0.07, -0.02], T = [0, 0.02, 0.55], M = [0, -0.03, 0.02];
  const tris = [B, M, L, B, R, M, T, L, M, T, M, R];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat().map((v) => v * LEAF_LEN), 3));
  g.computeVertexNormals();
  return g;
}

/** @type {{ reeds: ReturnType<typeof makeReeds> | null, leaves: THREE.InstancedMesh | null, plan: Leaf[], tris: number }} */
const live = { reeds: null, leaves: null, plan: [], tris: 0 };
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
const ramp = (/** @type {number} */ u) => { const k = u <= 0 ? 0 : u >= 1 ? 1 : u; return k * k * (3 - 2 * k); };

/** Writes leaf `i` at walk second `t` (or lying still where it lands, `still`). Allocates nothing. */
function placeLeaf(/** @type {THREE.InstancedMesh} */ mesh, /** @type {Leaf} */ l, /** @type {number} */ i, /** @type {number} */ t, /** @type {boolean} */ still) {
  const f = ((((t / l.life + l.phase) % 1) + 1) % 1), fall = Math.min(f / 0.85, 1);
  if (still || fall >= 1) { // lying on the lawn, sinking into the grass at the very end
    const sink = still ? 0 : ramp((f - 0.96) / 0.04) * 0.12;
    _p.set(l.x1, LEAF_REST_Y - sink, l.z1); _e.set(0, l.yaw + l.spin * 0.3, 0);
  } else {
    const wob = Math.sin(TAU * 2.5 * fall + l.yaw) * 0.45 * (1 - fall), w = Math.sin(TAU * 2.5 * fall + l.yaw + 1.6) * 0.45 * (1 - fall);
    _p.set(l.x0 + (l.x1 - l.x0) * fall - WZ * wob, LEAF_REST_Y + (l.y0 - LEAF_REST_Y) * (1 - fall), l.z0 + (l.z1 - l.z0) * fall + WX * wob);
    _e.set(0.9 * Math.sin(TAU * 1.7 * fall + l.yaw) * (1 - fall * 0.8), l.yaw + l.spin * fall * 3, 0.9 * w);
  }
  _q.setFromEuler(_e);
  _s.setScalar(still ? 1 : ramp(f / 0.04));
  mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
}

/** Adds the pass to `scene` for the quality the world was built at (the reeds and leaves rest, ready for the first tick). */
export function drawWind(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality) {
  disposeWind(scene);
  const lvl = rockLevel(quality);
  if (lvl <= 0) return;
  const tier = lvl >= 1 ? 'high' : 'low';
  for (const p of crownKit()) { // the planes and poplars lean further into each gust (the kit's 0.2 m at scale 1 read as still from the path); the same wave, a longer swing, no new triangle
    const u = /** @type {{ plantUniforms?: { uAmp: { value: number } } } | undefined} */ (/** @type {THREE.Material | undefined} */ (/** @type {THREE.Mesh | undefined} */ (p.object.children[0])?.material)?.userData);
    if (u?.plantUniforms) u.plantUniforms.uAmp.value = CROWN_AMP;
  }
  const reeds = makeReeds({ placements: reedPlan(), colours: REED_GREENS, seed: WIND_SEED, tier, head: 'none' });
  scene.add(reeds.object);
  live.reeds = reeds; live.tris = reeds.stats.count * reeds.stats.trianglesEach;
  const all = leafPlan(), plan = lvl >= 1 ? all : all.filter((_, i) => i % 2 === 0);
  if (!plan.length) return;
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(leafGeometry(), mat, plan.length);
  mesh.name = 'clockbend-leaves'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
  mesh.userData.noMerge = true; mesh.userData.noCast = true; mesh.userData.noContactShadow = true;
  const c = new THREE.Color();
  plan.forEach((l, i) => { mesh.setColorAt(i, c.setHex(l.colour)); placeLeaf(mesh, l, i, 0, true); });
  scene.add(mesh);
  live.leaves = mesh; live.plan = plan; live.tris += plan.length * 4;
}

/** Removes what drawWind built (a redraw, a dispose). */
export function disposeWind(/** @type {THREE.Scene} */ scene) {
  if (live.reeds) { scene.remove(live.reeds.object); live.reeds.dispose(); }
  if (live.leaves) { scene.remove(live.leaves); live.leaves.geometry.dispose(); /** @type {THREE.Material} */ (live.leaves.material).dispose(); live.leaves.dispose(); }
  live.reeds = null; live.leaves = null; live.plan = []; live.tris = 0;
}

/** The walk's clock, once a frame (clockbendlife.js calls it). Under reduced motion the clock is frozen and the leaves lie where they land. */
export function tickWind(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, still = false) {
  live.reeds?.update(t, cat);
  const m = live.leaves;
  if (!m) return;
  for (let i = 0; i < live.plan.length; i++) placeLeaf(m, live.plan[i], i, t, still);
  m.instanceMatrix.needsUpdate = true;
}

/** Triangles the wind pass draws now (a test and the picture sheet read it). */
export const windTriangles = () => live.tris;
/** The live parts (a test reads them). */
export const windParts = () => ({ reeds: live.reeds, leaves: live.leaves });
