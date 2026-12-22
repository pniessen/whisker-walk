// The Island (the Pines' lake island) beauty pass "rock and bark": the stone and the wood of the place, made with the Pines' life (pinesjob.js), so a lite phone never builds it.
// Nature is true: a lake island in a conifer-and-ash landscape of glacial country, so the stone is weathered granite and gneiss (bedding that stands out in hard bands and is cut back in soft ones,
// a crack, rust where iron weeps, crusts of yellow-green and pale grey-green lichen, moss on the side the sun misses, a damp dark foot) and the wood is an old ash's grey-brown, furrowed bark with
// a flared foot, a knot and moss, and a fallen log gone grey with moss on its upper side.
// It does not add meshes: it swaps the geometry of the island's own, so the draw calls stay as they were and every name, collider, perch and fade tag is untouched:
//   * the Old Ash's trunk (and its limb): a furrowed round trunk with root flare, knot, lichen and moss;
//   * the Watch Rock: a layered pillar (the top stays flat at the perch height, nothing wider than its collider);
//   * the two chain boulders: lumpy, cleft rocks with bedding, lichen and moss (tops stay at the perch height);
//   * the Meeting Ring's six stones: worn, rolled, damp at the foot, mossy on the shaded rim;
//   * the fallen log: furrowed bark, a broken end, a sawn-looking end, moss on top.
// Only still geometry from fixed numbers (hash01, no stream, no Math.random): the same every walk, and reduced motion holds the same frame. No light, no collider, no new mesh.
// Budget (the owner's pass): up to 2,500 triangles; LOW builds under half, LITE none.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { MEETING_STONES } from './island.js';

/** How much of the pass a rung gets: 1 full, 0.5 on LOW, 0 on LITE. @param {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} tier */
export function rockDetail(tier) {
  if (!tier) return 1;
  if (tier.name === 'lite') return 0;
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
}

export const ROCK_CAPS = Object.freeze({ triangles: 2500, newDrawCalls: 0 });
const SUN = new THREE.Vector3(-36, 15, -24).normalize(); // render/rig.js SUN_POSITION: moss grows on the side facing away from it
const TAU = Math.PI * 2;
/** @typedef {[number, number, number]} V3 */

const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
/** 1 on the side of a horizontal direction that the sun misses, -1 on the lit side. @param {number} dx @param {number} dz */
const away = (dx, dz) => -(dx * SUN.x + dz * SUN.z) / (Math.hypot(SUN.x, SUN.z) * (Math.hypot(dx, dz) || 1));

const MOSS = col(0x587838);
const OLIVE = col(0x77783e);
const LICHEN = col(0xc0bc7a); // crustose, yellow-green
const LICHEN2 = col(0xaab59a); // pale grey-green
const RUST = col(0x80573c);
/** Smooth, low-frequency noise 0..1 of a place (a soft blotch, not a speckle): the weathering runs across faces. */
const noise = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s) => 0.5 + (Math.sin(1.7 * x + s) + Math.sin(2.3 * y + 1.1 * s + x) + Math.sin(2.9 * z + 0.7 * s + y)) / 6;
const soft = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => clamp01((v - lo) / (hi - lo));
/**
 * Weathered stone at a place: moss on the side the sun misses and low down, crusts of lichen on the lit side, rust running down in streaks, a damp dark foot.
 * @param {THREE.Color} base @param {number} x @param {number} y @param {number} z @param {number} nx @param {number} nz the surface's horizontal direction @param {number} up 0 on a wall, 1 on a top @param {number} low 1 at the foot, 0 high up @param {number} seed
 */
