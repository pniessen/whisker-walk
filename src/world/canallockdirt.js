// =============================================================================
// CANAL LOCK: GROUND TEXTURE, THE DRAWING (beauty pass; the plan is canallockdirtplan.js). Two merged meshes, two draw calls, no light, no collider, nothing moves (so reduced motion is the same still frame):
//   * canallock:dirt, flat and low (a hand's breadth over the ground, every vertex on the ground's own height): the trodden earth of the paths spilling onto the grass, the patches of turf of other tones, the bare earth
//     and willow leaves at a willow's foot, and the flints and chippings of the towpath. Each patch is a ragged fan whose rim is painted the colour of the ground it lies on, so it blends in (opaque: nothing see-through);
//   * canallock:tufts, double-sided: clumps of meadow grass (blades dark at the foot, pale at the tip) and a few stems gone to seed.
// Part of the lazy stage (canallockstageb.js draws it with the place, the tier read from build()'s water.quality); nothing here runs at start-up. Draws no random number (the plan's seeded stream) and reads no clock.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { canalLockGroundTint } from './canallock.js';
import { smoothstep } from './dressing.js';
import { dirtLevel, dirtPlan } from './canallockdirtplan.js';

const GRASS = 0x78985f; // the meadow's grey-green (canallock.js, canallockbuild.js)
const EARTH = [0x8d7658, 0x7b6650, 0xa29272]; // trodden earth: packed, damp, dusty
const TURF = [0x6a8c4f, 0xa6a468, 0xa3b86a, 0x8d7a5c]; // lush, dry, clover-pale, bare
const LEAF = [0xa89b4e, 0x9c7a3e, 0x7a5a30]; // willow leaves: fresh-yellow, tan, brown
const FLINT = [0x8a8f90, 0xb0a688, 0x8a7458, 0x595d60]; // grey flint, cream limestone, warm gravel, dark flint
const BLADE = [0x6f9a4f, 0x93a95a, 0xb3a566]; // green, yellow-green, dry
const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);

const _a = new THREE.Color(), _b = new THREE.Color(), _e = new THREE.Color();
/** The colour of the ground itself at (x, z), into `out`: the meadow's tint over the grass (the terrace is plain grass), and the path's earth where the path (or its worn edge) is. */
function ground(/** @type {number} */ x, /** @type {number} */ z, /** @type {THREE.Color} */ out, fade = 0.5) {
  out.setHex(GRASS);
  if (gy(x, z) < 0.2) { const t = canalLockGroundTint(x, z); out.r *= t[0]; out.g *= t[1]; out.b *= t[2]; }
  _e.setHex(P.LOOK.earth);
  return out.lerp(_e, 1 - smoothstep(-0.1, fade, P.pathGap(x, z)));
}

/** A geometry's buffers, built triangle by triangle. */
function sink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const nor = [];
  const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3();
  return {
    /** A triangle a, b, c ([x, y, z]) with its three colours; `up` winds it to face up, else it faces away from `centre`. */
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {THREE.Color[]} */ k, /** @type {number[] | null} */ centre = null, /** @type {number[] | null} */ fixed = null) {
      v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); w.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); n.crossVectors(v, w).normalize();
      const flip = centre ? n.x * (a[0] - centre[0]) + n.y * (a[1] - centre[1]) + n.z * (a[2] - centre[2]) < 0 : n.y < 0;
      const [p, q, r, kp, kq, kr] = flip ? [a, c, b, k[0], k[2], k[1]] : [a, b, c, k[0], k[1], k[2]];
      if (flip) n.negate();
      if (fixed) n.set(fixed[0], fixed[1], fixed[2]);
      for (const [pt, kc] of [[p, kp], [q, kq], [r, kr]]) { pos.push(.../** @type {number[]} */ (pt)); col.push(/** @type {THREE.Color} */ (kc).r, /** @type {THREE.Color} */ (kc).g, /** @type {THREE.Color} */ (kc).b); nor.push(n.x, n.y, n.z); }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      return g;
    },
  };
}

