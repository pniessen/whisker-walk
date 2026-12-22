import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './hashmath.js';
import { dappleTrees } from './parkdapple.js';

// City Park beauty round (docs/beauty-backlog.md, PRK-5): a few leaves drift down from under the ten big crowns, sway as
// they fall, fade out near the grass and start again. ONE pooled THREE.Points (no mesh, no light, no collider, no shadow,
// 0 triangles, one draw), at most 24 leaves (12 on the low tier, none on lite or bare), in autumn greens and golds.
// Each leaf's start is a fixed hash01 draw (no Math.random) inside the inner part of its crown's footprint, outside the
// trunk's ring and every collider, so every walk and both co-walkers see the same ones. Three.js names the Points, its
// geometry, material and texture with Math.random uuids, so they are made under withLocalUuids. A day look: render/dusk.js
// hides anything flagged dayOnly (and then the Points is not drawn, so it does not update). Under reduced motion there is
// no clock: every leaf holds one fixed pleasant frame, mid-fall, fully visible.

export const LEAVES = Object.freeze({ max: 24, low: 12, size: 0.3, strength: 0.5, frozen: 0.45, y: 0.06 });
const SALT = 0x1ea5;
const PALETTE = Object.freeze([[0.55, 0.62, 0.2], [0.8, 0.62, 0.16], [0.86, 0.5, 0.12], [0.45, 0.58, 0.18]]);

/** @param {{ name?: string, rung?: number } | undefined} tier how many leaves the tier gets */
export function leafCount(tier) {
  if (tier && (tier.name === 'lite' || tier.name === 'bare' || (tier.rung ?? 0) >= 5)) return 0;
  return tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3) ? LEAVES.low : LEAVES.max;
}

/**
 * The leaves: slot k belongs to crown k mod (crown count); same on every call for the same trees.
 * @param {ReturnType<typeof dappleTrees>} trees @param {readonly { x: number, z: number, r: number }[]} colliders @param {number} n
 */
export function leafSpots(trees, colliders, n = LEAVES.max) {
  /** @type {{ x: number, z: number, top: number, sway: number, period: number, phase: number, sp: number, col: number }[]} */ const out = [];
  if (!trees.length) return out;
  for (let k = 0; out.length < n && k < n * 8; k++) {
    const t = trees[k % trees.length];
    const h = (/** @type {number} */ s) => hash01(k * 0.73 + t.x, t.z - k * 0.41, SALT + s);
    const lo = 0.9 + 0.55 * t.s + 0.2, hi = t.R * 0.95; // from just past the mulch ring round the trunk to just inside the crown's edge
    if (hi < lo + 0.15) continue; // a crown too small to leave a band
    const a = h(1) * Math.PI * 2, d = lo + (hi - lo) * h(2);
    const x = Math.round((t.x + Math.cos(a) * d) * 100) / 100, z = Math.round((t.z + Math.sin(a) * d) * 100) / 100;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.6)) continue;
    out.push({ x, z, top: Math.max(2.2, t.h - 0.2 * t.R), sway: 0.25 + 0.3 * h(3), period: 9 + 5 * h(4), phase: h(5), sp: h(6) * Math.PI * 2, col: Math.floor(h(7) * PALETTE.length) % PALETTE.length });
  }
  return out;
}

/** One leaf at fall fraction u (0 at the crown, 1 at the grass): position and a brightness factor that fades in and out. */
export function leafAt(/** @type {ReturnType<typeof leafSpots>[number]} */ s, /** @type {number} */ u) {
  const th = u * 5.5 + s.sp;
  return { x: s.x + s.sway * Math.sin(th), y: s.top + (LEAVES.y - s.top) * u, z: s.z + s.sway * 0.6 * Math.cos(th * 0.8), k: Math.min(1, u / 0.12) * Math.min(1, (1 - u) / 0.2) };
}

let _tex = /** @type {THREE.DataTexture | null} */ (null);
function leafTexture() { // a soft little oval
  if (_tex) return _tex;
  const n = 16, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot((x + 0.5 - n / 2) / 0.8, (y + 0.5 - n / 2) / 1.1) / (n / 2), k = (y * n + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = r >= 1 ? 0 : Math.round(255 * Math.min(1, (1 - r) * 3));
  }
  _tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); _tex.needsUpdate = true; return _tex;
}

// Called once from build(), after the trees are planted. `tier` is the walk's quality record (undefined: high look).
export function addParkLeaves(/** @type {THREE.Scene} */ scene, /** @type {{ name?: string, rung?: number } | undefined} */ tier, /** @type {boolean} */ reducedMotion = false, /** @type {readonly { x: number, z: number, r: number }[]} */ colliders = []) {
  const n = leafCount(tier);
  if (!n) return null;
  const spots = leafSpots(dappleTrees(scene), colliders, n);
  if (!spots.length) return null;
  const pos = new Float32Array(spots.length * 3), col = new Float32Array(spots.length * 3);
  return withLocalUuids('park-leaves', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      map: leafTexture(), alphaTest: 0.02, size: LEAVES.size, sizeAttenuation: true, vertexColors: true, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
    }));
    points.name = 'parkLeaves'; points.frustumCulled = false; points.renderOrder = 5;
    Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true, dressing: true, dayOnly: true });
    const update = (/** @type {number} */ t) => {
      spots.forEach((s, i) => {
        const u = reducedMotion ? LEAVES.frozen : (t / s.period + s.phase) % 1;
        const p = leafAt(s, u), c = PALETTE[s.col], f = LEAVES.strength * (reducedMotion ? 1 : p.k);
        pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
        col[i * 3] = c[0] * f; col[i * 3 + 1] = c[1] * f; col[i * 3 + 2] = c[2] * f;
      });
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
    update(0);
    if (!reducedMotion) points.onBeforeRender = () => update(performance.now() / 1000);
    Object.assign(points.userData, { leaves: { spots, update } });
    scene.add(points);
    return points;
  });
}
