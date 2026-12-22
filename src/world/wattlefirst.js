// =============================================================================
// WATTLE CREEK, BEAUTY PASS: THE FIRST VIEW (arrival to the first bend). What a child sees from the Creek Crossing, looking east along the worn track: the tussocks beside it were three pale
// paper spikes each and the dry shrubs looked like green stones, with nothing between the cat and the far gums but bare red earth. Here, in ONE merged, still, non-casting mesh (the one that
// held the tussocks and shrubs, so no draw call is added): the tussocks redrawn as real clumps (nine curved-in blades, a dark foot to a straw tip), the plan's dry shrubs redrawn as two lumpy
// masses with golden wattle blossom (the place's namesake: Acacia, ball-flowers, on red soil), two more wattles beside the track's first stretch, ironstone and quartz pebbles scattered on the
// red earth (a gibber plain), and two shallow wheel ruts down the track (a station track is worn in two lines). All of it is true to a red-earth bush plain with gums: spinifex-like tussocks,
// wattle, ironstone gibber. Placement is seeded (hash01), off every path, collider, pool and the creek bed; no collider, no light, no clock, no random number. Nothing moves, so reduced motion
// shows the same frame. LOW draws about half of what is ADDED, LITE the plain old tussocks and shrubs (never a hole). Part of the lazy stage (wattlestageb.js).
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place, blob, createKit, hollowMaterials } from './hollowkit.js';
import { ribbon } from './dressing.js';
import { creekDist } from './wattleland.js';
import { tierLevel } from './wattlegums.js';
import * as P from './wattleplan.js';

export const FIRST_NAME = 'wattlefirst:soft';
const SEED = 0x51f7;
const _a = new THREE.Color(), _b = new THREE.Color();
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** Recolours a painted geometry from `foot` (its lowest point) to `tip` (its highest): a dark base to a light end. */
function gradient(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ foot, /** @type {number} */ tip, lo = 0, hi = 0) {
  const p = g.attributes.position, c = g.attributes.color;
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
  const span = Math.max(1e-4, y1 - y0);
  _a.setHex(foot);
  _b.setHex(tip);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, lo + (hi - lo) * ((p.getY(i) - y0) / span)));
    c.setXYZ(i, _a.r + (_b.r - _a.r) * t, _a.g + (_b.g - _a.g) * t, _a.b + (_b.b - _a.b) * t);
  }
  return g;
}

/** Paints the upward-facing faces of a geometry gold, a share of them (golden wattle in bloom: the blossom heaped on the top of the bush). */
function bloomTop(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ gold, /** @type {number} */ share, /** @type {number} */ salt) {
  const n = g.attributes.normal, c = g.attributes.color;
  _a.setHex(gold);
  for (let f = 0; f < n.count; f += 3) {
    if (n.getY(f) < 0.42 || hash01(f, salt, SEED + 24) > share) continue;
    const k = 0.78 + 0.22 * hash01(f, salt, SEED + 25);
    for (let v = f; v < f + 3; v++) c.setXYZ(v, _a.r * k + c.getX(v) * (1 - k), _a.g * k + c.getY(v) * (1 - k), _a.b * k + c.getZ(v) * (1 - k) * 0.4);
  }
  return g;
}

/** A blade of grass: a thin three-sided spike leaning `lean` radians away from the clump's centre in direction `dir`, dark at the foot and light at the tip. */
function blade(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ r, /** @type {number} */ lean, /** @type {number} */ dir, /** @type {number} */ foot, /** @type {number} */ tip) {
  const g = new THREE.ConeGeometry(r, h, 3, 1, true).translate(0, h / 2, 0);
  place(g, x, 0, z, { roll: -lean * Math.cos(dir), pitch: lean * Math.sin(dir) });
  return gradient(paint(g, tip), foot, tip);
}

/** The old plain tussock (three leaning four-sided spikes): what LITE keeps. */
function plainTussock(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, s: number, colour: number }} */ t) {
  for (let i = 0; i < 3; i++) {
    const a = hash01(t.x, t.z, 14) * 6.28 + i * 2.1, h = (0.8 + 0.3 * i) * t.s * 1.5;
    out.push(paint(place(new THREE.ConeGeometry(0.2 * t.s * 1.6, h, 4, 1, true).translate(0, h / 2, 0), t.x + Math.cos(a) * 0.12, 0, t.z + Math.sin(a) * 0.12, { roll: Math.cos(a) * 0.35, pitch: Math.sin(a) * 0.35 }), t.colour, hash01(t.x, t.z, 15) - 0.5 + i * 0.3));
  }
}
/** A real clump: `n` thin blades from one root, the tall ones upright in the middle, the outer ones arching out, each dark at the foot and straw at the tip. */
function clump(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, s: number, colour: number }} */ t, /** @type {number} */ n) {
  const r = 0.055 + 0.035 * t.s;
  for (let i = 0; i < n; i++) {
    const k = i / n, a = (i * 2.4 + hash01(t.x, t.z, SEED) * 6.28), ring = i < 2 ? 0 : 0.1 + 0.16 * t.s * k;
    const h = (0.55 + 0.6 * hash01(i, t.x * 3 + t.z, SEED + 1)) * t.s * 1.5 * (1.15 - 0.45 * k);
    const straw = hash01(i, t.z, SEED + 2) < 0.4;
    const foot = new THREE.Color(t.colour).multiplyScalar(0.78).getHex();
    const tip = new THREE.Color(straw ? 0xd2c58c : t.colour).lerp(new THREE.Color(0xe4dcae), 0.3).getHex();
    out.push(blade(t.x + Math.cos(a) * ring, t.z + Math.sin(a) * ring, h, r, 0.1 + 0.5 * k, a, foot, tip));
  }
}

