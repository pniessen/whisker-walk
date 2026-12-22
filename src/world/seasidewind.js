// SEASIDE: WIND AND MOTION. The breeze comes off the sea (+x, as the kite and the pennants already say) and blows over the beach in gusts that travel inland. What already stands there moves, each in its own way and time:
// the marram clumps lean and flutter at their tips (the sea holly, which is stiff, hardly), the three fishing boats rock on the swell (a hand's breadth; the hull stays closed over the water) while each sail swings out on its mast,
// the striped canopies of the beach umbrella and the ice-cream cart lift and ripple at their skirts (the pole and the apex hold), and now and then a torn blade of dune grass skips across the sand from the boardwalk to the dunes.
// Everything but the blades is the vertex shader on meshes the world already draws (a small `aWind` weight per vertex, or the height of the marram) or, for the boats, a few numbers on the boats' own groups:
// no collider, perch, job spot, hint, path or person moves. ONE new merged mesh (the blown blades: 32 triangles, one draw call), no light, no shadow, clock-driven (the life's seconds), no per-frame allocation, hash01 for every place.
// Reduced motion: nothing here is added or patched, every part stands as it was drawn (no blade lies or hangs anywhere). LOW draws half the blades; LITE changes nothing. Part of the Seaside's chunk (seasidelife.js).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { seasideSpots, SEASIDE_UMBRELLA, SEASIDE_VENDORS, SEASIDE_FOLK } from './seasideplan.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ x: number, z: number, dist: number, drift: number, phase: number, rate: number, tone: number }} Blade */
/** The pass's own ceiling: the blown blades, in one mesh (high). */
export const WIND = Object.freeze({ maxTriangles: 500, seed: 97, bladeTriangles: 4 });
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half the blades; else 'high'. */
export function windLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The gust, 0.2..1, at second t: a slow swell with a quicker breath on it. Pure. */
export function windAt(/** @type {number} */ t) { return clamp01(0.6 + 0.28 * Math.sin(t * 0.19) + 0.12 * Math.sin(t * 0.71 + 1.1)); }

// ---- what stands there (pure data) -------------------------------------------------------------------------------------------------------------------------------------------------------
/** The boats' spots and each sail's pole (seaside.js: boat groups at these places, the mast at z -0.7, the sail 1.6 m aft of it at x 0.07). */
export const SAIL = Object.freeze({ x: 0.07, mastZ: -0.7, foot: 1.6, minY: 0.85 });
/** Where a hull's sail vertices sit in the boat's frame: only the sail is at x 0.07. */
export function sailWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  return Math.abs(x - SAIL.x) < 1e-3 && y > SAIL.minY ? clamp01((z - SAIL.mastZ) / SAIL.foot) : 0;
}
/** The two canopies: an axis (from its foot on the ground), the span along it that is cloth, and its reach. */
const tilt = SEASIDE_UMBRELLA.tilt;
const cart = SEASIDE_VENDORS.find((v) => v.kind === 'cart');
export const CANOPIES = Object.freeze([
  Object.freeze({ x: SEASIDE_UMBRELLA.x, z: SEASIDE_UMBRELLA.z, ax: Math.sin(tilt), ay: Math.cos(tilt), lo: 1.62, hi: 2.2, reach: 1.1 }), // the beach umbrella, leaning
  Object.freeze({ x: (cart?.x ?? 0) - 0.12, z: (cart?.z ?? 0) - 0.1, ax: 0, ay: 1, lo: 1.8, hi: 2.4, reach: 1.25 }), // the cart's
]);
/** 0 on the pole and the apex, up to 1 at the skirt of a canopy, 0 anywhere else (a point of a stands mesh, world frame). */
export function canopyWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  for (const c of CANOPIES) {
    const px = x - c.x, pz = z - c.z, along = px * c.ax + y * c.ay;
    if (along < c.lo || along > c.hi) continue;
    const lx = px - along * c.ax, ly = y - along * c.ay, lateral = Math.hypot(lx, ly, pz);
    if (lateral > c.reach + 0.05) continue;
    return clamp01((lateral - 0.25) / (c.reach - 0.25)) ** 1.3;
  }
  return 0;
}

