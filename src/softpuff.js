// A soft round dot (white, alpha falling to 0 at the rim), for Points that would otherwise draw as hard squares. Shared by the footstep dust (fx.js) and the bamboo wisps.
import * as THREE from 'three';

/** @returns {THREE.DataTexture} */
export function softPuff() {
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const r = Math.hypot((i % n) + 0.5 - n / 2, Math.floor(i / n) + 0.5 - n / 2) / (n / 2); d.set([255, 255, 255, r >= 1 ? 0 : Math.round(255 * (1 - r) ** 2)], i * 4); }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.needsUpdate = true; return t;
}
