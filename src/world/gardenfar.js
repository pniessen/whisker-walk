// THE SECRET GARDEN: THE FAR VIEW AND THE AIR (a beauty pass). The garden sits behind tall brick walls, so the only far view a child gets is the strip of sky above them and the open meadow over the low south kerb.
// Beyond the garden stand three soft ridges of English-style farmland (hedged fields, a few round oak and hazel copses, nothing taller than a cat can see over a wall), each paler and bluer than the one in front,
// every one faded into the horizon haze at its foot (the colours are painted in: the game's fog is too short to reach them). A few flat-bottomed round clouds ride above, and their shadows (soft cool patches,
// about a third of the lawn) drift over the grass and the paths with the life's clock. Look only: TWO merged non-casting meshes (the ridges with their copses, the clouds), no collider, no light, no texture, no words;
// every ridge lies far beyond the 18 x 18 m garden walls, so none sits on a path, a job spot or a cat's home. The shadows are no mesh: the ground's own materials take one soft moving brightness pattern.
// Seeded by hash01 only. Reduced motion holds one pleasant frame. LOW keeps the middle ridge and half the clouds, LITE (bare, rung 7 or more) none of it.
// Part of the lazy place chunk (garden.js wraps its life with addFarView); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The haze each ridge fades into: the garden's own horizon colour, by day and at dusk (the same two values as garden.js's SKY and SKY_DUSK). */
export const HAZE = Object.freeze({ day: 0xf0e2c0, dusk: 0xc98c74 });

/** The three ridges, nearest first: ring radius (m), crest range above the ground (m), how far toward the haze each is painted, its colour by day and at dusk, its seed and its round copses. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 105, lo: 8, hi: 11, haze: 0.05, hex: 0x6a9a48, dusk: 0x4c5058, seed: 61, copses: 16 }),
  Object.freeze({ r: 155, lo: 12, hi: 15.5, haze: 0.28, hex: 0x6f9f8c, dusk: 0x5e6078, seed: 67, copses: 8 }),
  Object.freeze({ r: 215, lo: 16, hi: 20.5, haze: 0.42, hex: 0x8aa2d0, dusk: 0x7a7896, seed: 71, copses: 0 }),
]);
export const SEGS = 72; // 5 degrees a step round the ring
export const BASE_DROP = 12; // each ridge's foot is sunk this far below the ground
export const STILL_T = 25; // the held moment under reduced motion
export const SHADE = Object.freeze({ drift: [1.1, -0.6], cool: [0.85, 0.89, 0.96], lit: [1.06, 1.06, 1.03] }); // metres a second; the shadow's and the sunlit patch's colour factors (the two average out to the plain lawn)
const TAU = Math.PI * 2;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function farLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The ridges the level draws: all three on high, the middle one on low, none on lite. */
export const ridgesFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? RIDGES.filter((_, i) => i === 1) : [...RIDGES]);

/** A ridge's ring point at an angle (0 = north, -z): x east, z south. */
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: Math.sin(a) * h.r, z: -Math.cos(a) * h.r });

/** How far an angle is from due north (0 at north, 1 at south): the gate's sky is kept freer. */
const awayFromNorth = (/** @type {number} */ a) => 0.5 - 0.5 * Math.cos(a);

/** The crest's height (m, above the ground) of one ridge at an angle: a slow swell and two quicker ones (no spikes), a little lower right behind the north gate, never the same twice. */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.6 * Math.sin(a * 2 + p1) + 0.28 * Math.sin(a * 5 + p2) + 0.12 * Math.sin(a * 9 + p3));
  const free = Math.min(1, awayFromNorth(a) * 3); // 0 right at north, 1 beyond about 30 degrees
  const lo = h.lo * (0.7 + 0.3 * free), hi = h.lo + (h.hi - h.lo) * (0.5 + 0.5 * free);
  return (lo + (hi - lo) * Math.min(1, Math.max(0, w))) * (1 + 0.7 * awayFromNorth(a) ** 2); // taller to the south, where the open meadow shows them over the kerb
}

/** The round copses of one ridge as plain numbers: where each stands (angle), how wide (m) and its shade. Never in the gate's direction. */
export function copsePlan(/** @type {typeof RIDGES[number]} */ h) {
  const out = [];
  for (let i = 0; i < h.copses; i++) {
    const a = ((i + 0.2 + hash01(h.seed, i, 31) * 0.6) / h.copses) * TAU;
    if (awayFromNorth(a) < 0.04) continue; // keep the sky behind the gate clear
    out.push({ a, w: 4 + hash01(h.seed, i, 32) * 3, tone: 0.82 + hash01(h.seed, i, 33) * 0.2 });
  }
  return out;
}

const _a = new THREE.Color(), _b = new THREE.Color(), _haze = new THREE.Color(), _gold = new THREE.Color(), _dark = new THREE.Color();