function weather(base, x, y, z, nx, nz, up, low, seed) {
  let c = base.clone();
  const sh = clamp01(away(nx, nz) + 0.15);
  const moss = clamp01((0.75 * sh + 0.7 * up + 0.45 * low) * soft(noise(x * 2.2, y * 2.2, z * 2.2, seed), 0.38, 0.62) * 1.15);
  const lich = soft(noise(x * 3.1, y * 3.1, z * 3.1, seed + 3), 0.6, 0.76) * (1 - 0.6 * sh);
  const lich2 = soft(noise(x * 2.6, y * 2.6, z * 2.6, seed + 6), 0.64, 0.78) * 0.7;
  const rust = soft(noise(x * 3.4, y * 0.8, z * 3.4, seed + 9), 0.66, 0.8) * (1 - up) * 0.32;
  c = mix(c, RUST, rust);
  c = mix(c, LICHEN, lich * 0.55);
  c = mix(c, LICHEN2, lich2 * 0.4);
  c = mix(c, moss > 0.55 ? MOSS : OLIVE, moss * 0.85);
  return c.multiplyScalar(1 - 0.38 * low);
}

/** A soup of triangles with a colour at each corner (flat shading reads each face on its own). */
function soup() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const colr = [];
  const put = (/** @type {V3} */ p, /** @type {THREE.Color} */ c) => { pos.push(p[0], p[1], p[2]); colr.push(c.r, c.g, c.b); };
  const tri = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {THREE.Color} */ ca, cb = ca, cc = ca) => { put(a, ca); put(b, cb); put(c, cc); };
  /** A band between two rings (low ring first), outward when the rings run counter-clockwise from above. `at(k, upper)` is the colour at a ring's corner k, so neighbouring faces share it and the weathering runs on across them. */
  const band = (/** @type {V3[]} */ lo, /** @type {V3[]} */ hi, /** @type {(k: number, upper: boolean) => THREE.Color} */ at) => {
    const n = lo.length;
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n;
      tri(lo[k], hi[k], lo[k1], at(k, false), at(k, true), at(k1, false));
      tri(lo[k1], hi[k], hi[k1], at(k1, false), at(k, true), at(k1, true));
    }
  };
  /** A triangle turned to face `dir`. */
  const facing = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ dir, /** @type {THREE.Color} */ ca, cb = ca, cc = ca) => {
    const n = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...c).sub(new THREE.Vector3(...a)));
    if (n.dot(new THREE.Vector3(...dir)) >= 0) tri(a, b, c, ca, cb, cc); else tri(a, c, b, ca, cc, cb);
  };
  /** A fan over a ring, facing up, from a centre point. */
  const cap = (/** @type {V3} */ c, /** @type {V3[]} */ ring, /** @type {THREE.Color} */ cc, /** @type {(k: number) => THREE.Color} */ rc) => {
    const n = ring.length;
    for (let k = 0; k < n; k++) tri(c, ring[(k + 1) % n], ring[k], cc, rc((k + 1) % n), rc(k));
  };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    g.computeVertexNormals(); // not indexed: every face keeps its own normal, so the rock stays faceted
    return g;
  };
  return { tri, band, cap, facing, geometry };
}

/** @param {number} cx @param {number} cz @param {number} y @param {number} n @param {number} rot @param {(k: number) => number} rad */
const ring = (cx, cz, y, n, rot, rad) => Array.from({ length: n }, (_, k) => /** @type {V3} */ ([cx + Math.cos(rot + (TAU * k) / n) * rad(k), y, cz + Math.sin(rot + (TAU * k) / n) * rad(k)]));

/** Merge a list of non-indexed geometries into one. @param {THREE.BufferGeometry[]} list */
function join(list) {
  let n = 0;
  for (const g of list) n += g.getAttribute('position').count;
  const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.getAttribute('position').array, o * 3);
    colr.set(g.getAttribute('color').array, o * 3);
    nrm.set(g.getAttribute('normal').array, o * 3);
    o += g.getAttribute('position').count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// The Watch Rock: a tall layered pillar. Local frame of its mesh (centre of its height at y 0), top at +height/2.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const GNEISS = [0x8f8c86, 0x9a9388, 0x7a7773, 0x9fa09a, 0x888379].map(col);

