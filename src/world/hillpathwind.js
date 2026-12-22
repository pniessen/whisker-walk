// =============================================================================
// THE LONG HILL: WIND AND MOTION (beauty pass). A breeze, never a storm: gusts travel up the hill (about 4 m a second, from the south-west) and everything that stands there leans into them, each in its own time.
//   the bamboo grove (320 stalks, one instanced mesh) bends from its foot to its leafy top; the cedars' three crowns sway above their still trunks; both by a small vertex shift in the shader (each vertex carries `aSway`, 0 where it is fixed
//   and 1 at a free tip), so neither costs a triangle or a draw. No collider, perch, post or hint moves: only what is drawn.
//   clumps of tall silver-grass (Miscanthus sinensis, the susuki of Japanese hill verges and path edges: arching blades, straw-gold at the tip): 36 clumps along the whole climb, one instanced mesh, 432 triangles
//   a few bamboo and cedar leaves (12 to 15 cm, tan and olive) drifting past on the gusts along the slope: one small instanced mesh whose whole flight is the shader's, from the clock
// Why these: a hill of cedars, bamboo and a tea house is the setting of a Japanese hill village; silver-grass is the tall grass of such verges, and bamboo and cedar are the trees whose leaves fall there all year.
// Seeded placement only (hash01 of the place; no random draw), clear of the paths, colliders, groves and the spawn; no light, no collider. Clock-driven; reduced motion holds one pleasant, leaning frame and hides the leaves (they
// would hang in mid-air); LOW draws half of what it adds and sways at half strength; LITE draws and moves none of it. Part of the lazy stage (hillpathstageb.js wraps the life slot with addWind); nothing runs at start-up.
// =============================================================================
import * as THREE from 'three';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import { birdLevel, birdsOk } from './hillpathbirds.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, s: number, yaw: number, tone: number }} Tuft */
/** @typedef {{ x: number, z: number, yaw: number, period: number, colour: number }} Leaf */

export const STILL_T = 3; // reduced motion: the clock stays here, so the lean is one fixed, gentle one
const STILL_LEAN = 0.5; // ... at half the gust's reach
export const TUFTS = 36;
export const LEAVES = 12;
const WIND = Object.freeze({ x: 0.8, z: 0.6 }); // the way the breeze blows (toward the north-east, up the hill)
const AMP = Object.freeze({ bamboo: 0.5, cedar: 0.26, grass: 0.3 }); // metres a free tip reaches in a full gust
const SPAN = 16; // metres a leaf drifts from its start to where it fades
const LEAF = Object.freeze({ len: 0.15, half: 0.025 }); // 15 cm by 5 cm: a bamboo leaf

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The tier's level: the same rule as the birds ('lite' when bare or the game's rung 6 and over, 'low' half, else 'high'). */
export const windLevel = birdLevel;
/** How strongly things sway at a level: 1 full, 0.5 on LOW, 0 on LITE. */
export const swayScale = (/** @type {string} */ level) => (level === 'lite' ? 0 : level === 'low' ? 0.5 : 1);

/** The gust, 0..1, at the ground point (x, z) at second t: broad swells that travel along the breeze, with a quicker, smaller one on them. Pure; the shader draws the same. */
export function gustAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ t) {
  const s = x * WIND.x + z * WIND.z;
  return 0.5 + 0.5 * (0.6 * Math.sin(s * 0.11 - t * 0.45) + 0.4 * Math.sin(s * 0.23 - t * 0.8 + z * 0.05));
}

// ---- where things stand --------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The main path's legs as points: [x, z, dx, dz, length-so-far], and the total length. */
function pathRuns() {
  let total = 0;
  const runs = P.PATHS[0].segs.map(([ax, az, bx, bz]) => { const len = Math.hypot(bx - ax, bz - az); const r = { ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, from: total, len }; total += len; return r; });
  return { runs, total };
}
/** The point `u` metres along the climb with the side step `side` (metres to the left, negative to the right). */
function alongPath(/** @type {ReturnType<typeof pathRuns>} */ pr, /** @type {number} */ u, /** @type {number} */ side) {
  const r = pr.runs.find((q) => u <= q.from + q.len) ?? pr.runs[pr.runs.length - 1], d = Math.min(r.len, Math.max(0, u - r.from));
  return { x: r.ax + r.dx * d + r.dz * side, z: r.az + r.dz * d - r.dx * side };
}

