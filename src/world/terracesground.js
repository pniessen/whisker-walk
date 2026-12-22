// ANDEAN TERRACES: THE GROUND (beauty pass). The terrace tops were one flat olive quad with a few round patches and ribbon paths. Now the tops are a coloured, gently lumpy turf (puna grass in three
// tones, tawny swards, bare earth, damp green by the pool, moss and fallen scree at the foot of every wall, a worn rim along each edge) with the paths trodden into it: a worn earth edge, grit and
// laid flagstones. Fieldstones and pebbles lie where the ground is stony (bare earth, the foot of a wall, the worn edges of the path), each half sunk and darker at its base.
// Two draws ('terraces:turf' and 'terraces:stones'; the flat top, patches and path quads they replace were three). No random number and no clock: every number is hash01 of a place. Stage b draws it
// (terracesstageb.js); the lower tiers are applyGroundTier's: LOW draws half the stones, LITE none (the turf is the ground itself and stays).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { createKit } from './hollowkit.js';
import { litMaterial } from '../render/materials.js';
import { groundGrainTexture, TILE_M } from './terracesgroundtex.js';
import * as P from './terracesplan.js';

export const TURF_MESH = 'terraces:turf';
export const STONES_MESH = 'terraces:stones';
const L = P.LOOK;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Smooth value noise at (x, z): a hash on the whole-number lattice, blended. 0..1. */
function vnoise(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = smooth(0, 1, x - xi), fz = smooth(0, 1, z - zi);
  const a = hash01(xi, zi, salt), b = hash01(xi + 1, zi, salt), c = hash01(xi, zi + 1, salt), d = hash01(xi + 1, zi + 1, salt);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

// ---- the paths (the same lines the plan's flights and bridge join): spawn to the first flight, flight to flight, the bridge to its east flight --------------------------------------
const [F1, F2, F3, F4] = P.STAIRS;
export const PATHS = Object.freeze([
  // (a gentle curve south of the pool in four short legs: the straight line ran into the pool's edge)
  { x0: P.TERRACES_SPAWN.x, z0: P.TERRACES_SPAWN.z, x1: -5.5, z1: 20.3, y: 0 },
  { x0: -5.5, z0: 20.3, x1: -10, z1: 16.9, y: 0 },
  { x0: -10, z0: 16.9, x1: -13.5, z1: 15.6, y: 0 },
  { x0: -13.5, z0: 15.6, x1: F1.x0, z1: F1.z0, y: 0 },
  { x0: F1.x1, z0: F1.z1 - 0.2, x1: F2.x0, z1: F2.z0, y: 1.2 },
  { x0: F2.x1, z0: F2.z1 - 0.2, x1: P.BRIDGE.x0, z1: P.BRIDGE.z, y: 2.4 },
  { x0: P.BRIDGE.x1, z0: P.BRIDGE.z, x1: F3.x0, z1: F3.z0, y: 2.4 },
  { x0: F3.x1, z0: F3.z1 - 0.2, x1: F4.x0, z1: F4.z0, y: 3.6 },
].map((p) => Object.freeze(p)));
const PATH_HALF = 0.85;

/** Distance from (x, z) to the nearest path line (the lines are straight; the drawn trail wanders a little around them). */
export function pathDist(/** @type {number} */ x, /** @type {number} */ z) {
  let best = 1e9;
  for (const p of PATHS) {
    const dx = p.x1 - p.x0, dz = p.z1 - p.z0, t = clamp01(((x - p.x0) * dx + (z - p.z0) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(x - (p.x0 + t * dx), z - (p.z0 + t * dz)));
  }
  return best;
}
const poolDist = (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot((x - P.POOL.x) / 1.25, z - P.POOL.z) - P.POOL.r; // metres outside the drawn water
/** Metres outside the rectangle of a slab (0 inside). */
const outsideRect = (/** @type {P.Slab} */ k, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));

// ---- the colours ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const C = Object.freeze({
  grassA: new THREE.Color(0xa7a257), grassG: new THREE.Color(0x7c9246), grassB: new THREE.Color(0xcdb865), dry: new THREE.Color(0xdcc67a),
  soil: new THREE.Color(0x92734d), scree: new THREE.Color(0xb6a88a), moss: new THREE.Color(0x6e8744), damp: new THREE.Color(0x7d8a4c), lip: new THREE.Color(0x8c7552),
  grit: new THREE.Color(0xc4ae82), earth: new THREE.Color(0x9d8259),
});

