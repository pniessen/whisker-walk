// THE PARK, BEAUTY PASS: WIND AND MOTION. A breeze, never a storm. What already stands in the park moves, in slow gusts that TRAVEL across the lawns (a band of stronger air crosses the park, so the
// trees do not all move together): the crowns of the big trees (the lawn ring, the corner trees and the oak with the golden mouse's limb), the reed clumps and the cattails on the pond's bank, and the
// flowers of the fountain's beds and the north meadow. All of it is the vertex shader only (each vertex carries `aSway`, the metres it may move at the peak of a gust: 0 at a trunk or a root, most at a crown's
// top or a reed's head): no new triangle, no new draw, no collider, perch or job place moves (a crown shifts a few decimetres; the trunk, the limb and the 2.1 m branch stay). A reed head moves with its stalk
// and a flower with its stem because both are moved by the same function of height. Then ONE small extra mesh (one draw, 4 triangles a leaf): a few leaves that come off the crowns near the walk, tumble down-wind
// and settle on the lawn (leaf-shaped, 12 to 15 cm, drawn unlit so they are never black from below, landing clear of every trunk, wall, bench, lamp, the fountain and the pond). LOW sways at half strength with
// half the leaves; LITE (bare or rung 7+) none of it. Reduced motion: one fixed gentle lean, no leaves drawn (nothing in mid-air). Seeded (hash01), no random number, no clock of its own (the life's `dt`).
// Called from park.js's life slot (the walk's ctx carries the scene, the tier and reducedMotion), so nothing here runs at build time or in a bare test build.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { PARK_BENCHES, PARK_LAMPS, nearHoliday } from './parkbeauty.js';
import { TREE_LIGHTS } from './holidayspots.js';
import { DAPPLE_KEEP } from './parkdapple.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, r: number }} Disc */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const BEAUTY_MESH = 'parkBeauty';
export const DRIFT_MESH = 'parkBreeze';
export const STILL_T = 4, STILL_AMP = 0.6; // reduced motion: one fixed, pleasant lean
export const DIR = Object.freeze({ x: 0.83, z: 0.55 }); // the way the air goes
export const CROWN_REACH = 0.8; // metres a crown's top moves down-wind at the peak of a gust (the weight is 1 at the top, 0.3 at the crown's underside)
export const REED_REACH = 0.3, FLOWER_REACH = 0.09, BUSH_REACH = 0.12; // a bush's top moves 12 cm at the peak of a gust
const BUSHES = [[-10, 26], [10, 18], [-20, -6], [4, -24], [-35, -20], [35, 20], [-35, 35], [35, -30]]; // the park's eight bushes (park.js)
export const LEAF_TRIS = 4, LEAVES_HIGH = 44, TRI_CAP = 500;
const POND = Object.freeze({ x: -14, z: 2, r: 7 });
const FOUNTAIN = Object.freeze({ x: 0, z: 20 });
const MEADOW = Object.freeze({ x: 12, z: -30 });

/** 'lite' (bare or rung 7+): none; 'low': half; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
export const windScale = (/** @type {'high' | 'low' | 'lite'} */ level) => (level === 'lite' ? 0 : level === 'low' ? 0.5 : 1);

/** The gust at walk second t, 0..1: a slow swell with a quicker flutter on it. Pure. (The shader adds the travelling band on top.) */
export function gustAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.73 + 1.1)); }

