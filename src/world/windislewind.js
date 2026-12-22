// =============================================================================
// GULL CRATER ISLE: WIND AND MOTION (beauty pass). A steady sea breeze from the west crosses the isle in slow gusts that travel over it, and what already stands there moves with it, in the vertex shader
// (every moving vertex carries `aWind`: weight, kind, phase; no collider, perch, job or hint is moved; nothing new is planted):
//  - the little trees: crowns and trunks lean and settle together (one weight by height, the same on trunk, bark ridges and crown, so the crown never parts from its trunk);
//  - the reed rafts' stalks and the sea-thrift tufts nod, each with its own phase;
//  - the pennant on the hill is drawn again with ten columns so it ripples, its hoist edge still on the pole;
//  - the rowing boat rocks at its mooring as one rigid body (hull, floor, gunwale, seats, strake, oars, rope coil), so the hull stays closed over the water;
//  - the jetty's two side ropes sway between their still posts, and the hut's lantern swings from its bracket.
//  Then a few leaves (12 to 15 cm, drawn unlit so they are never dark from below) let go of the crowns, drift down the wind and lie on flat grass.
// Part of the lazy stage's life (windislestageb.js chains it last). Clock-driven by the walk's second, seeded (hash01), no random number, no allocation per frame.
// Reduced motion: everything held where it was drawn, no leaves. LOW: half the leaves. LITE: nothing (the plain drawn frame).
// =============================================================================
import * as THREE from 'three';
import { hash01 as h } from './hashmath.js';
import * as P from './windisleplan.js';
import { rockBarkLevel } from './windislerock.js';

/** @typedef {import('./windislerock.js').Tier} Tier */
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const TAU = Math.PI * 2;
/** The wind blows towards +x and a little to +z (the pennant is drawn streaming east). */
export const WIND_DIR = Object.freeze({ x: 0.95, z: 0.3 });
const TREES = P.trees().map((t) => ({ ...t, lean: 0.1 + h(t.x, t.z, 2) * 0.1 }));
const BOAT_PIVOT = Object.freeze({ x: P.BOAT.x, y: 0.3, z: P.BOAT.z });
const LANTERN = Object.freeze({ x: P.HUT.x + 0.95, y: 1.83, z: P.HUT.z + P.HUT.d / 2 + 0.26 }); // the lantern on the hut's door wall (windisleworks.js): it hangs from its bracket here
const PENNANT = Object.freeze({ x: P.PENNANT.x + 0.06, y: P.WINDISLE_GROUND.y(P.PENNANT.x, P.PENNANT.z) + P.PENNANT.h - 0.05, z: P.PENNANT.z, len: 1.7 }); // where the stage hangs the cloth
/** The kinds of motion a vertex can carry. */
const KIND = Object.freeze({ sway: 0, boat: 1, lantern: 2, cloth: 3, rope: 4 });

/** The gust, 0.15..1, at walk second t: a slow swell and a quicker flutter on it. Pure. */
export function windAt(/** @type {number} */ t) { return clamp01(0.55 + 0.3 * Math.sin(t * 0.21) + 0.12 * Math.sin(t * 0.67 + 1.1)); }