/** The blown blades: each starts on the sand just inland of the boardwalk, skips along a lane the wind keeps (a little to one side) and is gone again 8 to 12 m on, lying on the sand at both ends. Lanes clear every person, castle, towel, stand, rock, bush and box. */
export function bladePlan(/** @type {{ x: number, z: number, r: number }[]} */ colliders = []) {
  const keep = /** @type {{ x: number, z: number, r: number }[]} */ ([
    ...seasideSpots(), ...SEASIDE_FOLK.map((p) => ({ x: p.x, z: p.z, r: 0.5 })), ...colliders,
  ]);
  const near = (/** @type {Blade} */ b, /** @type {number} */ L) => {
    const x = b.x - L * b.dist, z = b.z + L * b.drift;
    return keep.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + 0.9);
  };
  /** @type {Blade[]} */ const out = [];
  const N = 8;
  for (let i = 0; i < N; i++) {
    for (let tryN = 0; tryN < 40; tryN++) {
      const j = tryN * 13 + i;
      const b = { x: 16.2 + hash01(j, 1, 411) * 0.8, z: -26 + ((i + hash01(j, 2, 411)) / N) * 66, dist: 8 + hash01(j, 3, 411) * 4, drift: (hash01(j, 4, 411) - 0.5) * 3, phase: (i + hash01(i, 5, 411) * 0.7) / N, rate: 0.055 + hash01(j, 6, 411) * 0.025, tone: hash01(j, 7, 411) };
      if (Array.from({ length: 13 }, (_, s) => near(b, s / 12)).some(Boolean)) continue;
      if (b.z < -30 || b.z > 44) continue;
      out.push({ ...b, x: Math.round(b.x * 100) / 100, z: Math.round(b.z * 100) / 100 });
      break;
    }
  }
  return out;
}

// ---- the shader ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The gust at a world point: a swell that travels inland (towards -x) with a second, quicker one on it, 0..1. */
const GUST = `float seaGust(vec3 wp) {
  float g = 0.55 * sin(uWindT * 0.52 + wp.x * 0.17 + wp.z * 0.06) + 0.3 * sin(uWindT * 0.91 + wp.x * 0.23 - wp.z * 0.11 + 1.7);
  return clamp(0.52 + 0.5 * g, 0.0, 1.0);
}`;
const HEAD = (/** @type {boolean} */ attr) => `#include <common>\n${attr ? 'attribute float aWind;\n' : ''}uniform float uWindT;\nuniform float uWindAmp;\n${GUST}`;
const BODIES = {
  // marram and sea holly: the tips lean inland with the gust and flutter (the height up the blade is the weight), the blade keeps its length
  plant: `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
  float tip = pow(clamp(position.y, 0.0, 1.3), 1.6);
  float a = uWindAmp * WIND_STIFF;
  float lean = tip * a * (0.12 + 0.34 * seaGust(wp));
  float flut = tip * a * 0.05 * sin(uWindT * 2.3 + wp.x * 1.9 + wp.z * 1.3 + position.y * 3.0);
  transformed += normalize(vec3(-1.0, 0.0, 0.3)) * mat3(modelMatrix) * (lean + flut);
  transformed.y -= tip * (abs(lean) + abs(flut)) * 0.4;
}`,
  // a sail: it swings out on its mast (the luff, weight 0, stays on it) and shivers at the free corner
  sail: `#include <begin_vertex>
{
  vec3 wp = modelMatrix[3].xyz;
  float a = uWindAmp;
  transformed.x -= aWind * a * (0.07 + 0.26 * seaGust(wp) + 0.04 * sin(uWindT * 2.1 + aWind * 3.0 + wp.z));
}`,
  // a canopy: the skirt (weight 1) lifts and ripples, the apex and the pole (weight 0) hold
  cloth: `#include <begin_vertex>
{
  vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
  float s = aWind * uWindAmp;
  float g = seaGust(wp);
  transformed.y += s * (0.012 + 0.05 * sin(uWindT * 1.9 + wp.x * 2.2 + wp.z * 1.7) * (0.4 + 0.6 * g));
  transformed.x -= s * (0.015 + 0.06 * g);
}`,
  // a blown blade: it lies on the sand, lifts, skips and tumbles inland along its lane, and settles again
  blade: `#include <begin_vertex>
{
  float L = fract(uWindT * aLeaf.w + aLeaf.z);
  float fly = smoothstep(0.1, 0.22, L) * (1.0 - smoothstep(0.78, 0.9, L));
  float k = aLeaf.z * 40.0;
  vec3 c = vec3(aLeaf.x - L * aDrift.x + sin(L * 9.0 + k) * 0.35 * fly, 0.025 + fly * 0.34 * abs(sin(L * 17.0 + k)), aLeaf.y + L * aDrift.y + sin(L * 7.0 + k * 1.3) * 0.3 * fly);
  float a = L * 13.0 + k;
  float ca = cos(a), sa = sin(a);
  vec3 p = position;
  p.xz = mat2(ca, sa, -sa, ca) * p.xz;
  float b = 1.1 * fly * sin(L * 11.0 + k * 0.7), cb = cos(b), sb = sin(b);
  p.yz = mat2(cb, sb, -sb, cb) * p.yz;
  float s = smoothstep(0.0, 0.05, L) * (1.0 - smoothstep(0.93, 1.0, L));
  transformed = c + p * s;
}`,
};

