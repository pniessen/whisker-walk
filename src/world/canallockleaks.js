// Canal Lock, a small beauty pass: the old lower gate leaks. On the downstream (west) face of the lower pair, two or three thin unbroken ribbons of water fall from the mitre and a plank joint to the pound, with a dark wet stain on the timber round each and a soft patch of foam and rings where it lands.
// ONE merged mesh ("canallock:gateleaks"), vertex colour only, no light, collider, word or caster; at most LEAK_MAX triangles (LOW half, LITE and bare none). No random number and no clock: hash01 for every placement, and the time arrives as `dt`.
// Reduced motion holds a fixed frame (FROZEN_T). Positions come from the lock's own plan numbers (canallockplan.js, canallockground.js), the same ones drawLock uses for the leaves.
import * as THREE from 'three';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { hash01 } from './hashmath.js';

const CH_Z = (P.POUNDS.upper.minZ + P.POUNDS.upper.maxZ) / 2, CH_HALF = P.LOCK.chamberW / 2, RUN = 0.55, HX = G.BLOCK.minX + 0.2; // as drawLock: the lower pair's heel x and the leaf's run to the mitre
const WATER = P.POUNDS.lower.waterY;
export const LEAK_MAX = 220, FROZEN_T = 3.1;
const FULL = Object.freeze({ trickles: 3, solid: 7, dashes: 3, ring: 10 }), LOW = Object.freeze({ trickles: 2, solid: 4, dashes: 1, ring: 6 });
// [leaf side, how far along the leaf from the heel (1 = the mitre)]: the gap between the gates, then plank joints
const SOURCES = Object.freeze([[-1, 0.97], [1, 0.94], [1, 0.62]]);

