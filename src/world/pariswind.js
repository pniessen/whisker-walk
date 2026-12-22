// THE ZINC QUAYS: WIND AND MOTION (a beauty pass). The place stood perfectly still but for its trees. Here the breeze reaches what hangs and what lies loose, each in its own way and time:
//  - the carousel's rim carries a valance of sixteen pink and cream pennants, and the cafe's awning a pleated valance (front and the two flanks) hung from a thin iron rail between its posts: cloth that leans
//    and flutters in the same slow gusts that travel across the place (the shader's small vertex sway; the anchored edge never moves);
//  - thirty-six plane leaves, 14 cm across, five-lobed, green turning to ochre, let go from the ten crowns the cat passes closest, drift down along the wind turning over, and lie a while where they
//    land before the next one lets go (a falling leaf and a leaf on the stones are the same leaf, so a still frame under reduced motion is the leaves lying where they fell, never one hung in the air);
//  - the moored barge, redrawn as its own mesh (it was merged into the kit's static pieces), rocks a degree or so on the river and bobs a hand's breadth, slowly.
// The leaves and the cloth are ONE merged, non-casting mesh with one lit material and one small shader patch: no collider, no light, no texture, no words; seeded by hash01 only; the barge is one mesh
// replacing the kit's static barge (so +1 draw call net). LOW draws half the leaves and the front valance only, LITE (bare, rung 7 or more) none of it; the barge stands on every setting, rocking on all but LITE
// and reduced motion. The clock is the life's own; reduced motion holds the cloth at a mid-breeze lean and every leaf on the ground. Part of the lazy stage (parisstageb.js).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './parisplan.js';
import * as K from './hollowkit.js';
import { box } from './pariskit.js';
import { airLevel } from './parisair.js';
import { crownPlan } from './parisplants.js';
import { litMaterial } from '../render/materials.js';
import { WIND_DIR } from '../render/grass.js';

/** @typedef {import('./parisair.js').Tier} Tier */
/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */

export const LEAVES = 36, LEAF_SIZE = 0.07; // a leaf's tip is 7 cm from its middle: 14 cm across
export const STILL_T = 7.3; // the cloth's held mid-breeze lean under reduced motion
const LEAF_TONES = [0x8fa648, 0xb7a23c, 0xc08d3a, 0xa86a2a, 0x9a6f2e, 0xcaa23a];
const PINK = 0xe9b8bd, CREAM = 0xf3eee0, IRON = 0x3b4a44;
const GEAR = 'paris-wind';

/** 'lite' (bare, rung 7+): none; 'low': half; else 'high'. The same ladder as the far view's. */
export const windLevel = (/** @type {Tier} */ tier) => airLevel(tier);

/** The ground's height at (x, z) (the quay, the stairs, the bridge: parisplan.js's own). */
const groundY = (/** @type {number} */ x, /** @type {number} */ z) => P.PARIS_GROUND.y(x, z);

