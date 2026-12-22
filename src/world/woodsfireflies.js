import * as THREE from 'three';
import { hash01 } from './builder.js';
import { waterGap } from './water.js';
import { withLocalUuids } from './localuuids.js';

// Woods beauty pass (docs/beauty-backlog.md WDS-4): dusk fireflies. One pooled THREE.Points (no mesh, no light, no
// collider, no shadow, 0 triangles), at most 16 dots (8 on the low tier, none on lite or bare). Each is a soft warm-yellow
// dot that pulses slowly and drifts round a small closed loop about a home spot. The homes come from hash01 of the slot
// (no random draws), in the clearing and beside the paths, clear of every collider, so a walk and its co-walker see the
// same ones. Three.js names the Points, its geometry and material with Math.random uuids, so they are made under
// withLocalUuids (the build's global draw count stays what it was). A few COMPANIONS (3; 2 on low) drift 3-6 m from the
// cat: the chase camera sits close behind her, so the fixed homes are often out of frame. They ease toward a spot 3.5 m
// ahead of the camera on the ground and glow steady (no flashing). Hidden by day: the Points starts invisible, and
// render/dusk.js applyDusk shows it (the way it shows the cottages' lit windows, userData.duskWindow). Under reduced
// motion each holds still and glows steady: the homes where they are, the companions where the first camera put them
// (they never follow after, which would pin them to the screen).

const COMPANIONS = 3;
const MAX = 16;
const LOW = 8;
const SALT = 0x4ff1;
const CLEAR = 1.2; // a home sits this far outside every collider's edge (its loop reaches 0.9 m at most)
const WARM = [1, 0.86, 0.38];

/** @param {unknown} q the water.quality option: a name or a resolveQuality() tier */
export function fireflyCount(q) {
  const t = /** @type {{ name?: string, rung?: number } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return MAX;
  if (t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 5) return 0;
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? LOW : MAX;
}

let _dot = /** @type {THREE.DataTexture | null} */ (null);
export function softDot() {
  if (_dot) return _dot;
  const n = 32; const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2); const k = (y * n + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = r >= 1 ? 0 : Math.round(255 * (1 - r) ** 1.6);
  }
  _dot = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); _dot.needsUpdate = true; return _dot;
}

/**
 * The home spots: even slots in the clearing, odd slots beside the paths.
 * @param {{ x: number, z: number, r: number }[]} colliders @param {readonly (readonly number[])[]} paths @param {{ x: number, z: number, r: number }} clearing @param {readonly Parameters<typeof waterGap>[0][]} waters
 */
export function fireflyHomes(colliders, paths, clearing, waters, n = MAX) {
  /** @type {{ x: number, y: number, z: number, a: number, b: number, w: number, ph: number, pw: number }[]} */
  const out = [];
  for (let k = 0; out.length < n && k < 400; k++) {
    let x; let z;
    if (k % 2 === 0) {
      const a = hash01(k, 1, SALT) * Math.PI * 2; const d = clearing.r * 0.85 * Math.sqrt(hash01(k, 2, SALT));
      x = clearing.x + d * Math.cos(a); z = clearing.z + d * Math.sin(a);
    } else {
      const s = paths[Math.floor(hash01(k, 3, SALT) * paths.length) % paths.length]; const t = hash01(k, 4, SALT);
      const len = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1; const side = hash01(k, 5, SALT) < 0.5 ? -1 : 1; const off = 2 + 2.5 * hash01(k, 6, SALT);
      x = s[0] + (s[2] - s[0]) * t - side * off * (s[3] - s[1]) / len; z = s[1] + (s[3] - s[1]) * t + side * off * (s[2] - s[0]) / len;
    }
    x = Math.round(x * 100) / 100; z = Math.round(z * 100) / 100;
    if (Math.abs(x) > 46 || Math.abs(z) > 46) continue;
    if (colliders.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + CLEAR)) continue;
    if (waters.some((w) => waterGap(w, x, z) < 2)) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < 3)) continue;
    out.push({ x, z, y: 0.8 + 0.9 * hash01(k, 7, SALT), a: 0.45 + 0.45 * hash01(k, 8, SALT), b: 0.3 + 0.4 * hash01(k, 9, SALT),
      w: 0.16 + 0.12 * hash01(k, 10, SALT), ph: hash01(k, 11, SALT) * Math.PI * 2, pw: hash01(k, 12, SALT) * Math.PI * 2 });
  }
  return out;
}