/** How far (metres at the peak) the point (x, y, z) of the beauty mesh may move: the pond's reeds and cattails, the fountain beds' flowers, the north meadow's flowers; 0 for all else (benches, lamps, stones, pads, mulch, the picnic). Pure. */
export function beautyReach(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (PARK_LAMPS.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 0.8) || PARK_BENCHES.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 1.6)) return 0;
  const dp = Math.hypot(x - POND.x, z - POND.z);
  if (dp > POND.r - 0.4 && dp < POND.r + 0.95 && y > 0.2) return REED_REACH * clamp01((y - 0.15) / 1.3) ** 1.2; // a reed bends from the foot; the cattail head sits at the same height as its stalk
  const df = Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z);
  if (df > 3.7 && df < 5.3 && y > 0.1 && y < 0.6) return FLOWER_REACH * clamp01((y - 0.1) / 0.3) ** 1.3;
  if (Math.hypot(x - MEADOW.x, z - MEADOW.z) < 9.6 && y > 0.04 && y < 0.6) return FLOWER_REACH * clamp01((y - 0.04) / 0.4);
  return 0;
}

/** The sway weight (0..1) of a crown vertex at height y between the crown's underside and its top. Pure. */
export const crownWeight = (/** @type {number} */ y, /** @type {number} */ lo, /** @type {number} */ hi) => 0.3 + 0.7 * clamp01((y - lo) / Math.max(hi - lo, 1e-3));

/** Gives `mesh` an `aSway` attribute (metres at the peak) from `reach(x, y, z, mesh)`, and its own patched copy of the material; returns the uniforms the life drives. Once only. */
function addSway(/** @type {THREE.Mesh} */ mesh, /** @type {(x: number, y: number, z: number) => number} */ reach, /** @type {number} */ quick, /** @type {number} */ flutter) {
  const pos = mesh.geometry.attributes.position, w = new Float32Array(pos.count);
  let any = false;
  for (let i = 0; i < pos.count; i++) { w[i] = reach(pos.getX(i), pos.getY(i), pos.getZ(i)); if (w[i] > 0) any = true; }
  if (!any) return null;
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const uniforms = { uWindT: { value: STILL_T }, uWindAmp: { value: 0 }, uQuick: { value: quick }, uFlutter: { value: flutter } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uQuick;\nuniform float uFlutter;')
      .replace('#include <begin_vertex>', SWAY_GLSL);
  };
  mat.customProgramCacheKey = () => `park-wind-${quick}`;
  mat.needsUpdate = true;
  mesh.material = mat;
  return uniforms;
}

/** The shared shader patch: move along the wind in a travelling gust, a little across it, a dip as it bends; a quick small shimmer on top (the leaves of a crown, the blades of a reed). aSway is in metres of the world. */
const SWAY_GLSL = `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz;
  float fr = dot(wp.xz, vec2(0.83, 0.55));
  float band = 0.5 + 0.5 * sin(fr * 0.14 - uWindT * 0.6);
  float ph = uWindT * 1.15 * uQuick + fr * 0.3;
  float s = aSway * uWindAmp * (0.35 + 0.65 * band);
  float lean = s * (0.6 + 0.4 * sin(ph));
  float side = s * 0.2 * sin(ph * 0.8 + 1.3);
  float fl = aSway * uWindAmp * uFlutter * sin(uWindT * 3.1 * uQuick + dot(transformed, vec3(9.1, 5.3, 7.7)));
  vec3 d = vec3(lean * 0.83 - side * 0.55 + fl, -s * 0.07 + fl * 0.5, lean * 0.55 + side * 0.83 + fl);
  transformed += inverse(mat3(modelMatrix)) * d;
}`;

/** Whether a tree at (x, z) is one of the five crowns the Winter Lights, the Blackbirds' nest and the perches hang on (TREE_LIGHTS.park): those stay still. Pure. */
export const isLitCrown = (/** @type {number} */ x, /** @type {number} */ z) => TREE_LIGHTS.park.some((t) => Math.hypot(x - t.x, z - t.z) < 0.6);

