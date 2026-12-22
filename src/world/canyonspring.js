// Rock Canyon: the spring's rings. Every second or two a faint ring grows from a point near the middle of the spring and melts into the water before the rim stones (at most 3 alive, 1 on a
// LOW tier, none on a LITE/bare one). One InstancedMesh of thin rings (32 triangles each), not casting, no depth write, no light, no collider. A ring's starting point is a hash of its own
// cycle number, never a random number; under reduced motion the rings hold one fixed, pleasant frame. Water only: nothing carved, no writing. Part of the lazy stage (canyonlife.js owns it).
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './canyonplan.js';

export const RIPPLE = Object.freeze({ max: 3, low: 1, period: 2.7, still: 1.1, wander: 0.2, reach: 0.84, lift: 0.085, pale: 0xdff0f0 });

/** A small deterministic hash of a whole number to [0, 1). */
export const ringHash = (/** @type {number} */ n, /** @type {number} */ salt) => { const s = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453; return s - Math.floor(s); };

/** How many rings the tier gets: none for a LITE/bare tier, one for LOW, else three. */
export function rippleCount(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return RIPPLE.max;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? RIPPLE.low : RIPPLE.max;
}

/** Where ring `cycle` of slot `slot` starts (a metre or less from the middle), a pure function of the two numbers. */
export function ringOrigin(/** @type {number} */ cycle, /** @type {number} */ slot) {
  const a = ringHash(cycle, slot + 1) * Math.PI * 2, d = ringHash(cycle, slot + 7) * RIPPLE.wander;
  return { x: P.SPRING.x + Math.cos(a) * d, z: P.SPRING.z + Math.sin(a) * d };
}

/** One ring: its age (0 to 1) and cycle number at clock T, for slot k of n. */
export function ringAt(/** @type {number} */ T, /** @type {number} */ k, /** @type {number} */ n) {
  const u = T / RIPPLE.period + k / n, cycle = Math.floor(u);
  return { age: u - cycle, cycle };
}

export function createSpringRipples(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const n = rippleCount(ctx.tier), still = !!ctx.reducedMotion;
  if (n === 0) return null;
  const y = P.relief(P.SPRING.x, P.SPRING.z) + RIPPLE.lift;
  const geo = new THREE.RingGeometry(0.88, 1, 16).rotateX(-Math.PI / 2);
  const mat = litMaterial(0xffffff, { roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = 'canyon:spring-rings';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const dummy = new THREE.Object3D(), water = new THREE.Color(P.LOOK.water), pale = new THREE.Color(RIPPLE.pale), tint = new THREE.Color();
  const seen = /** @type {{ x: number, z: number, r: number, k: number }[]} */ ([]);
  function set(/** @type {number} */ T) {
    seen.length = 0;
    for (let k = 0; k < n; k++) {
      const { age, cycle } = ringAt(T, k, n), o = ringOrigin(cycle, k), r = 0.08 + age * RIPPLE.reach * P.SPRING.r;
      const glow = Math.sin(Math.min(1, age / 0.18) * Math.PI / 2) * (1 - age) * (1 - age) * 0.8; // in quickly, out slowly
      dummy.position.set(o.x, y, o.z); dummy.scale.set(r, 1, r); dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
      mesh.setColorAt(k, tint.copy(water).lerp(pale, glow));
      seen.push({ x: o.x, z: o.z, r, k });
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  set(RIPPLE.still * RIPPLE.period);
  ctx.scene.add(mesh);
  let disposed = false;
  return {
    mesh,
    /** The life's clock: the rings move with it, and hold their one frame under reduced motion. */
    update(/** @type {number} */ T) { if (!disposed && !still) set(T); },
    state: () => seen.map((s) => ({ ...s })),
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}