/** A shrub of radius `R`: `nPuff` lumpy leaf masses heaped round a taller middle one, each dark below and lighter on top; `wattle` sets `nBloom` golden balls of blossom on the puffs' tops. */
function shrub(/** @type {THREE.BufferGeometry[]} */ out, /** @type {{ x: number, z: number, s: number, colour: number }} */ s, /** @type {boolean} */ wattle, /** @type {number} */ nPuff, /** @type {number} */ nBloom) {
  const R = 0.7 * s.s * 1.6, y = 0.3 * s.s * 1.6, salt = Math.round(s.x * 10 + s.z), a0 = hash01(s.x, s.z, SEED + 7) * 6.283;
  /** @type {number[][]} */ const tops = [];
  for (let i = 0; i < nPuff; i++) {
    const a = a0 + i * 2.4, d = i === 0 ? 0 : R * (0.5 + 0.2 * hash01(i, salt, SEED + 18)), r = R * (i === 0 ? 0.62 : 0.5 - 0.04 * i), py = y + (i === 0 ? R * 0.28 : -R * 0.05 + R * 0.12 * hash01(i, salt, SEED + 19));
    const leaf = wattle ? [0x5f7d58, 0x6a8a5e, 0x587650][(((i + salt) % 3) + 3) % 3] : s.colour, dark = new THREE.Color(leaf).multiplyScalar(0.74).getHex();
    const cx = s.x + Math.cos(a) * d, cz = s.z + Math.sin(a) * d;
    const puff = gradient(paint(blob(cx, py, cz, r, 71 + i, { detail: 0, squash: 0.8 }), leaf, 0.15 * (i - 1)), dark, leaf, 0, 1.2);
    out.push(wattle ? bloomTop(puff, 0xeec032, 0.7, salt + i) : puff);
    tops.push([cx, py, cz, r]);
  }
  if (wattle) for (let i = 0; i < nBloom; i++) {
    const t = tops[i % tops.length], a = hash01(i, salt, SEED + 3) * 6.283, el = 0.25 + 0.95 * hash01(i, salt, SEED + 4);
    out.push(paint(place(new THREE.OctahedronGeometry(0.1 + 0.035 * hash01(i, salt, SEED + 5), 0), t[0] + Math.cos(a) * t[3] * Math.cos(el) * 0.92, t[1] + t[3] * 0.8 * Math.sin(el), t[2] + Math.sin(a) * t[3] * Math.cos(el) * 0.92), 0xf0c431, hash01(i, salt, SEED + 6) - 0.5));
  }
}

