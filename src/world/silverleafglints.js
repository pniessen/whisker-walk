// Greece: sun glints on the sea off the south quay. One pooled Points (additive, unlit, no collider, no light, no words), at most 120 (LOW 60, bare none),
// fixed places from hash01 (no random draw), brighter near the quay and fading with distance; each twinkles on its own slow phase, and reduced motion holds one fixed frame.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

export const GLINT_MAX = 120, GLINT_LOW = 60, GLINT_Y = 0.05;
export const GLINT_ZONE = Object.freeze({ minX: -50, maxX: 50, minZ: 43, maxZ: 95 }); // beyond the quay's face (z 40) only
export const GLINT_STILL_T = 3.1; // the frozen frame's time

/** The glints' places: [x, z, phase, fade 0..1]. Same count, same result, every time. */
export function glintSpots(/** @type {number} */ n) {
  const Z = GLINT_ZONE, out = [];
  for (let i = 0; i < n; i++) {
    const x = Z.minX + (Z.maxX - Z.minX) * hash01(i, 1, 11);
    const u = hash01(i, 2, 13) ** 1.5; // more of them near the quay
    const z = Z.minZ + (Z.maxZ - Z.minZ) * u;
    out.push([x, z, hash01(i, 3, 17) * 6.283, 1 - u]);
  }
  return out;
}

/** Brightness 0..1 of one glint at time t (a slow twinkle, mostly dim, now and then bright). */
export function glintLevel(/** @type {number} */ t, /** @type {number} */ phase, /** @type {number} */ fade) {
  const s = 0.5 + 0.5 * Math.sin(t * 1.3 + phase);
  return Math.min(1, s * s * s * (0.35 + 0.65 * fade) * 1.2);
}

export function createSeaGlints(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const tier = ctx.tier, bare = !!tier && (tier.bare === true || (tier.rung ?? 0) >= 7);
  const low = !!tier && (tier.rung ?? 0) >= 3;
  const n = bare ? 0 : low ? GLINT_LOW : GLINT_MAX, still = !!ctx.reducedMotion;
  if (n === 0) return { update() {}, dispose() {}, points: null, count: 0 };
  const spots = glintSpots(n), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  spots.forEach(([x, z], i) => { pos[i * 3] = x; pos[i * 3 + 1] = GLINT_Y; pos[i * 3 + 2] = z; });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.5, sizeAttenuation: true, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
  const pts = new THREE.Points(geo, mat);
  pts.name = 'silverleaf:glints'; pts.frustumCulled = false;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  ctx.scene.add(pts);
  let T = GLINT_STILL_T, disposed = false;
  const paint = () => {
    spots.forEach(([, , ph, fade], i) => { const l = glintLevel(T, ph, fade); col[i * 3] = l; col[i * 3 + 1] = l * 0.93; col[i * 3 + 2] = l * 0.7; }); // white-gold
    geo.attributes.color.needsUpdate = true;
  };
  paint();
  function update(/** @type {number} */ dt) {
    if (disposed || still) return;
    T += Math.min(dt, 0.1);
    paint();
  }
  function dispose() { disposed = true; ctx.scene.remove(pts); geo.dispose(); mat.dispose(); }
  return { update, dispose, points: pts, count: n };
}
