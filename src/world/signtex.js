// A small painted sign: lines of text on a coloured board, as a canvas texture. Used by the den's Upstairs door and
// the landing's three doors (paw jars and names). Words only from the game's own tables and numbers, never from the
// save's free text. No document (node tests): null, and the sign is a plain board.
import * as THREE from 'three';

/** @param {string[]} lines @param {{ w?: number, h?: number, bg?: string, fg?: string, font?: string }} [o] */
export function signTexture(lines, { w = 256, h = 96, bg = '#7a4a2a', fg = '#fff4d8', font = 'bold 30px system-ui, sans-serif' } = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  paintSign(tex, lines, { bg, fg, font });
  return tex;
}

/** Repaints a sign's texture with new lines (a jar's count after a purchase). @param {THREE.CanvasTexture | null} tex @param {string[]} lines @param {{ bg?: string, fg?: string, font?: string }} [o] */
export function paintSign(tex, lines, { bg = '#7a4a2a', fg = '#fff4d8', font = 'bold 30px system-ui, sans-serif' } = {}) {
  const canvas = /** @type {HTMLCanvasElement | undefined} */ (tex?.image);
  const g = canvas?.getContext?.('2d');
  if (!tex || !canvas || !g) return;
  g.fillStyle = bg;
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.strokeStyle = 'rgba(255,240,200,0.55)';
  g.lineWidth = 4;
  g.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const step = canvas.height / (lines.length + 1);
  lines.forEach((line, i) => g.fillText(line, canvas.width / 2, step * (i + 1), canvas.width - 16));
  tex.needsUpdate = true;
}
