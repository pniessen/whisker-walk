import * as THREE from 'three';
import { hash01 } from './builder.js';

// Pines beauty pass: a few needles and a cone scale drift down through the sun shafts. ONE pooled THREE.Points, at most
// 30 tiny dark-gold dots (15 on LOW, none on LITE), each falling slowly down inside its shaft's footprint, swaying a little,
// fading in under the canopy and out before the ground, brightest in the middle of the shaft so they read as light catching
// them. No triangles, no light, no collider, no shadow. The places are hash01 of the slot (no random draws) from the shaft
// plan; reduced motion holds every dot at one fixed frame. Built under the caller's withLocalUuids (pines.js).

export const NEEDLE_MAX = 30;
export const NEEDLE_LOW = 15;
const SALT = 0x9e11;
const TOP = 9; // where a dot appears, under the canopy (the shafts start at 10.5)
const FADE_TOP = 1.2; // metres of fade-in under the top
const GROUND_FADE = 3; // the dot is gone this far above the floor
const DARK_GOLD = [0.62, 0.42, 0.1];

/** @typedef {{ x: number, z: number, rTop: number, rBot: number, lean: number, ang: number, bright: number }} ShaftSpot */

/** How many dots a tier draws: all, half on LOW, none on LITE/bare. @param {{ name?: string, rung?: number, shadows?: boolean } | null | undefined} tier */
export function needleCount(tier) {
  if (!tier) return NEEDLE_MAX;
  if (tier.name === 'lite' || tier.name === 'bare' || (tier.rung ?? 0) >= 5) return 0;
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? NEEDLE_LOW : NEEDLE_MAX;
}

/** The fixed slots: which shaft, where across it, how fast, which phase. Pure. @param {ShaftSpot[]} plan */
export function needleSlots(plan) {
  if (!plan.length) return [];
  return Array.from({ length: NEEDLE_MAX }, (_, i) => ({
    s: plan[i % plan.length],
    a: hash01(i, 1, SALT) * Math.PI * 2,
    d: Math.sqrt(hash01(i, 2, SALT)) * 0.8, // fraction of the shaft's radius
    speed: 0.35 + 0.3 * hash01(i, 3, SALT),
    ph: hash01(i, 4, SALT),
    sway: 0.1 + 0.12 * hash01(i, 5, SALT),
    sp: hash01(i, 6, SALT) * Math.PI * 2,
  }));
}

/** A slot's place and glow at time t (reduced motion passes 0). Pure. @param {ReturnType<typeof needleSlots>[number]} k @param {number} t */
export function needleAt(k, t) {
  const range = TOP - GROUND_FADE;
  const f = (((k.ph + (t * k.speed) / range) % 1) + 1) % 1;
  const y = TOP - f * (TOP - 0.4);
  const s = k.s;
  const rad = s.rBot + (s.rTop - s.rBot) * Math.min(1, y / 10.5);
  const lx = Math.cos(s.ang) * s.lean, lz = Math.sin(s.ang) * s.lean * 0.5 - s.lean * 0.4;
  const w = t * 0.7 + k.sp;
  const x = s.x - lx * y + Math.cos(k.a) * rad * k.d + Math.sin(w) * k.sway;
  const z = s.z - lz * y + Math.sin(k.a) * rad * k.d + Math.cos(w * 0.8) * k.sway;
  const glow = Math.min(1, (TOP - y) / FADE_TOP) * Math.min(1, Math.max(0, (y - 1.5) / 1.5)) * (0.55 + 0.45 * s.bright) * (1 - 0.5 * k.d);
  return { x, y, z, glow: Math.max(0, glow) };
}

/**
 * Adds the needle Points to the scene and returns { points, life(ctx) }, or null for an empty plan.
 * @param {THREE.Object3D} scene @param {ShaftSpot[]} plan
 */
export function addNeedlefall(scene, plan) {
  const slots = needleSlots(plan);
  if (!slots.length) return null;
  const pos = new Float32Array(NEEDLE_MAX * 3), col = new Float32Array(NEEDLE_MAX * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.07, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 1,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: true,
  }));
  points.name = 'pines:needlefall'; points.frustumCulled = false; points.renderOrder = 3;
  Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true, strip: 'strips' }); // strips only, like the shafts
  const set = (/** @type {number} */ t) => {
    slots.forEach((k, i) => {
      const p = needleAt(k, t);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      col[i * 3] = DARK_GOLD[0] * p.glow; col[i * 3 + 1] = DARK_GOLD[1] * p.glow; col[i * 3 + 2] = DARK_GOLD[2] * p.glow;
    });
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  set(0);
  scene.add(points);
  return {
    points,
    /** @param {{ tier?: { name?: string, rung?: number, shadows?: boolean }, reducedMotion?: boolean }} [ctx] */
    life(ctx = {}) {
      const n = needleCount(ctx.tier);
      points.visible = n > 0;
      geo.setDrawRange(0, n);
      set(0);
      return {
        update(/** @type {number} */ _dt, /** @type {unknown} */ t) { if (n > 0 && !ctx.reducedMotion && typeof t === 'number') set(t); },
        dispose() {},
      };
    },
  };
}
