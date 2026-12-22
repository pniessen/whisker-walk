// THE GORGE, BEAUTY PASS: WIND AND MOTION. A breeze that runs down the canyon, never a storm. What already stands there leans in slow gusts that TRAVEL (a band of stronger air crosses the floor,
// so the plants do not all move at once): the pines (the seven on the floor and the stand on the west top), the reeds, flower stems, sage and fern fans of the meadow mesh, and the hanging ferns and vines
// on the walls. All of that is the vertex shader only: every vertex carries `aSway`, the metres it moves at full gust, 0 at the root and growing with its height above the ground it stands on, so a
// reed head moves with its stalk, a pine's boughs with its trunk, and a frond hangs from its crevice. No triangle and no draw is added for it, nothing solid or a place to stand moves (a vertex
// shifts a few decimetres at most; colliders and perches are untouched). Then ONE small extra mesh (one draw, 40 leaves of four triangles = 160 on HIGH): dry cottonwood leaves that the gust lifts
// off the sand, carries a few metres down the canyon, tumbling, and lets down flat on the floor to lie a while (12 to 15 cm long, unlit so they are never dark from below, started and landed only
// on bare floor, clear of every tor). LOW sways at half strength and keeps half the leaves; LITE (bare or rung 7+) none of it. Reduced motion: one fixed gentle lean, and no leaves are drawn
// (nothing hangs in the air). Seeded (hash01), no random number, no clock of its own (the life's `t`). Lazy: gorge.js wraps the life slot with addWind; nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ y: (x: number, z: number) => number }} GroundY */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const DRIFT_MESH = 'gorge:breeze';
export const STILL_T = 4, STILL_AMP = 0.5; // reduced motion: one fixed, pleasant lean
export const DIR = Object.freeze({ x: 0.9, z: 0.44 }); // the way the air goes: across the canyon, a little down it (a child walking either way sees it cross the view)
export const LEAF_TRIS = 4, LEAVES_HIGH = 80, TRI_CAP = 320;
export const LEAF_LEN = [0.12, 0.15]; // metres, tip to stalk
export const FLOOR_X = Object.freeze({ min: -16, max: -0.8 }), FLOOR_Z = Object.freeze({ min: -46, max: 46 }), STREAM_X = Object.freeze({ min: -10.4, max: -7.1 });

/** 'lite' (bare or rung 7+): none; 'low': half; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
export const windScale = (/** @type {'high' | 'low' | 'lite'} */ level) => (level === 'lite' ? 0 : level === 'low' ? 0.5 : 1);

/** The gust at walk second t, 0..1: a slow swell with a quicker flutter on it. Pure. (The shader adds the travelling band on top.) */
export function gustAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.73 + 1.1)); }

// ---- how far each part moves (metres at full gust), by mesh -------------------------------------------------------------------------------------------------------------------
/** The meadow mesh: grass blades, reeds, flower stems and heads, sage, ferns. Flat colour patches and talus (at the ground) and stones (under 7 cm) hardly move; a 1.2 m reed leans 0.3 m. Pure. */
export function meadowSway(/** @type {number} */ height) {
  const h = height - 0.03; // the patches ride 1 cm over the ground
  return h <= 0 ? 0 : 0.7 * clamp01(h / 1.1) ** 1.35;
}
/** A pine on the west top (world metres above the ground it stands on). Pure. */
export function standSway(/** @type {number} */ height) { return height <= 0 ? 0 : 0.95 * Math.min(1.3, height / 6) ** 1.7; }
/** A pine on the floor (the metres in its own frame, before the group's scale; 4.3 is the height of a pine at scale 1). Pure. */
export function nearSway(/** @type {number} */ localY) { return localY <= 0 ? 0 : 0.7 * Math.min(1.2, localY / 4.3) ** 1.7; }
/** A hanging fern or vine (metres below its crevice). The fronds nod; the thin strand swings further. Pure. */
export function hangSway(/** @type {number} */ below) { return below <= 0 ? 0 : 0.4 * Math.min(1, below / 1.0) ** 1.2; }