/** May a thing stand at (x, z) with `m` metres to spare? Inside the place, off every path, pool, the creek bed and every collider, and away from the spawn. */
const freeAt = (/** @type {{ x: number, z: number, r: number }[]} */ solid) => (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => {
  const B = P.WATTLE_BOUNDS;
  return x > B.minX + 3 && x < B.maxX - 3 && z > B.minZ + 3 && z < B.maxZ - 3 && P.pathGap(x, z) > m && !P.inWater(x, z) && creekDist(x, z) > 3.8 + m && Math.hypot(x - P.WATTLE_SPAWN.x, z - P.WATTLE_SPAWN.z) > 3 && !solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + m);
};
/** Boxes beside the first stretch of the track where the two extra wattles may stand (north side near, south side further). */
const WATTLE_HOMES = Object.freeze([[-33, -26, -5.5, -2], [-12, -6, 9.5, 12.5]]);
/** The seeded places of the two extra wattles and the pebbles (pure: the contract test reads it). */
export function firstPlaces() {
  const free = freeAt(P.wattleColliders());
  const wattles = WATTLE_HOMES.map(([x0, x1, z0, z1], i) => {
    let x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    for (let k = 0; k < 30; k++) {
      const cx = x0 + hash01(k, i, SEED + 8) * (x1 - x0), cz = z0 + hash01(i, k, SEED + 9) * (z1 - z0);
      if (free(cx, cz, 2.2)) { x = cx; z = cz; break; }
    }
    return { x: round2(x), z: round2(z), s: round2(1.05 + 0.25 * hash01(i, 3, SEED + 10)), colour: 0x7a9566 };
  });
  /** @type {{ x: number, z: number, r: number, colour: number }[]} */
  const pebbles = [];
  const COLOURS = [0x5e4034, 0x7a5240, 0xb08a62, 0xd8ccb4, 0x6b4a3c];
  for (let i = 0; i < 90 && pebbles.length < 9; i++) {
    const x = -37 + hash01(i, 1, SEED + 11) * 33, z = -6 + hash01(i, 2, SEED + 12) * 20;
    if (!free(x, z, 0.5)) continue;
    pebbles.push({ x: round2(x), z: round2(z), r: round2(0.1 + 0.1 * hash01(i, 3, SEED + 13)), colour: COLOURS[Math.floor(hash01(i, 4, SEED + 14) * COLOURS.length)] });
  }
  /** @type {{ x: number, z: number, s: number, colour: number }[]} */
  const minis = [];
  for (let i = 0; i < 160 && minis.length < 22; i++) { // clumps along both edges of the first stretch of the track: the rail that leads the eye in
    const x = -35 + i * 0.37 + hash01(i, 5, SEED + 20) * 1.2, side = i % 2 ? -1 : 1, z = 4 + side * (2.3 + hash01(i, 7, SEED + 22) * 1.6);
    if (x < 18 && free(x, z, 0.5) && !minis.some((m) => Math.hypot(m.x - x, m.z - z) < 2.2)) minis.push({ x: round2(x), z: round2(z), s: round2(0.36 + 0.16 * hash01(i, 8, SEED + 23)), colour: 0xa6b07f });
  }
  for (let i = 0; i < 80 && minis.length < 30; i++) { // and a few further out in the first twelve metres, so the ground at the cat's feet is not bare
    const x = -36 + hash01(i, 9, SEED + 26) * 15, side = i % 2 ? -1 : 1, z = 4 + side * (4.4 + hash01(i, 10, SEED + 27) * 3.6);
    if (free(x, z, 0.6) && !minis.some((m) => Math.hypot(m.x - x, m.z - z) < 2.4)) minis.push({ x: round2(x), z: round2(z), s: round2(0.4 + 0.16 * hash01(i, 11, SEED + 28)), colour: 0xa6b07f });
  }
  return { wattles, pebbles, minis };
}

/** The two wheel ruts down the first stretch of the track (a flat painted pair, a little darker than the sand, wavering a hand's width). */
export function ruts(/** @type {number} */ step) {
  return [-0.78, 0.78].map((off, k) => {
    const pts = [];
    for (let x = -37; x <= 18.5; x += step) pts.push([x, 4 + off + (hash01(Math.round(x * 3), k, SEED + 15) - 0.5) * 0.18]);
    return paint(place(ribbon(pts, 0.13, { salt: 17 + k, wobble: 0.3, step }), 0, 0.034, 0), 0xb9926a);
  });
}

/** The first-view mesh at `level` (1 all, 0.5 about half of what is added, 0 only the plain old tussocks and shrubs), or null. Pure: the same every call. */
export function makeFirst(/** @type {number} */ level) {
  /** @type {THREE.BufferGeometry[]} */ const g = [];
  if (level <= 0) {
    for (const t of P.tussocks()) plainTussock(g, t);
    for (const s of P.shrubs()) g.push(paint(blob(s.x, 0.4 * s.s * 1.6, s.z, 0.7 * s.s * 1.6, 71, { detail: 1, squash: 0.7 }), s.colour, hash01(s.x, s.z, 18) - 0.5));
  } else {
    const full = level >= 1;
    for (const t of P.tussocks()) clump(g, t, full ? 7 : 4);
    const sh = P.shrubs();
    sh.forEach((s, i) => shrub(g, s, hash01(i, 5, SEED + 16) < 0.6, full ? 3 : 2, full ? 5 : 3));
    const { wattles, pebbles, minis } = firstPlaces();
    (full ? minis : minis.filter((_, i) => i % 2 === 0)).forEach((m) => clump(g, m, full ? 4 : 3));
    (full ? wattles : wattles.slice(0, 1)).forEach((w) => shrub(g, w, true, full ? 4 : 3, full ? 9 : 5));
    (full ? pebbles : pebbles.filter((_, i) => i % 3 === 0)).forEach((p, i) => g.push(paint(place(new THREE.OctahedronGeometry(p.r, 0), p.x, p.r * 0.2, p.z, { sy: 0.5, yaw: i * 1.7 }), p.colour, hash01(i, 6, SEED + 17) - 0.5)));
    g.push(...ruts(full ? 1.6 : 3.2));
  }
  const kit = createKit('wattlefirst');
  const mat = hollowMaterials().paint;
  for (const geo of g) kit.put('soft', mat, geo, { noCast: true });
  const m = kit.meshes()[0];
  if (m) m.userData.firstLevel = level;
  return m ?? null;
}

/** Adds the first-view mesh at full detail. */
export function draw(/** @type {THREE.Scene} */ scene) { const m = makeFirst(1); if (m) scene.add(m); }

/** Re-draws it for the tier (the life hook calls it once, when the walk starts): LOW half of what is added, LITE the plain old pieces. */
export function thin(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) if (o.name === FIRST_NAME) { scene.remove(o); /** @type {THREE.Mesh} */ (o).geometry.dispose(); }
  const m = makeFirst(level);
  if (m) scene.add(m);
}
