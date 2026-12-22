// =============================================================================
// FLOATING MARKET: soft rings lap round some of the moored boats (a beauty pass). One InstancedMesh (at most 12 thin rings, 6 on the LOW rung, none on LITE or bare), each ring on its own phase: it swells from the hull and
// fades into the water, then starts again. Water only: no light, no collider, no words. Which boats get a ring is a pure function of the plan (hash01, no random draw, no clock); the swell runs on the life's own T.
// Under reduced motion every ring holds one fixed pleasant frame. The rings sit at y 0.062, just above the static ripple lines (0.05) and the water sheet (0.045); the hulls hide the part of a ring they cover.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './floatingmarketplan.js';

export const RIPPLE_MAX = 12, RIPPLE_LOW = 6;
const Y = 0.062, PERIOD = 7, GROW = 0.32;
const WATER = new THREE.Color(P.LOOK.water), PALE = new THREE.Color(0xe4f0dc);

/** Which rung draws how many rings: none on LITE or bare, half on LOW, all otherwise. */
export function rippleCount(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  const rung = tier?.rung ?? 0;
  if (tier && (tier.bare === true || rung >= 5)) return 0;
  if (tier && (tier.name === 'low' || tier.shadows === false || rung >= 3)) return RIPPLE_LOW;
  return RIPPLE_MAX;
}

/** The rings' places, most wanted first (the LOW rung takes the first six): [{ x, z, a, b, phase }] where a and b are the ring's half-length and half-breadth at its smallest. Pure and seeded. */
export function ripplePlan() {
  const boats = [...P.routeBoats().map((p) => ({ ...p, w: P.BOAT.w, d: P.BOAT.d })), ...P.SIDE_BOATS.map((p) => ({ x: p.x, z: p.z, w: P.BOAT.w, d: P.BOAT.d })), ...P.sceneryBoats()];
  return boats
    .map((p, i) => ({ x: p.x, z: p.z, a: p.w / 2 + 0.95, b: p.d / 2 + 0.6, phase: hash01(i, 7, 313), score: hash01(i, 5, 313) }))
    .filter((r) => Math.abs(r.x - P.BRIDGE.x) > P.BRIDGE.w / 2 + r.a * (1 + GROW) && Math.abs(r.z) + r.b * (1 + GROW) < P.CANAL.maxZ - 0.2 && r.score < 0.6)
    .sort((p, q) => p.score - q.score)
    .slice(0, RIPPLE_MAX)
    .map(({ score: _s, ...r }) => r);
}

export function createBoatRipples(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const still = !!ctx.reducedMotion, plan = ripplePlan().slice(0, rippleCount(ctx.tier));
  if (!plan.length) return { update(/** @type {number} */ _T) {}, dispose() {}, mesh: /** @type {THREE.InstancedMesh | null} */ (null), count: 0, plan };
  const geo = new THREE.RingGeometry(0.78, 1, 16, 1).rotateX(-Math.PI / 2); // 32 triangles a ring, thin, flat
  const mat = litMaterial(0xffffff, { roughness: 1 });
  const mesh = new THREE.InstancedMesh(geo, mat, plan.length);
  mesh.name = 'floatingmarket:ripples';
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false; mesh.renderOrder = 1;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const draw = (/** @type {number} */ T) => {
    plan.forEach((r, i) => {
      const f = still ? 0.2 + r.phase * 0.5 : (T / PERIOD + r.phase) % 1; // reduced motion: one fixed, pleasant frame per ring
      const k = 1 + GROW * f, show = Math.sin(Math.PI * f) ** 1.5; // swells and fades; invisible as it starts and as it ends
      m4.compose(pos.set(r.x, Y, r.z), q, sc.set(r.a * k, 1, r.b * k));
      mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, col.copy(WATER).lerp(PALE, 0.78 * show));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  draw(0);
  ctx.scene.add(mesh);
  let disposed = false;
  return {
    update(/** @type {number} */ T) { if (!disposed && !still) draw(T); },
    mesh: /** @type {THREE.InstancedMesh | null} */ (mesh), count: plan.length, plan,
    dispose() { if (disposed) return; disposed = true; ctx.scene.remove(mesh); mesh.dispose(); geo.dispose(); mat.dispose(); },
  };
}
