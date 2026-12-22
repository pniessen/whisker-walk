// ANDEAN TERRACES: THE TURF'S GRAIN. One small tile painted once (no random number: every mark is hash01 of its own number) and laid over the turf's vertex colours, which it multiplies:
// bunchgrass clumps (a dark heart, blades fanning out of it), single blades, pale dry stalks. The painting is mostly light and only darkens, so the
// turf's colours stay what terracesground.js chose. The tile repeats every TILE_M metres and wraps at its edges, so no seam shows. Headless (no document) it answers null: the turf is then plain colour.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

export const TILE_M = 4;
const S = 256;
/** @type {THREE.CanvasTexture | null | undefined} */
let cached;

/** Draws `fn` at the point and at its wrapped copies, so a mark over the tile's edge continues on the far side. */
function wrapped(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {(x: number, y: number) => void} */ fn) {
  for (const dx of x < r ? [0, S] : x > S - r ? [0, -S] : [0]) for (const dy of y < r ? [0, S] : y > S - r ? [0, -S] : [0]) fn(x + dx, y + dy);
}

export function groundGrainTexture() {
  if (cached !== undefined) return cached;
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (canvas) canvas.width = canvas.height = S * 2; // (drawn in a 256 square, at twice the pixels)
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return (cached = null);
  ctx.scale(2, 2);
  ctx.fillStyle = 'rgb(242,242,242)';
  ctx.fillRect(0, 0, S, S);
  ctx.lineCap = 'round';
  const blade = (/** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ a, /** @type {number} */ len, /** @type {number} */ w, /** @type {string} */ style) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = w;
    wrapped(x0, y0, len, (x, y) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); ctx.stroke(); });
  };
  for (let i = 0; i < 760; i++) { // single blades, short and a little darker than the ground
    const k = hash01(i, 1, 301);
    blade(hash01(i, 2, 301) * S, hash01(i, 3, 301) * S, (1.2 + hash01(i, 4, 301) * 0.7) * (hash01(i, 13, 301) < 0.5 ? 1 : -1) , 4 + hash01(i, 5, 301) * 6, 1, `rgba(60,60,30,${(0.07 + 0.11 * k).toFixed(2)})`);
  }
  for (let i = 0; i < 56; i++) { // the bunchgrass: a soft dark heart, then a few blades leaning out of it
    const cx = hash01(i, 6, 301) * S, cy = hash01(i, 7, 301) * S, r = 6 + hash01(i, 8, 301) * 8;
    wrapped(cx, cy, r, (x, y) => {
      const heart = ctx.createRadialGradient(x, y, 0, x, y, r * 0.8);
      heart.addColorStop(0, 'rgba(50,50,20,0.3)');
      heart.addColorStop(1, 'rgba(50,50,20,0)');
      ctx.fillStyle = heart;
      ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, 6.29); ctx.fill();
    });
    for (let j = 0; j < 11; j++) {
      const a = hash01(i, j, 302) * 6.28, len = r * (0.5 + 1.1 * hash01(i, j, 303));
      blade(cx + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2, a, len, 1.6, `rgba(70,70,30,${(0.14 + 0.14 * hash01(i, j, 304)).toFixed(2)})`);
    }
    for (let j = 0; j < 3; j++) { // pale dry stalks standing out of it
      const a = hash01(i, j, 305) * 6.28;
      blade(cx, cy, a, r * (0.9 + 0.7 * hash01(i, j, 306)), 1.1, 'rgba(255,255,235,0.55)');
    }
  }
  const tex = new THREE.CanvasTexture(/** @type {HTMLCanvasElement} */ (canvas));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return (cached = tex);
}
