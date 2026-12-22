import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { withLocalUuids } from './localuuids.js';
import { noise3 } from './rockrelief.js';
import { makeFern } from './natureplant.js';

// =============================================================================
// The Gorge's nature corners (beauty pass: nature corners).
//
// Three small composed scenes on the open sand of the Narrows, 2.3 to 3.5 m
// beside the path, where the cat arrives and walks east. Each is one big
// recognisable thing, a few middle things and a few tiny finds:
//   A  a flood-wrecked pine log (the Highlands' pines come down in a flash
//      flood), bleached silver, its grain and a little lichen PAINTED into
//      the wood, bracket fungi on the path side, a rounded cobble it jammed
//      against, pebbles in its lee, two pine cones;
//   B  a seep boulder at the wall foot: damp sandstone with moss painted into
//      its top and a dark wet streak down its face, a smaller boulder beside
//      it, three kit ferns at its ends, two acorns on the sand;
//   C  a weathered stump with its roots flaring into the sand, growth rings
//      on its top, a bracket fungus and a snail, kit ferns at its foot.
// Everything is ONE merged vertex-coloured mesh (gorgeCorners: one draw call)
// plus the plant kit's fern group (gorgeCornersFerns: one draw call). Each
// piece is a single closed surface sunk a little into the ground, so nothing
// hangs. Seeded only (its own mulberry32 stream and noise3), no Math.random,
// no collider, no light. Still: only the ferns sway, and they hold one still
// frame under reduced motion. LOW builds the same scenes with coarser pieces
// (and without C's snail, the pebbles and the cones); LITE builds nothing.
// =============================================================================