/** The plan: where each clump and each leaf is. Pure data; the same every time. HIGH all, LOW every second one, LITE none. */
export function windPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, tufts: /** @type {Tuft[]} */ ([]), leaves: /** @type {Leaf[]} */ ([]) };
  const hard = P.hillPathColliders(), pr = pathRuns();
  /** @type {Tuft[]} */ const tufts = [];
  for (let i = 0; i < TUFTS; i++) {
    for (let k = 0; k < 8; k++) { // the stratified spot along the climb, nudged until it is clear
      const u = ((i + 0.5 + (hash01(i, k, 71) - 0.5) * 0.7) / TUFTS) * pr.total;
      const side = (hash01(i, 5 + (k >> 1), 72) < 0.5 ? -1 : 1) * (P.PATHS[0].w / 2 + 1.1 + hash01(i, k, 73) * 2.2);
      const { x, z } = alongPath(pr, u, side);
      if (!birdsOk(x, z, hard) || P.pathGap(x, z) < 1.1) continue;
      tufts.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, s: 1.55 + hash01(i, k, 74) * 0.6, yaw: hash01(i, k, 75) * Math.PI * 2, tone: 0.9 + hash01(i, k, 76) * 0.2 });
      break;
    }
  }
  /** @type {Leaf[]} */ const leaves = [];
  const COLOURS = [0xc9a24a, 0xa8742f, 0x9aa04a, 0xd8b86a];
  for (let i = 0; i < LEAVES; i++) {
    for (let k = 0; k < 10; k++) {
      const u = ((i + 0.5 + (hash01(i, k, 81) - 0.5) * 0.6) / LEAVES) * pr.total;
      const side = (hash01(i, k + 6, 82) - 0.5) * 12;
      const { x, z } = alongPath(pr, u, side);
      if (!birdsOk(x, z, hard)) continue;
      leaves.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw: contourYaw(x, z), period: 16 + hash01(i, k, 83) * 8, colour: COLOURS[i % COLOURS.length] });
      break;
    }
  }
  if (level === 'low') return { level, tufts: tufts.filter((_, i) => i % 2 === 0), leaves: leaves.filter((_, i) => i % 2 === 0) };
  return { level, tufts, leaves };
}

/** The yaw of a leaf's flight: along the slope's contour (so it keeps its height over the ground), the way that goes with the breeze. */
function contourYaw(/** @type {number} */ x, /** @type {number} */ z) {
  const gx = terrainY(x + 0.5, z) - terrainY(x - 0.5, z), gz = terrainY(x, z + 0.5) - terrainY(x, z - 0.5);
  let cx = -gz, cz = gx;
  if (Math.hypot(cx, cz) < 1e-3) { cx = WIND.x; cz = WIND.z; }
  if (cx * WIND.x + cz * WIND.z < 0) { cx = -cx; cz = -cz; }
  return Math.atan2(-cz, cx); // a turn about +y takes +x to (cos, 0, -sin)
}

// ---- the shapes --------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** One clump of silver-grass: four arching blades (three triangles each: a base, a bend, a tip), dark green at the foot, straw at the tip. Unit scale about 0.9 m tall. `aSway` is 0 at the root, 1 at the top. */
export function tuftGeometry() {
  const H = [0.95, 0.74, 0.86, 0.66], OUT = [0.3, 0.5, 0.22, 0.44];
  const foot = new THREE.Color(0x4a6a34), mid = new THREE.Color(0x86a04c), tip = new THREE.Color(0xcdbf7c);
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const sway = [];
  const push = (/** @type {number[]} */ p, /** @type {THREE.Color} */ c) => { pos.push(...p); col.push(c.r, c.g, c.b); sway.push(clamp01(p[1] / 0.9) ** 1.4); };
  for (let i = 0; i < H.length; i++) {
    const a = i * 2.4 + 0.3, ux = Math.cos(a), uz = Math.sin(a), tx = -uz, tz = ux, r0 = 0.06, w0 = 0.18, w1 = 0.13;
    const at = (/** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ w) => [ux * r + tx * w, y, uz * r + tz * w];
    const bL = at(r0, 0, -w0 / 2), bR = at(r0, 0, w0 / 2), mL = at(r0 + OUT[i] * 0.3, H[i] * 0.62, -w1 / 2), mR = at(r0 + OUT[i] * 0.3, H[i] * 0.62, w1 / 2), tp = at(r0 + OUT[i], H[i] * 0.92, 0);
    for (const [p, c] of /** @type {[number[], THREE.Color][]} */ ([[bL, foot], [bR, foot], [mR, mid], [bL, foot], [mR, mid], [mL, mid], [mL, mid], [mR, mid], [tp, tip]])) push(p, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.Float32BufferAttribute(sway, 1));
  g.computeVertexNormals();
  return g;
}
/** One drifting leaf: a flat kite 15 cm long and 5 cm wide (two triangles), darker toward its stalk. */
export function leafGeometry() {
  const { len, half } = LEAF, d = new THREE.Color(0xb0a070), l = new THREE.Color(0xffffff);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-len / 2, 0, 0, 0, 0, half, len / 2, 0, 0, -len / 2, 0, 0, len / 2, 0, 0, 0, 0, -half], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([d.r, d.g, d.b, l.r, l.g, l.b, l.r, l.g, l.b, d.r, d.g, d.b, l.r, l.g, l.b, l.r, l.g, l.b], 3));
  g.computeVertexNormals();
  return g;
}