/** 'full', 'low' or 'none' for a tier (bare or rung 5 and up draws nothing, rung 3 and up halves). */
export function leakRung(/** @type {{ bare?: boolean, lite?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  const r = tier?.rung ?? 0;
  if (tier && (tier.bare === true || tier.lite === true || r >= 5)) return 'none';
  if (tier && (tier.name === 'low' || tier.shadows === false || r >= 3)) return 'low';
  return 'full';
}

/** The fixed placements: where each ribbon leaves the gate (x, z, height), its landing and the foam patch's centre. Pure: the same call gives the same answer. */
export function leakSpots(/** @type {'full' | 'low'} */ rung = 'full') {
  const N = rung === 'low' ? LOW : FULL;
  const trickles = SOURCES.slice(0, N.trickles).map(([s, t0], i) => {
    const t = t0 + (hash01(i, 1, 91) - 0.5) * 0.02, heelZ = CH_Z + s * CH_HALF, dz = CH_Z - heelZ, l = Math.hypot(RUN, dz);
    const nx = -Math.abs(dz) / l, nz = (dz > 0 ? RUN : -RUN) / l; // the leaf's normal on its west (downstream) side
    const cx = HX + RUN * t, cz = heelZ + dz * t;
    return { x: cx + nx * 0.16, z: cz + nz * 0.16, nx, nz, tx: RUN / l, tz: dz / l, landX: G.BLOCK.minX - 0.12 - hash01(i, 5, 98) * 0.06, y0: 1.5 + hash01(i, 2, 92) * 0.4, w: 0.05 + hash01(i, 3, 93) * 0.015, phase: hash01(i, 4, 94) * 6.28 };
  });
  const foam = trickles.map((k) => ({ x: k.landX - 0.03, z: k.z }));
  return { trickles, foam, N };
}

/** The mesh, or null when the tier draws none. `update(dt)` sways the ribbons (nothing moves under reduced motion). */
export function createGateLeaks(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: Parameters<typeof leakRung>[0] }} */ ctx) {
  const rung = leakRung(ctx.tier);
  if (rung === 'none') return null;
  const S = leakSpots(rung), N = S.N, y1 = WATER + 0.03;
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {Array<(t: number) => void>} */ const writers = []; // each rewrites its quad's four corners for time t
  let vi = 0;
  const idx = /** @type {number[]} */ ([]);
  /** Adds a quad of four vertices with a colour per corner, and its writer (corners a, b: top left/right; c, d: bottom left/right). */
  const quad = (/** @type {(t: number) => number[]} */ fn, /** @type {number[][]} */ c) => {
    const o = vi * 3; for (let q = 0; q < 4; q++) { pos.push(0, 0, 0); col.push(...c[q]); }
    idx.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2); vi += 4;
    writers.push((t) => { const p = fn(t); for (let q = 0; q < 12; q++) arr.pos[o + q] = p[q]; });
  };
  /** @type {{ pos: Float32Array }} */ const arr = { pos: new Float32Array(0) };
  const WET = [0.035, 0.032, 0.03], DARK = [0.06, 0.055, 0.05], TOP = [0.95, 0.98, 1], MID = [0.78, 0.88, 0.93], LOW_C = [0.62, 0.74, 0.8], FOAM = [0.9, 0.95, 0.95], RING = [0.7, 0.8, 0.84];
  S.trickles.forEach((k, i) => {
    const drop = k.y0 - y1, face = (/** @type {number} */ u) => u * u; // u: 0 at the gate, 1 at the water
    const cx = (/** @type {number} */ u, /** @type {number} */ t) => k.x + (k.landX - k.x) * 0.6 * face(u) + Math.sin(t * 2.1 + k.phase + u * 5) * 0.006 * u, cy = (/** @type {number} */ u) => k.y0 - drop * u;
    // the wet stain: a dark tapering patch on the timber behind the ribbon, widest below the source (the gate's face is at 0.14 from the leaf's middle, the stain 0.01 off it)
    const sw = 0.24, bx = k.x - k.nx * 0.012, bz = k.z - k.nz * 0.012; // the stain lies on the face, a hair closer than the ribbon
    quad(() => [bx - k.tx * 0.03, k.y0 + 0.25, bz - k.tz * 0.03, bx + k.tx * 0.03, k.y0 + 0.25, bz + k.tz * 0.03, bx - k.tx * sw, y1 + 0.05, bz - k.tz * sw, bx + k.tx * sw, y1 + 0.05, bz + k.tz * sw], [WET, WET, DARK, DARK]);
    // the ribbon: unbroken for the first stretch (thin, bright at the top), then widening and breaking into short dashes near the bottom
    const seg = (/** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ w0, /** @type {number} */ w1, /** @type {number[]} */ c0, /** @type {number[]} */ c1) => {
      for (const cross of [false, true]) {
        quad((t) => {
          const a = cx(u0, t), b = cx(u1, t), ax = cross ? k.tz : k.tx, az = cross ? -k.tx : k.tz; // the second quad crosses the first, so the ribbon reads from both sides
          return [a - ax * w0, cy(u0), k.z - az * w0, a + ax * w0, cy(u0), k.z + az * w0, b - ax * w1, cy(u1), k.z - az * w1, b + ax * w1, cy(u1), k.z + az * w1];
        }, [c0, c0, c1, c1]);
      }
    };
    const solidTo = 0.7;
    for (let j = 0; j < N.solid; j++) { const u0 = (j / N.solid) * solidTo, u1 = ((j + 1) / N.solid) * solidTo + 0.04, f0 = u0 / solidTo, f1 = u1 / solidTo; seg(u0, u1, k.w * (0.5 + 0.5 * f0), k.w * (0.5 + 0.5 * f1), f0 < 0.5 ? TOP : MID, f1 < 0.5 ? TOP : MID); }
    for (let j = 0; j < N.dashes; j++) { const u0 = solidTo + 0.04 + (j / N.dashes) * (0.96 - solidTo - 0.04), u1 = u0 + (0.96 - solidTo) / N.dashes * 0.55; seg(u0, u1, k.w * 1.1, k.w * 1.5, LOW_C, LOW_C); }
    // the foam patch where it lands: a soft pale disc (two crossing quads of a fan) and a thin ring that breathes with time
    const fp = S.foam[i], r0 = 0.1 + hash01(i, 7, 97) * 0.03;
    quad(() => [fp.x - r0, y1, fp.z - r0, fp.x + r0, y1, fp.z - r0, fp.x - r0, y1, fp.z + r0, fp.x + r0, y1, fp.z + r0], [FOAM, FOAM, FOAM, FOAM]);
    for (let j = 0; j < N.ring; j++) {
      const a0 = (j / N.ring) * Math.PI * 2, a1 = ((j + 1) / N.ring) * Math.PI * 2;
      quad((t) => { const r = 0.15 + 0.03 * Math.sin(t * 1.3 + k.phase), r2 = r + 0.014; return [fp.x + Math.cos(a0) * r, y1 + 0.004, fp.z + Math.sin(a0) * r, fp.x + Math.cos(a1) * r, y1 + 0.004, fp.z + Math.sin(a1) * r, fp.x + Math.cos(a0) * r2, y1 + 0.004, fp.z + Math.sin(a0) * r2, fp.x + Math.cos(a1) * r2, y1 + 0.004, fp.z + Math.sin(a1) * r2]; }, [RING, RING, RING, RING]);
    }
  });
  arr.pos = new Float32Array(pos);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arr.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'canallock:gateleaks'; mesh.frustumCulled = false; mesh.renderOrder = 6;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  mesh.castShadow = false; mesh.receiveShadow = false;
  const set = (/** @type {number} */ t) => { for (const w of writers) w(t); geo.attributes.position.needsUpdate = true; };
  set(FROZEN_T);
  ctx.scene.add(mesh);
  let t = FROZEN_T;
  return {
    mesh,
    triangles: idx.length / 3,
    update(/** @type {number} */ dt) { if (ctx.reducedMotion) return; t += Math.min(Math.max(dt, 0), 0.1); set(t); },
    dispose() { ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}