const SEED = seedFromCode('gorge-nature-corners');
const _c = new THREE.Color();
/** sRGB hex to linear rgb, as vertex colours hold it @param {number} hex @param {number} [k] */
const lin = (hex, k = 1) => { _c.set(hex); return [_c.r * k, _c.g * k, _c.b * k]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (/** @type {number} */ v) => Math.max(0, Math.min(1, v));
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/**
 * One small grey grain map for every piece (a multiplier on the painted colour): soft isotropic mottle, which a piece stretches along
 * itself where it wants streaks (the log, the stump) and leaves as mottle on stone. Tiling (every wave is a whole number of cycles), no canvas, no random: its phases come from the seed.
 */
export function grainTexture() {
  const N = 128, data = new Uint8Array(N * N * 4), rng = mulberry32(SEED + 5);
  const waves = [[2, 3], [5, 1], [3, 7], [8, 5], [13, 11], [1, 16], [17, 4]].map(([fu, fv]) => ({ fu, fv, ph: rng() * 6.283, a: 1 / (1 + Math.hypot(fu, fv) / 6) }));
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const u = i / N, v = j / N;
      let t = 0, wsum = 0;
      for (const w of waves) { t += w.a * Math.cos(6.2832 * (w.fu * u + w.fv * v) + w.ph); wsum += w.a; }
      const g = 0.82 + 0.2 * (t / wsum) * 1.6; // 0.5 to 1.14, clipped
      const k = (j * N + i) * 4, b = Math.max(0, Math.min(255, Math.round(g * 255)));
      data[k] = data[k + 1] = data[k + 2] = b; data[k + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// Where the three corners stand, in metres: centre, which way the piece lies (radians), and its sand level comes from the ground.
export const CORNERS = Object.freeze({
  log: Object.freeze({ x: -41.6, z: -9.1, yaw: 0.1 }),
  boulder: Object.freeze({ x: -38.6, z: -13.05, yaw: 0.6 }),
  stump: Object.freeze({ x: -29.5, z: -13.0, yaw: 1.2 }),
});

/** @typedef {{ pos: number[], col: number[], idx: number[] }} Acc */
/**
 * Add an indexed surface to the merge list: positions, an index, a colour per vertex from paint(x, y, z, nx, ny, nz).
 * @param {THREE.BufferGeometry[]} out @param {number[]} pos @param {number[]} idx @param {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => number[]} paint
 */
function emit(out, pos, idx, paint, uvf = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => [x * 2.2 + z * 1.3, y * 2.2 + z * 0.7]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const c = paint(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const t = uvf(p.getX(i), p.getY(i), p.getZ(i)); uv[i * 2] = t[0]; uv[i * 2 + 1] = t[1]; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.push(g);
}

/**
 * A lumpy rounded stone: a coarse sphere pushed about by noise, squashed, its underside sunk into the ground.
 * @param {THREE.BufferGeometry[]} out @param {{ x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw: number, detail: number, seed: number, sink: number, lump?: number }} o
 * @param {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => number[]} paint @param {(x: number, y: number, z: number) => number[]} [uvf]
 */
function stone(out, o, paint, uvf) {
  // a sphere of W segments round and H rings down (poles are single points): detail 0 is 20 triangles, 1 is 64, 2 is 196
  const [W, H] = [[5, 3], [8, 5], [14, 8]][o.detail];
  const dirs = [[0, 1, 0]];
  for (let r = 1; r < H; r++) for (let q = 0; q < W; q++) { const ph = (r / H) * Math.PI, th = (q / W) * Math.PI * 2 + 0.3 * o.seed; dirs.push([Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)]); }
  dirs.push([0, -1, 0]);
  const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), pos = [], idx = [], lump = o.lump ?? 0.22;
  for (const [dx, dy, dz] of dirs) {
    const k = 1 + lump * (noise3(dx * 1.6 + o.seed, dy * 1.6, dz * 1.6, SEED + 11) - 0.5) * 2;
    // flatten the underside: below the sink line everything lies on the sand's level, well inside the stone
    const ly = Math.max(dy * o.ry * k, -o.sink), lx = dx * o.rx * k, lz = dz * o.rz * k;
    pos.push(o.x + lx * cy - lz * sy, o.y + ly, o.z + lx * sy + lz * cy);
  }
  const ring = (/** @type {number} */ r, /** @type {number} */ q) => 1 + (r - 1) * W + (q % W);
  for (let q = 0; q < W; q++) idx.push(0, ring(1, q + 1), ring(1, q));
  for (let r = 1; r < H - 1; r++) for (let q = 0; q < W; q++) { const a = ring(r, q), b = ring(r, q + 1), c = ring(r + 1, q), d = ring(r + 1, q + 1); idx.push(a, b, c, b, d, c); }
  const south = dirs.length - 1;
  for (let q = 0; q < W; q++) idx.push(south, ring(H - 1, q), ring(H - 1, q + 1));
  emit(out, pos, idx, paint, uvf);
}

/**
 * A tube along local +x with a ragged end each side: rings of `segs` points, radius from `radius(t, a)`, centreline from `bend(t)`.
 * @param {THREE.BufferGeometry[]} out @param {{ x: number, y: number, z: number, yaw: number, len: number, rings: number, segs: number, radius: (t: number, a: number) => number, bend: (t: number) => number[], endCut: (a: number, end: number) => number }} o
 * @param {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => number[]} paint @param {(x: number, y: number, z: number) => number[]} [uvf]
 */
function tube(out, o, paint, uvf) {
  const pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]), cy = Math.cos(o.yaw), sy = Math.sin(o.yaw);
  /** @param {number} lx @param {number} ly @param {number} lz */
  const place = (lx, ly, lz) => pos.push(o.x + lx * cy - lz * sy, o.y + ly, o.z + lx * sy + lz * cy);
  for (let r = 0; r <= o.rings; r++) {
    const t = r / o.rings;
    const [by, bz] = o.bend(t);
    for (let s = 0; s < o.segs; s++) {
      const a = (s / o.segs) * Math.PI * 2;
      const rad = o.radius(t, a);
      // the ends are broken off at different lengths round the rim
      const along = (t - 0.5) * o.len + (r === 0 ? o.endCut(a, 0) : r === o.rings ? -o.endCut(a, 1) : 0);
      place(along, by + Math.cos(a) * rad, bz + Math.sin(a) * rad);
    }
  }
  for (let r = 0; r < o.rings; r++) {
    for (let s = 0; s < o.segs; s++) {
      const a = r * o.segs + s, b = r * o.segs + ((s + 1) % o.segs), c = a + o.segs, d = b + o.segs;
      idx.push(a, b, c, b, d, c);
    }
  }
  // the two broken ends: a fan to a centre point set back in the wood
  for (const end of [0, 1]) {
    const r = end === 0 ? 0 : o.rings, base = r * o.segs, centre = pos.length / 3;
    const [by, bz] = o.bend(end);
    place((end - 0.5) * o.len + (end === 0 ? -0.11 : 0.11), by, bz); // a blunt dome, not a flat face
    for (let s = 0; s < o.segs; s++) {
      const a = base + s, b = base + ((s + 1) % o.segs);
      idx.push(...(end === 0 ? [centre, a, b] : [centre, b, a]));
    }
  }
  emit(out, pos, idx, paint, uvf);
}

