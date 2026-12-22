// WATTLE CREEK: THE GROUND, textured (beauty pass: ground). The red plain was one smooth gradient: now it has soil that changes from place to place (dark clay-pan, pale wind-drifted dust, rust
// iron-red, stony "gibber" ground), a dusted shoulder and two wheel ruts on the worn track, ironstone stones and chips lying where the dry wind left them, rounded pebbles and curled mud flakes
// in the dry creek bed and round the billabong and the rock pool, and bark strips and gum leaves under the gums. All of it is true of dry Australian plain country: gibber stones on red loam,
// rounded quartz and ironstone pebbles in a sandy creek bed, drying silt that curls into flakes, ghost gums that shed their bark in strips.
// Two merged meshes only (soil decals, stones). The soft patches fade into the ground's own tint at their rim, so they have no edge. No clock, no Math.random: a seeded stream (mulberry32) and
// hash01, so the place is the same every walk. Nothing moves, so reduced motion is the same still frame. Rungs: high all, low about half, lite none. No collider, no light, nothing on a path.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import { lin } from './dressing.js';
import * as P from './wattleplan.js';
import { wattleGroundTint, creekDist } from './wattleland.js';

/** @typedef {{ x: number, y: number, z: number }} V3 */
/** @typedef {[number, number, number]} Rgb */
/** How many of each, on the high rung (low draws about half, lite none). */
export const GROUND_COUNTS = Object.freeze({ patches: 6, blotches: 46, gibber: 6, singles: 12, edgeStones: 32, pebbles: 18, grit: 56, flakesPool: 12, flakesBed: 15, bark: 16, leaves: 30 });
export const GROUND_TRI_CAP = 2500;

const RUNG_SCALE = { high: 1, low: 0.5, lite: 0 };
/** Which rung a walk tier names: lite (no shadow pass), low, or high. */
export const groundRung = (/** @type {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} */ tier) => (!tier ? 'high' : tier.bare || tier.shadows === false || tier.name === 'lite' ? 'lite' : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high');

const L = P.LOOK;
const SAND_LIN = lin(L.sand);
const TEX = 0.93; // the ground's grain map darkens it a little: a patch's rim matches that
const hexLin = (/** @type {number} */ h) => { const c = new THREE.Color(h); return /** @type {Rgb} */ ([c.r, c.g, c.b]); };
const mix = (/** @type {Rgb} */ a, /** @type {Rgb} */ b, /** @type {number} */ t) => /** @type {Rgb} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
const scale = (/** @type {Rgb} */ a, /** @type {number} */ k) => /** @type {Rgb} */ ([a[0] * k, a[1] * k, a[2] * k]);
/** The ground's own colour at (x, z) as the plain draws it (the sand colour times the tint). */
const groundAt = (/** @type {number} */ x, /** @type {number} */ z) => { const t = wattleGroundTint(x, z); return /** @type {Rgb} */ ([SAND_LIN[0] * t[0] * TEX, SAND_LIN[1] * t[1] * TEX, SAND_LIN[2] * t[2] * TEX]); };

/** A small mesh builder: flat triangles with a colour at each corner. `up` faces always point up (a decal); the others face away from `from`. */
function createBuilder() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const col = [];
  let tris = 0;
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
  return {
    get tris() { return tris; },
    /** @param {V3} a @param {V3} b @param {V3} c @param {Rgb} ca @param {Rgb} cb @param {Rgb} cc @param {V3 | null} from */
    tri(a, b, c, ca, cb, cc, from = null) {
      _a.set(b.x - a.x, b.y - a.y, b.z - a.z); _b.set(c.x - a.x, c.y - a.y, c.z - a.z); _n.crossVectors(_a, _b);
      const flip = from ? _n.x * ((a.x + b.x + c.x) / 3 - from.x) + _n.y * ((a.y + b.y + c.y) / 3 - from.y) + _n.z * ((a.z + b.z + c.z) / 3 - from.z) < 0 : _n.y < 0;
      if (flip) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; _n.negate(); }
      if (!from) _n.set(0, 1, 0); else _n.normalize();
      for (const [v, k] of /** @type {[V3, Rgb][]} */ ([[a, ca], [b, cb], [c, cc]])) { pos.push(v.x, v.y, v.z); nor.push(_n.x, _n.y, _n.z); col.push(k[0], k[1], k[2]); }
      tris++;
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeBoundingSphere();
      return g;
    },
  };
}