// ---- the sway: how freely each point of what already stands moves ----------------------------------------------------------------------------------------------------------------
/** Gives the bamboo stalk's vertices (local, 0..1 up the stalk, the leaves on top) their `aSway`: the stalk bends from its foot, the leafy top most. */
export function bambooWeights(/** @type {THREE.BufferGeometry} */ geo) {
  const p = geo.attributes.position, w = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) w[i] = clamp01(p.getY(i)) ** 1.7;
  geo.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
}
/** Gives the cedars' merged mesh its `aSway`: 0 on every trunk and on a crown's lowest rim, rising to 1 at the top of its tree. */
export function cedarWeights(/** @type {THREE.BufferGeometry} */ geo) {
  const p = geo.attributes.position, w = new Float32Array(p.count), trees = P.hillTrees();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let best = /** @type {{ x: number, z: number, s: number } | null} */ (null), bd = Infinity;
    for (const t of trees) { const d = Math.hypot(x - t.x, z - t.z); if (d < bd) { bd = d; best = t; } }
    if (!best || bd > 2.6 * best.s) continue;
    w[i] = clamp01((y - terrainY(best.x, best.z) - 1.9 * best.s) / (4.2 * best.s)) ** 1.3;
  }
  geo.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
}

const COMMON = `
uniform float uWT;
uniform float uWA;
float windGust(vec2 p) {
  float s = dot(p, vec2(${WIND.x.toFixed(2)}, ${WIND.z.toFixed(2)}));
  return 0.5 + 0.5 * (0.6 * sin(s * 0.11 - uWT * 0.45) + 0.4 * sin(s * 0.23 - uWT * 0.8 + p.y * 0.05));
}`;

/** The wind clock and the strength each material reads; the life moves them. */
function makeClock() { return { t: { value: STILL_T }, amp: { value: 0 } }; }

/** Patches a lit material so its vertices lean with the gusts by `aSway` (a free tip moves `amp` metres in a full gust). Works on instanced and plain meshes; the shift is in the world, so every stalk leans the same way. */
function takeWind(/** @type {THREE.Material} */ mat, /** @type {{ t: { value: number } }} */ clock, /** @type {{ value: number }} */ amp) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = clock.t;
    sh.uniforms.uWA = amp;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float aSway;${COMMON}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{
  vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  wp = instanceMatrix * wp;
  #endif
  wp = modelMatrix * wp;
  float lean = 0.3 + 0.7 * windGust(wp.xz);
  float flut = sin(uWT * 1.7 + wp.x * 0.9 + wp.z * 0.7 + aSway * 3.0);
  float side = 0.35 * sin(uWT * 0.9 + dot(wp.xz, vec2(0.2, 0.15))) * lean + 0.12 * flut;
  vec3 d = vec3(${WIND.x.toFixed(2)} * lean - ${WIND.z.toFixed(2)} * side, -0.12 * aSway * lean, ${WIND.z.toFixed(2)} * lean + ${WIND.x.toFixed(2)} * side) * (aSway * uWA);
  mvPosition.xyz += (viewMatrix * vec4(d, 0.0)).xyz;
  gl_Position = projectionMatrix * mvPosition;
}`);
  };
  mat.customProgramCacheKey = () => 'hillpath-wind';
  mat.needsUpdate = true;
}

/** Patches the leaf material: each leaf's whole flight (along its contour, a fall with a bob, a tumble, a fade at both ends) is a function of the clock and its own place. */
function takeLeafFlight(/** @type {THREE.Material} */ mat, /** @type {{ t: { value: number } }} */ clock) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = clock.t;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 ip = vec3(0.0);
  #ifdef USE_INSTANCING
  ip = instanceMatrix[3].xyz;
  #endif
  float ph = fract(sin(dot(ip.xz, vec2(12.9898, 78.233))) * 43758.5453);
  float period = 16.0 + 8.0 * fract(ph * 7.31);
  float life = fract(uWT / period + ph);
  float vis = smoothstep(0.0, 0.08, life) * (1.0 - smoothstep(0.9, 1.0, life));
  vec3 p = transformed * vis;
  float a = uWT * 1.9 + ph * 6.28;
  p = vec3(p.x, p.y * cos(a) - p.z * sin(a), p.y * sin(a) + p.z * cos(a));
  float b = 0.6 * sin(uWT * 0.9 + ph * 9.0);
  p = vec3(p.x * cos(b) + p.z * sin(b), p.y, -p.x * sin(b) + p.z * cos(b));
  p += vec3((life - 0.5) * ${SPAN.toFixed(1)}, mix(1.8, 0.55, life) + 0.3 * sin(life * 18.85 + ph * 6.28), 0.9 * sin(life * 9.0 + ph * 6.0));
  transformed = p;
}`);
  };
  mat.customProgramCacheKey = () => 'hillpath-leaf-flight';
  mat.needsUpdate = true;
}

