import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { withLocalUuids } from './localuuids.js';
import { WIND_DIR } from '../render/grass.js';

// Farm beauty pass: seed fluff drifts over the wheat field on a breeze. One pooled THREE.Points (no mesh, no light, no
// collider, no shadow), at most 30 pale dots (15 on the low tier; none on lite, bare or at dusk). Each dot slides along
// the world's wind direction over a short lane inside the field, rising and falling a little, fading in and out at the
// lane's ends so the wrap is never seen. Lanes come from hash01 of the slot (no random draws). Under reduced motion the
// dots hold the frame at walk second 0.
/** @typedef {{ name?: string, rung?: number, shadows?: boolean }} Tier */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Rect */
export const FLUFF = Object.freeze({ max: 30, low: 15, lane: 7, speed: 0.3, size: 0.2 });
const SALT = 0x5eed;
const [WX, WZ] = WIND_DIR;

/** @param {Tier | null | undefined} tier */
export function fluffCount(tier) {
  if (tier && (tier.name === 'lite' || tier.name === 'bare' || tier.shadows === false)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return FLUFF.low;
  return FLUFF.max;
}

// The lanes' middles: inside `field`, pulled in so a whole lane stays over it, off the `avoid` discs.
/** @param {Rect} field @param {number} n @param {readonly { x: number, z: number, r: number }[]} [avoid] */
export function fluffLanes(field, n, avoid = []) {
  const hx = Math.abs(WX) * FLUFF.lane / 2 + 0.5, hz = Math.abs(WZ) * FLUFF.lane / 2 + 0.5;
  /** @type {{ x: number, z: number, y: number, ph: number, sp: number, bob: number }[]} */
  const out = [];
  for (let k = 0; out.length < n && k < 400; k++) {
    const x = Math.round((field.minX + hx + (field.maxX - field.minX - 2 * hx) * hash01(k, 1, SALT)) * 100) / 100;
    const z = Math.round((field.minZ + hz + (field.maxZ - field.minZ - 2 * hz) * hash01(k, 2, SALT)) * 100) / 100;
    if (avoid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + FLUFF.lane / 2 + 0.5)) continue;
    out.push({ x, z, y: 0.9 + 1.3 * hash01(k, 3, SALT), ph: hash01(k, 4, SALT), sp: 0.7 + 0.6 * hash01(k, 5, SALT), bob: hash01(k, 6, SALT) * 6.28 });
  }
  return out;
}

// Dot `d` at walk second `t` into `out` (x, y, z, a): along its lane downwind, a gentle bob, faded at both ends. Pure.
/** @param {ReturnType<typeof fluffLanes>[number]} d @param {number} t @param {{ x: number, y: number, z: number, a: number }} out */
export function fluffAt(d, t, out) {
  const f = (((d.ph + FLUFF.speed * d.sp * t / FLUFF.lane) % 1) + 1) % 1;
  const s = (f - 0.5) * FLUFF.lane;
  out.x = d.x + WX * s; out.z = d.z + WZ * s;
  out.y = d.y + 0.12 * Math.sin(1.1 * t + d.bob) + 0.25 * Math.sin(f * 6.28 + d.bob);
  out.a = Math.min(1, f / 0.15, (1 - f) / 0.15);
  return out;
}

// One per walk, disposed with it (a module-level cache would outlive the walk).
function softDot() {
  const n = 16; const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2); const k = (y * n + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = r >= 1 ? 0 : Math.round(255 * (1 - r) ** 1.4);
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); tex.needsUpdate = true; return tex;
}

// The fluff over `field`. update(t) takes walk seconds and allocates nothing. null where the tier draws none or at dusk.
/** @param {THREE.Object3D} scene @param {Rect} field @param {{ reducedMotion?: boolean, dusk?: boolean, tier?: Tier | null, avoid?: readonly { x: number, z: number, r: number }[] }} [opts] */
export function createSeedFluff(scene, field, { reducedMotion = false, dusk = false, tier = null, avoid = [] } = {}) {
  const n = dusk ? 0 : fluffCount(tier);
  if (!n) return null;
  const dots = fluffLanes(field, n, avoid);
  const pos = new Float32Array(dots.length * 3), col = new Float32Array(dots.length * 3);
  const at = { x: 0, y: 0, z: 0, a: 0 };
  return withLocalUuids('farm-seed-fluff', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      map: softDot(), alphaTest: 0.02, size: FLUFF.size, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
    }));
    points.name = 'farmSeedFluff'; points.frustumCulled = false; points.renderOrder = 4;
    Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
    const draw = (/** @type {number} */ t) => {
      dots.forEach((d, i) => {
        fluffAt(d, t, at);
        pos[i * 3] = at.x; pos[i * 3 + 1] = at.y; pos[i * 3 + 2] = at.z;
        col[i * 3] = 0.9 * at.a; col[i * 3 + 1] = 0.88 * at.a; col[i * 3 + 2] = 0.8 * at.a;
      });
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    };
    draw(0);
    scene.add(points);
    return {
      points,
      update(/** @type {number} */ t) { if (!reducedMotion) draw(t); },
      dispose() { scene.remove(points); geo.dispose(); points.material.map?.dispose(); points.material.dispose(); },
    };
  });
}