/** The crown mesh of a tree Group: of its mesh children, the one whose middle is highest. (After the props merge a tree is its trunk and its crown, two meshes.) */
function crownOf(/** @type {THREE.Object3D} */ tree) {
  /** @type {THREE.Mesh | null} */ let best = null;
  let top = -Infinity;
  for (const c of tree.children) {
    const m = /** @type {THREE.Mesh} */ (c);
    if (!m.isMesh || !m.geometry?.attributes?.position) continue;
    m.geometry.computeBoundingBox();
    const bb = /** @type {THREE.Box3} */ (m.geometry.boundingBox), mid = m.position.y + (bb.min.y + bb.max.y) / 2;
    if (mid > top) { top = mid; best = m; }
  }
  return best;
}

// ---- the extra mesh: the drifting leaves -------------------------------------------------------------------------------------------------------------------------------------------
const LEAF_COLOURS = [0x9fb24a, 0xc2b24a, 0x7fa041, 0xd39a3c, 0xb0a848].map((h) => new THREE.Color(h));

/** @typedef {{ x: number, z: number, y: number, r: number, s: number }} Crown */
/** The trees leaves come off: the crowns nearest the walk (the south gate to the fountain), nearest first. Their crown is the group's `canopy` record. */
export function leafCrowns(/** @type {THREE.Object3D[]} */ children) {
  return children
    .filter((o) => o.userData?.canopy && !nearHoliday(o.position.x, o.position.z))
    .map((o) => ({ x: o.position.x, z: o.position.z, y: o.userData.canopy.y * o.scale.x, r: o.userData.canopy.r * o.scale.x, s: o.scale.x }))
    .sort((a, b) => Math.hypot(a.x, a.z - 34) - Math.hypot(b.x, b.z - 34) || a.x - b.x || a.z - b.z)
    .slice(0, 9);
}

const KEEP = [[POND.x, POND.z, POND.r + 0.8], [FOUNTAIN.x, FOUNTAIN.z, 3.3], ...DAPPLE_KEEP.map(([x, z, r]) => [x, z, r + 0.4])]; // the pond, the fountain, and the ground the dapples keep clear of (the seat wall and the drey, the sign, the boxes, the puddles, the job spots)
/** Whether a leaf may lie at (x, z): not on the water or the fountain, not within a collider, a bench or a lamp. Pure. */
export function landingOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {Disc[]} */ colliders) {
  return !(KEEP.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr) || colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5)
    || PARK_BENCHES.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 1.4) || PARK_LAMPS.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 0.6) || nearHoliday(x, z));
}

/** The leaf placements, a pure function of the crowns and the colliders: the point on the crown it leaves from (cx, cy, cz), the ground it lands over (lx, lz), phase, speed, run, size, colour. Every leaf lands clear (a leaf whose landing is blocked turns to another side of its crown). */
export function leafPlan(/** @type {Crown[]} */ crowns, /** @type {Disc[]} */ colliders, /** @type {number} */ count) {
  /** @type {{ cx: number, cy: number, cz: number, lx: number, lz: number, ph: number, sp: number, run: number, size: number, col: number }[]} */ const out = [];
  if (!crowns.length) return out;
  for (let i = 0; i < count; i++) {
    const t = crowns[i % crowns.length];
    const run = 5 + hash01(i, 6, 71) * 4;
    let a = hash01(i, 1, 71) * Math.PI * 2, ok = false, cx = 0, cz = 0, lx = 0, lz = 0;
    for (let k = 0; k < 12 && !ok; k++, a += 0.9) {
      const r = (0.5 + hash01(i, 2 + k, 71) * 0.4) * t.r; // inside the crown's edge, clear of the trunk
      cx = t.x + Math.cos(a) * r; cz = t.z + Math.sin(a) * r;
      lx = cx + DIR.x * run; lz = cz + DIR.z * run;
      ok = landingOk(lx, lz, colliders);
    }
    if (!ok) continue;
    out.push({ cx, cy: t.y + (0.2 + hash01(i, 3, 71) * 0.5) * t.r, cz, lx, lz, ph: hash01(i, 4, 71), sp: 0.55 + hash01(i, 5, 71) * 0.45, run, size: 0.6 + hash01(i, 7, 71) * 0.15, col: Math.floor(hash01(i, 8, 71) * LEAF_COLOURS.length) });
  }
  return out;
}

