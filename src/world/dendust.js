// den-dust (DEN-3): a few dozen dust motes drift in the slanting shaft of daylight that comes through the
// north window, glittering where they cross the light and dimming outside it (the Old House's window
// motes, houseair.js, in the Den). One pooled Points, additive, depthWrite off, noCast, noMerge: no mesh,
// no light, no collider, no words. LOW draws half. Under reduced motion they hold one fixed frame.
// Motes come from their own seeded stream ('DENDUST'); update allocates nothing. Walk-time only (life).
import * as THREE from 'three';
import { mulberry32, seedFromCode } from '../rng.js';
import { isLowTier } from './pinesshafts.js';

export const DUST = Object.freeze({ count: 48, low: 24, amp: 0.12, size: 0.07 });
// the shaft: from the window (z -8.7, sill 1.0 to head 2.6) down and in to the floor patches (z -4.3), leaning +x like sunOnFloor
export const SHAFT = Object.freeze({ z0: -8.7, z1: -4.3, halfX: 2.0, halfY: 0.55, lean: 1.5, y0: 1.9, y1: 0.7 });
const FROZEN_T = 7; // the fixed frame under reduced motion: a pleasant spread

export const shaftAt = (/** @type {number} */ s) => ({ x: 0.075 + SHAFT.lean * s, y: SHAFT.y0 + (SHAFT.y1 - SHAFT.y0) * s, z: SHAFT.z0 + (SHAFT.z1 - SHAFT.z0) * s });
/** How far outside the shaft a point is: <= 1 is inside the light, > 1 outside. */
export function shaftDepth(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const s = (z - SHAFT.z0) / (SHAFT.z1 - SHAFT.z0);
  if (s < 0 || s > 1) return 9;
  const c = shaftAt(s);
  return Math.max(Math.abs(x - c.x) / SHAFT.halfX, Math.abs(y - c.y) / SHAFT.halfY);
}

/** A pure plan: base spots (inside the shaft, kept 80% of the way in so the drift stays in the light), phases and rates. */
export function denDustPlan(/** @type {number} */ n = DUST.count) {
  const rng = mulberry32(seedFromCode('DENDUST'));
  const base = new Float32Array(n * 3), phase = new Float32Array(n * 3), rate = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = shaftAt(0.06 + 0.88 * rng());
    base[i * 3] = c.x + (rng() * 2 - 1) * SHAFT.halfX * 0.8;
    base[i * 3 + 1] = c.y + (rng() * 2 - 1) * SHAFT.halfY * 0.8;
    base[i * 3 + 2] = c.z;
    for (let k = 0; k < 3; k++) { phase[i * 3 + k] = rng() * Math.PI * 2; rate[i * 3 + k] = 0.25 + 0.45 * rng(); }
  }
  return { n, base, phase, rate };
}

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const x = c.getContext?.('2d');
  if (typeof x?.createRadialGradient !== 'function') return null;
  const g = x.createRadialGradient(8, 8, 0, 8, 8, 8);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 16, 16);
  return new THREE.CanvasTexture(c);
}

/** @param {THREE.Scene} scene @param {{ reducedMotion?: boolean, tier?: object }} [ctx] */
export function createDenDust(scene, ctx = {}) {
  const still = !!ctx.reducedMotion;
  const { n, base, phase, rate } = denDustPlan(isLowTier(ctx.tier) ? DUST.low : DUST.count);
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = dotTexture();
  const mat = new THREE.PointsMaterial({
    map: dot, color: 0xfff0c8, vertexColors: true, size: DUST.size, sizeAttenuation: true, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'den-dust';
  points.frustumCulled = false;
  points.renderOrder = 2;
  Object.assign(points.userData, { noCast: true, noMerge: true, noContactShadow: true });
  scene.add(points);
  const place = (/** @type {number} */ t) => {
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = base[i * 3 + k] + DUST.amp * Math.sin(t * rate[i * 3 + k] + phase[i * 3 + k]);
      const d = shaftDepth(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const lit = d <= 0.8 ? 1 : d >= 1.3 ? 0.12 : 1 - 0.88 * ((d - 0.8) / 0.5); // glitter in the light, dim outside it
      const k = lit * (0.7 + 0.3 * Math.sin(t * 1.7 + phase[i * 3]));
      col[i * 3] = k; col[i * 3 + 1] = k * 0.94; col[i * 3 + 2] = k * 0.8;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  };
  place(still ? FROZEN_T : 0);
  return {
    points,
    update(/** @type {number} */ t) { if (!still && typeof t === 'number') place(t); },
    dispose() { scene.remove(points); geo.dispose(); mat.dispose(); dot?.dispose(); },
  };
}

/** The den's area life with the dust added (none at dusk: the window light is a daytime thing). */
/** @param {{ update: (dt: number, t: number, pos?: { x: number, z: number }) => void, dispose: () => void }} life @param {{ scene?: THREE.Scene, dusk?: boolean, reducedMotion?: boolean, tier?: object }} [ctx] */
export function withDenDust(life, ctx = {}) {
  if (!ctx.scene || ctx.dusk) return life;
  const dust = createDenDust(ctx.scene, ctx);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ pos) { life.update(dt, t, pos); dust.update(t); },
    dispose() { life.dispose(); dust.dispose(); },
  };
}