/** @param {{ rTop: number, rBottom: number, height: number }} p its old shape @param {number} detail */
export function watchGeometry(p, detail) {
  const n = detail < 1 ? 9 : 14;
  const layers = detail < 1 ? 5 : 7;
  const top = p.height / 2, bot = -p.height / 2 - 0.05;
  const R = (/** @type {number} */ y) => (p.rBottom - 0.05) + ((p.rTop - 0.035) - (p.rBottom - 0.05)) * clamp01((y + p.height / 2) / p.height);
  const cuts = [0];
  for (let i = 1; i < layers; i++) cuts.push(i / layers + (hash01(i, 3, 411) - 0.5) * (0.6 / layers));
  cuts.push(1);
  const cracks = [Math.floor(hash01(1, 2, 412) * n), Math.floor(hash01(3, 4, 413) * n)];
  const S = soup();
  /** @type {V3[] | null} */ let prevTop = null;
  let prevHard = false;
  let lastRot = 0, rot = 0;
  /** @type {THREE.Color} */ let prevCol = GNEISS[0];
  const paint = (/** @type {V3} */ q, /** @type {THREE.Color} */ base, /** @type {number} */ up, /** @type {number} */ low, /** @type {number} */ seed) => weather(base, q[0] + 5, q[1], q[2], q[0], q[2], up, low, seed);
  for (let i = 0; i < layers; i++) {
    const hard = hash01(i, 1, 414) > 0.42 || i === layers - 1;
    const baseC = GNEISS[Math.floor(hash01(i, 5, 415) * GNEISS.length) % GNEISS.length].clone().multiplyScalar(0.82 + 0.1 * hash01(i, 6, 416));
    const y0 = bot + (top - bot) * cuts[i], y1 = i === layers - 1 ? top : bot + (top - bot) * cuts[i + 1];
    rot = 0.09 * i + 0.3;
    const crackedHere = (/** @type {number} */ k) => cracks.includes(k) && i > 1 && i < layers - 1;
    const wob = (/** @type {number} */ k, /** @type {number} */ s2) => 1 - 0.075 * hash01(k, i, 417 + s2) - (crackedHere(k) ? 0.07 : 0);
    const A = ring(0, 0, y0, n, rot, (k) => R(y0) * wob(k, 0) * (hard ? 1.0 : 0.975));
    const B = ring(0, 0, y1, n, rot, (k) => R(y1) * wob(k, 3) * (i === layers - 1 ? 0.96 : hard ? 1.035 : 0.98));
    const tilt = (/** @type {number} */ k) => 0.09 * Math.cos(rot + (TAU * k) / n - 0.8); // the bedding dips a little to one side, so the layers are not level discs
    for (let k = 0; k < n; k++) B[k][1] = y1 + (i === layers - 1 ? 0 : (hash01(k, i, 418) - 0.5) * 0.06 + tilt(k));
    if (prevTop) for (let k = 0; k < n; k++) A[k][1] = prevTop[k][1] + 0.012; // the ledge never folds over
    // the ledge from the layer below to this one: a shelf (lichen, moss) when this layer is cut back, a dark overhang when it stands out
    if (prevTop) {
      const lowerLip = prevTop, shelf = prevHard && !hard, pc = prevCol;
      S.band(lowerLip, A, (k, upper) => (shelf ? paint(upper ? A[k] : lowerLip[k], pc, 1, 0, 11 + i).multiplyScalar(0.95) : paint(lowerLip[k], pc, 0, 0, 11 + i).multiplyScalar(0.62)));
    }
    const u = i / layers;
    S.band(A, B, (k, upper) => {
      const q = upper ? B[k] : A[k];
      let c = paint(q, baseC, 0, i === 0 ? 1 - (q[1] - bot) / 0.5 : 0, 11 + i);
      if (crackedHere(k)) c = c.multiplyScalar(upper ? 0.5 : 0.35); // a dark crack runs up through the layers
      return c.multiplyScalar(1 - 0.12 * u);
    });
    prevTop = B; prevHard = hard; prevCol = baseC; lastRot = rot;
  }
  // the flat top the cat sits on: pale worn in the middle, moss and lichen round the rim on the shaded side
  const topRing = /** @type {V3[]} */ (prevTop);
  S.cap([0, top, 0], topRing, col(0xa5a299).multiplyScalar(0.85), (k) => paint(topRing[k], col(0x8d8a80), 1, 0, 40));
  return S.geometry();
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// The two chain boulders: an icosphere cut by a few planes (flat faces and edges like split rock), lumpy, with a flat top at the perch height.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const MOSSY = col(0x8c897e);

/** @param {number} x @param {number} z @param {number} detail */
export function boulderGeometry(x, z, detail) {
  const g = new THREE.IcosahedronGeometry(1, detail < 1 ? 1 : 2);
  const pos = g.getAttribute('position');
  const seed = x * 3.1 + z * 1.7;
  const yaw = hash01(x, 0, z) * TAU, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const narrow = 0.9 + 0.1 * hash01(x, 1, z);
  /** @type {V3[]} */ const planes = [];
  for (let i = 0; i < 5; i++) {
    const a = hash01(x, i, z + 7) * TAU, e = (hash01(x + 1, i, z) - 0.15) * 0.9; // elevations below 0.6 rad: no plane cuts the top lower than the perch
    const v = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).normalize();
    planes.push([v.x, v.y, v.z]);
  }
  const crack = new THREE.Vector3(hash01(z, 5, x) - 0.5, 0.15 + 0.6 * hash01(x, 6, z), hash01(x, 7, z) - 0.5).normalize();
  const u = new THREE.Vector3();
  const colr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    u.fromBufferAttribute(pos, i).normalize();
    let r = 0.5 * (1 + 0.1 * Math.sin(2.3 * u.x + seed) * Math.cos(1.9 * u.z + seed * 0.7) + 0.07 * Math.sin(3.1 * u.y + 2.7 * u.x + seed * 1.3));
    planes.forEach((q, j) => { const d = u.x * q[0] + u.y * q[1] + u.z * q[2]; if (d > 0.05) r = Math.min(r, (0.4 + 0.07 * hash01(x, j, z + 3)) / d); });
    const cleft = Math.abs(u.dot(crack));
    if (cleft < 0.05) r *= 0.9;
    const px = u.x * r * narrow, pz = u.z * r;
    const py = Math.min(0.42, Math.max(-0.34, u.y > 0.9 ? Math.max(0.42, u.y * r) : u.y * r)); // the top is flat at the perch height
    pos.setXYZ(i, px * cy - pz * sy, py, px * sy + pz * cy);
    // colour by place, so a corner shared by several faces keeps one colour and the moss runs across them
    const wx = pos.getX(i) + x, wz = pos.getZ(i) + z;
    const bed = Math.sin((py + 0.3 * px + 0.12 * pz) * 21) * 0.5 + 0.5; // bedding planes, dipping a little: soft pale and dark bands
    let k = weather(MOSSY.clone().multiplyScalar((0.7 + 0.3 * clamp01((py + 0.34) / 0.76)) * (0.93 + 0.1 * bed)), wx, py, wz, u.x, u.z, clamp01((u.y - 0.3) / 0.5), clamp01(1 - (py + 0.34) / 0.4), 70 + seed);
    if (cleft < 0.1) k.multiplyScalar(0.6 + 4 * cleft);
    colr[i * 3] = k.r; colr[i * 3 + 1] = k.g; colr[i * 3 + 2] = k.b;
  }
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// The Meeting Ring's stones: low sitting stones, 0.4 m high, worn pale where cats sit, a dark damp foot, a hard band, a rolled shoulder.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const STONE = Object.freeze({ h: 0.4, rBottom: 0.65, rTop: 0.55, color: 0x9a9488 });