const solid = P.wattleColliders();
const B = P.WATTLE_BOUNDS;
const pools = [P.BILLABONG, P.ROCK_POOL];
/** Is a piece of radius r at (x, z) clear of the rim, the paths, the colliders, the pools and the spawn? (A path gap of `path` metres is enough.) */
export function clearOf(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, path = 0.15) {
  if (x < B.minX + 2 + r || x > B.maxX - 2 - r || z < B.minZ + 2 + r || z > B.maxZ - 2 - r) return false;
  if (P.pathGap(x, z) < path + r) return false;
  for (const c of solid) if (Math.hypot(x - c.x, z - c.z) < c.r + r + 0.15) return false;
  for (const w of pools) if (Math.hypot((x - w.x) / (w.rx + 0.4 + r), (z - w.z) / (w.rz + 0.4 + r)) < 1) return false;
  if (Math.hypot(x - P.WATTLE_SPAWN.x, z - P.WATTLE_SPAWN.z) < 1.5) return false;
  const L = P.LEANING_ROCK;
  if (Math.abs(x - L.x - 2) < L.w / 2 + 1 + r && Math.abs(z - L.z) < L.d / 2 + 1 + r) return false;
  return true;
}
/** A point to either side of one of the three land tracks, `lo` to `hi` metres out from its centre line: the strips the cat walks along are where the ground is seen. */
function nearTrack(/** @type {() => number} */ rnd, /** @type {number} */ lo, /** @type {number} */ hi) {
  const segs = [P.PATHS[0].segs[0], P.PATHS[0].segs[0], P.PATHS[0].segs[0], P.PATHS[1].segs[0], P.PATHS[1].segs[1], P.PATHS[2].segs[0], P.PATHS[2].segs[1]];
  const early = rnd() < 0.4; // four in ten close to the Crossing, where she starts and sees the plain first
  const [ax, az, bx, bz] = early ? P.PATHS[0].segs[0] : segs[Math.floor(rnd() * segs.length)], len = Math.hypot(bx - ax, bz - az), t = early ? rnd() * 0.4 : rnd(), side = rnd() < 0.5 ? -1 : 1, o = side * (lo + rnd() * (hi - lo));
  return { x: ax + (bx - ax) * t - ((bz - az) / len) * o, z: az + (bz - az) * t + ((bx - ax) / len) * o };
}
const onPlain =(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => creekDist(x, z) > P.CREEK.width / 2 + 0.9 + r;

/** A feathered patch of soil: the ground's own colour at its rim, `target` at its heart, so it has no edge. */
function patch(/** @type {ReturnType<typeof createBuilder>} */ m, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {Rgb} */ target, /** @type {number} */ strength, /** @type {number} */ y, /** @type {number} */ salt, /** @type {((x: number, z: number) => Rgb) | null} */ base = null) {
  const SEG = 8, cs = Math.cos(yaw), sn = Math.sin(yaw), ground = base ?? groundAt;
  const at = (/** @type {number} */ a, /** @type {number} */ k) => {
    const w = 0.8 + 0.4 * hash01(Math.round(a * 10), salt, 3); // a ragged, never-round outline
    const lx = Math.cos(a) * rx * k * w, lz = Math.sin(a) * rz * k * w;
    return { x: cx + lx * cs - lz * sn, y, z: cz + lx * sn + lz * cs };
  };
  const tone = (/** @type {number} */ a, /** @type {number} */ k) => 1 + (hash01(Math.round(a * 10), salt + k, 5) - 0.5) * 0.22; // a mottle in the patch itself
  const c0 = { x: cx, y, z: cz };
  const heart = mix(ground(cx, cz), scale(target, tone(0, 0)), strength);
  /** @type {V3[]} */ const r1 = [], r2 = [];
  /** @type {Rgb[]} */ const k1 = [], k2 = [];
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2 + hash01(i, salt, 6) * 0.3;
    r1.push(at(a, 0.55)); r2.push(at(a, 1));
    k1.push(mix(ground(r1[i].x, r1[i].z), scale(target, tone(a, 1)), strength * 0.78));
    k2.push(ground(r2[i].x, r2[i].z));
  }
  for (let i = 0; i < SEG; i++) {
    const j = (i + 1) % SEG;
    m.tri(c0, r1[i], r1[j], heart, k1[i], k1[j]);
    m.tri(r1[i], r2[i], r2[j], k1[i], k2[i], k2[j]);
    m.tri(r1[i], r2[j], r1[j], k1[i], k2[j], k1[j]);
  }
}