/** The ground's character at (x, z) on slab `k`: how much bare earth, wall-foot scree, moss, rim, worn edge and damp there is (each 0..1). Pure. */
export function fields(/** @type {number} */ x, /** @type {number} */ z, /** @type {P.Slab} */ k) {
  const soil = smooth(0.64, 0.8, vnoise(x / 4.5, z / 4.5, 4));
  let apronD = 1e9;
  for (const s of P.SLABS) if (s.y > k.y + 0.5) apronD = Math.min(apronD, outsideRect(s, x, z));
  const apron = 1 - smooth(0.2, 1.7, apronD);
  const rim = 1 - smooth(0.05, 0.95, Math.min(x - k.x0, k.x1 - x, z - k.z0, k.z1 - z));
  const wear = 1 - smooth(0.9, 2.7, pathDist(x, z));
  const damp = 1 - smooth(0, 4.2, k.id === 't1' ? poolDist(x, z) : 1e9);
  const moss = apron * smooth(0.42, 0.7, vnoise(x / 2.2, z / 2.2, 5)) + 0.55 * damp;
  return { soil, apron, rim, wear, damp, moss: clamp01(moss) };
}

const _c = new THREE.Color();
/** The turf's colour at (x, z) on slab `k`, into `out`. */
export function turfColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {P.Slab} */ k, /** @type {THREE.Color} */ out, noWear = false) {
  const f = fields(x, z, k);
  if (noWear) f.wear = 0;
  const n1 = vnoise(x / 8, z / 8, 1), n2 = vnoise(x / 2.4, z / 2.4, 2), n3 = vnoise(x / 1.5, z / 1.5, 3);
  out.copy(C.grassA).lerp(C.grassG, smooth(0.3, 0.7, n1));
  out.lerp(C.grassB, smooth(0.42, 0.75, n2) * 0.95);
  out.lerp(C.dry, smooth(0.5, 0.8, n3 * 0.55 + n1 * 0.45) * 0.8);
  out.lerp(C.soil, f.soil * 0.9);
  out.lerp(C.earth, f.wear * (0.35 + 0.45 * n3));
  out.lerp(C.damp, f.damp * 0.6);
  out.lerp(C.scree, f.apron * 0.75);
  out.lerp(C.moss, f.moss * 0.7);
  out.lerp(C.lip, f.rim * 0.65);
  return out.multiplyScalar(1.06 + 0.1 * (hash01(x * 3, z * 3, 6) - 0.5));
}
/** How stony the ground is at (x, z) on slab `k`, 0..1 (where pebbles and fieldstones lie). */
export const stoniness = (/** @type {number} */ x, /** @type {number} */ z, /** @type {P.Slab} */ k) => { const f = fields(x, z, k); return clamp01(Math.max(f.soil * 0.8, f.apron, f.rim * 0.6, f.wear * 0.5)); };