/** How freely a tree's point moves: 0 at the foot .. 1 at the top of the crown, the same for the trunk and the crown that sits on it (height over the tree's own size). Pure. */
export function heightWeight(/** @type {number} */ y, /** @type {number} */ s) { return clamp01((y / s - 0.5) / 2.4) ** 1.5; }
/** The tree a point belongs to (nearest by its own size, within a crown's reach), or null. */
function treeOf(/** @type {number} */ x, /** @type {number} */ z) {
  /** @type {(typeof TREES)[number] | null} */ let best = null;
  let bd = 2.5;
  for (const t of TREES) { const d = Math.hypot(x - t.x, z - t.z) / t.s; if (d < bd) { bd = d; best = t; } }
  return best;
}
/** Sway weight for a crown or trunk point (0 off the trees). */
export function crownWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) { const t = treeOf(x, z); return t ? heightWeight(y, t.s) : 0; }
/** Sway weight for a bark ridge or root point: only what hugs a trunk's axis (a tilted cylinder) moves, never a rock beside it. */
export function trunkWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const t = treeOf(x, z);
  if (!t || y < 0.5 * t.s) return 0;
  const axis = t.x + Math.tan(t.lean) * (y - 0.85 * t.s);
  return Math.hypot(x - axis, z - t.z) < 0.4 * t.s ? heightWeight(y, t.s) : 0;
}
/** Reed stalks (rafts' floor is at 0.12): nod more the higher the point, never the foot. */
export function reedWeight(/** @type {number} */ y) { return 0.5 * clamp01((y - 0.12) / 1.1) ** 1.2; }
/** A thrift tuft's leaves and flower stems (feet at 0): the stem and its head move alike. */
export function thriftWeight(/** @type {number} */ y) { return 0.4 * clamp01(y / 0.5) ** 1.3; }

/** The boat's rock at walk second t (written into `out`): roll about the long axis, pitch, and a little heave; a slow swell. Pure. */
export function boatPose(/** @type {number} */ t, /** @type {{ roll: number, pitch: number, heave: number }} */ out) {
  const k = 0.7 + 0.3 * windAt(t);
  out.roll = k * (0.06 * Math.sin(t * 1.3) + 0.022 * Math.sin(t * 2.1 + 1));
  out.pitch = k * 0.03 * Math.sin(t * 0.95 + 2);
  out.heave = 0.012 * Math.sin(t * 1.7);
  return out;
}
/** The lantern's swing at walk second t: a lean down the wind and a back-and-forth about it. Pure. */
export function lanternPose(/** @type {number} */ t, /** @type {{ roll: number, pitch: number }} */ out) {
  const g = windAt(t);
  out.roll = -(0.03 + 0.06 * g) + 0.07 * g * Math.sin(t * 1.9);
  out.pitch = 0.04 * Math.sin(t * 1.4 + 0.7);
  return out;
}

// ---- which vertex of which mesh moves, and how ---------------------------------------------------------------------------------------------------------------------------------------
const ROPE_X = (() => { const D = P.JETTY.deck; return [D.minX - 0.04, D.maxX + 0.04]; })();
const ROPE_Z = (() => { const D = P.JETTY.deck; return [D.minZ + 0.3, (D.minZ + D.maxZ) / 2, D.maxZ - 0.3]; })();
/** The jetty rope's sag weight at a point: sin over each span between posts (0 at a post), 0 off the ropes. */
export function ropeWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (y < 0.5 || y > 0.67 || !ROPE_X.some((rx) => Math.abs(x - rx) < 0.04)) return 0;
  for (let q = 0; q < 2; q++) if (z >= ROPE_Z[q] && z <= ROPE_Z[q + 1]) return Math.sin(((z - ROPE_Z[q]) / (ROPE_Z[q + 1] - ROPE_Z[q])) * Math.PI);
  return 0;
}
/** True for a point of the boat (the drawn hull's footprint and a hand over it). */
export function inBoat(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) { return y < 1.2 && ((x - P.BOAT.x) / 1.15) ** 2 + ((z - P.BOAT.z) / 1.75) ** 2 < 1; }
/** True for a point of the hut's lantern (its box, top plate and the bracket's last hand). */
export function inLantern(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const dx = x - LANTERN.x, dz = z - LANTERN.z;
  if (Math.abs(dx) > 0.12 || y < 1.5 || y > 1.85 || Math.abs(dz) > 0.12) return false;
  return !(Math.abs(dx) < 0.025 && Math.abs(y - 1.75) < 0.025 && dz < -0.015); // the bracket's bar stays on the wall
}

