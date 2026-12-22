// Canal Lock: a thin, uneven line of dark-green weed along the water's edge of the stone edging of both pounds, with a few short tufts trailing out over the water. One merged, static, non-casting mesh
// made with the area's life (so it gets the tier). Look only: no collider, no light, no word. No random number (hash01 only). LOW draws every other piece, LITE (bare or rung >= 7) draws none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { hash01 } from './hashmath.js';

const WATER_LIFT = 0.04; // the water plane's lift over its pound's level (canallock.js WATER_Y)
const STEP = 0.6; // one piece of strip per 0.6 m of edging
const GREENS = [0x3b5a2c, 0x46663a, 0x2f4c26, 0x55703a];

/** @typedef {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} Tier */
/** 'lite' (nothing), 'low' (half the pieces) or 'high' (all). */
export function weedRung(/** @type {Tier} */ tier) {
  if (tier && (tier.bare || (tier.rung ?? 0) >= 7)) return 'lite';
  return tier && (tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3) ? 'low' : 'high';
}

/** Every piece of weed, as plain data: a strip piece on the edging's inner face (x0..x1, a height) and, on some, a tuft trailing out over the water. */
export function weedPlan() {
  const gap = [G.FOOT_DECK.minX - 0.1, G.FOOT_DECK.maxX + 0.1];
  const out = /** @type {{ i: number, x0: number, x1: number, y: number, top: number, z: number, s: number, h: number, hex: number, tuft: { x: number, len: number, w: number } | null }[]} */ ([]);
  let i = 0;
  for (const pound of [P.POUNDS.lower, P.POUNDS.upper]) {
    const runs = pound === P.POUNDS.lower ? [[pound.minX, gap[0]], [gap[1], pound.maxX]] : [[pound.minX, pound.maxX]];
    for (const [s, z] of [[1, pound.minZ], [-1, pound.maxZ]]) {
      for (const [a, b] of runs) {
        const n = Math.floor((b - a) / STEP);
        for (let k = 0; k < n; k++, i++) {
          const x0 = a + k * STEP, h = 0.05 + hash01(i, 11, 91) * 0.07;
          const tuftOn = hash01(i, 12, 92) < 0.4;
          out.push({ i, x0, x1: x0 + STEP * (0.75 + hash01(i, 13, 93) * 0.25), y: pound.waterY + WATER_LIFT, top: pound.waterY + 0.154, z: z + s * 0.012, s, h, hex: GREENS[Math.floor(hash01(i, 14, 94) * GREENS.length)],
            tuft: tuftOn ? { x: x0 + hash01(i, 15, 95) * STEP, len: 0.2 + hash01(i, 16, 96) * 0.25, w: 0.18 } : null });
        }
      }
    }
  }
  return out;
}

/** The weed's geometry (positions and vertex colours, no index) for a rung. */
export function weedGeometry(/** @type {string} */ rung) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), c = new THREE.Color();
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ d, /** @type {number} */ hex, /** @type {number} */ shade) => { pos.push(...a, ...b, ...d); c.set(hex).multiplyScalar(shade); for (let v = 0; v < 3; v++) col.push(c.r, c.g, c.b); };
  if (rung !== 'lite') for (const p of weedPlan()) {
    if (rung === 'low' && p.i % 2) continue;
    const { x0, x1, y, z, h } = p, xm = (x0 + x1) / 2;
    tri([x0, y, z], [x1, y, z], [x0 + (x1 - x0) * 0.3, y + h, z], p.hex, 1); // a ragged strip on the stone's face, just over the water: one triangle, a peak at one side
    const top = p.top, zi = p.z - p.s * 0.012, xe = x0 + STEP; // and the same green creeping over the coping's water-side edge, where she sees it from the path: a band whose depth changes at every node, so it reads as a wavering line
    const depth = (/** @type {number} */ k) => (hash01(k, 19, 99) < 0.18 ? 0.02 : 0.06 + hash01(k, 20, 100) * 0.12), d0 = depth(p.i), d1 = depth(p.i + 1);
    tri([x0, top, zi], [xe, top, zi], [x0, top, zi - p.s * d0], p.hex, 0.85);
    tri([xe, top, zi], [xe, top, zi - p.s * d1], [x0, top, zi - p.s * d0], p.hex, 0.95);
    if (p.tuft) { // a short blade lying on the water, leaning out from the wall
      const t = p.tuft, ty = y + 0.012;
      tri([t.x - t.w / 2, ty, p.z], [t.x + t.w / 2, ty, p.z], [t.x + (hash01(p.i, 17, 97) - 0.5) * 0.3, ty, p.z + p.s * t.len], p.hex, 0.8);
      tri([xm - 0.08, ty, p.z], [xm + 0.08, ty, p.z], [xm + (hash01(p.i, 18, 98) - 0.5) * 0.5, ty, p.z + p.s * t.len * 0.65], p.hex, 1.1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Chains the weed onto the life the stage returns: keeps every member of it, adds the one mesh, and removes it again on dispose. */
/** @template {{ dispose(): void }} L @param {L} life @param {{ scene: THREE.Scene, tier?: Tier }} ctx @returns {L} */
export function withWaterlineWeed(life, ctx) {
  const rung = weedRung(ctx.tier);
  if (rung === 'lite') return life;
  const geo = weedGeometry(rung), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'canallock:weed';
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  ctx.scene.add(mesh);
  const dispose = life.dispose;
  return { ...life, dispose() { ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); dispose.call(life); } };
}