// ---- the turf: a vertex-coloured, gently lumpy grid on every terrace top ------------------------------------------------------------------------------------------------
const TURF_Y = 0.02; // (the old flat top's height)
const LUMP = 0.04;
/** The grid lines along one axis of a slab: its ends, a rim line half a metre in, and a line about every 3 m between. */
function lines(/** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ ext) {
  const a = lo + 0.5, b = hi - 0.5, n = Math.max(1, Math.round((b - a) / 3));
  const out = [lo - ext, lo, a];
  for (let i = 1; i < n; i++) out.push(a + ((b - a) * i) / n);
  out.push(b, hi, hi + ext);
  return out.filter((v, i, arr) => i === 0 || v > arr[i - 1] + 1e-6);
}
/** The lump height at (x, z): none near an edge, a path or the pool, so nothing the cat stands on hides under it. */
function lump(/** @type {number} */ x, /** @type {number} */ z, /** @type {P.Slab} */ k) {
  const edge = Math.min(x - k.x0, k.x1 - x, z - k.z0, k.z1 - z);
  const mask = smooth(0.6, 1.6, edge) * smooth(1.6, 2.5, pathDist(x, z)) * smooth(0.3, 1.3, k.id === 't1' ? poolDist(x, z) : 9);
  return LUMP * mask * smooth(0.35, 0.8, vnoise(x / 2.6, z / 2.6, 7));
}

/** Finishes a hand-built geometry as the kit wants it (non-indexed, normal, uv, colour). */
function finish(/** @type {THREE.BufferGeometry} */ g) {
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.attributes.normal) out.computeVertexNormals();
  if (!out.attributes.uv) out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

function turfGrid(/** @type {P.Slab} */ k) {
  const ext = k.id === 't1' ? 2 : 0; // (the water terrace's body runs on past the walk's edge)
  const xs = lines(k.x0, k.x1, ext), zs = lines(k.z0, k.z1, ext);
  const pos = [], col = [], uv = [], idx = [];
  for (const z of zs) for (const x of xs) {
    pos.push(x, k.y + TURF_Y + lump(x, z, k), z);
    uv.push(x / TILE_M, z / TILE_M);
    turfColour(x, z, k, _c);
    col.push(_c.r, _c.g, _c.b);
  }
  const w = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
    if ((i + j) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); // the diagonals alternate, so no ridge runs along the grid
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return finish(g);
}

/** One path as a strip that wanders a little round its line: grass edge, worn earth, grit, the middle. Five points across, a point about every 1.8 m. */
function trailStrip(/** @type {(typeof PATHS)[number]} */ p, /** @type {boolean} */ fromSpawn) {
  const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), n = Math.max(2, Math.round(len / 1.8));
  const dx = (p.x1 - p.x0) / len, dz = (p.z1 - p.z0) / len, nx = -dz, nz = dx;
  const k = P.SLABS.find((s) => s.y === p.y && p.x0 >= s.x0 - 0.01 && p.x0 <= s.x1 + 0.01 && p.z0 >= s.z0 - 0.01 && p.z0 <= s.z1 + 0.01) ?? P.SLABS[0];
  const offs = [-1.25, -0.75, 0, 0.75, 1.25], pos = [], col = [], uv = [], idx = [];
  for (let s = 0; s <= n; s++) {
    const t = s / n, wob = (vnoise(p.x0 * 0.3 + t * len * 0.35, p.z0 * 0.3, 8) - 0.5) * 0.5;
    const taper = fromSpawn ? 0.45 + 0.55 * smooth(0, 3, t * len) : 1; // the trail starts at the cat's feet
    const wide = 0.9 + 0.25 * vnoise(t * len * 0.5, p.x0, 9);
    for (let o = 0; o < 5; o++) {
      const edge = o === 0 || o === 4;
      let u = offs[o] * wide * taper + wob;
      let x = p.x0 + dx * t * len + nx * u, z = p.z0 + dz * t * len + nz * u;
      for (let it = 0; it < 8 && poolDist(x, z) < 0.45; it++) { u *= 0.75; x = p.x0 + dx * t * len + nx * u; z = p.z0 + dz * t * len + nz * u; } // the water keeps its whole edge: the trail narrows away from it
      pos.push(x, p.y + (edge ? TURF_Y + 0.005 : 0.045), z);
      uv.push(x / TILE_M, z / TILE_M);
      if (edge) turfColour(x, z, k, _c, true);
      else if (o === 2) _c.copy(C.grit).lerp(C.earth, vnoise(x * 2.1, z * 2.1, 10) * 0.8);
      else _c.copy(C.earth).lerp(C.grit, 0.1 + 0.7 * vnoise(x * 1.7, z * 1.7, 11));
      col.push(_c.r, _c.g, _c.b);
    }
  }
  for (let s = 0; s < n; s++) for (let o = 0; o < 4; o++) { const a = s * 5 + o, c = a + 5; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return finish(g);
}

// ---- the stones: pebbles, fieldstones and the path's flagstones, each half sunk and darker at its base ---------------------------------------------------------------------------
/** Paints a stone's vertices: the colour `hex`, darker towards the ground (`y0` the base, `h` the height). */
function shade(/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Color} */ base, /** @type {number} */ y0, /** @type {number} */ h) {
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const m = 0.62 + 0.38 * clamp01((p.getY(i) - y0) / h);
    col[i * 3] = base.r * m; col[i * 3 + 1] = base.g * m; col[i * 3 + 2] = base.b * m;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const STONE = [new THREE.Color(L.stone), new THREE.Color(0xc2b190), new THREE.Color(L.stoneDark), new THREE.Color(0xa09078)];
const stoneTone = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) => _c.copy(STONE[Math.floor(hash01(x, z, salt) * 4)]).offsetHSL(0, 0, (hash01(x, z, salt + 1) - 0.5) * 0.08);

