// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 25 (2026-12-22), light and colour of the near ground. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// ONE merged mesh of soft round shade discs (`jungle:shade`, one draw call, no light, no shadow map, no collider): black with a fading alpha, so the ground under it is multiplied by the SAME
// factor in red, green and blue (it stays its own colour, only darker: about 20% right at the foot, nothing at the rim of the disc). A disc lies only where something above or beside it would cast it:
//   * under the nearer trees (a 12-sided disc a little wider than the trunk's reach, never a ring or a band);
//   * at the foot of the five old ring stones and of the mossy stones (smaller, a touch stronger);
//   * under the lodge's raised deck (one wide soft ellipse; the stilts and the stair stand in it).
// Each vertex sits on the ground's own height, so it follows the rolls and the slope. The plan is seeded (the same every time) and draws no random number at run time.
// Reduced motion: it never moves. The low rung draws half the discs, the lite rung none. Net cost: at most 480 triangles and one draw call.
// =============================================================================
import * as THREE from 'three';
import * as P from './jungleplan.js';
import { rungOf } from './junglesparkle.js';

export const V25 = Object.freeze({ sides: 12, lodgeSides: 16, trees: 11, stones: 3, treeReach: 1.55, treeAlpha: 0.22, stoneReach: 1.35, stoneAlpha: 0.24, ringReach: 1.1, ringAlpha: 0.24, lodgeAlpha: 0.2, lift: 0.06, maxTris: 480 });

/** @typedef {{ x: number, z: number, rx: number, rz: number, a: number, yaw: number, sides: number, kind: string, r0: number }} Disc */
/** @param {number} n @param {number} s */
const hash01 = (n, s) => { let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(s | 0, 0x85ebca6b)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** The discs, in drawing order (the low rung takes every other one of the trees and mossy stones). Pure and seeded. @returns {Disc[]} */
export function shadePlan() {
  /** @type {Disc[]} */ const out = [];
  const near = (/** @type {{ x: number, z: number }} */ k) => Math.hypot(k.x + 4, k.z - 14);
  const trees = P.scatterTrees().filter((k) => !k.rim).sort((a, b) => near(a) - near(b)).slice(0, V25.trees);
  trees.forEach((k, i) => {
    const r = V25.treeReach * k.s * (0.9 + 0.2 * hash01(i, 25)); const yaw = hash01(i, 26) * 6.283;
    out.push({ x: k.x + Math.cos(yaw) * 0.12 * r, z: k.z + Math.sin(yaw) * 0.12 * r, rx: r, rz: r * (0.92 + 0.12 * hash01(i, 27)), a: V25.treeAlpha, yaw, sides: V25.sides, kind: 'tree', r0: 0.4 * k.s });
  });
  const stones = P.scatterStones().filter((k) => k.s >= 0.5).sort((a, b) => near(a) - near(b)).slice(0, V25.stones);
  stones.forEach((k, i) => { const r = V25.stoneReach * k.s; out.push({ x: k.x, z: k.z, rx: r, rz: r * 0.9, a: V25.stoneAlpha, yaw: k.yaw, sides: V25.sides, kind: 'stone', r0: 0.62 * k.s }); void i; });
  P.RING_STONES.forEach((k, i) => { const r = V25.ringReach * (0.8 + 0.12 * k.h); out.push({ x: k.x, z: k.z, rx: r, rz: r * 0.9, a: V25.ringAlpha, yaw: i * 1.3, sides: V25.sides, kind: 'ring', r0: 0.5 + 0.1 * k.h }); });
  const L = P.LODGE;
  out.push({ x: (L.x0 + L.x1) / 2, z: (L.z0 + L.z1) / 2, rx: (L.x1 - L.x0) / 2 + 1.0, rz: (L.z1 - L.z0) / 2 + 0.9, a: V25.lodgeAlpha, yaw: 0, sides: V25.lodgeSides, kind: 'lodge', r0: 0 });
  return out;
}
/** How many triangles a disc list costs (a ring of 2 x `sides` triangles from the foot outward, or a fan of `sides` when r0 is 0). Pure. */
export const tris25 = (/** @type {Disc[]} */ plan) => plan.reduce((n, d) => n + (d.r0 > 0 ? 2 : 1) * d.sides, 0);
/** The discs a rung draws: all on high, every other tree and mossy stone on low (the ring stones and the lodge stay), none on lite. Pure. */
export function discsFor(/** @type {string} */ rung, /** @type {Disc[]} */ plan = shadePlan()) {
  if (rung === 'lite') return [];
  if (rung !== 'low') return plan;
  let j = 0; return plan.filter((d) => d.kind === 'ring' || d.kind === 'lodge' || j++ % 2 === 0);
}

/** One geometry for a disc list: a fan from a centre of alpha `a` to a rim of alpha 0, black, each vertex on the ground. Pure. */
export function shadeGeometry(/** @type {Disc[]} */ discs) {
  const nV = discs.reduce((n, d) => n + (d.r0 > 0 ? 2 * d.sides : d.sides + 1), 0); const nI = tris25(discs) * 3;
  const pos = new Float32Array(nV * 3); const col = new Float32Array(nV * 4); const idx = new Uint16Array(nI);
  let v = 0; let k = 0;
  /** @param {Disc} d @param {number} u @param {number} f @param {number} a */
  const vert = (d, u, f, a) => { const ex = Math.cos(u) * d.rx * f; const ez = Math.sin(u) * d.rz * f; const x = d.x + ex * Math.cos(d.yaw) - ez * Math.sin(d.yaw); const z = d.z + ex * Math.sin(d.yaw) + ez * Math.cos(d.yaw); pos.set([x, P.jungleY(x, z) + V25.lift, z], v * 3); col.set([0, 0, 0, a], v * 4); v++; };
  for (const d of discs) {
    const c = v; const n = d.sides;
    if (d.r0 > 0) { // a ring: the foot's edge at full strength, the rim at none (the part under the trunk or stone is hidden anyway)
      const f0 = Math.min(0.8, d.r0 / d.rx);
      for (let s = 0; s < n; s++) vert(d, (s / n) * Math.PI * 2, f0, d.a);
      for (let s = 0; s < n; s++) vert(d, (s / n) * Math.PI * 2, 1, 0);
      for (let s = 0; s < n; s++) { const s2 = (s + 1) % n; idx[k++] = c + s; idx[k++] = c + n + s; idx[k++] = c + s2; idx[k++] = c + s2; idx[k++] = c + n + s; idx[k++] = c + n + s2; }
    } else {
      vert(d, 0, 0, d.a);
      for (let s = 0; s < n; s++) vert(d, (s / n) * Math.PI * 2, 1, 0);
      for (let s = 0; s < n; s++) { idx[k++] = c; idx[k++] = c + 1 + ((s + 1) % n); idx[k++] = c + 1 + s; }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return geo;
}

/** `ctx` = { scene, tier, reducedMotion }. Made once; nothing moves, so reduced motion needs no branch. */
export function createShade(/** @type {{ scene: THREE.Object3D, tier?: unknown, reducedMotion?: boolean }} */ { scene, tier = null }) {
  const discs = discsFor(rungOf(tier)); const n = tris25(discs);
  if (!discs.length) return { mesh: null, count: 0, dispose() {} };
  const geo = shadeGeometry(discs);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'jungle:shade'; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.matrixAutoUpdate = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(mesh);
  return { mesh, count: n, dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); } };
}