/** @typedef {{ uWindT: { value: number }, uWindAmp: { value: number } }} Uniforms */
/** Gives `mesh` its own copy of its material, patched with one of the bodies; returns it and the one to put back. */
function patch(/** @type {THREE.Mesh} */ mesh, /** @type {Uniforms} */ uniforms, /** @type {keyof typeof BODIES} */ kind, stiff = 1) {
  const orig = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
  const attr = kind === 'sail' || kind === 'cloth';
  const key = `seaside-wind-${kind}-${stiff}`;
  /** @param {THREE.MeshStandardMaterial} mat */
  const dress = (mat) => {
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      const head = kind === 'blade' ? `${HEAD(false)}\nattribute vec4 aLeaf;\nattribute vec2 aDrift;` : HEAD(attr);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', head).replace('#include <begin_vertex>', BODIES[kind]);
      if (kind === 'blade') shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif'); // (lit the same from either side: never black from below)
    };
    mat.customProgramCacheKey = () => key;
    mat.defines = { ...mat.defines, WIND_STIFF: stiff.toFixed(2) };
    mat.clone = function clone() { const c = new /** @type {typeof THREE.MeshStandardMaterial} */ (this.constructor)().copy(this); dress(c); return c; }; // (dusk and rain put a clone on a mesh)
  };
  const mat = /** @type {THREE.MeshStandardMaterial} */ (orig.clone());
  dress(mat);
  mesh.material = mat;
  return { mat, orig };
}

// ---- the new mesh: the blown blades -----------------------------------------------------------------------------------------------------------------------------------------------------
const TONES = [0x7f9a58, 0x93a468, 0x6f8a52, 0xa6a868, 0x86a060].map((h) => new THREE.Color(h));
/** The mesh's geometry for a level (high: every blade; low: every other; lite: none), with its triangle count. Pure. */
export function windGeometry(/** @type {'high' | 'low' | 'lite'} */ level, /** @type {{ x: number, z: number, r: number }[]} */ colliders = []) {
  const g = new THREE.BufferGeometry();
  if (level === 'lite') return { geometry: g, triangles: 0 };
  const list = bladePlan(colliders).filter((_, i) => level === 'high' || i % 2 === 0);
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), leaf = /** @type {number[]} */ ([]), drift = /** @type {number[]} */ ([]);
  const L = 0.07, W = 0.03, R = 0.012; // 14 cm by 6 cm: a torn blade of dune grass with a crease down its middle
  const a = [-L, 0, 0], ml = [0, 0, -W], mr = [0, 0, W], c = [L, 0, 0], m = [0, R, 0];
  for (const b of list) {
    const base = TONES[Math.floor(b.tone * TONES.length) % TONES.length], pale = base.clone().lerp(new THREE.Color(0xcfc08a), 0.35);
    for (const tri of [[a, ml, m], [m, ml, c], [a, m, mr], [m, c, mr]]) {
      for (const v of tri) {
        pos.push(...v);
        const t = v[0] > 0.01 ? pale : base; // the far half of the blade is the paler, drier end
        col.push(t.r, t.g, t.b);
        leaf.push(b.x, b.z, b.phase, b.rate);
        drift.push(b.dist, b.drift);
      }
    }
  }
  const n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(leaf, 4));
  g.setAttribute('aDrift', new THREE.Float32BufferAttribute(drift, 2));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return { geometry: g, triangles: n / 3 };
}