/** Where the leaves lie, pure: { x, z, y, rise, drift, phase, cycle, yaw, hex }, seeded from the crowns the cat passes closest. Each leaf lets go inside its crown and comes down `drift` metres along the wind. */
export function leafPlan() {
  const B = P.PARIS_BOUNDS, cols = P.quaysColliders(), trees = crownPlan().near, out = /** @type {{ x: number, z: number, y: number, rise: number, drift: number, phase: number, cycle: number, yaw: number, hex: number }[]} */ ([]);
  for (let i = 0; i < LEAVES; i++) {
    const t = trees[i % trees.length];
    for (let salt = 0; salt < 14; salt++) {
      const k = i * 31 + salt * 7;
      const a = hash01(i, salt, 11) * Math.PI * 2, r = hash01(i, salt, 12) * 1.4, drift = 2.2 + hash01(i, salt, 13) * 2.6;
      const x = Math.round((t.x + Math.cos(a) * r + WIND_DIR[0] * drift) * 100) / 100, z = Math.round((t.z + Math.sin(a) * r + WIND_DIR[1] * drift) * 100) / 100;
      if (x < B.minX + 1 || x > B.maxX - 1 || z < B.minZ + 1 || z > B.maxZ - 1 || P.inWater(x, z) || P.pathGap(x, z) < 0.3) continue;
      if (cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.3)) continue;
      const y = groundY(x, z), onSameLevel = Math.abs(y - groundY(t.x, t.z)) < 0.02;
      if (!onSameLevel) continue; // a leaf lands on the level it fell from (never down a stair or over the river's edge)
      out.push({ x, z, y: y + 0.012, rise: Math.max(2.4, t.scale * 1.6 + hash01(k, 1, 2) * 1.6), drift, phase: hash01(i, 5, 17), cycle: 10 + hash01(i, 6, 17) * 5, yaw: hash01(i, 7, 17) * Math.PI * 2, hex: LEAF_TONES[Math.floor(hash01(i, 8, 17) * LEAF_TONES.length)] });
      break;
    }
  }
  return out;
}

const _c = new THREE.Color();

/** @typedef {{ pos: number[], nor: number[], col: number[], centre: number[], leaf: number[], move: number[] }} Bag */
const bag = () => /** @type {Bag} */ ({ pos: [], nor: [], col: [], centre: [], leaf: [], move: [] });

/** Pushes one triangle: vertices [x, y, z] with a colour each, the leaf record, and the move record per vertex. */
function tri(/** @type {Bag} */ g, /** @type {number[][]} */ v, /** @type {number[]} */ nrm, /** @type {number[][]} */ cols, /** @type {number[]} */ centre, /** @type {number[]} */ leaf, /** @type {number[][]} */ moves) {
  for (let i = 0; i < 3; i++) { g.pos.push(...v[i]); g.nor.push(...nrm); g.col.push(...cols[i]); g.centre.push(...centre); g.leaf.push(...leaf); g.move.push(...moves[i]); }
}
const rgb = (/** @type {number} */ hex, k = 1) => { _c.setHex(hex); return [_c.r * k, _c.g * k, _c.b * k]; };

/** One leaf: a five-lobed fan (ten triangles) lying flat, its middle a shade lighter, at its landing spot. */
function addLeaf(/** @type {Bag} */ g, /** @type {ReturnType<typeof leafPlan>[number]} */ L) {
  const ring = [];
  for (let j = 0; j < 10; j++) {
    const a = L.yaw + (j / 10) * Math.PI * 2, lobe = j % 2 === 0, r = LEAF_SIZE * (lobe ? (j === 0 ? 1 : j === 2 || j === 8 ? 0.92 : 0.74) : 0.55);
    ring.push([L.x + Math.cos(a) * r, L.y, L.z + Math.sin(a) * r]);
  }
  const mid = [L.x, L.y, L.z], edge = rgb(L.hex, 0.92), core = rgb(L.hex, 1.1), centre = [L.x, L.y, L.z], leaf = [L.phase, L.cycle, L.rise, L.drift], still = [1, 0, 0, 0];
  for (let j = 0; j < 10; j++) tri(g, [mid, ring[(j + 1) % 10], ring[j]], [0, 1, 0], [core, edge, edge], centre, leaf, [still, still, still]);
}