/** A soft blotch: one fan of eight triangles, `target` at its heart fading to the ground's own colour at a ragged rim. Cheap, so there are many: they break the plain's one red into a patchwork of loam. */
function blotch(/** @type {ReturnType<typeof createBuilder>} */ m, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ r, /** @type {number} */ yaw, /** @type {Rgb} */ target, /** @type {number} */ strength, /** @type {number} */ y, /** @type {number} */ salt) {
  const SEG = 8, c0 = { x: cx, y, z: cz }, ring = Array.from({ length: SEG }, (_, i) => {
    const a = yaw + (i / SEG) * Math.PI * 2, w = (0.65 + 0.7 * hash01(i, salt, 8)) * r;
    return { x: cx + Math.cos(a) * w, y, z: cz + Math.sin(a) * w * 0.62 };
  });
  const heart = mix(groundAt(cx, cz), target, strength);
  for (let i = 0; i < SEG; i++) { const p = ring[i], q = ring[(i + 1) % SEG]; m.tri(c0, p, q, heart, groundAt(p.x, p.z), groundAt(q.x, q.z)); }
}

/** A stone lying on the ground: a flat-faced dome, half sunk, in `hex` with a little tone of its own. 15 triangles; a chip is 5. */
function stone(/** @type {ReturnType<typeof createBuilder>} */ m, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ salt, chip = false) {
  const SEG = chip ? 5 : 6, yaw = hash01(x, z, salt) * 6.28, flat = 0.62 + 0.3 * hash01(z, x, salt + 1), long = 1 + 0.5 * hash01(x, salt, z);
  const col = scale(hexLin(hex), 0.88 + 0.24 * hash01(x * 3, z * 3, salt + 2));
  const lit = scale(col, 1.04), dark = scale(col, 0.8);
  const centre = { x, y: -0.02, z };
  const ring = (/** @type {number} */ k, /** @type {number} */ h, /** @type {number} */ s) => Array.from({ length: SEG }, (_, i) => {
    const a = yaw + (i / SEG) * Math.PI * 2, w = (0.78 + 0.44 * hash01(x + i, z, salt + 4 + s)) * k;
    return { x: x + Math.cos(a) * r * w * long, y: h * r * (0.85 + 0.3 * hash01(z + i, x, salt + 9)), z: z + Math.sin(a) * r * w };
  });
  const apex = { x: x + (hash01(x, z, salt + 6) - 0.5) * r * 0.3, y: flat * r * 1.05, z: z + (hash01(z, x, salt + 7) - 0.5) * r * 0.3 };
  if (chip) {
    const base = ring(1, 0, 0);
    for (let i = 0; i < SEG; i++) m.tri(apex, base[i], base[(i + 1) % SEG], lit, dark, col, centre);
    return;
  }
  const mid = ring(0.84, flat * 0.62, 1), base = ring(1, 0, 2);
  for (let i = 0; i < SEG; i++) {
    const j = (i + 1) % SEG;
    m.tri(apex, mid[i], mid[j], lit, col, col, centre);
    m.tri(mid[i], base[i], base[j], col, dark, dark, centre);
    m.tri(mid[i], base[j], mid[j], col, dark, col, centre);
  }
}