/** The ridges as one geometry (vertex colours): per ring a crest row, a mid row (where the haze deepens: pale field patches show here) and a foot row sunk in the haze; round half-dome copses stand on the nearest two crests. */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges, /** @type {boolean} */ dusk = false) {
  _haze.setHex(dusk ? HAZE.dusk : HAZE.day);
  _gold.setHex(dusk ? 0x8a7a70 : 0xc9c586);
  _dark.setHex(dusk ? 0x3c3c4a : 0x4f7a48);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i % SEGS / SEGS) * TAU, { x, z } = ringAt(h, a), crest = crestAt(h, a);
      const patch = 0.95 + hash01(h.seed, Math.floor(i / 3), 7) * 0.1; // soft patches of darker and lighter fields, three steps wide
      _a.setHex(dusk ? h.dusk : h.hex).multiplyScalar(patch).lerp(_haze, h.haze); // the crest: pasture, then the haze
      _b.copy(_a).lerp(_gold, hash01(h.seed, Math.floor(i / 2), 9) > 0.55 ? 0.35 : 0.08).lerp(_haze, 0.4); // the mid row (near the ground): ripe fields among the green, the haze deepening
      pos.push(x, crest, z, x, crest * 0.25, z, x, -BASE_DROP, z);
      col.push(_a.r, _a.g, _a.b, _b.r, _b.g, _b.b, _haze.r, _haze.g, _haze.b);
    }
    for (let i = 0; i < SEGS; i++) {
      const c = first + i * 3, n = c + 3;
      idx.push(c, n, c + 1, n, n + 1, c + 1, c + 1, n + 1, c + 2, n + 1, n + 2, c + 2);
    }
  }
  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  base.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  base.setIndex(idx);
  const parts = [base.toNonIndexed()];
  for (const h of ridges) {
    for (const c of copsePlan(h)) {
      const { x, z } = ringAt(h, c.a), y = crestAt(h, c.a) - c.w * 0.18;
      const g = new THREE.SphereGeometry(1, 7, 3, 0, TAU, 0, Math.PI / 2).toNonIndexed(), q = g.attributes.position, cl = [];
      _a.setHex(dusk ? 0x2c3238 : 0x5f8a58).multiplyScalar(c.tone).lerp(_dark, 0.3).lerp(_haze, h.haze * 0.5);
      _b.copy(_a).lerp(_haze, 0.25);
      const rot = Math.cos(c.a), rotz = Math.sin(c.a);
      for (let i = 0; i < q.count; i++) {
        const px = q.getX(i) * c.w * 1.25, py = q.getY(i) * c.w * 0.6, pz = q.getZ(i) * c.w * 0.9;
        q.setXYZ(i, x + px * rot + pz * rotz, y + py, z - px * rotz + pz * rot);
        const t = q.getY(i) > y + c.w * 0.3 ? _a : _b; // the crown a little darker than the skirt
        cl.push(t.r, t.g, t.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
      parts.push(g);
    }
  }
  return merge(parts);
}

/** Joins non-indexed position + colour geometries into one. */
function merge(/** @type {THREE.BufferGeometry[]} */ parts) {
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(/** @type {Float32Array} */ (g.attributes.position.array), o * 3);
    col.set(/** @type {Float32Array} */ (g.attributes.color.array), o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

/** The clouds, as plain numbers: where each rides (angle round the ring, ring radius, height) and the puffs it is made of (offset along it, rise, size). Mostly in the north half, where a child looks. */
export function cloudPlan(/** @type {string} */ level) {
  if (level === 'lite') return [];
  const out = [];
  const AT = [-0.95, 0.25, 1.15, 3.0]; // radians from north: two in view from the landing, one east, one over the south meadow
  for (let i = 0; i < AT.length; i++) {
    const a = AT[i] + (hash01(i, 3, 81) - 0.5) * 0.3, r = 245 + (i % 2) * 12;
    const { x, z } = ringAt({ r }, a);
    const len = 30 + hash01(i, 7, 83) * 16;
    const puffs = [-0.42, 0, 0.42].map((u, k) => ({ u: u * len, rise: [0.7, 1.4, 0.8][k] * (1 + hash01(i, k, 84) * 0.3), s: [7.5, 10.5, 7.8][k] * (0.88 + hash01(i, k, 85) * 0.24) }));
    out.push({ a, r, x, z, y: (i === 3 ? 44 : 27) + hash01(i, 6, 82) * 6, /* the southern hills stand taller, so that cloud rides higher */ puffs });
  }
  return level === 'low' ? out.filter((_, i) => i % 2 === 0) : out;
}

/** The clouds as one geometry (vertex colours): each a row of round puffs sharing one flat, soft blue-grey base, bright and a little warm on top. */
export function cloudGeometry(/** @type {ReturnType<typeof cloudPlan>} */ plan, /** @type {boolean} */ dusk = false) {
  /** @type {number[]} */ const pos = [], col = [];
  const top = new THREE.Color(dusk ? 0xe8b4a0 : 0xfffaf0), under = new THREE.Color(dusk ? 0x9a8a9c : 0xe6e9e8);
  for (const c of plan) {
    const cos = Math.cos(c.a), sin = Math.sin(c.a);
    for (const p of c.puffs) {
      const g = new THREE.SphereGeometry(1, 8, 5).toNonIndexed(), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const lx = q.getX(i) * p.s * 1.3, ly = Math.max(q.getY(i), -0.22) * p.s * 0.72 + p.rise * 2.2, lz = q.getZ(i) * p.s * 0.9; // wide and round, with one flat underside
        const t = Math.min(1, Math.max(0, (ly - p.rise * 2.2 + 0.16 * p.s) / (0.9 * p.s)));
        _a.copy(under).lerp(top, t * t * (3 - 2 * t));
        const ox = lx + p.u;
        pos.push(c.x + ox * cos + lz * sin, c.y + ly, c.z + ox * sin - lz * cos);
        col.push(_a.r, _a.g, _a.b);
      }
      g.dispose();
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

const SHADE_GLSL = `
uniform float uCloudT;
varying vec2 vCloudXZ;
float cloudField(vec2 p, float t) {
  vec2 q = p - vec2(${SHADE.drift[0].toFixed(2)}, ${SHADE.drift[1].toFixed(2)}) * t;
  float a = sin(q.x * 0.3 + sin(q.y * 0.2) * 1.7) * sin(q.y * 0.26 - q.x * 0.1 + 1.3);
  float b = sin(q.x * 0.5 + 2.0) * sin(q.y * 0.45 - 0.7);
  return a * 0.75 + b * 0.25;
}
vec3 cloudShade(vec2 p, float t) {
  float c = smoothstep(-0.12, 0.24, cloudField(p, t));
  return mix(vec3(${SHADE.lit.join(', ')}), vec3(${SHADE.cool.join(', ')}), c);
}`;

/** Lets one lit material take the cloud shadows: its colour is multiplied by a soft moving pattern of the ground's own (x, z). No extra mesh, no texture. Chains any earlier shader edit. */
export function takeCloudShade(/** @type {THREE.Material} */ mat, /** @type {{ value: number }} */ clock) {
  const prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    sh.uniforms.uCloudT = clock;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCloudXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloudXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${SHADE_GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= cloudShade(vCloudXZ, uCloudT);');
  };
  mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : ''}|garden-cloudshade`;
  mat.needsUpdate = true;
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the far view to the garden's life: the ridges and clouds into the scene, the shadows onto the lawn and the paths, and their clock into the life's update. Returns the same life, grown. */
export function addFarView(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier, dusk?: boolean }} */ ctx) {
  const scene = ctx?.scene, level = farLevel(ctx?.tier), dusk = !!ctx?.dusk;
  const still = !!ctx?.reducedMotion;
  const clock = { value: STILL_T };
  const state = { level, ridges: 0, clouds: 0, triangles: 0, t: clock.value, spin: 0, shaded: 0 };
  const made = /** @type {THREE.Mesh[]} */ ([]);
  /** @type {THREE.Mesh | null} */ let clouds = null;
  if (scene && level !== 'lite') {
    const ridges = ridgesFor(level), plan = cloudPlan(level);
    const mk = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
      m.name = name;
      m.frustumCulled = false; // a ring round the whole garden
      m.castShadow = false; m.receiveShadow = false;
      Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
      scene.add(m);
      made.push(m);
      return m;
    };
    mk('garden:far-ridges', ridgeGeometry(ridges, dusk));
    clouds = mk('garden:far-clouds', cloudGeometry(plan, dusk));
    state.ridges = ridges.length; state.clouds = plan.length;
    for (const m of made) state.triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    /** @type {Set<THREE.Material>} */ const shaded = new Set();
    const box = new THREE.Box3();
    scene.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh || made.includes(m) || Array.isArray(m.material) || shaded.has(m.material)) return;
      // the lawns, and the flat paths lying on them (nothing standing: no bounding box above ankle height)
      if (m.userData.ground !== true && box.setFromObject(m).max.y > 0.06) return;
      shaded.add(m.material);
      takeCloudShade(m.material, clock);
    });
    state.shaded = shaded.size;
  }
  const base = life.update;
  /** Moves the clouds' ring and the shadows' drift by the life's own clock; held still under reduced motion. */
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    base(dt, t, cat);
    if (!still && level !== 'lite') {
      clock.value += Math.min(dt, 0.1);
      state.spin = (clock.value - STILL_T) * 0.0025;
    }
    state.t = clock.value;
    if (clouds) clouds.rotation.y = state.spin; // the clouds drift slowly round the ring
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    update,
    far: state,
    dispose() { for (const m of made) { scene?.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } made.length = 0; dispose(); },
  });
}