/** One hanging pennant: attached along the top edge (x0, z0) to (x1, z1) at height `y`, a point `depth` below its middle; only the tip leans (the anchored edge never moves). `out` is the horizontal side it faces. */
function addFlag(/** @type {Bag} */ g, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number} */ depth, /** @type {number[]} */ out, /** @type {number} */ hex, /** @type {number} */ salt) {
  const c = rgb(hex), tipC = rgb(hex, 0.93), pin = [0, 0, salt, 0.2], tip = [0, 1, salt, 0.2];
  let v = [[x0, y, z0], [x1, y, z1], [(x0 + x1) / 2, y - depth, (z0 + z1) / 2]], cols = [c, c, tipC], mv = [pin, pin, tip];
  const e1 = [x1 - x0, 0, z1 - z0], e2 = [v[2][0] - x0, -depth, v[2][2] - z0];
  const facing = (e1[1] * e2[2] - e1[2] * e2[1]) * out[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * 0 + (e1[0] * e2[1] - e1[1] * e2[0]) * out[2];
  if (facing < 0) { v = [v[1], v[0], v[2]]; cols = [cols[1], cols[0], cols[2]]; mv = [mv[1], mv[0], mv[2]]; } // wind the triangle so its front faces `out`
  tri(g, v, out, cols, [0, 0, 0], [0, 0, 0, 0], mv);
}

/** A thin iron rail from (x0, z0) to (x1, z1) at height `y`, 4 cm square, not moving (a box: twelve triangles). */
function addRail(/** @type {Bag} */ g, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y) {
  const len = Math.hypot(x1 - x0, z1 - z0), geo = new THREE.BoxGeometry(len, 0.04, 0.04).toNonIndexed();
  geo.rotateY(-Math.atan2(z1 - z0, x1 - x0));
  geo.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const p = geo.attributes.position, n = geo.attributes.normal, c = rgb(IRON);
  for (let i = 0; i < p.count; i += 3) tri(g, [[p.getX(i), p.getY(i), p.getZ(i)], [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)], [p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)]], [n.getX(i), n.getY(i), n.getZ(i)], [c, c, c], [0, 0, 0], [0, 0, 0, 0], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
  geo.dispose();
}

/** The carousel's valance and the cafe's, as flag lists (pure). `half` keeps every other carousel pennant and only the cafe's front. */
export function clothPlan(/** @type {boolean} */ half) {
  const C = P.CAROUSEL, cr = C.r + 0.33, n = 16, flags = /** @type {{ x0: number, z0: number, x1: number, z1: number, y: number, depth: number, out: number[], hex: number }[]} */ ([]);
  for (let i = 0; i < n; i += half ? 2 : 1) {
    const a0 = ((i - 0.46) / n) * Math.PI * 2, a1 = ((i + 0.46) / n) * Math.PI * 2, am = (i / n) * Math.PI * 2;
    flags.push({ x0: C.x + Math.cos(a0) * cr, z0: C.z + Math.sin(a0) * cr, x1: C.x + Math.cos(a1) * cr, z1: C.z + Math.sin(a1) * cr, y: 3.3, depth: 0.5, out: [Math.cos(am), 0, Math.sin(am)], hex: i % 2 ? CREAM : PINK });
  }
  const px = P.CAFE.posts.map((p) => p.x), pz = P.CAFE.posts.map((p) => p.z), X0 = Math.min(...px), X1 = Math.max(...px), Z0 = Math.min(...pz), Z1 = Math.max(...pz), yy = 2.69, w = 0.7;
  const run = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz, /** @type {number[]} */ out) => {
    const len = Math.hypot(bx - ax, bz - az), m = Math.round(len / w);
    for (let i = 0; i < m; i++) {
      const s0 = (i + 0.04) / m, s1 = (i + 0.96) / m;
      flags.push({ x0: ax + (bx - ax) * s0, z0: az + (bz - az) * s0, x1: ax + (bx - ax) * s1, z1: az + (bz - az) * s1, y: yy, depth: 0.36, out, hex: i % 2 ? CREAM : PINK });
    }
  };
  run(X0, Z1, X1, Z1, [0, 0, 1]);
  if (!half) { run(X0, Z0, X0, Z1, [-1, 0, 0]); run(X1, Z0, X1, Z1, [1, 0, 0]); }
  return { flags, rails: half ? [[X0, Z1, X1, Z1]] : [[X0, Z1, X1, Z1], [X0, Z0, X0, Z1], [X1, Z0, X1, Z1]], railY: yy + 0.02 };
}

