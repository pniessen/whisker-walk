// Rock Canyon: the soil. What the floor is made of, from the cat's eye down: a tiling grain map (wind ripples in the sand, flecks of grit and gravel; also its own bump, so the low
// sun catches the ripples) on the floor's own material, and the colour of every floor vertex (pale wind-blown sand, iron-red patches, grey gravel at the wall feet, a packed hard
// path with a swept, lighter verge, damp dark soil with a little moss round the spring and the channel). Real desert-wadi ground: sand over hardpan, scree aprons under the cliffs,
// damp ground and moss where water seeps. Pure and seeded (hash01 and fixed numbers): no random number, no clock, no canvas. The floor's drawing (canyonland.js) calls these two.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';

export const SOIL = Object.freeze({ tile: 3, size: 256, bump: 0.7 }); // metres one tile of the grain map covers, its pixels a side, the bump's strength

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const step = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;

/** Smooth value noise at (x, z) over a lattice of `s` metres (not tiling: the colour of the place). */
function vnoise(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ salt) {
  const u = x / s, v = z / s, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
  const a = step(0, 1, fu), b = step(0, 1, fv);
  return mix(mix(hash01(i, j, salt), hash01(i + 1, j, salt), a), mix(hash01(i, j + 1, salt), hash01(i + 1, j + 1, salt), a), b);
}

// ---- the grain map ------------------------------------------------------------------------------------------------------------------
/** Value noise that tiles over `n` lattice cells (u and v in 0..1). */
function tileNoise(/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ n, /** @type {number} */ salt) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = step(0, 1, x - i), b = step(0, 1, y - j);
  const h = (/** @type {number} */ p, /** @type {number} */ q) => hash01(((p % n) + n) % n, ((q % n) + n) % n, salt);
  return mix(mix(h(i, j), h(i + 1, j), a), mix(h(i, j + 1), h(i + 1, j + 1), a), b);
}

/** The grain's height (0 to 1) at (u, v) of the tile: wind ripples bent by noise, a rolling swell and fine grit. Tiles in both directions. */
function grain(/** @type {number} */ u, /** @type {number} */ v) {
  const bend = tileNoise(u, v, 3, 5) * 0.55 + tileNoise(u, v, 8, 6) * 0.12;
  const rip = 0.5 + 0.5 * Math.sin(Math.PI * 2 * (7 * u + 2 * v + bend)); // ripples a little under half a metre apart, running along the canyon
  const sharp = 1 - Math.abs(2 * rip - 1) ** 1.6; // a soft crest and a narrow trough
  const swell = tileNoise(u, v, 4, 7) * 0.5 + tileNoise(u, v, 16, 8) * 0.3;
  const grit = tileNoise(u, v, 64, 9) * 0.6 + tileNoise(u, v, 128, 10) * 0.4;
  return clamp01(0.2 * sharp + 0.34 * swell + 0.3 * grit);
}

/** The grain map as a repeating colour texture and its height (for the bump): sand with small dark, grey pebbles bedded in it. Same every time. */
export function createSoilTextures() {
  const n = SOIL.size, data = new Uint8Array(n * n * 4), high = new Uint8Array(n * n * 4);
  const pebbles = [];
  for (let k = 0; k < 44; k++) pebbles.push({ x: hash01(k, 1, 21), y: hash01(k, 2, 22), r: (1.3 + 1.9 * hash01(k, 3, 23) ** 2) / n, h: 0.6 + 0.4 * hash01(k, 4, 24), t: hash01(k, 5, 25) });
  for (let py = 0; py < n; py++) {
    for (let px = 0; px < n; px++) {
      const u = (px + 0.5) / n, v = (py + 0.5) / n;
      let h = grain(u, v), stone = 0, tint = 0;
      for (const p of pebbles) {
        const du = Math.abs(u - p.x), dv = Math.abs(v - p.y), d = Math.hypot(Math.min(du, 1 - du), Math.min(dv, 1 - dv)) / p.r;
        if (d < 1) { const dome = Math.sqrt(1 - d * d); if (dome > stone) { stone = dome; tint = p.t; h = Math.max(h, mix(h, p.h, dome)); } }
      }
      let w = 0.8 + 0.28 * grain(u, v), r = 1, g = 0.96, b = 0.9;
      const warm = tileNoise(u, v, 8, 11) - 0.5;
      r += 0.05 * warm; b -= 0.06 * warm;
      if (stone > 0.25) { const k = Math.min(1, (stone - 0.25) * 3), dark = 0.76 + 0.16 * tint; w = mix(w, dark + 0.1 * stone, k); g = mix(g, 0.94, k); b = mix(b, 0.9 + 0.1 * tint, k); }
      const o = (py * n + px) * 4;
      data[o] = Math.round(255 * clamp01(w * r)); data[o + 1] = Math.round(255 * clamp01(w * g)); data[o + 2] = Math.round(255 * clamp01(w * b)); data[o + 3] = 255;
      high[o] = high[o + 1] = high[o + 2] = Math.round(255 * h); high[o + 3] = 255;
    }
  }
  const make = (/** @type {Uint8Array} */ px, /** @type {boolean} */ colour) => {
    const tex = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (colour) tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };
  return { map: make(data, true), height: make(high, false) };
}

