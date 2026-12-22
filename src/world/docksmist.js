import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { withLocalUuids } from './localuuids.js';
import { addMistBanks } from './docksmistbank.js';

// Docks beauty pass: low wisps of mist lie on the canal at dusk. One pooled additive THREE.Points (no mesh, no light, no
// collider, no shadow, 0 triangles, one draw), at most 10 soft pale wisps (5 on LOW, none on LITE or bare). Each lies
// 0.25 m over the water and drifts a slow closed loop about a home spot. Homes come from hash01 of the slot (no random
// draws), inside the canal (|z| < 2.2), kept clear of the four quay lamps' reflection columns (x of docksbeauty.js
// LAMPS_NEAR_CANAL) and of both bridges, so the DCK-1/2 glints stay clear. Hidden by day: starts invisible, render/dusk.js
// applyDusk shows it (userData.duskFireflies, the same gate as the Woods' fireflies). Under reduced motion every wisp
// holds the fixed frame t = 0.
const MAX = 10, LOW = 5, SALT = 0x3157, AMP = 1.1;
const LAMP_X = [-28, -12, 4, 22];
const BRIDGES = [[0, 4.2], [-24, 2.8]]; // [x, half-width to keep clear, drift included]
const TINT = [0.05, 0.06, 0.07]; // very faint: a small extra over the mist banks (docksmistbank.js), never a glowing dot

/** @param {unknown} q the water.quality option: a name or a resolveQuality() tier */
export function mistCount(q) {
  const t = /** @type {{ name?: string, rung?: number } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return MAX;
  if (t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 5) return 0;
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? LOW : MAX;
}

/** The wisp homes: deterministic, spread along the canal. @param {number} n */
export function mistHomes(n) {
  const out = /** @type {{ x: number, z: number, y: number, w: number, ph: number, k: number }[]} */ ([]);
  for (let s = 0; out.length < n && s < 200; s++) {
    const x = Math.round((-40 + 80 * hash01(s, 1, SALT)) * 100) / 100;
    const z = Math.round((-2.2 + 4.4 * hash01(s, 2, SALT)) * 100) / 100;
    if (LAMP_X.some((l) => Math.abs(x - l) < 3.4)) continue;
    if (BRIDGES.some(([b, h]) => Math.abs(x - b) < h)) continue;
    if (out.some((o) => Math.abs(x - o.x) < 6)) continue;
    out.push({ x, z, y: 0.25, w: 0.05 + 0.04 * hash01(s, 3, SALT), ph: hash01(s, 4, SALT) * Math.PI * 2, k: 0.6 + 0.4 * hash01(s, 5, SALT) });
  }
  return out;
}

let _dot = /** @type {THREE.DataTexture | null} */ (null);
function softDot() {
  if (_dot) return _dot;
  const n = 32; const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2); const k = (y * n + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = r >= 1 ? 0 : Math.round(255 * (1 - r) ** 2);
  }
  _dot = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); _dot.needsUpdate = true;
  return _dot;
}

/**
 * Adds the mist Points to the scene (hidden until dusk) and returns it, or null when the tier has none.
 * @param {THREE.Object3D} scene
 * @param {{ quality?: unknown, reducedMotion?: boolean }} o
 */
export function addCanalMist(scene, { quality = 'high', reducedMotion = false } = {}) {
  const n = mistCount(quality);
  if (!n) return null;
  const homes = mistHomes(n);
  addMistBanks(scene, homes, reducedMotion);
  const pos = new Float32Array(homes.length * 3); const col = new Float32Array(homes.length * 3);
  return withLocalUuids('docks-mist', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      map: softDot(), alphaTest: 0.02, size: 3.2, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 1,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
    }));
    points.name = 'docks:mist'; points.frustumCulled = false; points.visible = false; points.renderOrder = 4;
    Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true, duskFireflies: true });
    const update = (/** @type {number} */ t) => {
      homes.forEach((h, i) => {
        const th = h.w * t + h.ph; // a slow closed drift along the water
        pos[i * 3] = h.x + AMP * Math.cos(th); pos[i * 3 + 1] = h.y; pos[i * 3 + 2] = h.z + 0.25 * Math.sin(2 * th);
        const g = h.k * (0.75 + 0.25 * Math.sin(0.3 * t + h.ph));
        col[i * 3] = TINT[0] * g; col[i * 3 + 1] = TINT[1] * g; col[i * 3 + 2] = TINT[2] * g;
      });
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
    update(0);
    if (!reducedMotion) points.onBeforeRender = () => update(performance.now() / 1000);
    Object.assign(points.userData, { canalMist: { homes, update } });
    scene.add(points);
    return points;
  });
}