/** A curled flake of dried mud: a five-cornered plate with its rim lifted unevenly, pale at the edge. */
function flake(/** @type {ReturnType<typeof createBuilder>} */ m, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ hex, /** @type {number} */ salt) {
  const SEG = 5, yaw = hash01(x, z, salt) * 6.28, col = scale(hexLin(hex), 0.9 + 0.2 * hash01(x, z, salt + 1)), edge = scale(col, 1.22);
  const c0 = { x, y: y + 0.006, z };
  const ring = Array.from({ length: SEG }, (_, i) => {
    const a = yaw + (i / SEG) * Math.PI * 2, w = (0.75 + 0.5 * hash01(x + i, z, salt + 3)) * r;
    return { x: x + Math.cos(a) * w, y: y + 0.008 + 0.03 * hash01(z + i, x, salt + 5) * (i % 2 ? 1 : 0.4), z: z + Math.sin(a) * w * 0.85 };
  });
  for (let i = 0; i < SEG; i++) m.tri(c0, ring[i], ring[(i + 1) % SEG], scale(col, 0.82), edge, edge);
}

/** @typedef {{ x: number, z: number, nx: number, nz: number }} LinePt */
/** A soft band along a line: `S` sections, each a cross-profile (lateral offset `o`, strength `s`, colour `c`) that fades to `rimAt` and narrows toward both ends, so it begins and ends without an edge. */
function band(/** @type {ReturnType<typeof createBuilder>} */ m, /** @type {(t: number) => LinePt} */ line, /** @type {number} */ S, /** @type {{ o: number, s: number, c?: Rgb }[]} */ prof, /** @type {number} */ y, /** @type {(x: number, z: number) => Rgb} */ rimAt) {
  /** @type {{ v: V3, k: Rgb }[] | null} */ let prev = null;
  for (let i = 0; i <= S; i++) {
    const t = i / S, e = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.7), p = line(t);
    const row = prof.map(({ o, s, c }) => { const lo = o * (0.35 + 0.65 * e), x = p.x + p.nx * lo, z = p.z + p.nz * lo; return { v: { x, y, z }, k: c ? mix(rimAt(x, z), c, s * e) : rimAt(x, z) }; });
    if (prev) for (let j = 0; j + 1 < row.length; j++) { const a = prev[j], b = prev[j + 1], c = row[j + 1], d = row[j]; m.tri(a.v, b.v, c.v, a.k, b.k, c.k); m.tri(a.v, c.v, d.v, a.k, c.k, d.k); }
    prev = row;
  }
}
const TRAIL = hexLin(0xc99a74);
const trailAt = () => scale(TRAIL, 1.04);