/** The floor's own material: vertex colour times the grain map, with the height map as its bump. */
export function createSoilMaterial() {
  const { map, height } = createSoilTextures();
  return litMaterial(0xffffff, { vertexColors: true, roughness: 0.96, map, bumpMap: height, bumpScale: SOIL.bump });
}

/** The floor's uv at (x, z): one tile every SOIL.tile metres, so a metre of ground is the same size of grain everywhere. */
export const soilUv = (/** @type {number} */ x, /** @type {number} */ z) => [x / SOIL.tile, z / SOIL.tile];

// ---- the colour of the ground -------------------------------------------------------------------------------------------------------
const col = (/** @type {number} */ h) => new THREE.Color(h);
const SAND = col(P.LOOK.floor), PALE = col(0xe7cf9f), RUST = col(0xb97b4a), GRAVEL = col(0x9d8c72), DAMP = col(0x8d7550), MOSS = col(0x6c7d45), PACKED = col(0x9f8159), VERGE = col(0xe2c996);
const _c = new THREE.Color();
const memo = /** @type {Map<string, number>} */ (new Map());

/** How far the nearest wall is from (x, z), up to `far` metres: eight directions, half a metre at a time (solid rock is "not floor"). */
function wallGap(/** @type {number} */ x, /** @type {number} */ z, far = 3) {
  let best = far;
  for (let k = 0; k < 8; k++) {
    const dx = Math.cos(k * Math.PI / 4), dz = Math.sin(k * Math.PI / 4);
    for (let d = 0.5; d < best; d += 0.5) if (!P.onFloor(x + dx * d, z + dz * d)) { best = d; break; }
  }
  return best;
}

/** The distance from (x, z) to the water channel's centre line. */
export function channelGap(/** @type {number} */ x, /** @type {number} */ z) {
  const pts = P.CHANNEL.pts;
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const t = l2 === 0 ? 0 : clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2);
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t)));
  }
  return best;
}

/** The floor's colour at (x, z), at height y (hex): patches of pale and iron-red sand, scree under the walls, damp and moss near water, hardpan on the path with a swept verge. */
export function soilColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y) {
  const key = `${x},${z}`, seen = memo.get(key);
  if (seen !== undefined) return seen;
  const n1 = vnoise(x, z, 11, 1), n2 = vnoise(x, z, 3.4, 2), n3 = vnoise(x, z, 1.3, 3), n4 = vnoise(x + 40, z - 17, 6.5, 4);
  _c.copy(SAND);
  _c.lerp(PALE, step(0.45, 0.8, n1) * 0.9);
  _c.lerp(RUST, step(0.45, 0.75, n4) * 0.7);
  const apron = 1 - clamp01(wallGap(x, z) / 3); // the scree under the cliffs
  _c.lerp(GRAVEL, apron * (0.5 + 0.5 * n2)).multiplyScalar(1 - 0.16 * apron * (0.4 + n3));
  const spring = Math.hypot(x - P.SPRING.x, z - P.SPRING.z), water = Math.min(channelGap(x, z), spring - P.SPRING.r);
  const damp = Math.max(0.78 * (1 - step(0.2, 1.9, water)), 0.7 * (1 - step(1.5, 5, spring)));
  _c.lerp(DAMP, damp);
  _c.lerp(MOSS, damp * step(0.42, 0.72, n3) * (spring < 5.5 ? 0.85 : 0.4));
  const gap = P.pathGap(x, z), packed = step(0.55, -0.5, gap), verge = Math.exp(-(((gap - 0.65) / 0.55) ** 2));
  _c.lerp(PACKED, packed * 0.85 * (1 - 0.5 * damp)).lerp(VERGE, verge * 0.6 * (1 - packed) * (1 - damp));
  _c.multiplyScalar(1.1 + 0.07 * (n3 - 0.5) + y * 0.1);
  const hex = _c.getHex();
  memo.set(key, hex);
  return hex;
}