/**
 * A bracket fungus: a half-round shelf whose back edge is sunk into the trunk it grows on, banded on top, pale gills under.
 * (ax, ay, az) is the spot on the trunk, (ox, oz) the unit direction out of it.
 * @param {THREE.BufferGeometry[]} out @param {{ ax: number, ay: number, az: number, ox: number, oz: number, r: number, tilt: number, seed: number, low?: boolean }} o
 */
function bracket(out, o) {
  const pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]), ARC = 4, RING = 2, tx = -o.oz, tz = o.ox; // tx, tz: along the trunk's surface
  const TOP = lin(0x9a5c2e), RIM = lin(0xcdbd98), DARK = lin(0x4e3018), GILL = lin(0xe6dcc4);
  // rings from the back (sunk in) to the lip; the arc spans -80..80 degrees; top surface then underside
  for (let side = 0; side < 2; side++) {
    for (let r = 0; r <= RING; r++) {
      for (let s = 0; s <= ARC; s++) {
        const u = (s / ARC - 0.5) * 2, reach = o.r * (r === 0 ? -0.12 : (r / RING) * Math.sqrt(Math.max(0.04, 1 - u * u * 0.85)));
        const thick = (side === 0 ? 0.3 : -0.15) * o.r * (1 - r / RING) + (side === 0 ? 0.12 * o.r * (1 - r / RING) : 0) * 0;
        const edge = r === RING ? 0 : 1; // the lip is where top and underside meet
        const y = o.ay + thick * edge - reach * o.tilt * (side === 0 ? 1 : 1);
        pos.push(o.ax + o.ox * reach + tx * u * o.r * 0.95, y, o.az + o.oz * reach + tz * u * o.r * 0.95);
      }
    }
  }
  const row = ARC + 1, face = (RING + 1) * row;
  for (let r = 0; r < RING; r++) {
    for (let s = 0; s < ARC; s++) {
      const a = r * row + s, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, c, b, d, c); // top, facing up and out
      idx.push(face + a, face + c, face + b, face + b, face + c, face + d); // underside, facing down
    }
  }
  const seed = o.seed;
  emit(out, pos, idx, (x, y, z, nx, ny) => {
    const d = Math.hypot(x - o.ax, z - o.az) / o.r;
    if (ny < -0.1) return mix(GILL, DARK, 0.15 * noise3(x * 40, y * 40, z * 40, SEED + seed));
    // concentric bands: dark brown, tan, rust, a pale growing rim
    const band = 0.5 + 0.5 * Math.sin(d * 11 + seed);
    return mix(mix(DARK, TOP, 0.35 + 0.65 * band), RIM, smooth(0.8, 0.95, d) * 0.9);
  });
}

/**
 * The corners' one merged geometry.
 * @param {{ y: (x: number, z: number) => number }} ground @param {{ low?: boolean }} [opts]
 */