/** The leaves and the cloth as one geometry (non-indexed; position, normal, colour, and the three move records). `level` is 'high' or 'low'. */
export function windGeometry(/** @type {string} */ level) {
  const g = bag(), low = level === 'low', leaves = leafPlan().filter((_l, i) => !low || i % 2 === 0), cloth = clothPlan(low);
  for (const L of leaves) addLeaf(g, L);
  cloth.flags.forEach((f, i) => addFlag(g, f.x0, f.z0, f.x1, f.z1, f.y, f.depth, f.out, f.hex, hash01(i, 3, 29)));
  for (const [x0, z0, x1, z1] of cloth.rails) addRail(g, x0, z0, x1, z1, cloth.railY);
  const geo = new THREE.BufferGeometry(), f32 = (/** @type {number[]} */ a) => new Float32Array(a);
  geo.setAttribute('position', new THREE.BufferAttribute(f32(g.pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(f32(g.nor), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(f32(g.col), 3));
  geo.setAttribute('aCentre', new THREE.BufferAttribute(f32(g.centre), 3));
  geo.setAttribute('aLeaf', new THREE.BufferAttribute(f32(g.leaf), 4));
  geo.setAttribute('aMove', new THREE.BufferAttribute(f32(g.move), 4));
  return geo;
}

// A leaf is "kind 1" (aMove.x): u runs 0..1 over its cycle: it falls over the first half (drifting down the wind, turning over, swinging a little, all fading to flat as it lands), lies on the ground until 93%, and
// shrinks away at the end so the next fall starts from nothing. A pennant is "kind 0": its weight (aMove.y) grows from the anchored edge, so the tip leans most. Under uLie the leaf is held at 62% (lying) and the cloth at uT.
const GLSL_COMMON = `
uniform float uT; uniform float uLie; uniform vec2 uW;
attribute vec3 aCentre; attribute vec4 aLeaf; attribute vec4 aMove;
vec4 leafPose() {
  float u = uLie > 0.5 ? 0.62 : fract(uT / aLeaf.y + aLeaf.x);
  float f = clamp(u / 0.5, 0.0, 1.0);
  return vec4(1.0 - f, smoothstep(0.0, 0.03, u) * (1.0 - smoothstep(0.93, 1.0, u)), f, u);
}
vec2 leafAng(vec4 lp) { return vec2(sin(lp.z * 14.0 + aLeaf.x * 30.0), cos(lp.z * 9.0 + aLeaf.x * 17.0)) * 1.1 * lp.x; }
vec3 leafTurn(vec3 v, vec2 an) {
  float c = cos(an.x), s = sin(an.x); v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
  c = cos(an.y); s = sin(an.y); return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z);
}`;
const GLSL_NORMAL = `
if (aMove.x > 0.5) { objectNormal = leafTurn(objectNormal, leafAng(leafPose())); }`;
const GLSL_VERTEX = `
if (aMove.x > 0.5) {
  vec4 lp = leafPose();
  vec3 loc = leafTurn(position - aCentre, leafAng(lp)) * lp.y;
  vec3 off = vec3(-uW.x * aLeaf.w * lp.x, aLeaf.z * lp.x, -uW.y * aLeaf.w * lp.x) + vec3(-uW.y, 0.0, uW.x) * (sin(lp.z * 11.0 + aLeaf.x * 40.0) * 0.4 * lp.x);
  transformed = aCentre + loc + off;
} else if (aMove.y > 0.0) {
  float ph = dot(position.xz, uW) * 0.2 - uT * 1.3;
  float gust = 0.6 + 0.4 * sin(ph) + 0.15 * sin(ph * 2.3 + 1.7);
  float fl = sin(uT * 4.1 + position.x * 2.3 + position.z * 1.7 + aMove.z * 6.0);
  transformed += (vec3(uW.x, 0.0, uW.y) * gust + vec3(-uW.y, 0.0, uW.x) * fl * 0.25) * aMove.w * aMove.y;
}`;

/** The lit material that moves the leaves and the cloth. Its uniforms ride on `userData.windUniforms`. */
function windMaterial() {
  const m = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const u = { uT: { value: STILL_T }, uLie: { value: 0 }, uW: { value: new THREE.Vector2(WIND_DIR[0], WIND_DIR[1]) } };
  m.userData.windUniforms = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>${GLSL_COMMON}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>${GLSL_NORMAL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${GLSL_VERTEX}`);
  };
  m.customProgramCacheKey = () => GEAR;
  return m;
}

/** The moored barge as ONE mesh named `parisb:barge`, its geometry about its own middle so it can rock (it was four boxes merged into the kit's static pieces; the same four boxes, the same colours). */
export function addBarge(/** @type {THREE.Scene} */ scene, /** @type {ReturnType<typeof import('./pariskit.js').parisMaterials>} */ M) {
  const B = P.BARGE, kit = K.createKit('parisb');
  box(kit, M, 'barge', B.x, 0.0, B.z, 9, 0.9, 2.4, 0x2f4a4a, B.yaw);
  box(kit, M, 'barge', B.x - 0.5, 0.9, B.z, 3.4, 1.3, 1.8, 0xd9cfae, B.yaw);
  box(kit, M, 'barge', B.x - 0.5, 2.2, B.z, 3.8, 0.1, 2.2, 0x8a3b3b, B.yaw);
  box(kit, M, 'barge', B.x + 3, 0.9, B.z, 2.2, 0.35, 1.5, 0x6b5a3a, B.yaw); // a heap of crates
  const [mesh] = kit.meshes();
  mesh.geometry.translate(-B.x, 0, -B.z);
  mesh.position.set(B.x, 0, B.z);
  mesh.userData.noCast = !mesh.castShadow;
  scene.add(mesh);
  return mesh;
}

/** The barge's pose at clock T: a slow roll about its long axis, a slower pitch, a hand's breadth of bob. Pure. */
export function bargePose(/** @type {number} */ t) {
  return { roll: 0.02 * Math.sin(t * 0.85) + 0.006 * Math.sin(t * 2.1 + 1), pitch: 0.008 * Math.sin(t * 0.62 + 2), bob: 0.025 * Math.sin(t * 1.05 + 0.5) };
}

/** Adds the breeze to the place's life: the leaves and cloth into the scene, their clock and the barge's rocking into the life's update. Returns the same life, grown. */
export function addWind(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = windLevel(ctx?.tier), still = !!ctx?.reducedMotion;
  const state = { level, triangles: 0, t: 0 };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  /** @type {THREE.Material | null} */ let mat = null;
  const barge = /** @type {THREE.Mesh | undefined} */ (scene?.getObjectByName('parisb:barge'));
  if (scene && level !== 'lite') {
    const geo = windGeometry(level);
    mat = windMaterial();
    mat.userData.windUniforms.uLie.value = still ? 1 : 0;
    mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'pariswind:cloth-and-leaves';
    mesh.frustumCulled = false; // the leaves rise far above the rest-pose box
    mesh.castShadow = false; mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
    scene.add(mesh);
    state.triangles = geo.attributes.position.count / 3;
  }
  const base = life.update;
  /** Moves the clock the cloth, the leaves and the barge run on; nothing moves under reduced motion or on LITE. */
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    base(dt, t, cat);
    if (still || level === 'lite') return;
    state.t += Math.min(dt, 0.1);
    if (mat) mat.userData.windUniforms.uT.value = state.t;
    if (barge) { const p = bargePose(state.t); barge.rotation.x = p.roll; barge.rotation.z = p.pitch; barge.position.y = p.bob; }
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    update,
    wind: state,
    dispose() {
      if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); mat?.dispose(); mesh = null; mat = null; }
      if (barge) { barge.rotation.set(0, 0, 0); barge.position.y = 0; }
      dispose();
    },
  });
}