/** A ragged fan on the ground at (x, z): rim colour = the ground's, centre colour = `mid`. `stretch` lengthens it along `yaw`. */
function fan(/** @type {ReturnType<typeof sink>} */ s, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number[]} */ ring, /** @type {number} */ yaw, /** @type {number} */ stretch, /** @type {number} */ lift, /** @type {(c: THREE.Color) => void} */ mid, fade = 0.5) {
  const n = ring.length, cy = gy(x, z) + lift, centre = [x, cy, z], cc = ground(x, z, new THREE.Color(), fade);
  mid(cc);
  const rim = ring.map((k, i) => {
    const a = (i / n) * Math.PI * 2, lx = Math.cos(a) * r * k * stretch, lz = Math.sin(a) * r * k;
    const vx = x + lx * Math.cos(yaw) - lz * Math.sin(yaw), vz = z + lx * Math.sin(yaw) + lz * Math.cos(yaw);
    return { p: [vx, gy(vx, vz) + lift, vz], c: ground(vx, vz, new THREE.Color(), fade) };
  });
  for (let i = 0; i < n; i++) { const a = rim[i], b = rim[(i + 1) % n]; s.tri(centre, a.p, b.p, [cc, a.c, b.c], null, [0, 1, 0]); }
}

/** A pebble: a three-sided bipyramid, squashed, half sunk in the ground. */
function stone(/** @type {ReturnType<typeof sink>} */ s, /** @type {{ x: number, z: number, r: number, yaw: number, tone: number, flat: number }} */ o) {
  const y = gy(o.x, o.z), base = new THREE.Color(FLINT[o.tone]);
  const top = base.clone().multiplyScalar(1.06), low = base.clone().multiplyScalar(0.72);
  const eq = [0, 1, 2].map((i) => { const a = o.yaw + (i / 3) * Math.PI * 2, k = 0.85 + 0.3 * ((i * 7 + o.tone) % 3) / 2; return [o.x + Math.cos(a) * o.r * k, y + 0.01, o.z + Math.sin(a) * o.r * k]; });
  const apex = [o.x + o.r * 0.1, y + o.r * o.flat * 1.4, o.z], bottom = [o.x, y - o.r * 0.5, o.z], c = [o.x, y + o.r * 0.2, o.z];
  for (let i = 0; i < 3; i++) {
    const a = eq[i], b = eq[(i + 1) % 3];
    s.tri(a, b, apex, [base, base, top], c);
    s.tri(a, b, bottom, [low, low, low], c);
  }
}

/** A gravel fleck: a small chip lying flat, two triangles. */
function fleck(/** @type {ReturnType<typeof sink>} */ s, /** @type {{ x: number, z: number, r: number, yaw: number, tone: number }} */ o) {
  const y = gy(o.x, o.z) + 0.04, col = new THREE.Color(FLINT[o.tone]).multiplyScalar(0.8 + 0.25 * ((o.yaw * 7) % 1)), ca = Math.cos(o.yaw), sa = Math.sin(o.yaw);
  const at = (/** @type {number} */ u, /** @type {number} */ v) => [o.x + u * ca - v * sa, y, o.z + u * sa + v * ca];
  const a = at(o.r, 0), b = at(0, o.r * 0.7), c = at(-o.r * 0.9, 0), d = at(0, -o.r * 0.8);
  s.tri(a, b, c, [col, col, col], null, [0, 1, 0]);
  s.tri(a, c, d, [col, col, col], null, [0, 1, 0]);
}

/** A willow leaf: a long thin kite lying nearly flat. */
function leaf(/** @type {ReturnType<typeof sink>} */ s, /** @type {{ x: number, z: number, yaw: number, s: number, tone: number }} */ o) {
  const y = gy(o.x, o.z) + 0.045, L = 0.18 * o.s, W = 0.05 * o.s, ca = Math.cos(o.yaw), sa = Math.sin(o.yaw), col = new THREE.Color(LEAF[o.tone]);
  const at = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ h) => [o.x + u * ca - v * sa, y + h, o.z + u * sa + v * ca];
  const t = at(L / 2, 0, 0.012), l = at(-L * 0.1, -W, 0), r = at(-L * 0.1, W, 0.01), e = at(-L / 2, 0, 0.004);
  s.tri(t, l, r, [col, col, col], null, [0, 1, 0]);
  s.tri(l, e, r, [col, col, col], null, [0, 1, 0]);
}