/** One stone, in world coordinates. @param {number} x @param {number} z @param {number} detail */
export function stoneGeometry(x, z, detail) {
  const n = detail < 1 ? 7 : 10;
  const rot = hash01(x, 0, z) * TAU;
  const profile = detail < 1 ? [[-0.04, 0.67], [0.14, 0.63], [0.34, 0.6], [0.395, 0.5]] : [[-0.04, 0.68], [0.1, 0.65], [0.24, 0.6], [0.34, 0.62], [0.385, 0.54]];
  const wob = (/** @type {number} */ k, /** @type {number} */ j) => 1 - 0.09 * hash01(k + x, j, z + 2);
  const rings = profile.map(([y, r], j) => ring(x, z, y, n, rot, (k) => r * wob(k, j)));
  const topR = ring(x, z, STONE.h - 0.003, n, rot, (k) => 0.4 * wob(k, 9));
  const base = col(STONE.color).multiplyScalar(0.8);
  const S = soup();
  const seed = 20 + x * 1.3 + z * 0.7;
  const paint = (/** @type {V3} */ q, /** @type {number} */ up, /** @type {number} */ j, /** @type {number} */ tone) => weather(base.clone().multiplyScalar(tone), q[0], q[1], q[2], q[0] - x, q[2] - z, up, j === 0 ? 1 - (q[1] + 0.04) / 0.14 : 0, seed);
  for (let j = 0; j + 1 < rings.length; j++) {
    const tone = j === 1 ? 1.06 : 0.96; // the hard band stands a little paler
    S.band(rings[j], rings[j + 1], (k, upper) => paint((upper ? rings[j + 1] : rings[j])[k], j === rings.length - 2 ? 0.5 : 0, j, tone));
  }
  S.band(rings[rings.length - 1], topR, (k, upper) => paint((upper ? topR : rings[rings.length - 1])[k], 0.8, 9, 1.08));
  S.cap([x, STONE.h, z], topR, col(0xb0ada0).multiplyScalar(0.85), (k) => paint(topR[k], 1, 9, 1.0)); // pale, worn smooth where the cats sit; moss creeping in from the rim on the shaded side
  return S.geometry();
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// Bark: a round, furrowed, smooth-shaded lathe (the Old Ash's trunk and limb, the fallen log).
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const BARK = { ridge: col(0x86603f), furrow: col(0x3a2616), grey: col(0x6a5a48), moss: col(0x4c6c32), lichen: col(0x8f9a80) };

/**
 * An indexed lathe along +y from `y0` to `y1`: `radius(t)` at t 0..1, ridges alternate furrow and crest round the stem.
 * @param {{ sides: number, rows: number, y0: number, y1: number, radius: (t: number) => number, depth: number, seed: number, twist: number,
 *   extra?: (a: number, t: number, k: number) => number, paint: (a: number, t: number, k: number, ridge: boolean) => THREE.Color, yOf?: (k: number, row: number, t: number) => number }} o
 */
function barkLathe(o) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const colr = [];
  /** @type {number[]} */ const idx = [];
  for (let j = 0; j <= o.rows; j++) {
    const t = j / o.rows;
    for (let k = 0; k < o.sides; k++) {
      const a = (TAU * k) / o.sides + o.twist * t;
      const ridge = k % 2 === 0;
      const dp = ridge ? 0.012 * hash01(k, j, o.seed) : o.depth * (0.55 + 0.9 * hash01(k, j, o.seed + 1));
      const r = o.radius(t) * (1 - dp) + (o.extra ? o.extra(a, t, k) : 0);
      const y = (o.yOf ? o.yOf(k, j, t) : o.y0 + (o.y1 - o.y0) * t);
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      const c = o.paint(a, t, k, ridge);
      colr.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < o.rows; j++) {
    for (let k = 0; k < o.sides; k++) {
      const k1 = (k + 1) % o.sides, lo = j * o.sides, hi = (j + 1) * o.sides;
      idx.push(lo + k, hi + k, lo + k1, lo + k1, hi + k, hi + k1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  g.setIndex(idx);
  return g;
}

/** Bake a transform and drop the index, so geometries can be joined. @param {THREE.BufferGeometry} g @param {THREE.Matrix4} m */
function placed(g, m) {
  g.applyMatrix4(m);
  g.computeVertexNormals(); // smooth: the lathe shares its corners round the stem
  return g.index ? g.toNonIndexed() : g;
}

/** Colour of bark at angle a (round the stem) and height t: ridge or furrow, grey where it has dried, moss on the shaded side low down, lichen in patches. */
function barkPaint(/** @type {number} */ seed, /** @type {number} */ mossLow, /** @type {number} */ mossAll) {
  return (/** @type {number} */ a, /** @type {number} */ t, /** @type {number} */ k, /** @type {boolean} */ ridge) => {
    let c = mix(BARK.ridge, BARK.grey, 0.28 * hash01(k, 3, seed)).multiplyScalar(0.9 + 0.2 * hash01(k, Math.floor(t * 9), seed + 2));
    if (!ridge) c = mix(BARK.furrow, c, 0.18).multiplyScalar(0.9 + 0.2 * hash01(k, Math.floor(t * 9), seed + 4));
    const sh = clamp01(away(Math.cos(a), Math.sin(a)) - 0.1);
    c = mix(c, BARK.moss, clamp01(sh * (mossLow * (1 - t * 1.7) + mossAll) * (0.55 + 0.7 * hash01(k, Math.floor(t * 6), seed + 5))) * (ridge ? 0.85 : 0.6));
    const lich = Math.max(0, Math.sin(a * 3 + t * 7 + seed) - 0.55) * 1.3 * (ridge ? 1 : 0.3);
    return mix(c, BARK.lichen, Math.min(0.35, lich));
  };
}

/** The Old Ash's trunk and its limb, in the tree group's own frame (the old trunk's mesh sat at y 1; the geometry is baked at y 0 .. 2). @param {number} scale the tree's scale @param {number} detail */
export function ashGeometry(scale, detail) {
  const full = detail >= 1;
  const rows = full ? 12 : 6;
  const knotA = 2.4, knotT = 0.42;
  const trunk = barkLathe({
    sides: full ? 24 : 12, rows, y0: -0.05, y1: 2.0, seed: 51, twist: 0.35, depth: full ? 0.15 : 0.1,
    radius: (t) => 0.35 - 0.1 * clamp01((t * 2.05 - 0.05) / 2),
    extra: (a, t) => {
      const u = t * 2.05 - 0.05; // metres up the trunk
      const lobes = Math.max(0, Math.cos(5 * (a - 0.4))) ** 2; // five roots spread at the foot
      const flare = 0.028 * (0.35 + 0.65 * lobes) * Math.min(1, Math.max(0, 1 - u / 0.4)) ** 2;
      const dk = Math.atan2(Math.sin(a - knotA), Math.cos(a - knotA)), dt = (t - knotT) * 2.05;
      return flare + 0.035 * Math.exp(-(dk * dk) / 0.08 - (dt * dt) / 0.03); // a knot
    },
    paint: (a, t, k, ridge) => {
      let c = barkPaint(51, 1.1, 0.12)(a, t, k, ridge);
      const dk = Math.atan2(Math.sin(a - knotA), Math.cos(a - knotA)), dt = (t - knotT) * 2.05;
      if (dk * dk / 0.1 + dt * dt / 0.05 < 1) c = c.multiplyScalar(0.55); // the dark scar round the knot
      if (t < 0.12) c = c.multiplyScalar(0.78 + 0.22 * (t / 0.12)); // damp, darker at the foot
      return c;
    },
  });
  // the limb: from 0.6 m out to 2.2 m out (in the tree's own frame), thin end outward, at 2.0 m up: along +z
  const limb = barkLathe({
    sides: full ? 8 : 6, rows: full ? 4 : 2, y0: 0, y1: 1.6 / scale, seed: 61, twist: 0.2, depth: 0.12,
    radius: (t) => (0.12 - 0.05 * t) / scale * 0.96,
    paint: (a, t, k, ridge) => mix(barkPaint(61, 0.2, 0.5)(a, 1 - t, k, ridge), BARK.moss, 0.12),
  });
  const m = new THREE.Matrix4().makeTranslation(0, 2.0 / scale, 0.6 / scale).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  return join([placed(trunk, new THREE.Matrix4().identity()), placed(limb, m)]);
}

/** The fallen log: furrowed round bark along z, a broken end and a sawn end, a short branch stub; in the log group's own frame (the old trunk's mesh sat at y 0.08). @param {number} length @param {number} yaw @param {number} detail */
export function logGeometry(length, yaw, detail) {
  const full = detail >= 1;
  const r = 0.42;
  const sx = SUN.x * Math.cos(yaw) - SUN.z * Math.sin(yaw), sz = SUN.x * Math.sin(yaw) + SUN.z * Math.cos(yaw); // the sun, in the log group's frame
  const wood = barkPaint(71, 0, 0);
  const body = barkLathe({
    sides: full ? 14 : 8, rows: full ? 8 : 4, y0: -length / 2, y1: length / 2, seed: 71, twist: 0.5, depth: 0.1,
    radius: (t) => r * (1 - 0.1 * t),
    yOf: (k, j, t) => -length / 2 + length * t + (j === (full ? 8 : 4) ? (hash01(k, 77, 5) - 1) * 0.16 : 0), // the broken end: splintered, some teeth short
    paint: (a, t, k, ridge) => {
      // once rotated, up is -sin(a) and the side is cos(a): moss on the top and on the shaded side, grey where the bark has gone dry
      const up = clamp01(-Math.sin(a)), lit = Math.cos(a) * sx / (Math.hypot(sx, sz) || 1);
      let c = wood(a + Math.PI / 2 + 0.4, t, k, ridge);
      c = mix(c, BARK.grey, 0.35).multiplyScalar(ridge ? 0.95 : 0.7);
      c = mix(c, BARK.moss, clamp01(0.5 * up * (0.5 + hash01(k, Math.floor(t * 7), 72)) + 0.5 * clamp01(0.4 - lit)) * 0.8);
      return c;
    },
  });
  const geoms = [placed(body, new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(0, 0.08, 0)))];
  // the two ends: a pale sawn face with rings at +z... and a darker rotten face at -z
  const ends = [{ z: length / 2, rr: r * 0.9, c: col(0xb89a6e), core: col(0x8a6a44), dy: -0.08, face: 1 }, { z: -length / 2, rr: r, c: col(0x7a6448), core: col(0x4e3d2c), dy: 0, face: -1 }];
  for (const e of ends) {
    const S = soup();
    const n = full ? 14 : 8;
    const rimR = e.rr * 0.9, hole = e.rr * 0.5;
    const rim = ring(0, 0, 0, n, 0, () => rimR), inner = ring(0, 0, 0, n, 0, (k) => hole * (0.9 + 0.2 * hash01(k, 79, 3)));
    const to = (/** @type {V3[]} */ pts, /** @type {number} */ out) => pts.map(([px, , pz]) => /** @type {V3} */ ([px, 0.08 - pz, e.z + out + (e.face > 0 ? e.dy : 0)]));
    const rimP = to(rim, 0.002), innerP = to(inner, e.face * 0.012 - (e.face > 0 ? 0.02 : -0.02));
    // rings: bark-brown rim -> pale sapwood -> darker heartwood
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n;
      const cr = mix(e.c, e.core, 0.1 * hash01(k, 80, 9)), ci = e.core.clone().multiplyScalar(0.9 + 0.15 * hash01(k, 81, 9));
      const f = e.face;
      const pa = rimP[k], pb = rimP[k1], pc = innerP[k], pd = innerP[k1];
      const dir = /** @type {V3} */ ([0, 0, f]);
      S.facing(pa, pb, pc, dir, cr); S.facing(pb, pd, pc, dir, cr);
      S.facing([0, 0.08, e.z + (f > 0 ? e.dy - 0.02 : 0.012)], pc, pd, dir, ci);
    }
    geoms.push(S.geometry());
  }
  const stub = barkLathe({ sides: full ? 6 : 5, rows: 2, y0: -0.2, y1: 0.2, seed: 73, twist: 0, depth: 0.1, radius: (t) => 0.1 - 0.03 * t, paint: barkPaint(73, 0, 0.3) });
  const sm = new THREE.Matrix4().makeTranslation(r * 0.9, 0.2, length * 0.15 - 0.0).multiply(new THREE.Matrix4().makeRotationZ(-0.9));
  geoms.push(placed(stub, sm));
  return join(geoms.map((g) => { if (g.getAttribute('normal') === undefined) g.computeVertexNormals(); return g; }));
}

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
// Fitting the new shapes onto the island's own meshes.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const trisOf = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/**
 * Swap the island's stone and wood for the richer shapes. `detail` comes from rockDetail(tier): 0 changes nothing.
 * Every mesh keeps its name, place, userData and draw call; only geometry and material are exchanged, and dispose() puts the old ones back.
 * @param {THREE.Object3D} scene @param {number} detail
 */
export function createIslandRock(scene, detail) {
  /** @type {(() => void)[]} */ const undo = [];
  /** @type {THREE.BufferGeometry[]} */ const made = [];
  if (detail <= 0) return { triangles: 0, swapped: 0, dispose() {} };
  const rockMat = litMaterial(0xffffff, { ...surfaceProps('cobble'), vertexColors: true, flatShading: true });
  const barkMat = litMaterial(0xffffff, { ...surfaceProps('bark'), vertexColors: true });
  let swapped = 0;
  const swap = (/** @type {THREE.Mesh | undefined} */ mesh, /** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ mat, bake = false) => {
    if (!mesh || !mesh.isMesh) { geo.dispose(); return; }
    const was = { g: mesh.geometry, m: mesh.material, y: mesh.position.y };
    mesh.geometry = geo; mesh.material = mat;
    if (bake) mesh.position.y = 0; // the new geometry carries its own height (the old mesh sat above its group's origin)
    made.push(geo);
    swapped++;
    undo.push(() => { mesh.geometry = was.g; mesh.material = was.m; mesh.position.y = was.y; });
  };
  const meshOf = (/** @type {string} */ name) => /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(name));
  const partsOf = (/** @type {THREE.Object3D | undefined} */ group) => /** @type {THREE.Mesh[]} */ (group ? group.children.filter((c) => /** @type {THREE.Mesh} */ (c).isMesh) : []);
  const hide = (/** @type {THREE.Object3D} */ o) => { const v = o.visible; o.visible = false; undo.push(() => { o.visible = v; }); };

  // the Old Ash: the trunk and the limb (merged into one mesh in a walk, two in a bare build; the crown is the biggest mesh, and is left alone)
  const ash = scene.getObjectByName('oldAsh');
  const wood = partsOf(ash).sort((p, q) => p.geometry.getAttribute('position').count - q.geometry.getAttribute('position').count).filter((m) => m.geometry.getAttribute('position').count < 200);
  if (ash && wood.length) {
    const s = ash.scale.x || 1;
    swap(wood[0], ashGeometry(s, detail), barkMat, true);
    for (const extra of wood.slice(1)) hide(extra);
  }
  // the Watch Rock and the two chain boulders
  const watch = meshOf('watchRock');
  if (watch) {
    const pr = /** @type {{ radiusTop?: number, radiusBottom?: number, height?: number }} */ (/** @type {THREE.CylinderGeometry} */ (watch.geometry).parameters ?? {});
    if (pr.height) swap(watch, watchGeometry({ rTop: pr.radiusTop ?? 0.75, rBottom: pr.radiusBottom ?? 0.9, height: pr.height }, detail), rockMat);
  }
  for (const name of ['ashBoulder', 'watchRockStep']) {
    const rock = meshOf(name);
    if (rock) swap(rock, boulderGeometry(rock.position.x, rock.position.z, detail), rockMat);
  }
  // the Meeting Ring: the six stones, one merged geometry in world coordinates
  const ringMesh = meshOf('meetingRing');
  if (ringMesh) swap(ringMesh, join(MEETING_STONES.map((/** @type {{ x: number, z: number }} */ s) => stoneGeometry(s.x, s.z, detail))), rockMat);
  // the fallen log (the trunk and its branch stub are one mesh in a walk)
  const log = scene.getObjectByName('islandLog');
  const logParts = partsOf(log);
  if (log && logParts.length) {
    const len = /** @type {THREE.CylinderGeometry} */ (logParts[0].geometry).parameters?.height ?? 2.2;
    swap(logParts[0], logGeometry(len, log.rotation.y, detail), barkMat, true);
    for (const extra of logParts.slice(1)) hide(extra);
  }
  const triangles = made.reduce((n, g) => n + trisOf(g), 0);
  return {
    triangles, swapped,
    dispose() {
      for (const u of undo.reverse()) u();
      for (const g of made) g.dispose();
      rockMat.dispose(); barkMat.dispose();
    },
  };
}