// ---- the life slot -----------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the wind to the hill's life: the bamboo and the cedars sway, silver-grass clumps and drifting leaves are added. Returns the same life, grown (`life.wind`). */
export function addWind(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = windLevel(ctx?.tier), still = !!ctx?.reducedMotion, scale = swayScale(level);
  const clock = makeClock();
  const amps = { bamboo: { value: 0 }, cedar: { value: 0 }, grass: { value: 0 } };
  const state = { level, tufts: 0, leaves: 0, triangles: 0, drawCalls: 0, t: STILL_T, swaying: /** @type {string[]} */ ([]) };
  const made = /** @type {THREE.InstancedMesh[]} */ ([]);
  /** @type {{ mesh: THREE.Mesh, orig: THREE.Material }[]} */ const swapped = [];
  const tick = still ? 0 : 1;
  const setAmps = () => { for (const k of /** @type {const} */ (['bamboo', 'cedar', 'grass'])) amps[k].value = AMP[k] * scale * (still ? STILL_LEAN : 1); };

  if (scene && scale > 0) {
    // what already stands: the bamboo (its own material, patched) and the cedars (a patched copy of the shared paint material, its mesh's own)
    const bamboo = /** @type {THREE.InstancedMesh | undefined} */ (scene.getObjectByName('hillpath:bamboo'));
    if (bamboo && !bamboo.geometry.attributes.aSway) {
      bambooWeights(bamboo.geometry);
      takeWind(/** @type {THREE.Material} */ (bamboo.material), clock, amps.bamboo);
      state.swaying.push('bamboo');
    }
    const cedar = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('hillpathb:cedar'));
    if (cedar && !cedar.geometry.attributes.aSway) {
      cedarWeights(cedar.geometry);
      const orig = /** @type {THREE.Material} */ (cedar.material), mine = orig.clone();
      takeWind(mine, clock, amps.cedar);
      cedar.material = mine;
      swapped.push({ mesh: cedar, orig });
      state.swaying.push('cedar');
    }
    // what is added: the grass and the leaves
    const plan = windPlan(level), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
    const mk = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ mat, /** @type {number} */ n) => {
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
      mesh.name = name;
      mesh.count = n;
      mesh.castShadow = false; mesh.receiveShadow = true;
      Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
      scene.add(mesh);
      made.push(mesh);
      state.triangles += (geo.attributes.position.count / 3) * n;
      state.drawCalls++;
      return mesh;
    };
    if (plan.tufts.length) {
      const grassMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
      takeWind(grassMat, clock, amps.grass);
      const mesh = mk('hillpath:windgrass', tuftGeometry(), grassMat, plan.tufts.length);
      plan.tufts.forEach((t, i) => {
        q.setFromAxisAngle(Y, t.yaw);
        m.compose(v.set(t.x, terrainY(t.x, t.z) - 0.03, t.z), q, sc.set(t.s, t.s * (0.9 + 0.2 * hash01(t.x, t.z, 9)), t.s));
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, col.setRGB(t.tone, t.tone, t.tone * 0.96));
      });
      state.tufts = plan.tufts.length;
    }
    if (plan.leaves.length) {
      const leafMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
      takeLeafFlight(leafMat, clock);
      const mesh = mk('hillpath:windleaves', leafGeometry(), leafMat, plan.leaves.length);
      mesh.frustumCulled = false; // each leaf drifts up to 8 m from its anchor
      plan.leaves.forEach((l, i) => {
        q.setFromAxisAngle(Y, l.yaw);
        m.compose(v.set(l.x, terrainY(l.x, l.z), l.z), q, sc.set(1, 1, 1));
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, col.setHex(l.colour));
      });
      state.leaves = plan.leaves.length;
      mesh.visible = !still; // a leaf would hang in mid-air in a still frame
    }
  }
  setAmps();

  const base = life.update;
  /** Moves the wind's clock; the shader does the rest. Held still under reduced motion. */
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    base(dt, t, cat);
    if (tick) clock.t.value += Math.min(dt, 0.1);
    state.t = clock.t.value;
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    update,
    wind: state,
    dispose() {
      for (const mesh of made) { scene?.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh.dispose(); }
      made.length = 0;
      for (const s of swapped) { if (s.mesh.material !== s.orig) { /** @type {THREE.Material} */ (s.mesh.material).dispose(); s.mesh.material = s.orig; } }
      swapped.length = 0;
      for (const k of /** @type {const} */ (['bamboo', 'cedar', 'grass'])) amps[k].value = 0;
      dispose();
    },
  });
}