/** The worn track (the long first one, the Crossing to the Station fork): two wheel ruts and a pale crown in dashes, and a dusted shoulder either side, each dash fading in and out. */
function track(/** @type {ReturnType<typeof createBuilder>} */ soil, /** @type {number} */ k) {
  const g = P.PATHS[0], [x0, z0, x1] = g.segs[0], half = g.w / 2, step = k < 1 ? 28 : 14;
  const along = (/** @type {number} */ off, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ salt) => (/** @type {number} */ t) => {
    const x = a + (b - a) * t, w = 0.1 * Math.sin(x * 0.37 + salt) + 0.08 * (hash01(Math.round(x), salt, 1) - 0.5);
    return { x, z: z0 + off + w, nx: 0, nz: 1 };
  };
  const rut = hexLin(0x9c6844), crown = hexLin(0xf0dcb4), dust = hexLin(0xe0ac80), dry = hexLin(0xe9c9a0);
  for (let a = x0 + 9, i = 0; a < x1 - 4; a += step, i++) {
    const b = Math.min(x1 - 1, a + step - 0.5), S = Math.max(3, Math.round((b - a) / 3.2));
    for (const side of [-1, 1]) {
      band(soil, along(side * 0.8, a + (side > 0 ? 1.5 : 0), b + (side > 0 ? 1.5 : 0), i * 3 + side), S, [{ o: -0.3, s: 0 }, { o: -0.12, s: 0.7, c: rut }, { o: 0.12, s: 0.8, c: rut }, { o: 0.3, s: 0 }], 0.034, trailAt); // the wheel ruts: trodden down, redder, a little darker
      band(soil, along(side * (half + 0.15), a + 2, b + 2, i * 5 + side), S, [{ o: 0, s: 0 }, { o: side * 0.3, s: 0.35, c: dry }, { o: side * 0.7, s: 0.25, c: dust }, { o: side * (1.2 + 0.6 * hash01(i, side, 9)), s: 0 }], 0.03, groundAt); // the shoulder: pale sand banked along the edge, melting into the plain
    }
    band(soil, along(0.0, a + 1, b + 1, i * 7), S, [{ o: -0.5, s: 0 }, { o: 0, s: 0.38, c: crown }, { o: 0.5, s: 0 }], 0.036, trailAt); // the crown between the ruts, ground to fine pale dust
  }
}