/**
 * Adds the firefly Points to the scene (hidden until dusk) and returns it, or null when the tier has none.
 * @param {THREE.Object3D} scene
 * @param {{ colliders: { x: number, z: number, r: number }[], paths: readonly (readonly number[])[], clearing: { x: number, z: number, r: number }, waters: readonly Parameters<typeof waterGap>[0][], quality?: unknown, reducedMotion?: boolean }} o
 */
export function addFireflies(scene, { colliders, paths, clearing, waters, quality = 'high', reducedMotion = false }) {
  const n = fireflyCount(quality);
  if (!n) return null;
  const homes = fireflyHomes(colliders, paths, clearing, waters, n);
  const nc = n < MAX ? COMPANIONS - 1 : COMPANIONS;
  const pos = new Float32Array((homes.length + nc) * 3); const col = new Float32Array((homes.length + nc) * 3);
  return withLocalUuids('woods-fireflies', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      map: softDot(), alphaTest: 0.02, size: 0.34, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 1,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
    }));
    points.name = 'woods:fireflies'; points.frustumCulled = false; points.visible = false; points.renderOrder = 5;
    Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true, duskFireflies: true });
    const anchor = { x: 0, z: 0, ready: false, t: 0 };
    const dir = new THREE.Vector3();
    const update = (/** @type {number} */ t, /** @type {THREE.Camera | undefined} */ cam) => {
      if (cam && !(reducedMotion && anchor.ready)) { // the anchor eases toward the ground 3.5 m ahead of the camera (where the cat is); reduced motion sets it once
        cam.getWorldDirection(dir); const l = Math.hypot(dir.x, dir.z) || 1;
        const k = !anchor.ready ? 1 : Math.min(1, 2.5 * Math.max(0, t - anchor.t));
        anchor.x += (cam.position.x + 3.5 * dir.x / l - anchor.x) * k; anchor.z += (cam.position.z + 3.5 * dir.z / l - anchor.z) * k;
        anchor.ready = true; anchor.t = t;
      }
      homes.forEach((h, i) => {
        const th = reducedMotion ? h.ph : h.w * t + h.ph; // a closed loop about the home
        pos[i * 3] = h.x + h.a * Math.cos(th); pos[i * 3 + 1] = h.y + 0.18 * Math.sin(2 * th); pos[i * 3 + 2] = h.z + h.b * Math.sin(2 * th);
        const glow = reducedMotion ? 0.8 : 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(0.9 * t + h.pw)) ** 1.5;
        col[i * 3] = WARM[0] * glow; col[i * 3 + 1] = WARM[1] * glow; col[i * 3 + 2] = WARM[2] * glow;
      });
      for (let c = 0; c < nc; c++) { // companions: steady glow, a slow loop 1.4-2.6 m about the anchor
        const i = homes.length + c; const th = (reducedMotion ? 0 : 0.2 * t) + c * 2.1; const r = 1.4 + 0.6 * c;
        pos[i * 3] = anchor.x + r * Math.cos(th); pos[i * 3 + 1] = 1 + 0.35 * c + 0.12 * Math.sin(2 * th); pos[i * 3 + 2] = anchor.z + r * Math.sin(th);
        col[i * 3] = WARM[0] * 0.9; col[i * 3 + 1] = WARM[1] * 0.9; col[i * 3 + 2] = WARM[2] * 0.9;
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
    update(0, undefined);
    // self-driven while drawn (only at dusk, when visible), so no life stage has to carry it
    points.onBeforeRender = (_r, _s, cam) => update(reducedMotion ? 0 : performance.now() / 1000, cam);
    Object.assign(points.userData, { fireflies: { homes, companions: nc, update } });
    scene.add(points);
    return points;
  });
}