/** The shared shader patch. `aSway` is the metres moved at full gust. World-space phase, so one gust band crosses every mesh together. HANG: hung things swing out from the wall (+z local) and along it, never into it. */
const SWAY_GLSL = (/** @type {boolean} */ hang) => `#include <begin_vertex>
{
  vec4 wp4 = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  wp4 = instanceMatrix * wp4;
  #endif
  wp4 = modelMatrix * wp4;
  float fr = dot(wp4.xz, vec2(${DIR.x}, ${DIR.z}));
  float band = 0.5 + 0.5 * sin(fr * 0.1 - uWindT * 0.55);
  float ph = uWindT * 1.25 + fr * 0.33;
  float s = aSway * uWindAmp * (0.6 + 0.4 * band);
  float lean = s * (0.7 + 0.3 * sin(ph));
  float side = s * 0.2 * cos(ph * 0.8 + 1.3);
  ${hang
    ? `transformed.x += side * 1.6 + lean * 0.5;
  transformed.z += abs(lean) * 0.9;`
    : `transformed.x += lean * ${DIR.x} - side * ${DIR.z};
  transformed.z += lean * ${DIR.z} + side * ${DIR.x};`}
  transformed.y -= (lean * lean + side * side) * 0.5 + s * 0.04;
}`;

/** Gives `mesh` its `aSway` attribute (the metres it moves at full gust per vertex) and its own patched copy of the material. Once only. Returns the uniforms the life drives. */
export function addMeshSway(/** @type {THREE.Mesh} */ mesh, /** @type {Float32Array} */ weights, hang = false) {
  if (mesh.userData.wind) return mesh.userData.wind;
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(weights, 1));
  const uniforms = { uWindT: { value: STILL_T }, uWindAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWindT;\nuniform float uWindAmp;')
      .replace('#include <begin_vertex>', SWAY_GLSL(hang));
  };
  mat.customProgramCacheKey = () => (hang ? 'gorge-wind-hang' : 'gorge-wind');
  mat.needsUpdate = true;
  mesh.material = mat;
  mesh.userData.wind = uniforms;
  return uniforms;
}

/** Per-vertex weights of `geo` (positions in the mesh's frame) by `f(x, y, z)`. */
function weigh(/** @type {THREE.BufferGeometry} */ geo, /** @type {(x: number, y: number, z: number) => number} */ f) {
  const p = geo.attributes.position, w = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) w[i] = f(p.getX(i), p.getY(i), p.getZ(i));
  return w;
}

/** Every mesh of the Gorge that moves, with its weights: [mesh, weights, hang]. A mesh that is not there (a test's partial scene) is skipped. @param {THREE.Object3D} scene @param {GroundY} ground */
export function swayTargets(scene, ground) {
  const out = /** @type {[THREE.Mesh, Float32Array, boolean][]} */ ([]);
  const meadow = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('gorgeMeadow'));
  if (meadow) out.push([meadow, weigh(meadow.geometry, (x, y, z) => meadowSway(y - ground.y(x, z))), false]);
  const stand = scene.getObjectByName('pineStand');
  for (const name of ['standTrunks', 'standFoliage']) {
    const m = /** @type {THREE.Mesh | undefined} */ (stand?.getObjectByName(name));
    if (m) out.push([m, weigh(m.geometry, (x, y, z) => standSway(y - ground.y(x, z))), false]);
  }
  for (const c of scene.children) { // the floor's pines: a group of a trunk and a crown, set on the ground at its own foot
    if (c.userData?.mapCrown === undefined) continue;
    for (const m of c.children) if (/** @type {THREE.Mesh} */ (m).isMesh) out.push([/** @type {THREE.Mesh} */ (m), weigh(/** @type {THREE.Mesh} */ (m).geometry, (_x, y) => nearSway(y)), false]);
  }
  const hang = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('gorgeHang'));
  if (hang) out.push([hang, weigh(hang.geometry, (_x, y) => hangSway(-y)), true]);
  return out;
}

// ---- the extra mesh: the drifting leaves ---------------------------------------------------------------------------------------------------------------------------------------
const LEAF_COLOURS = [0xc9a243, 0xb08838, 0xd2b050, 0xa07a35, 0xbf9a48].map((h) => new THREE.Color(h).multiplyScalar(0.82)); // dry cottonwood, a little under the sand's own light (the floor is in shade)