/** A clump of grass: six blades round a point (two of them tall stems with a seed head when `seed`), dark at the foot, pale at the tip, leaning outward and curling. */
function tuft(/** @type {ReturnType<typeof sink>} */ s, /** @type {{ x: number, z: number, h: number, yaw: number, tone: number, seed: boolean }} */ o) {
  const y = gy(o.x, o.z) - 0.01, g = ground(o.x, o.z, new THREE.Color());
  const foot = new THREE.Color(BLADE[o.tone]).lerp(g, 0.3).multiplyScalar(0.78), tip = new THREE.Color(BLADE[o.tone]).lerp(g, 0.1).multiplyScalar(1.3), head = new THREE.Color(0xc4a768);
  for (let i = 0; i < 6; i++) {
    const a = o.yaw + (i / 6) * Math.PI * 2 + (i % 2) * 0.3, stem = o.seed && i < 2, h = o.h * (stem ? 1.9 : 0.7 + 0.4 * ((i * 5) % 3) / 2), lean = (stem ? 0.12 : 0.28) + 0.1 * (i % 3);
    const bx = o.x + Math.cos(a) * 0.04, bz = o.z + Math.sin(a) * 0.04, wx = -Math.sin(a) * (stem ? 0.012 : 0.026), wz = Math.cos(a) * (stem ? 0.012 : 0.026);
    const tx = bx + Math.cos(a) * h * lean, tz = bz + Math.sin(a) * h * lean;
    s.tri([bx - wx, y, bz - wz], [bx + wx, y, bz + wz], [tx, y + h, tz], [foot, foot, stem ? head : tip], null, [0, 1, 0]);
  }
}

/** The two geometries of a plan. */
export function dirtGeometries(/** @type {ReturnType<typeof dirtPlan>} */ plan) {
  const flat = sink(), blades = sink();
  const toward = (/** @type {number} */ hex, /** @type {number} */ t) => (/** @type {THREE.Color} */ c) => { c.lerp(_b.setHex(hex), t); };
  for (const p of plan.mottles) {
    const mid = p.tone === 0 ? (/** @type {THREE.Color} */ c) => { c.multiplyScalar(0.82).lerp(_b.setHex(TURF[0]), 0.35); } : toward(TURF[p.tone], p.tone === 3 ? 0.3 : 0.4);
    fan(flat, p.x, p.z, p.r, p.ring, p.yaw, 1, 0.03, mid);
  }
  for (const p of plan.spills) fan(flat, p.x, p.z, p.r, p.ring, p.yaw, p.stretch, 0.05, toward(EARTH[p.tone], 0.55), 0.05);
  for (const p of plan.mud) fan(flat, p.x, p.z, p.r, p.ring, p.yaw, p.stretch, 0.045, toward(0x6a553f, 0.4));
  for (const p of plan.moss) fan(flat, p.x, p.z, p.r, p.ring, p.yaw, 2.2, 0.05, toward(0x4c7040, 0.6));
  for (const p of plan.flecks) fleck(flat, p);
  for (const p of plan.aprons) fan(flat, p.x, p.z, p.r, p.ring, p.yaw, 1, 0.055, toward(0x5e4b38, 0.8));
  for (const p of plan.leaves) leaf(flat, p);
  for (const p of plan.stones) stone(flat, p);
  for (const p of plan.tufts) tuft(blades, p);
  return { flat: flat.geometry(), blades: blades.geometry() };
}

/** Adds the ground texture to the scene: two meshes (dirt, tufts), none at LITE, half at LOW. `quality` is what build() was handed: 'low' or 'high', or a resolveQuality() tier. Returns the meshes. */
export function addGroundTexture(/** @type {THREE.Scene} */ scene, /** @type {string | import('./canallockdirtplan.js').Tier} */ quality) {
  const plan = dirtPlan(dirtLevel(quality));
  if (plan.level === 'lite') return [];
  const { flat, blades } = dirtGeometries(plan);
  const solid = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const grass = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  return /** @type {const} */ ([['canallock:dirt', flat, solid], ['canallock:tufts', blades, grass]]).map(([name, geo, mat]) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = false; m.receiveShadow = true;
    Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
    scene.add(m);
    return m;
  });
}
