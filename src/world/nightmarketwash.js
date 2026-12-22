// =============================================================================
// THE NIGHT MARKET'S WASHING: a slow sway on the roof. The two washing lines' hung pieces swing a little from their tops, the posts and cords held still, all in the vertex shader: each vertex of the
// 'wash' bucket carries `aSway`, 0 where it is fixed (posts, cords, a piece's top edge) up to 1 at a piece's hem. No new geometry, no new draw. `washWeight` is pure (it reads the plan only); `addWashSway`
// writes the attribute once when the stage draws and patches the mesh's own copy of the paint material; `washStrength` says how much the life lets it move (LOW half, LITE none). No random number, no clock.
// =============================================================================
import * as THREE from 'three';
import * as P from './nightmarketplan.js';

const CORD_Y = P.ROOF.up + 2.1, MID_Y = P.ROOF.up + 1.65; // the cord, and the middle of a hung piece
const PIECES = P.washingLines();
/** The walk second the washing holds under reduced motion: a pleasant, gently leaning frame, the same every time. */
export const WASH_STILL_T = 1.9;
/** The sway's reach at the hem, in metres (small: a hand's width at most). */
export const WASH_REACH = 0.1;

/** How freely the point (x, y, z) of the 'wash' bucket moves: 0 fixed .. 1 at a piece's hem. Only inside a washing piece; the posts, the cords and a piece's top edge are 0. */
export function washWeight(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  for (const p of PIECES) {
    const hh = (0.45 + p.s) / 2, hz = (0.4 + p.s) / 2;
    if (Math.abs(x - p.x) > 0.05 || Math.abs(z - p.z) > hz + 0.01 || Math.abs(y - MID_Y) > hh + 0.01) continue;
    const drop = (MID_Y + hh - y) / (2 * hh); // 0 at the top edge .. 1 at the hem
    const hang = (CORD_Y - y) / (CORD_Y - (MID_Y - hh)); // how far below the cord
    return Math.min(1, Math.max(0, drop)) * Math.min(1, Math.max(0.5, hang));
  }
  return 0;
}

/** How far the life lets the washing move: 0 for LITE (bare), half for LOW, 1 otherwise. */
export function washStrength(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (!tier) return 1;
  if (tier.bare === true || (tier.rung ?? 0) >= 7) return 0;
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 0.5 : 1;
}

/** The washing's walk second and amount for life time `t`: the same frame every time under reduced motion. */
export function washPose(/** @type {number} */ t, /** @type {boolean} */ still, /** @type {number} */ strength) {
  return { t: still ? WASH_STILL_T : t, amp: strength * WASH_REACH };
}

/** Gives `mesh` (the 'wash' bucket) its sway: the `aSway` attribute and its own copy of the material, patched. Returns the uniforms the life drives (`userData.wash`). */
export function addWashSway(/** @type {THREE.Mesh} */ mesh) {
  const pos = mesh.geometry.attributes.position;
  const w = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) w[i] = washWeight(pos.getX(i), pos.getY(i), pos.getZ(i));
  mesh.geometry.setAttribute('aSway', new THREE.BufferAttribute(w, 1));
  const uniforms = { uWashT: { value: WASH_STILL_T }, uWashAmp: { value: 0 } };
  const mat = /** @type {THREE.Material} */ (mesh.material).clone();
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uWashT;\nuniform float uWashAmp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float ph = uWashT * 1.3 + transformed.z * 0.9;
  transformed.x += sin(ph) * aSway * uWashAmp;
  transformed.z += sin(ph * 0.7 + 1.1) * aSway * uWashAmp * 0.3;
}`);
  };
  mat.customProgramCacheKey = () => 'nightmarket-wash';
  mesh.material = mat;
  mesh.userData.wash = uniforms;
  return uniforms;
}