// ---- the wiring ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @param {THREE.BufferGeometry} geo @param {(x: number, y: number, z: number) => number} weight */
function addWeights(geo, weight) {
  const p = geo.attributes.position, w = new Float32Array(p.count);
  let any = false;
  for (let i = 0; i < p.count; i++) { w[i] = weight(p.getX(i), p.getY(i), p.getZ(i)); any ||= w[i] > 0; }
  if (any) geo.setAttribute('aWind', new THREE.BufferAttribute(w, 1));
  return any;
}

const NONE = Object.freeze({ update() {}, dispose() {}, stats: Object.freeze({ triangles: 0, drawCalls: 0 }), mesh: /** @type {THREE.Mesh | null} */ (null) });

/**
 * Wakes the breeze on what the Seaside's build already put in `scene`: the marram and sea holly, the boats and their sails, the two umbrellas' canopies, and one mesh of blown blades.
 * @param {{ scene?: THREE.Scene | null, tier?: Tier, reducedMotion?: boolean, colliders?: { x: number, z: number, r: number }[] }} ctx
 */
export function addSeasideWind(ctx) {
  const level = windLevel(ctx?.tier);
  if (!ctx?.scene || level === 'lite' || ctx.reducedMotion) return NONE;
  const scene = ctx.scene;
  /** @type {Uniforms} */ const uniforms = { uWindT: { value: 0 }, uWindAmp: { value: 0.6 } };
  /** @type {{ mesh: THREE.Mesh, mat: THREE.Material, orig: THREE.Material }[]} */ const patched = [];
  /** @type {{ g: THREE.Object3D, y: number, ph: number }[]} */ const boats = [];
  scene.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (m.isMesh && m.userData.beachPlant) patched.push({ mesh: m, ...patch(m, uniforms, 'plant', m.userData.beachPlant === 'holly' ? 0.45 : 1) });
    else if (m.isMesh && m.name === 'seasideStands' && addWeights(m.geometry, canopyWeight)) patched.push({ mesh: m, ...patch(m, uniforms, 'cloth') });
    else if (o.userData.boat) {
      const hull = /** @type {THREE.Mesh | undefined} */ (o.children.find((c) => /** @type {THREE.Mesh} */ (c).isMesh && /** @type {THREE.Mesh} */ (c).geometry.attributes.color));
      if (hull && addWeights(hull.geometry, sailWeight)) patched.push({ mesh: hull, ...patch(hull, uniforms, 'sail') });
      boats.push({ g: o, y: o.position.y, ph: boats.length * 2.1 + hash01(o.position.x, o.position.z, 417) });
    }
  });
  const { geometry, triangles } = windGeometry(level, ctx.colliders);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.name = 'seaside:wind';
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.frustumCulled = false; // (the blades move in the shader, away from the bounds of the plan)
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true, wind: uniforms });
  const blade = patch(mesh, uniforms, 'blade');
  patched.push({ mesh, ...blade });
  scene.add(mesh);
  let T = 0, done = false;
  const set = (/** @type {number} */ t) => {
    uniforms.uWindT.value = t;
    const gust = windAt(t);
    uniforms.uWindAmp.value = 0.35 + 0.65 * gust;
    for (const b of boats) { // a swell: a slow roll, a slower pitch, a hand's breadth of heave; the keel stays under the sea's top (0.05)
      b.g.rotation.z = 0.03 * (0.5 + gust) * Math.sin(t * 0.82 + b.ph);
      b.g.rotation.x = 0.017 * (0.5 + gust) * Math.sin(t * 0.61 + b.ph * 1.7 + 1);
      b.g.position.y = b.y - 0.02 + 0.018 * Math.sin(t * 0.95 + b.ph * 0.6);
    }
  };
  set(0);
  return {
    mesh,
    stats: Object.freeze({ triangles, drawCalls: 1 }),
    update(/** @type {number} */ dt) {
      if (done) return;
      T += Math.min(dt, 0.1);
      set(T);
    },
    dispose() {
      if (done) return;
      done = true;
      for (const p of patched) { if (p.mesh.material === p.mat) p.mesh.material = p.orig; p.mat.dispose(); }
      for (const b of boats) { b.g.rotation.set(0, 0, 0); b.g.position.y = b.y; }
      scene.remove(mesh);
      geometry.dispose();
      mat.dispose();
    },
  };
}