/** A pebble: an eight-sided lump, squashed, its corners pushed about by hash01 of the place, its lower half sunk in the ground (so 4 faces show). */
function pebble(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt) {
  const g = new THREE.OctahedronGeometry(1, 0);
  const p = g.attributes.position, seen = new Map();
  const sy = 0.5 + hash01(x, z, salt + 2) * 0.25, yaw = hash01(x, z, salt + 3) * 6.28;
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = 0.75 + 0.5 * hash01(x + p.getX(i) * 5, z + p.getZ(i) * 5, salt + Math.round(p.getY(i) + 3))));
    p.setXYZ(i, p.getX(i) * k * r * (1 + 0.35 * hash01(x, z, salt + 4)), p.getY(i) * k * r * sy, p.getZ(i) * k * r);
  }
  g.rotateY(yaw);
  g.translate(x, y + r * sy * 0.15, z);
  g.computeVertexNormals();
  stoneTone(x, z, salt + 5);
  return shade(finish(g), _c, y - r * sy * 0.85, r * sy * 2);
}
/** A fieldstone: a lumpy twenty-sided stone, flattened and mostly sunk. */
function fieldstone(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  const p = g.attributes.position, seen = new Map();
  const sy = 0.5 + hash01(x, z, salt + 2) * 0.2, yaw = hash01(x, z, salt + 3) * 6.28;
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = 0.82 + 0.3 * hash01(x + p.getX(i) * 7, z + p.getZ(i) * 7, salt + Math.round(p.getY(i) * 9))));
    p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * k * sy, p.getZ(i) * k);
  }
  g.rotateY(yaw);
  g.translate(x, y + r * sy * 0.2, z);
  g.computeVertexNormals();
  stoneTone(x, z, salt + 5);
  return shade(finish(g), _c, y - r * sy, r * sy * 2);
}
/** A flagstone laid in the path: an irregular five-sided slab, a hand thick, its top a little tilted, its edge sunk in the trail. */
function flagstone(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ yaw, /** @type {number} */ salt) {
  const top = [], base = [];
  const tx = (hash01(x, z, salt) - 0.5) * 0.05, tz = (hash01(x, z, salt + 1) - 0.5) * 0.05;
  for (let i = 0; i < 5; i++) {
    const a = yaw + (i / 5) * Math.PI * 2 + (hash01(x, z, salt + 2 + i) - 0.5) * 0.5, rr = r * (0.75 + 0.5 * hash01(x, z, salt + 8 + i));
    const px = Math.cos(a) * rr, pz = Math.sin(a) * rr;
    top.push([x + px, y + 0.09 + px * tx + pz * tz, z + pz]);
    base.push([x + px * 1.04, y - 0.01, z + pz * 1.04]);
  }
  const v = /** @type {number[]} */ ([]);
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c) => v.push(...a, ...b, ...c);
  const mid = [x, y + 0.095, z];
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    tri(mid, top[j], top[i]);
    tri(top[i], top[j], base[j]);
    tri(top[i], base[j], base[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  stoneTone(x, z, salt + 20);
  _c.lerp(C.earth, 0.15);
  return shade(finish(g), _c, y - 0.01, 0.1);
}

/** The slab (and only that) a point stands on, or null. */
const slabAt = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y) => P.SLABS.find((k) => k.y === y && x >= k.x0 && x <= k.x1 && z >= k.z0 && z <= k.z1) ?? null;

