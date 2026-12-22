// =============================================================================
// ALPINE VILLAGE, BEAUTY PASS: WATER TRICKLES FROM THE FOUNTAIN BOWL. One pooled Points (at most 24 slots: a falling drop and, under each, the little ripple it makes in the basin; LOW 12; LITE and bare none).
// A drop leaves the bowl's lower lip, arcs a little outward and falls into the basin's water; a pale ring widens and fades where it lands. No new light, collider or mesh: one Points, one draw.
// Positions are a pure function of the clock t and hash01 of the slot (no random draw, no clock read); reduced motion freezes one fixed pleasant frame. Part of the lazy stage (created by createAlpineLife).
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { FOUNTAIN, slopeY } from './alpinevillageplan.js';
import { createFountainJets, CUP_R, LAND_R as JET_LAND } from './alpinefountainjets.js';

export const DRIP_SLOTS = { high: 24, low: 12, lite: 0 };
/** How many slots a tier draws: LITE and a bare tier none, LOW half, otherwise all. */
export const dripSlots = (/** @type {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} */ tier) => (!tier ? DRIP_SLOTS.high : tier.bare || tier.shadows === false || tier.name === 'lite' ? DRIP_SLOTS.lite : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? DRIP_SLOTS.low : DRIP_SLOTS.high);

const PERIOD = 1.5, FALL = 0.62, FROZEN_T = 2.6; // seconds per drop; the share of that spent falling; the frame reduced motion holds
const LIP_R = CUP_R, LAND_R = JET_LAND; // the bowl's lower lip, and where the drop lands (inside the basin water's radius, outside the pillar)

/** The drops' own places: slot k of n, round the lip, with its phase. Pure and deterministic. */
export function dripSpots(/** @type {number} */ drops) {
  return Array.from({ length: drops }, (_, k) => ({ a: (k / drops) * Math.PI * 2 + hash01(k, 3, 11) * 0.3, ph: hash01(k, 7, 5), per: PERIOD * (0.9 + hash01(k, 1, 9) * 0.2) }));
}

/** The geometry of drop k at time t: the drop's position and size, and the ripple's radius and strength (0 while the drop is still falling). Pure. */
export function dripAt(/** @type {{ a: number, ph: number, per: number }} */ s, /** @type {number} */ t, /** @type {number} */ yLip, /** @type {number} */ yWater) {
  const u = (t / s.per + s.ph) % 1, f = u / FALL;
  const fall = u < FALL, r = fall ? LIP_R + (LAND_R - LIP_R) * f : LAND_R;
  const rip = fall ? 0 : (u - FALL) / (1 - FALL);
  return { x: FOUNTAIN.x + Math.cos(s.a) * r, z: FOUNTAIN.z + Math.sin(s.a) * r, y: fall ? yLip - (yLip - yWater) * f * f : -50, fall, rx: FOUNTAIN.x + Math.cos(s.a) * LAND_R, rz: FOUNTAIN.z + Math.sin(s.a) * LAND_R, ripple: rip };
}

export function createFountainDrips(/** @type {{ scene: THREE.Object3D, tier?: { name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null, reducedMotion?: boolean }} */ { scene, tier = null, reducedMotion = false }) {
  const n = dripSlots(tier), drops = n >> 1;
  const spots = dripSpots(drops);
  const top = slopeY(FOUNTAIN.x, FOUNTAIN.z) + 0.55, yLip = top + 1.5, yWater = top + 0.03; // as alpinebuildings.js draws the basin, the bowl's lower lip and the water
  const pos = new Float32Array(Math.max(1, n) * 3), col = new Float32Array(Math.max(1, n) * 4), size = new Float32Array(Math.max(1, n));
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -50;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 4)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setDrawRange(0, n);
  const mat = new THREE.PointsMaterial({ size: 1, sizeAttenuation: true, transparent: true, depthWrite: false, fog: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aSize;\nattribute vec4 aCol;\nvarying vec4 vCol;\nvoid main() {\n vCol = aCol;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec4 vCol;\nvoid main() {\n float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;').replace('#include <color_fragment>', 'diffuseColor = vec4(vCol.rgb, vCol.a * (1.0 - smoothstep(0.3, 0.5, d)));');
  };
  const jets = createFountainJets({ scene, arcs: drops, yLip, yWater, reducedMotion, frozenT: FROZEN_T }); // the water as real shapes: arcs, streaks, ring
  const pts = new THREE.Points(geo, mat);
  pts.name = 'alpine:fountaindrips'; pts.frustumCulled = false; pts.renderOrder = 3; pts.visible = n > 0;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(pts);
  const frame = (/** @type {number} */ t) => {
    for (let k = 0; k < drops; k++) {
      const d = dripAt(spots[k], t, yLip, yWater), i = k, j = drops + k;
      if (d.fall) { pos[i * 3] = d.x; pos[i * 3 + 1] = d.y; pos[i * 3 + 2] = d.z; size[i] = 0.07; col.set([0.82, 0.94, 1, 0.9], i * 4); } else { pos[i * 3 + 1] = -50; col[i * 4 + 3] = 0; }
      if (!d.fall) { pos[j * 3] = d.rx; pos[j * 3 + 1] = yWater + 0.01; pos[j * 3 + 2] = d.rz; size[j] = 0.1 + 0.3 * d.ripple; col.set([0.9, 0.97, 1, 0.55 * (1 - d.ripple)], j * 4); } else { pos[j * 3 + 1] = -50; col[j * 4 + 3] = 0; }
    }
    for (const a of ['position', 'aCol', 'aSize']) /** @type {THREE.BufferAttribute} */ (geo.getAttribute(a)).needsUpdate = true;
  };
  if (n) frame(reducedMotion ? FROZEN_T : 0);
  let T = 0;
  return {
    pts, count: n,
    update(/** @type {number} */ dt) { jets.update(dt); if (!n || reducedMotion) return; T += Math.min(dt, 0.1); frame(T); },
    dispose() { jets.dispose(); scene.remove(pts); geo.dispose(); mat.dispose(); },
  };
}