/** The leaf geometry: a folded leaf of four triangles per plan entry (0.2 x 0.12 m at size 1, so 12 to 15 cm long at the sizes above). Attributes: position (the point it leaves from), aLocal (the corner's offset), aInfo (phase, speed, run), aLand (where it lands, x y z) and colour. */
export function driftGeometry(/** @type {ReturnType<typeof leafPlan>} */ plan) {
  const pos = /** @type {number[]} */ ([]), loc = /** @type {number[]} */ ([]), info = /** @type {number[]} */ ([]), land = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const tip = [0.1, 0, 0], base = [-0.1, 0, 0], l = [0, 0.012, -0.06], r = [0, 0.012, 0.06], mid = [0, -0.012, 0];
  for (const L of plan) {
    const c = LEAF_COLOURS[L.col];
    for (const tri of [[tip, l, mid], [mid, l, base], [tip, mid, r], [mid, base, r]]) {
      for (const v of tri) { pos.push(L.cx, L.cy, L.cz); loc.push(...v.map((e) => e * L.size)); info.push(L.ph, L.sp, L.run); land.push(L.lx, 0.05, L.lz); col.push(c.r, c.g, c.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 3));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 3));
  g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const DRIFT_VERT = `#include <begin_vertex>
{
  // a leaf falls along its own path, tumbling, lies on the lawn a moment and is gone (size 0) at both ends of it
  float tt = fract(uDriftT * aInfo.y * 0.085 + aInfo.x);
  float fall = clamp(tt / 0.8, 0.0, 1.0);
  float seen = clamp(tt * 8.0, 0.0, 1.0) * clamp((1.0 - tt) * 12.0, 0.0, 1.0) * uDriftOn;
  float fallH = max(position.y - aLand.y, 0.0);
  vec3 c = position + vec3(0.83, 0.0, 0.55) * aInfo.z * fall;
  c.y = aLand.y + fallH * (1.0 - fall * fall * (3.0 - 2.0 * fall)) + 0.2 * sin(fall * 18.0 + aInfo.x * 40.0) * (1.0 - fall);
  c.xz += vec2(-0.55, 0.83) * 0.8 * sin(fall * 9.0 + aInfo.x * 30.0) * (1.0 - fall);
  float air = 1.0 - smoothstep(0.7, 0.8, tt);
  float a = fall * (9.0 + aInfo.y * 6.0) + aInfo.x * 20.0, b = (fall * 5.0 + aInfo.x * 7.0) * air;
  vec3 lf = aLocal * seen;
  lf = vec3(lf.x * cos(a) - lf.z * sin(a), lf.y, lf.x * sin(a) + lf.z * cos(a));
  lf = vec3(lf.x, lf.y * cos(b) - lf.z * sin(b), lf.y * sin(b) + lf.z * cos(b));
  transformed = c + lf;
}`;

/** The material: unlit (vertex colours only, so no leaf is ever black from below), both faces, fog; its vertex shader moves the leaves. */
function driftMaterial() {
  const uniforms = { uDriftT: { value: STILL_T }, uDriftOn: { value: 0 } };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLocal;\nattribute vec3 aInfo;\nattribute vec3 aLand;\nuniform float uDriftT;\nuniform float uDriftOn;')
      .replace('#include <begin_vertex>', DRIFT_VERT);
  };
  mat.customProgramCacheKey = () => 'park-breeze';
  return { mat, uniforms };
}