/** Gives the mesh its `aWind` attribute from a rule `(x, y, z) => [weight, kind]`; false when nothing on it moves. */
function rig(/** @type {THREE.Mesh} */ mesh, /** @type {(x: number, y: number, z: number) => [number, number, number?]} */ rule) {
  const pos = mesh.geometry.attributes.position, a = new Float32Array(pos.count * 3);
  let moves = false;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), [w, kind, ph] = rule(x, y, z);
    a[i * 3] = w; a[i * 3 + 1] = kind; a[i * 3 + 2] = ph ?? x * 0.9 + z * 0.7;
    if (w > 0 || kind === KIND.boat) moves = true;
  }
  if (moves) mesh.geometry.setAttribute('aWind', new THREE.BufferAttribute(a, 3));
  return moves;
}
/** A crown or trunk vertex's phase: its tree's own (so a crown moves as one) with a little local flutter. */
const treePhase = (/** @type {number} */ x, /** @type {number} */ z) => { const t = treeOf(x, z); return t ? t.x * 0.9 + t.z * 0.7 + 0.5 * (x - t.x) + 0.3 * (z - t.z) : 0; };

const RULES = /** @type {Record<string, (x: number, y: number, z: number) => [number, number, number?]>} */ ({
  'windisleb:leaves': (x, y, z) => [crownWeight(x, y, z), KIND.sway, treePhase(x, z)],
  'windisleb:bark': (x, y, z) => [crownWeight(x, y, z), KIND.sway, treePhase(x, z)],
  'windisle:rockbark': (x, y, z) => [trunkWeight(x, y, z), KIND.sway, treePhase(x, z)],
  'windisleb:reed': (_x, y) => [reedWeight(y), KIND.sway],
  'windisle:thrift': (_x, y) => [thriftWeight(y), KIND.sway],
  'windisleb:hull': () => [1, KIND.boat, 0],
  'windisleb:inside': () => [1, KIND.boat, 0],
  'windisleb:trim': () => [1, KIND.boat, 0],
  'windisleb:seat': () => [1, KIND.boat, 0],
  'windisle:works': (x, y, z) => (inBoat(x, y, z) ? [1, KIND.boat, 0] : inLantern(x, y, z) ? [1, KIND.lantern, 0] : [ropeWeight(x, y, z), KIND.rope]),
});

// ---- the pennant, drawn again so it can ripple ------------------------------------------------------------------------------------------------------------------------------------------
/** The swallow-tail pennant of the stage (same outline, colour and place), cut into ten columns, both faces; `aWind` weight is the fraction of the way from the pole (0 on the hoist edge). */
export function pennantGeometry(columns = 10) {
  const pos = /** @type {number[]} */ ([]), w = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const base = new THREE.Color(0xe2553f), c = new THREE.Color();
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d) => {
    for (const v of [a, b, d, d, b, a]) { // both faces
      pos.push(PENNANT.x + v[0], PENNANT.y + v[1], PENNANT.z);
      const f = v[0] / PENNANT.len;
      w.push(f, KIND.cloth, 0);
      c.copy(base).multiplyScalar(0.82 + 0.22 * f);
      col.push(c.r, c.g, c.b);
    }
  };
  const top = (/** @type {number} */ x) => [x, (-0.12 * x) / PENNANT.len], bot = (/** @type {number} */ x) => [x, -0.78 + (0.08 * x) / PENNANT.len];
  for (let i = 0; i < columns; i++) {
    const x0 = (1.2 * i) / columns, x1 = (1.2 * (i + 1)) / columns;
    tri(top(x0), bot(x0), bot(x1));
    tri(top(x0), bot(x1), top(x1));
  }
  const notch = [1.2, -0.42];
  tri(top(1.2), [1.7, -0.12], notch);
  tri(notch, [1.7, -0.7], bot(1.2));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aWind', new THREE.Float32BufferAttribute(w, 3));
  g.computeVertexNormals();
  return g;
}

