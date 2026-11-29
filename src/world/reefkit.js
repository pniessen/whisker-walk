// Small helpers the Reef's lazy story stage shares (beauty passes 3 to 7, the house, Marlo and the errand each used to carry their own copy: pass 7's trim).
import * as THREE from 'three';
import { bus } from '../events.js';

export const TAU = 6.2832;
export const smooth = (u) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
/** The whole-sentence, no-points toast the start-up HUD already knows. */
export const say = (key, label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: false });
/** No shadow, no merge, no contact shadow: what every small living mesh of the Reef is. */
export function plain(o) { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; }

/** A 64 px radial glow on a canvas (white centre, `mid` colour at `at`, clear edge), or null with no canvas. */
export function radialTexture(mid, at) {
  const cv = globalThis.document?.createElement?.('canvas');
  const g = cv?.getContext?.('2d');
  if (!g) return null;
  cv.width = cv.height = 64;
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(at, mid); grd.addColorStop(1, mid.replace(/,[^,]*\)$/, ',0)'));
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A cached 16 px round disc whose alpha is `fn(distance 0..1 from the centre)`: one per `cache` slot. */
const discs = {};
export function disc(slot, fn) {
  if (!discs[slot]) {
    const n = 16; const px = new Uint8Array(n * n * 4).fill(255);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) px[(j * n + i) * 4 + 3] = Math.round(255 * fn(Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2));
    const t = new THREE.DataTexture(px, n, n, THREE.RGBAFormat);
    t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    discs[slot] = t;
  }
  return discs[slot];
}

/**
 * Chains a shader patch onto a material that another pass already patched (the ceiling's 'reef:shimmer'): `patch(shader)` runs after the earlier one, `uni` joins
 * the uniforms, and the cache key is `key(previousKey)`. Returns the function that puts the material back as it was.
 */
export function chainShader(m, uni, key, patch) {
  const prevCompile = m.onBeforeCompile; const prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => { prevCompile?.call(m, sh, r); Object.assign(sh.uniforms, uni); patch(sh); };
  m.customProgramCacheKey = () => key(prevKey ? prevKey.call(m) : '');
  m.needsUpdate = true;
  return () => { m.onBeforeCompile = prevCompile ?? (() => {}); m.customProgramCacheKey = prevKey ?? (() => ''); m.needsUpdate = true; };
}
