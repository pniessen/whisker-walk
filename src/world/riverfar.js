// THE RIVER AND MARSHES: THE FAR VIEW AND THE AIR (a beauty pass). Beyond the marsh's own low horizon hills stand three soft ridges of the wider river country (low wooded rises of willow, alder and pine over a flood plain, as a lowland river
// runs between them), each paler and bluer than the one in front and every one faded into the pale haze at its foot (the colours are painted in: the game's fog is too short to reach them). The north-east, where the lake opens out to the
// island and the sky's best colour, is kept low so the water's far shore stays open. A few flat-bottomed round clouds ride above. The cloud shadows over the marsh are the River's own (moorshade.js). Look only: TWO merged non-casting meshes (the ridges,
// the clouds), no collider, no light, no texture, no words; every ridge lies more than 100 m beyond the 100 x 100 m walk, so none sits on a path, a job spot or a story point. Seeded by hash01 only. Reduced motion holds one pleasant frame.
// LOW keeps the middle ridge and half the clouds, LITE (bare, rung 7 or more) none of it. Built by river.js's life hook (a lazy stage: the River itself loads on demand); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */

/** The three ridges, nearest first: ring radius (m), crest range above the ground (m), how far toward the haze each is painted, its colour and its seed. The game camera sees to 300 m. */
export const RIDGES = Object.freeze([
  Object.freeze({ r: 150, lo: 7, hi: 13, haze: 0.1, hex: 0x6a9468, seed: 41 }),
  Object.freeze({ r: 190, lo: 10, hi: 18, haze: 0.28, hex: 0x799f90, seed: 43 }),
  Object.freeze({ r: 230, lo: 13, hi: 23, haze: 0.36, hex: 0x86a4b8, seed: 47 }),
]);
export const SEGS = 72; // 5 degrees a step round the ring
export const BASE_DROP = 4; // each ridge's foot is sunk this far below the ground
const HAZE = 0xdde8dc; // the sky's horizon colour (river.js applySky)
const TAU = Math.PI * 2;

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function farLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The ridges the level draws: all three on high, the middle one on low, none on lite. */
export const ridgesFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? RIDGES.filter((_, i) => i === 1) : [...RIDGES]);

/** A ring point at an angle (0 = north, -z): x east, z south. The ring is a little longer north and south (20 m). */
export const ringAt = (/** @type {{ r: number }} */ h, /** @type {number} */ a) => ({ x: Math.sin(a) * h.r, z: -Math.cos(a) * (h.r + 20) });

/** How open the lake side is at an angle: 0 right over the north-east (the lake and its island), 1 well away from it. */
const awayFromLake = (/** @type {number} */ a) => {
  const d = Math.abs(Math.atan2(Math.sin(a - 0.7), Math.cos(a - 0.7))); // angle off the north-north-east, 0..pi
  return Math.min(1, Math.max(0, (d - 0.15) / 0.65));
};

/** The crest's height (m, above the ground) of one ridge at an angle: a slow swell and two quicker ones, low over the lake's side, never the same twice. */
export function crestAt(/** @type {typeof RIDGES[number]} */ h, /** @type {number} */ a) {
  const p1 = hash01(h.seed, 1, 5) * TAU, p2 = hash01(h.seed, 2, 5) * TAU, p3 = hash01(h.seed, 3, 5) * TAU;
  const w = 0.5 + 0.5 * (0.6 * Math.sin(a * 2 + p1) + 0.28 * Math.sin(a * 5 + p2) + 0.12 * Math.sin(a * 8 + p3)); // soft: no quick spikes
  const free = awayFromLake(a);
  const lo = h.lo * (0.3 + 0.7 * free), hi = h.lo + (h.hi - h.lo) * free;
  return lo + (hi - lo) * Math.min(1, Math.max(0, w));
}

const _a = new THREE.Color(), _b = new THREE.Color(), _haze = new THREE.Color(), _dark = new THREE.Color();