/** Builds the ground's two meshes into `scene` and returns { group, tris, meshes, dispose }. rung: 'high' | 'low' | 'lite'. */
export function createWattleGround(/** @type {{ scene: THREE.Object3D, tier?: Parameters<typeof groundRung>[0], reducedMotion?: boolean }} */ ctx) {
  const rung = groundRung(ctx.tier), k = RUNG_SCALE[rung], N = (/** @type {number} */ v) => Math.round(v * k);
  const group = new THREE.Group();
  group.name = 'wattle:ground';
  ctx.scene.add(group);
  const soil = createBuilder(), rocks = createBuilder();
  /** @type {{ x: number, z: number, r: number, kind: string }[]} */ const placed = [];
  const spot = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ kind) => { placed.push({ x, z, r, kind }); return true; };
  const apart = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {string} */ kind, gap = 0.4) => !placed.some((p) => p.kind === kind && Math.hypot(p.x - x, p.z - z) < p.r + r + gap);

  if (k > 0) {
    const C = GROUND_COUNTS, rnd = mulberry32(0x6d7a5c11);
    // --- the track (ruts, crown, shoulder)
    track(soil, k);
    // --- soil patches on the plain: four kinds, big and soft, clear of the tracks, the creek and the pools
    const KINDS = [
      { hex: 0x7c3f2c, s: 0.8, rx: [3.2, 6], note: 'claypan' }, // dark, cool clay-pan: where water stood after rain
      { hex: 0xd7a07c, s: 0.72, rx: [3, 6.5], note: 'dust' }, // pale pinkish wind-drifted dust
      { hex: 0xa13f26, s: 0.68, rx: [2.6, 5], note: 'iron' }, // rust-red ironstone loam
      { hex: 0x6a4030, s: 0.78, rx: [2.2, 3.8], note: 'gibber' }, // stony brown ground: the stones lie on it (below)
    ];
    const gib = /** @type {{ x: number, z: number, r: number }[]} */ ([]);
    for (let n = 0, made = 0, want = N(C.patches); made < want && n < 3000; n++) {
      const kd = KINDS[made % KINDS.length], rr = kd.rx[0] + rnd() * (kd.rx[1] - kd.rx[0]), rz = rr * (0.55 + 0.3 * rnd());
      const { x, z } = nearTrack(rnd, 2.5 + rr, 13 + rr);
      if (!clearOf(x, z, rr * 1.05, 0.6) || !onPlain(x, z, rr) || !apart(x, z, rr * 0.75, 'patch', 0.3)) continue;
      patch(soil, x, z, rr, rz, rnd() * 3.14, hexLin(kd.hex), kd.s, 0.03 + 0.003 * (made % 4), 100 + made);
      spot(x, z, rr * 0.75, 'patch');
      if (kd.note === 'gibber') gib.push({ x, z, r: rr * 0.8 });
      made++;
    }
    const TONES = [0x6f3a2a, 0xb4673f, 0x9c5a38, 0x76404a, 0xa8643f, 0x8a4630]; // darker loam, paler loam, ochre, plum-brown clay, pale dust, rust
    for (let n = 0, made = 0, want = N(C.blotches); made < want && n < 3000; n++) {
      const r = 1.6 + rnd() * 2.2, { x, z } = nearTrack(rnd, 2 + r * 0.6, 14);
      if (!clearOf(x, z, r * 0.8, 0.5) || !onPlain(x, z, r) || !apart(x, z, r * 0.7, 'blotch', 0.1) || !apart(x, z, r * 0.5, 'patch', 0)) continue;
      blotch(soil, x, z, r, rnd() * 3.14, hexLin(TONES[made % TONES.length]), 0.62 + rnd() * 0.3, 0.026 + 0.0006 * (made % 7), 400 + made);
      spot(x, z, r * 0.7, 'blotch'); made++;
    }
    // --- the dry creek bed: its pebbles and curled mud (below)
    const pts = P.CREEK.points;
    // --- the stones. Ironstone gibbers on the plain, mostly where the stony patches are, with chips round them
    const IRON = [0x6a3b2b, 0x7a4632, 0x58332a, 0x8a5238, 0x4c3a33], QUARTZ = [0xb8ab92, 0xa89b82], PEBBLE = [0x9a8b70, 0x8a7b62, 0x93735a, 0x77736a, 0xa39578];
    const lay = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number[]} */ pal, /** @type {number} */ salt, chip = false) => {
      if (!clearOf(x, z, r * 1.9, 0.15) || !apart(x, z, r, 'stone', 0.05)) return false;
      stone(rocks, x, z, r, pal[Math.floor(hash01(x, z, salt) * pal.length)], salt, chip); spot(x, z, r, 'stone');
      return true;
    };
    const dumps = gib.length ? gib : [];
    for (const g of dumps) {
      const per = Math.max(1, Math.round((C.gibber / Math.max(1, dumps.length)) * k * 3));
      for (let i = 0, made = 0; made < per && i < 60; i++) {
        const a = rnd() * 6.28, d = Math.sqrt(rnd()) * g.r;
        const big = made % 3 !== 2, r = big ? 0.2 + rnd() * 0.18 : 0.08 + rnd() * 0.06;
        if (lay(g.x + Math.cos(a) * d, g.z + Math.sin(a) * d * 0.7, r, rnd() < 0.12 ? QUARTZ : IRON, 300 + made + i, !big)) made++;
      }
    }
    for (let n = 0, made = 0, want = N(C.singles); made < want && n < 600; n++) { // single stones with their chips, anywhere on the plain
      const { x, z } = rnd() < 0.8 ? nearTrack(rnd, 1.2, 12) : { x: B.minX + 3 + rnd() * (B.maxX - B.minX - 6), z: B.minZ + 3 + rnd() * (B.maxZ - B.minZ - 6) };
      if (!onPlain(x, z, 0.3) || !lay(x, z, 0.16 + rnd() * 0.2, rnd() < 0.15 ? QUARTZ : IRON, 500 + n)) continue;
      for (let c = 0; c < 2; c++) lay(x + (rnd() - 0.5) * 0.7, z + (rnd() - 0.5) * 0.7, 0.07 + rnd() * 0.05, IRON, 520 + n * 3 + c, true);
      made++;
    }
    for (const seg of [P.PATHS[0].segs[0], P.PATHS[1].segs[0], P.PATHS[2].segs[0], P.PATHS[1].segs[1]]) { // the track's edge: stones the wheels pushed aside
      const [ax, az, bx, bz] = seg, len = Math.hypot(bx - ax, bz - az), per = N(C.edgeStones) / 4;
      for (let i = 0, made = 0; made < per && i < 120; i++) {
        const t = rnd(), side = rnd() < 0.5 ? -1 : 1, off = 0.35 + rnd() * 1.3, nx = -(bz - az) / len, nz = (bx - ax) / len;
        const w = [P.PATHS[0], P.PATHS[1], P.PATHS[2], P.PATHS[1]].find((g) => g.segs.includes(seg))?.w ?? 2.4;
        if (lay(ax + (bx - ax) * t + nx * side * (w / 2 + off), az + (bz - az) * t + nz * side * (w / 2 + off), 0.1 + rnd() * 0.14, rnd() < 0.7 ? IRON : PEBBLE, 700 + i, rnd() < 0.6)) made++;
      }
    }
    for (let n = 0, made = 0, want = N(C.grit); made < want && n < 1500; n++) { // grit: small ironstone chips scattered thick close to the Crossing and thinner along the tracks, so the near ground is never clean
      const { x, z } = nearTrack(rnd, 1.1, 9);
      if (onPlain(x, z, 0.1) && lay(x, z, 0.05 + rnd() * 0.05, IRON, 1500 + n, true)) made++;
    }
    for (let n = 0, made = 0, want = N(C.pebbles); made < want && n < 1500; n++) { // the creek bed: rounded, pale, water-worn pebbles and cobbles
      const s = rnd() * (pts.length - 1), i = Math.floor(s), t = s - i, a = pts[i], b = pts[i + 1];
      const x = a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * 5.2, z = a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * 5.2;
      if (creekDist(x, z) > 2.7) continue;
      const big = made % 4 === 0;
      if (lay(x, z, big ? 0.2 + rnd() * 0.14 : 0.09 + rnd() * 0.07, PEBBLE, 900 + n, !big && rnd() < 0.5)) made++;
    }
    // --- dried mud: curled flakes round the billabong and the rock pool, and in the creek bed's silt
    for (const [wi, w] of pools.entries()) {
      for (let n = 0, made = 0, want = N(C.flakesPool) / (wi === 0 ? 1.5 : 3); made < want && n < 800; n++) {
        const a = rnd() * 6.28, f = 1.1 + rnd() * 0.9, x = w.x + Math.cos(a) * (w.rx + f), z = w.z + Math.sin(a) * (w.rz + f * 0.8);
        if (P.pathGap(x, z) < 0.3 || Math.hypot(x - P.WATTLE_SPAWN.x, z - P.WATTLE_SPAWN.z) < 2 || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.4) || !apart(x, z, 0.2, 'flake', 0.05)) continue;
        flake(soil, x, z, 0.24 + rnd() * 0.2, 0.052, rnd() < 0.5 ? 0xb08c68 : 0x9c7a58, 1100 + n); spot(x, z, 0.2, 'flake'); made++;
      }
    }
    for (let n = 0, made = 0, want = Math.round(N(C.flakesBed) / 5); made < want && n < 800; n++) { // silt drying in the bed: a few tight fields of curled flakes, never a lone one
      const s = rnd() * (pts.length - 1), i = Math.floor(s), t = s - i, a = pts[i], b = pts[i + 1];
      const cx = a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * 4, cz = a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * 4;
      if (creekDist(cx, cz) > 2.2 || P.pathGap(cx, cz) < 0.9 || !clearOf(cx, cz, 0.9, 0.2) || !apart(cx, cz, 0.8, 'field', 0.4)) continue;
      spot(cx, cz, 0.8, 'field');
      for (let f = 0; f < 5; f++) { const q = f * 1.26 + rnd(), d = f ? 0.4 + rnd() * 0.25 : 0; flake(soil, cx + Math.cos(q) * d, cz + Math.sin(q) * d, 0.26 + rnd() * 0.12, 0.046, rnd() < 0.5 ? 0xb89d6c : 0xa88d5e, 1300 + n * 5 + f); }
      made++;
    }
    // --- under the gums: strips of shed bark and fallen gum leaves
    const trees = [...P.ghostGums(), ...P.groveGums()];
    for (let n = 0, made = 0, want = N(C.bark); made < want && n < 1500; n++) {
      const t = trees[n % trees.length], a = rnd() * 6.28, d = 0.8 * t.s + 0.25 + rnd() * 2.6, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (!clearOf(x, z, 0.25, 0.1) || !onPlain(x, z, 0.2) || !apart(x, z, 0.2, 'litter', 0.05)) continue;
      const yaw = rnd() * 3.14, len = 0.25 + rnd() * 0.3, col = scale(hexLin(rnd() < 0.5 ? 0xd9c8a4 : 0xb59470), 0.92 + 0.16 * rnd()), hw = 0.05 + rnd() * 0.04;
      const ex = Math.cos(yaw) * len / 2, ez = Math.sin(yaw) * len / 2, px = -Math.sin(yaw) * hw, pz = Math.cos(yaw) * hw, y = 0.036, lift = 0.03 + 0.03 * rnd();
      const p0 = { x: x - ex, y, z: z - ez }, p1 = { x: x + ex, y: y + lift, z: z + ez }, mid0 = { x: x + px, y: y + lift * 0.4, z: z + pz }, mid1 = { x: x - px, y, z };
      soil.tri(p0, mid0, p1, scale(col, 0.85), col, scale(col, 1.1)); soil.tri(p0, p1, mid1, scale(col, 0.85), scale(col, 1.1), scale(col, 0.8));
      spot(x, z, 0.2, 'litter'); made++;
    }
    for (let n = 0, made = 0, want = N(C.leaves); made < want && n < 2500; n++) {
      const t = trees[n % trees.length], a = rnd() * 6.28, d = 0.8 * t.s + 0.2 + rnd() * 3.6, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d;
      if (!clearOf(x, z, 0.12, 0.1) || !onPlain(x, z, 0.1)) continue;
      const yaw = rnd() * 6.28, len = 0.2 + rnd() * 0.12, col = scale(hexLin(rnd() < 0.45 ? 0x8b8a56 : rnd() < 0.6 ? 0x9a7240 : 0x6f6e48), 0.9 + 0.2 * rnd());
      const ex = Math.cos(yaw) * len / 2, ez = Math.sin(yaw) * len / 2;
      soil.tri({ x: x - ex, y: 0.04, z: z - ez }, { x: x + ex, y: 0.04, z: z + ez }, { x: x - ez * 0.22, y: 0.042, z: z + ex * 0.22 }, col, scale(col, 0.85), scale(col, 1.1)); made++;
    }
  }

  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 1 });
  mat.envMapIntensity = 0.3; // a matte decal: no sheen at a grazing angle (it showed as a pale glaze on the soft patches)
  /** @type {THREE.Mesh[]} */ const meshes = [];
  if (k > 0) {
    for (const [b, name] of /** @type {const} */ ([[soil, 'wattle:groundsoil'], [rocks, 'wattle:groundstones']])) {
      const m = new THREE.Mesh(b.geometry(), mat);
      m.name = name; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
      Object.assign(m.userData, { noMerge: true, noContactShadow: true, noCast: true });
      group.add(m); meshes.push(m);
    }
  }
  const tris = soil.tris + rocks.tris;
  return {
    group, meshes, tris, rung,
    dispose() { for (const m of meshes.splice(0)) { group.remove(m); m.geometry.dispose(); } ctx.scene.remove(group); mat.dispose(); },
  };
}