/** The leaf placements, a pure function of the place: { x, z } where it lifts, { ex, ez } where it lands, { ph, sp, lift, len, col }. Both ends on bare floor (height 0, not the deck), the whole track clear of tors, and the end off the water. @param {number} count @param {GroundY} ground @param {readonly { x: number, z: number, r: number }[]} colliders */
export function leafPlan(count, ground, colliders) {
  const out = /** @type {{ x: number, z: number, ex: number, ez: number, ph: number, sp: number, lift: number, len: number, col: number, y: number, ey: number }[]} */ ([]);
  const bare = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(ground.y(x, z)) < 1e-6 && !colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.5);
  for (let i = 0; out.length < count && i < count * 40; i++) {
    const x = FLOOR_X.min + hash01(i, 1, 83) * (FLOOR_X.max - FLOOR_X.min), z = FLOOR_Z.min + hash01(i, 2, 83) * (FLOOR_Z.max - FLOOR_Z.min);
    const run = 4 + hash01(i, 3, 83) * 4.5, ex = x + DIR.x * run + (hash01(i, 4, 83) - 0.5) * 1.6, ez = z + DIR.z * run;
    if (ex < FLOOR_X.min || ex > FLOOR_X.max || ez > FLOOR_Z.max) continue;
    if ((x > STREAM_X.min && x < STREAM_X.max) || (ex > STREAM_X.min && ex < STREAM_X.max)) continue; // lift and land on the sand, not in the water
    let ok = true;
    for (let k = 0; k <= 8 && ok; k++) ok = bare(x + ((ex - x) * k) / 8, z + ((ez - z) * k) / 8) && bare(x + ((ex - x) * k) / 8 + 0.5, z + ((ez - z) * k) / 8);
    if (!ok) continue;
    out.push({ x, z, ex, ez, y: ground.y(x, z) + 0.03, ey: ground.y(ex, ez) + 0.03, ph: hash01(i, 5, 83), sp: 0.7 + hash01(i, 6, 83) * 0.6, lift: 0.5 + hash01(i, 7, 83) * 0.9, len: LEAF_LEN[0] + hash01(i, 8, 83) * (LEAF_LEN[1] - LEAF_LEN[0]), col: Math.floor(hash01(i, 9, 83) * LEAF_COLOURS.length) });
  }
  return out;
}

