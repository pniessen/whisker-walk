// TEMPLE GARDEN (Stillwater Garden): the garden's stones, weathered (a look pass). Plain grey icosahedrons with flat facets read as white plastic in the afternoon sun; these are
// smooth-shaded, irregular, a warm mid grey, darker low down and at the waterline, with moss in the up-facing hollows. Pure arithmetic (hash01 of the stone's place): same every time.
// Stage b's helpers only (templegardenstageb.js): no mesh, no material, no collider of its own.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 } from './hashmath.js';

/** The garden's stone: a warm, weathered mid grey (darker than the plan's pale LOOK.stone, which the sun washes to white). */
export const TG_STONE = 0x8f897c;
export const TG_STONE_DARK = 0x6a665c;
export const TG_MOSS = 0x5b7a44;

const _a = new THREE.Color(), _b = new THREE.Color();

/** An irregular, smooth-shaded rock of radius r centred at (x, y, z): squash < 1 flattens it; `top` (metres above y), when given, cuts it flat there (a stepping stone's tread). */
export function rock(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, { squash = 0.8, top = /** @type {number | null} */ (null), detail = 1, stretch = 0.25 } = {}) {
  let g = /** @type {THREE.BufferGeometry} */ (new THREE.IcosahedronGeometry(1, detail));
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, sx = 1 + (hash01(x, z, salt) - 0.5) * stretch * 2, sz = 1 + (hash01(z, x, salt + 1) - 0.5) * stretch * 2, yaw = hash01(x, z, salt + 2) * 6.28;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const k = 0.84 + 0.3 * hash01(vx * 5 + salt, vz * 5, Math.round(vy * 7) + salt); // lumps
    let ox = vx * k * sx * r, oy = vy * k * squash * r, oz = vz * k * sz * r;
    if (top !== null && oy > top) oy = top - (1 - Math.min(1, Math.hypot(ox, oz) / r)) * 0.004; // the tread, all but level (a hair of dish so it is not a mirror)
    const rx = ox * c - oz * s, rz = ox * s + oz * c;
    p.setXYZ(i, rx + x, oy + y, rz + z);
  }
  g.computeVertexNormals();
  return g;
}

/** Weathers a painted geometry (after K.paint): darker toward its foot (below `y0`, within `fade` metres) and moss on the up-facing faces where a soft noise says so. Returns it. */
export function weather(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ y0, { fade = 0.35, moss = 0.55, salt = 1, dark = TG_STONE_DARK, green = TG_MOSS } = {}) {
  const p = g.attributes.position, n = g.attributes.normal, col = g.attributes.color;
  for (let i = 0; i < p.count; i++) {
    _a.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    const low = 1 - Math.min(1, Math.max(0, (p.getY(i) - y0) / fade));
    if (low > 0) _a.lerp(_b.setHex(dark), low * 0.7);
    const up = n.getY(i), noise = hash01(Math.round(p.getX(i) * 3), Math.round(p.getZ(i) * 3), salt);
    const m = Math.max(0, Math.min(1, (up - 0.45) * 2.2)) * Math.max(0, Math.min(1, (noise - (1 - moss)) * 3));
    if (m > 0) _a.lerp(_b.setHex(green), m * 0.85);
    col.setXYZ(i, _a.r, _a.g, _a.b);
  }
  return g;
}