// ---- the shader ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const f3 = (/** @type {number} */ v) => v.toFixed(3);
const SHADER = `#include <begin_vertex>
{
  float kind = aWind.y;
  float t = uWindT;
  if (kind < 0.5) {
    float gust = 0.5 + 0.5 * sin((transformed.x * ${f3(WIND_DIR.x)} + transformed.z * ${f3(WIND_DIR.z)}) * 0.11 - t * 0.55);
    float s = aWind.x * uWindAmp * (0.35 + 0.65 * gust);
    float k = 0.55 + 0.45 * sin(t * 1.5 + aWind.z);
    transformed.x += k * s * ${f3(WIND_DIR.x)};
    transformed.z += k * s * ${f3(WIND_DIR.z)} + sin(t * 1.2 + aWind.z * 0.8 + 1.3) * s * 0.5;
    transformed.y -= k * s * 0.12;
  } else if (kind < 1.5) {
    vec3 d = transformed - vec3(${f3(BOAT_PIVOT.x)}, ${f3(BOAT_PIVOT.y)}, ${f3(BOAT_PIVOT.z)});
    float cr = cos(uBoat.x), sr = sin(uBoat.x), cp = cos(uBoat.y), sp = sin(uBoat.y);
    d = vec3(d.x * cr - d.y * sr, d.x * sr + d.y * cr, d.z);
    d = vec3(d.x, d.y * cp - d.z * sp, d.y * sp + d.z * cp);
    transformed = vec3(${f3(BOAT_PIVOT.x)}, ${f3(BOAT_PIVOT.y)}, ${f3(BOAT_PIVOT.z)}) + d + vec3(0.0, uBoat.z, 0.0);
  } else if (kind < 2.5) {
    vec3 d = transformed - vec3(${f3(LANTERN.x)}, ${f3(LANTERN.y)}, ${f3(LANTERN.z)});
    float cr = cos(uLant.x), sr = sin(uLant.x), cp = cos(uLant.y), sp = sin(uLant.y);
    d = vec3(d.x * cr - d.y * sr, d.x * sr + d.y * cr, d.z);
    d = vec3(d.x, d.y * cp - d.z * sp, d.y * sp + d.z * cp);
    transformed = vec3(${f3(LANTERN.x)}, ${f3(LANTERN.y)}, ${f3(LANTERN.z)}) + d;
  } else if (kind < 3.5) {
    float w = aWind.x;
    float wave = sin(t * 6.0 - transformed.x * 3.4);
    transformed.z += w * uFlap * (0.65 * wave + 0.9 * sin(t * 0.45));
    transformed.y += w * uFlap * 0.4 * sin(t * 7.3 - transformed.x * 4.1 + 1.0);
    transformed.x -= w * w * uFlap * 0.35 * (0.5 + 0.5 * wave);
  } else {
    transformed.x += aWind.x * uWindAmp * 0.2 * (0.5 + 0.5 * sin(t * 1.3 + aWind.z));
    transformed.y -= aWind.x * uWindAmp * 0.03;
  }
}`;