export function cornersGeometry(ground, { low = false } = {}) {
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  const rng = mulberry32(SEED);
  const D = low ? 1 : 2; // stone detail
  const sand = lin(0xc7ad82);

  // ---------------------------------------------------------------- A: the flood log
  {
    const { x, z, yaw } = CORNERS.log, gy = ground.y(x, z);
    const R = 0.25, LEN = 2.9, SEG = low ? 6 : 10, RINGS = low ? 4 : 8, CY = gy + R * 0.7;
    const ca = Math.cos(yaw), sa = Math.sin(yaw);
    const bleach = lin(0xd0b98f), grey = lin(0x8a7458), crack = lin(0x3a2f26), fresh = lin(0xdcc79c), lichen = lin(0x93a066), damp = lin(0x5f5446), bark = lin(0x6a5238), barkDark = lin(0x3b2e20);
    tube(out, {
      x, y: CY, z, yaw, len: LEN, rings: RINGS, segs: SEG,
      // thicker at the root end (west), which flares into buttress lobes, thinning to the crown; the surface is lumpy, never a pipe
      radius: (t, a) => R * (1 - 0.3 * t) * (1 + 0.3 * Math.pow(Math.max(0, 1 - t * 5), 2) * (0.6 + 0.4 * Math.cos(a * 3 + 0.5)) + 0.16 * Math.exp(-(((t - 0.38) ** 2) / 0.002 + ((a - 4.4) ** 2) / 0.12)) + 0.12 * Math.exp(-(((t - 0.7) ** 2) / 0.002 + ((a - 1.2) ** 2) / 0.12))) * (1 + 0.2 * (noise3(t * 7, a * 1.1, 0, SEED + 21) - 0.5)) * (1 - 0.12 * Math.abs(Math.cos(a * 2 + t * 4))) * (t < 0.01 || t > 0.99 ? 0.78 : 1),
      bend: (t) => [0.04 * Math.sin(t * 3.1), 0.06 * Math.sin(t * 2.2 + 1)],
      endCut: (a, end) => (end === 0 ? 0.04 : 0.1) * noise3(a * 1.7, end * 9, 0, SEED + 22) + 0.02,
    }, (px, py, pz, nx, ny, nz) => {
      // the local frame: along the log (lx), and round it (ang, 0 = straight up)
      const lx = (px - x) * ca + (pz - z) * sa, lz = -(px - x) * sa + (pz - z) * ca;
      const ang = Math.atan2(lz, py - CY);
      // bleached wood grain: long streaks along the log, finer ones round it, dark cracks where a ridge of noise runs
      const streak = noise3(lx * 0.8, ang * 3.2, 0, SEED + 23), fine = noise3(lx * 4, ang * 12, 3, SEED + 24);
      let c = mix(bleach, grey, clamp01(0.1 + 1.1 * streak * streak + 0.4 * (fine - 0.5)));
      const ridge = Math.abs(noise3(lx * 0.9, ang * 5.5, 7, SEED + 25) - 0.5);
      if (ridge < 0.045) c = mix(c, crack, 0.85 * (1 - ridge / 0.045));
      // old bark clinging in dark ridged patches on the upper flanks of the thicker half
      const barkPatch = smooth(0.55, 0.62, noise3(lx * 1.3, ang * 2, 17, SEED + 27) - 0.15 * (lx / LEN + 0.5)) * smooth(-0.1, 0.4, ny + 0.2);
      c = mix(c, mix(bark, barkDark, noise3(lx * 5, ang * 20, 5, SEED + 28)), barkPatch * 0.9);
      // the broken ends: fresh pale wood with growth rings
      if (Math.abs(lx) > LEN * 0.46 && Math.abs(nx * ca + nz * sa) > 0.5) c = mix(c, mix(fresh, damp, 0.6 + 0.2 * Math.sin(Math.hypot(py - CY, lz) * 60)), 0.55);
      // lichen and moss in soft patches on the upper side of the damper, west half
      const up = smooth(0.0, 0.7, ny), patch = smooth(0.56, 0.66, noise3(lx * 1.8, ang * 2.5, 11, SEED + 26));
      c = mix(c, mix(lichen, lin(0x55692f), 0.6 * fine), up * patch * smooth(0.2, -0.9, lx / LEN * 2 - 0.2) * 0.85);
      return mix(c, damp, smooth(0.1, -0.55, ny) * 0.7);
    }, (px, py, pz) => [((px - x) * ca + (pz - z) * sa) * 0.1, Math.atan2(-(px - x) * sa + (pz - z) * ca, py - CY) / 6.2832 * 3]);
    // three bracket fungi on the path side (+z): shelves stepping up the flank
    [[-0.5, -0.05, 0.1], [0.45, 0.04, 0.08]].forEach(([along, lift, r], i) => {
      const lx = along * LEN * 0.5, lz = -R * 0.9, ly = CY + 0.02 + lift;
      bracket(out, { ax: x + lx * ca - lz * sa, ay: ly, az: z + lx * sa + lz * ca, ox: sa * 0.35, oz: -ca, r: r * 1.15, tilt: 0.5, seed: i * 2.3 + 1, low });
    });
    // the cobble the root end jammed against
    const ex = x - ca * (LEN / 2 - 0.02), ez = z - sa * (LEN / 2 - 0.02) + 0.1;
    stone(out, { x: ex, y: ground.y(ex, ez) + 0.14, z: ez, rx: 0.3, ry: 0.2, rz: 0.26, yaw: 0.5, detail: 1, seed: 5, sink: 0.1 }, (px, py, pz, nx, ny) => {
      const m = smooth(0.4, 0.8, ny) * smooth(0.5, 0.62, noise3(px * 5, py * 5, pz * 5, SEED + 31));
      return mix(mix(lin(0xa89068), lin(0x8a7458), noise3(px * 7, py * 3, pz * 7, SEED + 32)), lin(0x4d6428), m * 0.85);
    });
    if (!low) {
      // pebbles in the log's lee, in the sand
      for (let i = 0; i < 2; i++) {
        const t = rng(), s = 0.55 + rng() * 0.5, px = x + (t - 0.5) * LEN * 0.7 * ca, pz = z + (t - 0.5) * LEN * 0.7 * sa - 0.38 - rng() * 0.25;
        stone(out, { x: px, y: ground.y(px, pz) + 0.02, z: pz, rx: 0.07 * s, ry: 0.045 * s, rz: 0.06 * s, yaw: rng() * 3, detail: 0, seed: i * 3, sink: 0.012 }, (qx, qy, qz) => mix(lin(0xd8cdb8), lin(0xa89678), noise3(qx * 30, qy * 30, qz * 30, SEED + 33)));
      }
      // a pine cone on the sand, its scales painted in bands
      const cx = x + 0.75, cz = z - 0.72, ca2 = 0.8;
      stone(out, { x: cx, y: ground.y(cx, cz) + 0.032, z: cz, rx: 0.07, ry: 0.034, rz: 0.034, yaw: ca2, detail: 0, seed: 40, sink: 0.02, lump: 0.1 }, (qx, qy, qz) => {
        const u = (qx - cx) * Math.cos(ca2) - (qz - cz) * Math.sin(ca2), band = 0.5 + 0.5 * Math.sin(u * 110 + Math.atan2(qy, qz - cz) * 5);
        return mix(lin(0x5e4128), lin(0xa07a4c), band);
      });
    }
  }

  // ---------------------------------------------------------------- B: the seep boulder
  {
    const { x, z, yaw } = CORNERS.boulder, gy = ground.y(x, z), ca = Math.cos(yaw), sa = Math.sin(yaw);
    const stoneCol = lin(0xb0946e), wet = lin(0x4a3a2c), moss = lin(0x435a26), mossLight = lin(0x62772f);
    /** @param {number} cx @param {number} cz @param {number} s */
    const boulderPaint = (cx, cz, s) => (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ pz, /** @type {number} */ nx, /** @type {number} */ ny, /** @type {number} */ nz) => {
      // sandstone with bedding bands (the canyon's own layers, small) and grain
      const bed = 0.5 + 0.5 * Math.sin((py - gy) * 22 + 3 * noise3(px * 2, 0, pz * 2, SEED + 57));
      let c = mix(stoneCol, lin(0x86704f), 0.55 * noise3(px * 2, py * 9, pz * 2, SEED + 51) + 0.4 * bed + 0.15 * noise3(px * 16, py * 16, pz * 16, SEED + 52));
      // the seep: dark wet streaks down the face that looks at the path (+z), widening toward the foot
      const v = Math.abs(noise3(px * 3.4 + cx, 0, pz * 3.4, SEED + 53) - 0.5);
      const wetness = smooth(0.05, 0.6, nz) * smooth(0.2, 0.08, v) * smooth(gy + 0.8 * s, gy + 0.1, py);
      c = mix(c, wet, 0.85 * wetness);
      // moss painted into the top and the damp foot: soft edges, brighter tips
      const m = smooth(0.55, 0.7, noise3(px * 4.5 + cx, py * 4.5, pz * 4.5 + cz, SEED + 54) + 0.3 * ny - 0.12) + 0.5 * smooth(0.45, 0.3, py - gy) * smooth(0.5, 0.58, noise3(px * 7, py * 7, pz * 7, SEED + 55));
      return mix(c, mix(moss, mossLight, noise3(px * 14, py * 14, pz * 14, SEED + 56)), clamp01(m) * 0.88);
    };
    stone(out, { x, y: gy + 0.34, z, rx: 0.8, ry: 0.46, rz: 0.58, yaw, detail: low ? 1 : 2, seed: 1, sink: 0.2, lump: 0.2 }, boulderPaint(x, z, 1));
    const sx = x + ca * 0.95 + sa * 0.25, sz = z + sa * 0.95 - ca * 0.25;
    stone(out, { x: sx, y: ground.y(sx, sz) + 0.18, z: sz, rx: 0.4, ry: 0.26, rz: 0.34, yaw: yaw + 1, detail: 1, seed: 9, sink: 0.1 }, boulderPaint(sx, sz, 0.55));
    if (!low) {
      // two acorns on the sand in front of it: a brown nut and its darker cap
      for (let i = 0; i < 2; i++) {
        const px = x + 0.3 + i * 0.28, pz = z + 0.95 + i * 0.12, a = 0.6 + i * 2;
        stone(out, { x: px, y: ground.y(px, pz) + 0.02, z: pz, rx: 0.034, ry: 0.022, rz: 0.022, yaw: a, detail: 0, seed: 60 + i, sink: 0.012, lump: 0.05 }, (qx) => mix(lin(0x8a6a38), lin(0x3f2d18), smooth(0.0, 0.03, (qx - px) * Math.cos(a))));
      }
    }
  }

  // ---------------------------------------------------------------- C: the stump
  {
    const { x, z, yaw } = CORNERS.stump, gy = ground.y(x, z), RING = low ? 3 : 5, SEG = low ? 7 : 9, H = 0.7;
    const pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
    const top = (/** @type {number} */ a, /** @type {number} */ rr) => H + 0.05 * (noise3(Math.cos(a) * 2 + 3, rr * 4, Math.sin(a) * 2, SEED + 61) - 0.5) + 0.02 * Math.cos(a - 0.7) * rr; // ragged, sloping
    // the wall: rings from below ground up to the broken top; roots flare in three lobes at the foot
    for (let r = 0; r <= RING; r++) {
      const t = (low ? [0, 0.3, 0.7, 1] : [0, 0.12, 0.35, 0.65, 0.85, 1])[r];
      for (let s = 0; s < SEG; s++) {
        const a = (s / SEG) * Math.PI * 2 + yaw;
        const flare = 1 + (0.32 * Math.pow(1 - t, 2.4)) * (0.5 + 0.5 * Math.cos(a * 3 + 0.4)) + 0.05 * (noise3(a * 2, t * 3, 0, SEED + 62) - 0.5);
        const rad = 0.26 * flare * (1 + 0.14 * (noise3(Math.cos(a) * 3, t * 5, Math.sin(a) * 3, SEED + 63) - 0.5));
        const y = r === 0 ? -0.1 : t * top(a, 1);
        pos.push(x + Math.cos(a) * rad, gy + y, z + Math.sin(a) * rad);
      }
    }
    for (let r = 0; r < RING; r++) for (let s = 0; s < SEG; s++) { const a = r * SEG + s, b = r * SEG + ((s + 1) % SEG), c = a + SEG, d = b + SEG; idx.push(a, b, c, b, d, c); }
    // the top: a dished disc (rim ring + a centre point)
    const rim = RING * SEG, centre = pos.length / 3;
    pos.push(x, gy + H - 0.05, z);
    for (let s = 0; s < SEG; s++) idx.push(centre, rim + ((s + 1) % SEG), rim + s);
    const bark = lin(0x9a8670), barkDark = lin(0x4a3b2d), wood = lin(0xd6c298), mossC = lin(0x4a6128);
    emit(out, pos, idx, (px, py, pz, nx, ny) => {
      const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
      if (ny > 0.55 && py > gy + H * 0.8) {
        // the cut top: growth rings round a slightly off-centre heart, silvering to the rim, moss in the shaded north-west rim
        const rr = Math.hypot(dx - 0.02, dz + 0.012);
        let c = mix(wood, lin(0x9a8a6e), smooth(0.05, 0.26, d));
        c = mix(c, lin(0x6f5d44), 0.55 * Math.max(0, Math.sin(rr * 95 + 6 * noise3(dx * 6, 0, dz * 6, SEED + 64))));
        const m = smooth(0.5, 0.7, noise3(dx * 9, 0, dz * 9, SEED + 65)) * smooth(0.08, 0.26, d) * smooth(0.3, -0.7, Math.cos(a - 3.9));
        return mix(c, mossC, m * 0.9);
      }
      // the bark: deep vertical furrows, mossy in the lower, damp north-west side and at the root flare
      const furrow = noise3(a * 7, py * 2, 0, SEED + 66), c0 = mix(bark, barkDark, clamp01(furrow * 1.6 - 0.3));
      const mp = smooth(0.5, 0.64, noise3(dx * 8, py * 7, dz * 8, SEED + 67)) * (smooth(gy + 0.34, gy, py) * 0.9 + 0.35 * smooth(0.3, -0.8, Math.cos(a - 3.9)));
      return mix(c0, mix(mossC, lin(0x66792f), noise3(px * 20, py * 20, pz * 20, SEED + 68)), clamp01(mp) * 0.85);
    }, (px, py, pz) => [py * 0.3, Math.atan2(pz - z, px - x) / 6.2832 * 3]);
    // two bracket fungi on the path side (+z), one above the other, and a snail on the broken top
    const fa = Math.PI / 2 + 0.2;
    for (let i = 0; i < 2; i++) {
      const rad = 0.26 * 0.98, a = fa + i * 0.7 - 0.2, hy = gy + 0.46 - i * 0.04;
      bracket(out, { ax: x + Math.cos(a) * rad, ay: hy, az: z + Math.sin(a) * rad, ox: Math.cos(a), oz: Math.sin(a), r: 0.1 - i * 0.025, tilt: 0.3, seed: 5 + i, low });
    }
    if (!low) {
      // a snail on the broken top: a round shell painted with a spiral band, riding on its soft body
      const sx = x + 0.06, sz = z + 0.02, sy = gy + H - 0.04;
      stone(out, { x: sx, y: sy + 0.04, z: sz, rx: 0.036, ry: 0.036, rz: 0.03, yaw: 2.2, detail: 1, seed: 80, sink: 0.04, lump: 0.04 }, (qx, qy) => {
        const a = Math.atan2(qy - (sy + 0.04), qx - sx), d = Math.hypot(qx - sx, qy - (sy + 0.04));
        return mix(lin(0xe2d0a6), lin(0x7e5a36), 0.5 + 0.5 * Math.sin((a + d * 90) * 2));
      });
    }
  }

  const geo = mergeGeometries(out, false);
  for (const g of out) g.dispose();
  void sand;
  return geo;
}