/** Every stone as [sortKey, geometry]: pebbles and fieldstones on the stony ground, flagstones along the paths. */
export function stoneList() {
  const cols = P.terracesColliders();
  /** @type {[number, THREE.BufferGeometry][]} */
  const out = [];
  const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ pad) => !(
    cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad)
    || poolDist(x, z) < pad + 0.4
    || Math.hypot(x - P.TERRACES_SPAWN.x, z - P.TERRACES_SPAWN.z) < 1.6
    || P.STAIRS.some((f) => Math.abs(x - f.x0) < f.w / 2 + pad && z > Math.min(f.z0, f.z1) - pad && z < Math.max(f.z0, f.z1) + pad)
    || (x > P.GAP.x0 - 0.5 && x < P.GAP.x1 + 0.5 && z > P.GAP.z0 - 0.5 && z < P.GAP.z1 + 0.5));
  for (const k of P.SLABS) {
    for (let gx = k.x0 + 1; gx < k.x1; gx += 2.4) for (let gz = k.z0 + 1; gz < k.z1; gz += 2.4) {
      const x = gx + (hash01(gx, gz, 201) - 0.5) * 1.9, z = gz + (hash01(gx, gz, 202) - 0.5) * 1.9;
      if (x < k.x0 + 1 || x > k.x1 - 1 || z < k.z0 + 1 || z > k.z1 - 1) continue;
      const s = stoniness(x, z, k);
      if (hash01(gx, gz, 203) > s * 0.55 || pathDist(x, z) < 0.55 || !clear(x, z, 0.5)) continue;
      const y = k.y + TURF_Y;
      const big = hash01(gx, gz, 204) < 0.22;
      if (big) out.push([hash01(x, z, 205), fieldstone(x, y, z, 0.2 + hash01(x, z, 206) * 0.14, 210)]);
      const n = big ? 2 : 1 + Math.floor(hash01(gx, gz, 207) * 2);
      for (let i = 0; i < n; i++) {
        const px = x + (hash01(x, z, 220 + i) - 0.5) * 1.1, pz = z + (hash01(x, z, 230 + i) - 0.5) * 1.1;
        if (!slabAt(px, pz, k.y) || !clear(px, pz, 0.4) || pathDist(px, pz) < 0.55) continue;
        out.push([hash01(px, pz, 208), pebble(px, y, pz, 0.1 + hash01(px, pz, 209) * 0.1, 240 + i * 7)]);
      }
    }
  }
  for (const p of PATHS) { // the flagstones: one about every 1.7 m along the trail, now left, now right of the middle
    const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), dx = (p.x1 - p.x0) / len, dz = (p.z1 - p.z0) / len;
    for (let d = 2.2; d < len - 1.2; d += 1.7) {
      const side = hash01(p.x0, d, 250) - 0.5;
      const x = p.x0 + dx * d - dz * side * 0.5, z = p.z0 + dz * d + dx * side * 0.5;
      if (!clear(x, z, 0.1)) continue;
      out.push([hash01(x, z, 251), flagstone(x, p.y + 0.045, z, 0.24 + hash01(x, z, 252) * 0.12, Math.atan2(dz, dx), 260)]);
    }
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/** Draws the ground into `scene`: the turf and the trails (one mesh), the stones (one mesh; `userData.halfVertices` is where the first half of them ends, a whole stone). */
export function drawGround(/** @type {THREE.Scene} */ scene, /** @type {THREE.Material} */ paintMat) {
  const kit = createKit('terraces');
  const turfMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, map: groundGrainTexture() });
  for (const k of P.SLABS) kit.put('turf', turfMat, turfGrid(k), { noCast: true });
  PATHS.forEach((p, i) => kit.put('turf', turfMat, trailStrip(p, i === 0), { noCast: true }));
  const stones = stoneList();
  for (const [, g] of stones) kit.put('stones', paintMat, g, { noCast: true });
  const total = stones.reduce((n, [, g]) => n + g.attributes.position.count, 0);
  let half = 0; // (the longest run of whole stones that is no more than half the vertices)
  for (const [, g] of stones) { if (half + g.attributes.position.count > total / 2) break; half += g.attributes.position.count; }
  for (const m of kit.meshes()) {
    if (m.name === STONES_MESH) m.userData.halfVertices = half;
    scene.add(m);
  }
}

/** The lower tiers' share of the stones: LOW draws the first half (the list is in a hash order, so it is spread over the whole place), LITE none. The turf is the ground and stays. */
export function applyGroundTier(/** @type {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number } | null }} */ { scene, tier }) {
  const turf = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | undefined} */ (scene.getObjectByName(TURF_MESH));
  if (turf) { turf.material.map = tier && tier.name === 'lite' ? null : groundGrainTexture(); turf.material.needsUpdate = true; }
  const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(STONES_MESH));
  if (!m) return;
  const lite = !!tier && tier.name === 'lite';
  const low = !!tier && (tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3);
  m.visible = !lite;
  const total = m.geometry.attributes.position.count;
  m.geometry.setDrawRange(0, low ? m.userData.halfVertices ?? total : Infinity);
}
