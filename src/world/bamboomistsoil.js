// =============================================================================
// BAMBOO MIST (beauty pass: the ground). The lawn's own colour map: a 20 m tile of damp grove floor painted once from a seeded stream (mulberry32; no clock, no Math.random): moss and olive blotches, bare brown soil, dark wet
// patches, a litter of narrow fallen bamboo leaves lying every way, and grit. It replaces the lawn's plain grass tile (a clone of the material, so no other place changes); zero triangles, zero draws.
// =============================================================================

import * as THREE from 'three';
import { mulberry32 } from '../rng.js';

export const SOIL = Object.freeze({ size: 1024, metres: 20, blobs: 150, leaves: 1700, grit: 3200, mossPatches: 16 });
const BASE = '#618356'; // the lawn's own colour (GRASS 0x5d7d52 lifted by its surface)
const BLOB = ['#6f8a4c', '#58774a', '#7a7f4a', '#6a5a3c', '#7c6a44', '#4d6e4c', '#5a6b3e', '#86905a'];
const LEAF = ['#9a8450', '#82703e', '#665532', '#a8925e', '#756538', '#8c7e46', '#5a4e2e'];
const MOSS = ['#4f7a34', '#5d8a3c', '#476a30'];

/** Draws `fn` at the tile's position and its wrapped copies, so the tile has no seam. */
function wrapped(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ reach, /** @type {number} */ size, /** @type {(x: number, y: number) => void} */ fn) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    const px = x + dx, py = y + dy;
    if (px > -reach && px < size + reach && py > -reach && py < size + reach) fn(px, py);
  }
}

/** The painted tile (a canvas), or null where there is no canvas. */
export function paintSoil(/** @type {number} */ size = SOIL.size) {
  const canvas = /** @type {HTMLCanvasElement} */ (document.createElement('canvas'));
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const rnd = mulberry32(0x50117), pick = (/** @type {string[]} */ a) => a[Math.floor(rnd() * a.length)];
  ctx.fillStyle = BASE; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < SOIL.blobs; i++) { // soft blotches of moss, olive, soil and damp
    const x = rnd() * size, y = rnd() * size, r = size * (0.04 + rnd() * 0.09), c = pick(BLOB), a = 0.3 + rnd() * 0.35;
    wrapped(x, y, r, size, (px, py) => {
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); g.addColorStop(1, c + '00');
      ctx.fillStyle = g; ctx.fillRect(px - r, py - r, r * 2, r * 2);
    });
  }
  for (let i = 0; i < SOIL.mossPatches; i++) { // moss: a crowd of tiny green flecks
    const x = rnd() * size, y = rnd() * size, r = size * (0.015 + rnd() * 0.03);
    for (let k = 0; k < 90; k++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r, s = 1.5 + rnd() * 2.5;
      ctx.fillStyle = pick(MOSS) + 'cc';
      wrapped(x + Math.cos(a) * d, y + Math.sin(a) * d, s, size, (px, py) => { ctx.beginPath(); ctx.arc(px, py, s * 0.6, 0, 6.283); ctx.fill(); });
    }
  }
  for (let i = 0; i < SOIL.leaves; i++) { // fallen narrow leaves, every way, thicker in the blotches' dark places
    const x = rnd() * size, y = rnd() * size, len = 5 + rnd() * 6, wd = 0.9 + rnd() * 0.8, yaw = rnd() * 3.1416;
    ctx.fillStyle = pick(LEAF) + (rnd() < 0.3 ? 'e8' : 'b0');
    wrapped(x, y, len, size, (px, py) => { ctx.beginPath(); ctx.ellipse(px, py, len, wd, yaw, 0, 6.283); ctx.fill(); });
  }
  for (let i = 0; i < SOIL.grit; i++) { // grit and crumbs
    const x = rnd() * size, y = rnd() * size, s = 1 + rnd() * 1.2;
    ctx.fillStyle = rnd() < 0.55 ? 'rgba(40,32,22,0.26)' : 'rgba(200,190,150,0.2)';
    wrapped(x, y, s, size, (px, py) => ctx.fillRect(px, py, s, s));
  }
  return canvas;
}

/** The lawn's new colour map (repeating every `SOIL.metres` across a lawn of `lawnSize` metres), or null. */
export function soilTexture(/** @type {number} */ lawnSize) {
  const canvas = paintSoil();
  if (!canvas) return null;
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(lawnSize / SOIL.metres, lawnSize / SOIL.metres);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Gives the lawn this map on a CLONE of its material (white, so the map carries the colour). Returns the texture, or null. */
export function dressLawn(/** @type {THREE.Mesh} */ lawn) {
  const size = /** @type {THREE.PlaneGeometry} */ (lawn.geometry).parameters?.width ?? 120;
  const tex = soilTexture(size);
  if (!tex) return null;
  const mat = /** @type {THREE.MeshStandardMaterial} */ (lawn.material).clone();
  mat.map = tex; mat.color.setHex(0xffffff); mat.needsUpdate = true;
  lawn.material = mat;
  return tex;
}