/** The ridges as one geometry (vertex colours): per ring a crest row, a mid row (where the haze deepens) and a foot row sunk in the haze. Patches of darker pine and alder along the first two crests. */
export function ridgeGeometry(/** @type {readonly typeof RIDGES[number][]} */ ridges) {
  _haze.setHex(HAZE);
  _dark.setHex(0x4f7058);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (const h of ridges) {
    const first = pos.length / 3;
    for (let i = 0; i <= SEGS; i++) {
      const a = (i % SEGS / SEGS) * TAU, { x, z } = ringAt(h, a), crest = crestAt(h, a);
      const patch = 0.94 + hash01(h.seed, Math.floor(i / 3), 7) * 0.12; // soft patches of darker and lighter woodland, three steps wide
      _a.setHex(h.hex).multiplyScalar(patch);
      if (h.haze < 0.5 && hash01(h.seed, Math.floor(i / 4), 9) > 0.6) _a.lerp(_dark, 0.22); // a stand of dark pines
      _a.lerp(_haze, h.haze);
      _b.copy(_a).lerp(_haze, 0.12); // the mid row: a little hazier
      pos.push(x, crest, z, x, crest * 0.45, z, x, -BASE_DROP, z);
      col.push(_a.r, _a.g, _a.b, _b.r, _b.g, _b.b, _haze.r, _haze.g, _haze.b);
    }
    for (let i = 0; i < SEGS; i++) {
      const c = first + i * 3, n = c + 3;
      idx.push(c, n, c + 1, n, n + 1, c + 1, c + 1, n + 1, c + 2, n + 1, n + 2, c + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** The clouds, as plain numbers: where each rides (angle round the ring, ring radius, height) and the puffs it is made of (offset along it, rise, size). */
export function cloudPlan(/** @type {string} */ level) {
  if (level === 'lite') return [];
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5 + hash01(i, 3, 91) * 0.6, r = 200 + (i % 2) * 14;
    const { x, z } = ringAt({ r }, a);
    const len = 34 + hash01(i, 7, 93) * 22;
    const puffs = [-0.5, -0.2, 0.15, 0.5].map((u, k) => ({ u: u * len, rise: [0.6, 1.5, 1.7, 0.7][k] * (1 + hash01(i, k, 94) * 0.3), s: [7, 11, 12.5, 7.5][k] * (0.85 + hash01(i, k, 95) * 0.3) }));
    out.push({ a, r, x, z, y: 40 + hash01(i, 6, 92) * 14, puffs });
  }
  return level === 'low' ? out.filter((_, i) => i % 2 === 0) : out;
}

/** The clouds as one geometry (vertex colours): each a row of round puffs sharing one flat, soft blue-grey base, bright and a little warm on top. */
export function cloudGeometry(/** @type {ReturnType<typeof cloudPlan>} */ plan) {
  /** @type {number[]} */ const pos = [], col = [];
  const top = new THREE.Color(0xfffaf0).multiplyScalar(1.45), under = new THREE.Color(0xf0f2f0).multiplyScalar(1.2);
  for (const c of plan) {
    const cos = Math.cos(c.a), sin = Math.sin(c.a);
    for (const p of c.puffs) {
      const g = new THREE.SphereGeometry(1, 9, 6).toNonIndexed(), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const lx = q.getX(i) * p.s * 1.3, ly = Math.max(q.getY(i), -0.22) * p.s * 0.72 + p.rise * 2.2, lz = q.getZ(i) * p.s * 0.9; // wide and round, with one flat underside
        const t = Math.min(1, Math.max(0, (ly - p.rise * 2.2 + 0.16 * p.s) / (0.9 * p.s)));
        _a.copy(under).lerp(top, t * t * (3 - 2 * t));
        const ox = lx + p.u; // along the ring's tangent (cos a, sin a)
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

/** @typedef {{ update: (dt: number, t: number, cat?: unknown) => void, dispose: () => void } & Record<string, unknown>} Life */
/** Adds the far view to the marsh's life: the ridges and clouds into the scene, the clouds' slow drift into the life's update. Returns the same life, grown. */
export function addFarView(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier } | undefined} */ ctx) {
  const scene = ctx?.scene, level = farLevel(ctx?.tier);
  const still = !!ctx?.reducedMotion;
  const state = { level, ridges: 0, clouds: 0, triangles: 0, spin: 0 };
  const made = /** @type {THREE.Mesh[]} */ ([]);
  /** @type {THREE.Mesh | null} */ let clouds = null;
  if (scene && level !== 'lite') {
    const ridges = ridgesFor(level), plan = cloudPlan(level);
    const mk = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ geo) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
      m.name = name;
      m.frustumCulled = false; // a ring round the whole walk
      m.castShadow = false; m.receiveShadow = false;
      Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
      scene.add(m);
      made.push(m);
      return m;
    };
    mk('river:far-ridges', ridgeGeometry(ridges));
    clouds = mk('river:far-clouds', cloudGeometry(plan));
    state.ridges = ridges.length; state.clouds = plan.length;
    for (const m of made) state.triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  }
  const base = life.update;
  /** Drifts the clouds' ring by the life's own clock; held still under reduced motion. */
  function update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ cat) {
    base(dt, t, cat);
    if (!still && level !== 'lite') state.spin += Math.min(dt, 0.1) * 0.0025;
    if (clouds) clouds.rotation.y = state.spin; // the clouds drift slowly round the ring
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    update,
    far: state,
    dispose() { for (const m of made) { scene?.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); } made.length = 0; dispose(); },
  });
}