/**
 * Kit fern placements at the ends of the boulder and the stump's foot (seeded, scale 1 or under).
 * @param {{ y: (x: number, z: number) => number }} ground @param {{ low?: boolean }} [opts]
 */
export function cornerFernPlacements(ground, { low = false } = {}) {
  const b = CORNERS.boulder;
  /** @type {[number, number, number, number][]} */
  const spots = [[b.x - 1.25, b.z + 0.1, 0.9, 0.5], [b.x + 1.55, b.z + 0.1, 0.85, 4.0], [b.x + 0.15, b.z - 0.72, 0.75, 5.2]];
  return spots.filter((_, i) => !low || i === 0).map(([x, z, scale, yaw]) => ({ x, z, y: ground.y(x, z), scale, yaw }));
}

/**
 * Builds the corners into the scene. Hands back the area-life wrapper that sways the ferns (and holds them still under reduced motion).
 * @param {THREE.Object3D} scene @param {{ ground: { y: (x: number, z: number) => number }, tier?: string | { name?: string } | null }} opts
 */
export function addCorners(scene, { ground, tier }) {
  const name = typeof tier === 'string' ? tier : tier?.name;
  const none = { wrap: (/** @type {{ update: Function }} */ life) => life };
  if (name === 'lite') return none;
  const low = name === 'low';
  const mesh = withLocalUuids('gorge-uuids-nature-corners', () => {
    const m = new THREE.Mesh(cornersGeometry(ground, { low }), litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, map: grainTexture() }));
    m.name = 'gorgeCorners';
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  });
  scene.add(mesh);
  const ferns = withLocalUuids('gorge-uuids-nature-corners-ferns', () => makeFern({ placements: cornerFernPlacements(ground, { low }), seed: 91, tier: low ? 'low' : 'high', reducedMotion: false }));
  ferns.object.name = 'gorgeCornersFerns';
  scene.add(ferns.object);
  return {
    /** @template {{ update: Function }} L @param {L} life @param {{ reducedMotion?: boolean }} ctx @returns {L} */
    wrap(life, ctx = {}) {
      const inner = life.update;
      life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ cat, /** @type {unknown[]} */ ...more) => {
        ferns.update(ctx.reducedMotion ? 7.3 : t, ctx.reducedMotion ? undefined : cat);
        return inner.call(life, dt, t, cat, ...more);
      };
      return life;
    },
  };
}