/** The extra geometry: per vertex position (the leaf's lift point), aLocal (the corner's offset in the leaf's own frame: x along, y up, z across), aInfo (phase, speed, lift, 0), aLand (where it lands x y z, the run's end) and colour. @param {'high' | 'low' | 'lite'} level @param {GroundY} ground @param {readonly { x: number, z: number, r: number }[]} colliders */
export function driftGeometry(level, ground, colliders) {
  const pos = /** @type {number[]} */ ([]), loc = /** @type {number[]} */ ([]), info = /** @type {number[]} */ ([]), land = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  if (level !== 'lite') {
    const plan = leafPlan(LEAVES_HIGH, ground, colliders);
    for (let i = 0; i < plan.length; i += level === 'low' ? 2 : 1) {
      const L = plan[i], c = LEAF_COLOURS[L.col], l = L.len;
      // a lens leaf of four triangles, a little bowed along its midrib, the stalk at -l/2: (along, up, across)
      const b = [-l / 2, 0, 0], l1 = [-l * 0.18, 0.006, -l * 0.27], r1 = [-l * 0.18, 0.006, l * 0.27], l2 = [l * 0.2, 0.004, -l * 0.2], r2 = [l * 0.2, 0.004, l * 0.2], tip = [l / 2, -0.004, 0];
      for (const tri of [[b, l1, r1], [l1, l2, r1], [r1, l2, r2], [l2, tip, r2]]) {
        for (const v of tri) { pos.push(L.x, L.y, L.z); loc.push(...v); info.push(L.ph, L.sp, L.lift, 0); land.push(L.ex, L.ey, L.ez, 0); col.push(c.r, c.g, c.b); }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 3));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute('aLand', new THREE.Float32BufferAttribute(land, 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

// A leaf's cycle (about 28 s): it lies at its start a moment, the gust lifts it and carries it over the sand tumbling (a third of the cycle), it lets down flat at its end and lies there; it grows
// from nothing at the start and shrinks to nothing at the end, so nothing pops. Flat (the leaf's own up is the world's up) on the ground at both ends.
const DRIFT_VERT = `#include <begin_vertex>
{
  float cyc = fract(uDriftT * 0.036 * aInfo.y + aInfo.x);
  float fly = clamp((cyc - 0.08) / 0.36, 0.0, 1.0);
  float e = fly * fly * (3.0 - 2.0 * fly);
  float seen = min(1.0, min(cyc * 14.0, (1.0 - cyc) * 14.0)) * uDriftOn;
  float arc = sin(3.14159 * fly);
  vec3 c = position + (vec3(aLand.x, aLand.y, aLand.z) - position) * vec3(e, e, e);
  c.y = mix(position.y, aLand.y, e) + arc * aInfo.z + arc * 0.07 * sin(fly * 21.0 + aInfo.x * 40.0);
  c.z += 0.45 * arc * sin(fly * 9.0 + aInfo.x * 30.0);
  float a = fly * (10.0 + aInfo.y * 6.0) + aInfo.x * 20.0;
  float b = arc * (0.9 * sin(fly * 13.0 + aInfo.x * 11.0) + 0.5);
  vec3 l = aLocal * seen;
  l = vec3(l.x, l.y * cos(b) - l.z * sin(b), l.y * sin(b) + l.z * cos(b));
  l = vec3(l.x * cos(a) - l.z * sin(a), l.y, l.x * sin(a) + l.z * cos(a));
  transformed = c + l;
}`;

/** The material: unlit (Basic) so a leaf is never dark from below, vertex colours, both faces, fog. */
function driftMaterial() {
  const uniforms = { uDriftT: { value: STILL_T }, uDriftOn: { value: 0 } };
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aLocal;\nattribute vec4 aInfo;\nattribute vec4 aLand;\nuniform float uDriftT;\nuniform float uDriftOn;')
      .replace('#include <begin_vertex>', DRIFT_VERT);
  };
  mat.customProgramCacheKey = () => 'gorge-breeze';
  return { mat, uniforms };
}

/** The life wrapped: the sway on the standing things and the drifting leaves, driven by the life's own clock. `scene` is the walk's; `extra.colliders` the Gorge's (the leaves keep off them). @template {{ update: Function, dispose: Function }} L @param {L} lifeIn @param {{ scene?: THREE.Object3D, ground?: unknown, tier?: Tier, reducedMotion?: boolean } | undefined} ctx @param {{ colliders?: readonly { x: number, z: number, r: number }[] }} [extra] @returns {L} */
export function addWind(lifeIn, ctx, extra = {}) {
  const life = /** @type {{ update: Function, dispose: Function, [k: string]: unknown }} */ (/** @type {unknown} */ (lifeIn));
  const level = windLevel(ctx?.tier);
  if (level === 'lite' || !ctx?.scene || !ctx.ground) return lifeIn;
  const still = !!ctx.reducedMotion, scale = windScale(level);
  const winds = /** @type {{ uWindT: { value: number }, uWindAmp: { value: number } }[]} */ ([]);
  for (const [m, w, hang] of swayTargets(ctx.scene, /** @type {GroundY} */ (ctx.ground))) { const u = addMeshSway(m, w, hang); u.uWindT.value = STILL_T; u.uWindAmp.value = STILL_AMP * scale; winds.push(u); }
  let mesh = /** @type {THREE.Mesh | null} */ (null), geo = /** @type {THREE.BufferGeometry | null} */ (null), mat = /** @type {THREE.Material | null} */ (null), uniforms = /** @type {{ uDriftT: { value: number }, uDriftOn: { value: number } } | null} */ (null);
  if (!still) { // reduced motion: no leaves at all (none would hang in the air)
    geo = driftGeometry(level, /** @type {GroundY} */ (ctx.ground), extra.colliders ?? []);
    const dm = driftMaterial(); mat = dm.mat; uniforms = dm.uniforms;
    mesh = new THREE.Mesh(geo, mat);
    mesh.name = DRIFT_MESH;
    mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
    Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
    ctx.scene.add(mesh);
  }
  let clock = 0, done = false;
  const drive = (/** @type {number} */ t) => {
    clock = t;
    const amp = (0.45 + 0.55 * gustAt(clock)) * scale;
    for (const w of winds) { w.uWindT.value = clock; w.uWindAmp.value = amp; }
    if (uniforms) { uniforms.uDriftT.value = clock; uniforms.uDriftOn.value = 1; }
  };
  const update = life.update, dispose = life.dispose;
  life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown[]} */ ...rest) => {
    update.call(life, dt, t, ...rest);
    if (still || done) return;
    drive(clock + Math.min(dt, 0.1));
  };
  life.dispose = () => {
    dispose.call(life);
    if (done) return;
    done = true;
    for (const w of winds) w.uWindAmp.value = 0;
    if (mesh) mesh.removeFromParent();
    geo?.dispose();
    mat?.dispose();
  };
  life.breeze = mesh;
  /** Sets the wind's own clock (a picture page and a test use it). */
  life.setClock = (/** @type {number} */ t) => { if (!still && !done) drive(t); };
  /** What the wind shows now (a test reads it). */
  life.sway = () => ({ t: winds[0]?.uWindT.value ?? 0, amp: winds[0]?.uWindAmp.value ?? 0, leaves: uniforms?.uDriftOn.value ?? 0 });
  return lifeIn;
}