/** The uniforms every wind-driven mesh shares (one object: the frame writes it once). */
function makeUniforms() { return { uWindT: { value: 0 }, uWindAmp: { value: 0 }, uFlap: { value: 0 }, uBoat: { value: new THREE.Vector3() }, uLant: { value: new THREE.Vector2() } }; }
/** Gives `mesh` its own copy of the material, patched to move by `aWind`; keeps whatever an earlier pass patched into it. */
function patch(/** @type {THREE.Mesh} */ mesh, /** @type {ReturnType<typeof makeUniforms>} */ uniforms) {
  const mat = /** @type {THREE.Material} */ (mesh.material).clone(), prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey.bind(mat), hadPrev = prev.toString() !== THREE.Material.prototype.onBeforeCompile.toString();
  mat.onBeforeCompile = (shader, renderer) => {
    if (hadPrev) prev.call(mat, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aWind;\nuniform float uWindT;\nuniform float uWindAmp;\nuniform float uFlap;\nuniform vec3 uBoat;\nuniform vec2 uLant;')
      .replace('#include <begin_vertex>', SHADER);
  };
  mat.customProgramCacheKey = () => `windisle-wind${hadPrev ? `+${prevKey()}` : ''}`;
  mesh.material = mat;
  return mat;
}

// ---- the drifting leaves -------------------------------------------------------------------------------------------------------------------------------------------------------------
/** Leaves for the tier: 12 on full, 6 on LOW, none on LITE and none in reduced motion. */
export function leafCount(/** @type {Tier} */ tier, /** @type {boolean} */ still) {
  const lv = rockBarkLevel(tier);
  return still || lv === 'lite' ? 0 : lv === 'low' ? 6 : 12;
}
const REST = 0.8, GONE = 0.96; // of a leaf's round: falling until REST, lying until GONE, then it is gone into the grass
/** The ground a leaf may fall to: flat, dry, off the paths, clear of every trunk and of the isle's edge. */
function landsWell(/** @type {number} */ x, /** @type {number} */ z) {
  if (P.inSea(x, z) || P.inWater(x, z) || P.pathGap(x, z) < 0.4 || P.WINDISLE_GROUND.y(x, z) > 0.01) return false;
  return TREES.every((t) => Math.hypot(x - t.x, z - t.z) > 0.7 * t.s) && P.islandColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.3);
}
/** The seeded leaves: the crown each lets go from, where it lands (always on flat dry grass), its round, phase and spin. Pure. */
export function leafPlan(/** @type {number} */ n) {
  /** @type {{ x: number, z: number, y: number, dx: number, dz: number, ground: number, period: number, phase: number, spin: number, len: number, wob: number }[]} */
  const out = [];
  for (let i = 0; out.length < n && i < 600; i++) {
    const t = TREES[Math.floor(h(i, 3, 91) * TREES.length)];
    const x = t.x + (h(i, 4, 92) - 0.5) * 1.6 * t.s, z = t.z + (h(i, 5, 93) - 0.5) * 1.6 * t.s, y = (1.5 + 0.8 * h(i, 11, 99)) * t.s;
    const dx = 2.4 + 1.8 * h(i, 12, 100), dz = dx * 0.32 + (h(i, 13, 101) - 0.5) * 0.8;
    const ok = [0, 0.25, 0.5, 0.75, 1].every((f) => landsWell(x + dx * f, z + dz * f));
    if (!ok) continue;
    out.push({ x, z, y, dx, dz, ground: P.WINDISLE_GROUND.y(x + dx, z + dz), period: 15 + 8 * h(i, 6, 94), phase: h(i, 7, 95), spin: 1.2 + 1.6 * h(i, 8, 96), len: 0.12 + 0.03 * h(i, 9, 97), wob: h(i, 10, 98) * TAU });
  }
  return out;
}
/** One leaf: a lance of four triangles folded along its midrib, 1 m long (scaled per leaf to 12 to 15 cm), a darker midrib, a gold edge (a leaf that has yellowed). Unlit (the material is basic) so it is never dark from below. */
export function leafGeometry() {
  const ring = [[0, 0, -0.5], [0.27, 0.05, -0.15], [0.24, 0.05, 0.16], [0, 0, 0.5], [-0.24, 0.05, 0.16], [-0.27, 0.05, -0.15]], mid = [0, 0.012, -0.5], midEnd = [0, 0.012, 0.5];
  const v = [mid, ring[1], ring[2], midEnd, ring[4], ring[5]], idx = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap((i) => v[i]), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(idx.flatMap((i) => (i === 0 || i === 3 ? [0.3, 0.2, 0.03] : [0.62, 0.42, 0.07])), 3));
  return g;
}
/** Where leaf `l` is at walk second t, written into `out` (x, y, z, spin, tumble, scale 0..1). It falls down the wind to a fixed landing, lies flat, and is gone. No allocation. */
export function leafAt(/** @type {ReturnType<typeof leafPlan>[number]} */ l, /** @type {number} */ t, /** @type {number[]} */ out) {
  const life = t / l.period + l.phase, u = life - Math.floor(life), f = Math.min(1, u / REST), age = u * l.period;
  const env = Math.sin(f * Math.PI); // the sway of the fall dies away at both ends
  out[0] = l.x + l.dx * f + Math.sin(age * 0.9 + l.wob) * 0.3 * env;
  out[2] = l.z + l.dz * f + Math.cos(age * 0.7 + l.wob) * 0.25 * env;
  out[1] = l.ground + 0.012 + (l.y - l.ground) * (1 - f) + Math.sin(age * 1.7 + l.wob) * 0.07 * env;
  out[3] = l.wob + age * l.spin * (1 - f * 0.9);
  out[4] = Math.sin(age * 2.1 + l.wob) * 0.9 * (1 - f);
  out[5] = u < 0.03 ? u / 0.03 : u > GONE ? (1 - u) / (1 - GONE) : 1;
  return out;
}

