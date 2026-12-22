// Canal Lock, a small beauty pass: the old lower gate leaks. On the downstream (west) face of the lower pair, two or three thin trickles fall from the mitre's timbers to the water, and a few foam flecks gather where they land.
// ONE pooled Points ("canallock:gateleaks"): at most 40 points (full 36, LOW 16, LITE and bare none), no mesh, light, collider, word or caster. No random number and no clock: hash01 for every placement, and the time arrives as `dt`.
// Reduced motion holds a fixed frame (FROZEN_T). Positions come from the lock's own plan numbers (canallockplan.js, canallockground.js), the same ones drawLock uses for the leaves.
import * as THREE from 'three';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { hash01 } from './hashmath.js';

const CH_Z = (P.POUNDS.upper.minZ + P.POUNDS.upper.maxZ) / 2, CH_HALF = P.LOCK.chamberW / 2, RUN = 0.55, HX = G.BLOCK.minX + 0.2; // as drawLock: the lower pair's heel x and the leaf's run to the mitre
const WATER = P.POUNDS.lower.waterY;
export const LEAK_MAX = 40, FROZEN_T = 3.1;
const FULL = Object.freeze({ trickles: 3, drops: 8, foam: 12 }), LOW = Object.freeze({ trickles: 2, drops: 5, foam: 6 });
// [leaf side, how far along the leaf from the heel (1 = the mitre)]
const SOURCES = Object.freeze([[-1, 0.93], [1, 0.9], [1, 0.62]]);

/** 'full', 'low' or 'none' for a tier (bare or rung 5 and up draws nothing, rung 3 and up halves). */
export function leakRung(/** @type {{ bare?: boolean, lite?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  const r = tier?.rung ?? 0;
  if (tier && (tier.bare === true || tier.lite === true || r >= 5)) return 'none';
  if (tier && (tier.name === 'low' || tier.shadows === false || r >= 3)) return 'low';
  return 'full';
}

/** The fixed placements: where each trickle leaves the gate (x, z, height) and the foam flecks round its landing. Pure: the same call gives the same answer. */
export function leakSpots(/** @type {'full' | 'low'} */ rung = 'full') {
  const N = rung === 'low' ? LOW : FULL;
  const trickles = SOURCES.slice(0, N.trickles).map(([s, t0], i) => {
    const t = t0 + (hash01(i, 1, 91) - 0.5) * 0.04, heelZ = CH_Z + s * CH_HALF, dz = CH_Z - heelZ, l = Math.hypot(RUN, dz);
    const nx = -Math.abs(dz) / l, nz = (dz > 0 ? RUN : -RUN) / l; // the leaf's normal on its west (downstream) side
    const cx = HX + RUN * t, cz = heelZ + dz * t;
    return { x: cx + nx * 0.17, z: cz + nz * 0.17, landX: G.BLOCK.minX - 0.15 - hash01(i, 5, 98) * 0.1, y0: 1.1 + hash01(i, 2, 92) * 0.5, speed: 0.55 + hash01(i, 3, 93) * 0.2, phase: hash01(i, 4, 94) };
  });
  const perTrickle = Math.floor(N.foam / N.trickles);
  const foam = trickles.flatMap((k, i) => Array.from({ length: perTrickle }, (_, j) => {
    const a = (j / perTrickle) * Math.PI * 2 + hash01(i, j, 95), r = 0.06 + hash01(i, j, 96) * 0.14; // the flecks gather on the pound just outside the chamber mouth, where the drops are carried (the chamber itself holds no water)
    return { x: k.landX - 0.1 + Math.cos(a) * r * 0.8, z: k.z + Math.sin(a) * r };
  }));
  return { trickles, foam, drops: N.drops };
}

/** The pooled Points, or null when the tier draws none. `update(dt)` moves the drops (nothing moves under reduced motion). */
export function createGateLeaks(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: Parameters<typeof leakRung>[0] }} */ ctx) {
  const rung = leakRung(ctx.tier);
  if (rung === 'none') return null;
  const S = leakSpots(rung), nd = S.trickles.length * S.drops, n = nd + S.foam.length;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.06, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, fog: true });
  const pts = new THREE.Points(geo, mat); pts.name = 'canallock:gateleaks'; pts.frustumCulled = false; pts.renderOrder = 6;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  pts.castShadow = false; pts.receiveShadow = false;
  S.foam.forEach((f, i) => { const o = (nd + i) * 3; pos[o] = f.x; pos[o + 1] = WATER + 0.04; pos[o + 2] = f.z; col.set([0.95, 0.97, 0.97], o); });
  for (let i = 0; i < nd; i++) col.set([0.82, 0.9, 0.93], i * 3);
  const set = (/** @type {number} */ t) => {
    S.trickles.forEach((k, i) => {
      for (let j = 0; j < S.drops; j++) {
        const u = (((t * k.speed + k.phase + j / S.drops) % 1) + 1) % 1, o = (i * S.drops + j) * 3; // 0 at the mitre, 1 at the water
        pos[o] = k.x + (k.landX - k.x) * u * u; pos[o + 1] = WATER + 0.04 + (k.y0 - 0.04) * (1 - u * u); pos[o + 2] = k.z;
      }
    });
    geo.attributes.position.needsUpdate = true;
  };
  set(FROZEN_T);
  ctx.scene.add(pts);
  let t = FROZEN_T;
  return {
    points: pts,
    update(/** @type {number} */ dt) { if (ctx.reducedMotion) return; t += Math.min(Math.max(dt, 0), 0.1); set(t); },
    dispose() { ctx.scene.remove(pts); geo.dispose(); mat.dispose(); },
  };
}