/** The life wrapped: the sway on the standing things and the drifting leaves, driven by the life's own clock. The walk's ctx carries the scene, the tier and reducedMotion; `colliders` is the park's own circle list. @param {{ update: (dt: number, t: number, cat?: unknown) => void, dispose: () => void } & Record<string, unknown>} life @param {Record<string, unknown> | undefined} walk @param {Disc[]} colliders */
export function addParkWind(life, walk, colliders) {
  const ctx = /** @type {{ scene?: THREE.Scene, tier?: Tier, reducedMotion?: boolean }} */ (walk ?? {});
  const level = windLevel(ctx.tier);
  if (level === 'lite' || !ctx.scene) return life;
  const scene = ctx.scene, still = !!ctx.reducedMotion, scale = windScale(level);
  const winds = /** @type {{ uWindT: { value: number }, uWindAmp: { value: number } }[]} */ ([]);
  const add = (/** @type {THREE.Mesh | null} */ m, /** @type {(x: number, y: number, z: number) => number} */ reach, /** @type {number} */ quick, /** @type {number} */ flutter) => {
    const u = m && addSway(m, reach, quick, flutter);
    if (u) { u.uWindT.value = STILL_T; u.uWindAmp.value = STILL_AMP * scale; winds.push(u); }
  };
  for (const tree of scene.children) {
    if (!tree.userData?.canopy || isLitCrown(tree.position.x, tree.position.z)) continue; // the five lit crowns stand still
    const crown = crownOf(tree);
    if (!crown) continue;
    const bb = /** @type {THREE.Box3} */ (crown.geometry.boundingBox);
    add(crown, (_x, y) => CROWN_REACH * crownWeight(y, bb.min.y, bb.max.y), 1, 0.1);
  }
  for (const [bx, bz] of BUSHES) { // the eight bushes lean and shimmer too (a bare mesh, or the pivot group's mesh once the walk's wind registry has it)
    const o = scene.children.find((c) => Math.abs(c.position.x - bx) < 1e-6 && Math.abs(c.position.z - bz) < 1e-6 && !c.userData?.canopy);
    const m = /** @type {THREE.Mesh | undefined} */ (o && (/** @type {THREE.Mesh} */ (o).isMesh ? o : o.children.find((k) => /** @type {THREE.Mesh} */ (k).isMesh)));
    if (!m?.geometry?.attributes?.position) continue;
    m.geometry.computeBoundingBox();
    const bb = /** @type {THREE.Box3} */ (m.geometry.boundingBox);
    add(m, (_x, y) => BUSH_REACH * crownWeight(y, bb.min.y, bb.max.y), 1.3, 0.1);
  }
  add(/** @type {THREE.Mesh | null} */ (scene.getObjectByName(BEAUTY_MESH) ?? null), beautyReach, 1.6, 0.12);
  const plan = still ? [] : leafPlan(leafCrowns(scene.children), colliders, level === 'low' ? LEAVES_HIGH / 2 : LEAVES_HIGH);
  const geo = driftGeometry(plan), { mat, uniforms } = driftMaterial();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = DRIFT_MESH;
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false; // the leaves range over the whole lawn from points far apart
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true, dayOnly: true });
  mesh.visible = plan.length > 0;
  scene.add(mesh);
  let clock = 0, done = false;
  const update = life.update;
  return {
    ...life,
    breeze: mesh,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat) {
      update(dt, t, cat);
      if (still || done) return;
      clock += Math.min(dt, 0.1);
      const amp = (0.45 + 0.75 * gustAt(clock)) * scale;
      for (const w of winds) { w.uWindT.value = clock; w.uWindAmp.value = amp; }
      uniforms.uDriftT.value = clock; uniforms.uDriftOn.value = 1;
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const w of winds) w.uWindAmp.value = 0;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
    /** Takes the pass's wind out again (the pictures' "before"): nothing leans, no leaf is drawn. */
    windStop() { done = true; for (const w of winds) w.uWindAmp.value = 0; mesh.visible = false; },
    /** What the wind shows now (a test reads it). */
    sway: () => ({ t: winds[0]?.uWindT.value ?? 0, amp: winds[0]?.uWindAmp.value ?? 0, leaves: uniforms.uDriftOn.value, leafCount: plan.length, meshes: winds.length }),
  };
}