/** Adds the wind to a life object: the sway on the crowns, reeds and tufts, the rippling pennant, the rocking boat, the ropes and the lantern, and the few leaves; chains update and dispose, keeps every other member. */
export function addWind(/** @type {{ group?: THREE.Object3D, update?: (dt: number, t: number, cat?: unknown) => unknown, dispose: () => void }} */ life, /** @type {{ reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  const scene = life?.group?.parent;
  if (!scene || rockBarkLevel(ctx?.tier) === 'lite') return life;
  const still = !!ctx?.reducedMotion, uniforms = makeUniforms();
  /** @type {THREE.Material[]} */ const mats = [];
  /** @type {THREE.Mesh[]} */ const moved = [];
  scene.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o), rule = m.isMesh ? RULES[m.name] : undefined;
    if (rule && !m.userData.windy && rig(m, rule)) { m.userData.windy = true; mats.push(patch(m, uniforms)); moved.push(m); }
  });
  // the pennant: the stage's own flat cloth stands down, this one (the same outline, colour and place) ripples
  const old = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('windisleb:cloth'));
  /** @type {THREE.Mesh | null} */ let flag = null;
  if (old?.isMesh && !old.userData.windy) {
    flag = new THREE.Mesh(pennantGeometry(), old.material);
    flag.name = 'windisle:pennant';
    flag.castShadow = old.castShadow;
    flag.receiveShadow = old.receiveShadow;
    Object.assign(flag.userData, old.userData, { windy: true });
    mats.push(patch(flag, uniforms));
    old.visible = false;
    scene.add(flag);
  }
  // the leaves
  const n = leafCount(ctx?.tier, still), plan = leafPlan(n);
  const lgeo = leafGeometry(), lmat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const leaves = n ? new THREE.InstancedMesh(lgeo, lmat, plan.length) : null;
  const tmp = new THREE.Object3D(), out = [0, 0, 0, 0, 0, 0], boat = { roll: 0, pitch: 0, heave: 0 }, lant = { roll: 0, pitch: 0 };
  if (leaves) {
    leaves.name = 'windisle:leaves';
    leaves.castShadow = false;
    leaves.receiveShadow = false;
    leaves.frustumCulled = false;
    Object.assign(leaves.userData, { noMerge: true, noCast: true, noContactShadow: true });
    scene.add(leaves);
  }
  const frame = (/** @type {number} */ t) => {
    const g = windAt(t);
    uniforms.uWindT.value = t;
    uniforms.uWindAmp.value = 0.4 + 0.6 * g;
    uniforms.uFlap.value = 0.1 + 0.16 * g;
    boatPose(t, boat);
    uniforms.uBoat.value.set(boat.roll, boat.pitch, boat.heave);
    lanternPose(t, lant);
    uniforms.uLant.value.set(lant.roll, lant.pitch);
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
    wind: { uniforms, moved, flag, leaves },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat) {
      life.update?.(dt, t, cat);
      if (!still) frame(t);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      if (flag) { scene.remove(flag); flag.geometry.dispose(); }
      if (leaves) { scene.remove(leaves); leaves.dispose(); }
      lgeo.dispose();
      lmat.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
