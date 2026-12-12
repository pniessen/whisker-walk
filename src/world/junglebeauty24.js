// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 24 (2026-12-11), the stepping stones sit in the water. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no sound, no gameplay effect, and the stones' own places and the paths round them are not touched. The visitors' Points (pass 13) have no slot left under
// their old cap, so this pass has ONE small pooled normal-blend Points of its own (`jungle:stones`, eleven points, one 3-cell sprite atlas drawn once):
//   (a) a dark WET RIM round each of the five stones' waterline and a faint sheen on top of it;
//   (b) a soft RING RIPPLE that spreads and fades round a stone every little while (its own period and phase from the stone's index, so the five are never in step);
//   (c) ONE LEAF that drifts slowly down the stream past the stones, fades in upstream, fades out downstream and starts again.
// Reduced motion: the rims and sheen only (still); no ripple, no leaf. The low rung draws the rims only, the lite rung nothing; the bare rung hides every Points in one place (render/baregate.js).
// Clocks arrive as the walk's seconds `t`; nothing here reads the real clock or the date, draws a random number at run time or allocates per frame.
// =============================================================================
import * as THREE from 'three';
import * as P from './jungleplan.js';
import { dayAt } from './junglereact.js';
import { rungOf } from './junglesparkle.js';
import { sst } from './junglebeauty14.js';

export const CELL24 = Object.freeze({ rim: 0, ring: 1, leaf: 2 });
export const V24 = Object.freeze({ stones: 5, slots: [11, 5, 0],rimSize: 1.7, rimFront: 0.42, ringSize: [0.9, 2.5], ringLen: 2.8, period: 7, spread: 1.3, leafX: [-22, -3], leafEvery: 84, leafSpeed: 0.26, leafSize: 0.8 });
/** How many points pass 24 takes on a rung. Pure. */
export const count24 = (/** @type {string} */ rung) => V24.slots[rung === 'high' ? 0 : rung === 'low' ? 1 : 2];
/** Stone i's ripple at the walk's second t: how far through it (0..1) and how strong (0..1); strength 0 between ripples. Pure, never in step across stones. */
export function ripple(/** @type {number} */ i, /** @type {number} */ t) {
  const per = V24.period + V24.spread * i; const c = (((t + i * 2.9) % per) + per) % per; const u = c / V24.ringLen;
  return u < 1 ? { u, a: (1 - u) * (1 - u) * Math.min(1, u * 8) } : { u: 1, a: 0 };
}
/** The river's middle line at x (the plan's path, straight between its points). Pure. */
export function riverZ(/** @type {number} */ x) {
  const R = P.RIVER_PATH; let k = 0; while (k < R.length - 2 && x > R[k + 1][0]) k++;
  const f = Math.min(1, Math.max(0, (x - R[k][0]) / (R[k + 1][0] - R[k][0]))); return R[k][1] + (R[k + 1][1] - R[k][1]) * f;
}
/** The drifting leaf at second t: { x, z, a }, a 0..1 (0 = not on the water). Pure. */
export function leafAt(/** @type {number} */ t, out = { x: 0, z: 0, a: 0 }) {
  const E = V24.leafEvery; const c = ((t % E) + E) % E; const x = V24.leafX[0] + c * V24.leafSpeed;
  out.x = x; out.z = riverZ(x) + 0.18 * Math.sin(c * 0.37); out.a = x > V24.leafX[1] ? 0 : Math.min(sst((x - V24.leafX[0]) / 3), sst((V24.leafX[1] - x) / 3)); return out;
}

/** The three sprites on one 256 x 64 canvas: the wet rim and sheen (0), a thin ring (1), a leaf lying on the water (2). */
function atlas() {
  const S = 64; const c = document.createElement('canvas'); c.width = S * 4; c.height = S; const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const ell = (/** @type {number} */ k, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {string} */ col, /** @type {number} */ w, /** @type {number} */ rot = 0, /** @type {number} */ a1 = Math.PI * 2) => { x.save(); x.translate(k * S, 0); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = w; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, a1); if (w) x.stroke(); else x.fill(); x.restore(); };
  ell(0, 32, 22, 24, 10, 'rgba(36,28,14,0.2)', 6, 0, Math.PI); ell(0, 32, 22, 24, 10, 'rgba(24,18,8,0.34)', 2.4, 0, Math.PI); ell(0, 32, 14, 11, 3.2, 'rgba(255,252,236,0.24)', 0);
  ell(1, 32, 34, 28, 12, 'rgba(255,255,255,1)', 4.2); ell(1, 32, 34, 22, 9.4, 'rgba(255,255,255,0.6)', 2.4);
  ell(2, 32, 34, 22, 8, '#6f9a38', 0, -0.25); ell(2, 30, 33, 14, 4, '#8cb446', 0, -0.25); x.save(); x.translate(2 * S, 0); x.strokeStyle = 'rgba(40,60,10,0.6)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(12, 38); x.lineTo(52, 30); x.stroke(); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; return t;
}

/** `ctx` = { scene, tier, reducedMotion }. update(dt, t) writes this frame; the Points are made once and nothing grows. */
export function createStoneLife(/** @type {{ scene: THREE.Object3D, tier?: unknown, reducedMotion?: boolean }} */ { scene, tier = null, reducedMotion = false }) {
  const rung = rungOf(tier); const n = count24(rung); const mo = reducedMotion ? 0 : 1; const S = V24.stones;
  const pos = new Float32Array(Math.max(1, n) * 3); const col = new Float32Array(Math.max(1, n) * 3).fill(1); const aS = new Float32Array(Math.max(1, n)); const aA = new Float32Array(Math.max(1, n)); const aC = new Float32Array(Math.max(1, n));
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -50;
  const wy = P.STEPPING.map((s) => P.jungleY(s.x, s.z) + 0.2); // the water's skin over each stone's top edge
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(aS, 1)); geo.setAttribute('aA', new THREE.BufferAttribute(aA, 1)); geo.setAttribute('aCell', new THREE.BufferAttribute(aC, 1));
  geo.setDrawRange(0, n);
  const tex = atlas();
  const mat = new THREE.PointsMaterial({ map: tex, alphaTest: 0.01, size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, fog: true });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aSize;\nattribute float aA;\nattribute float aCell;\nvarying float vA;\nvarying float vCell;\nvoid main() {\n vA = aA; vCell = aCell;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vA;\nvarying float vCell;\nvoid main() {').replace('#include <map_particle_fragment>', 'float cI = abs(vCell) - 1.0; vec2 pc = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y); diffuseColor *= texture2D(map, (vec2(cI, 0.0) + pc) * vec2(0.25, 1.0));').replace('#include <fog_fragment>', 'gl_FragColor.a *= vA;\n#include <fog_fragment>');
  };
  const pts = new THREE.Points(geo, mat); pts.name = 'jungle:stones'; pts.frustumCulled = false; pts.renderOrder = 3; pts.visible = n > 0;
  Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(pts);
  const nRip = n > S ? S : 0; const iLeaf = n > 2 * S ? 2 * S : -1; const leaf = { x: 0, z: 0, a: 0 };
  for (let i = 0; i < nRip; i++) { col[(S + i) * 3] = 0.92; col[(S + i) * 3 + 1] = 0.97; col[(S + i) * 3 + 2] = 1; }
  /** @param {number} i @param {number} x @param {number} y @param {number} z @param {number} size @param {number} a @param {number} cell */
  const put = (i, x, y, z, size, a, cell) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; aS[i] = size; aA[i] = a; aC[i] = cell + 1; };
  /** @param {number} i */
  const hide = (i) => { pos[i * 3 + 1] = -50; aA[i] = 0; };
  return {
    pts, count: n,
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ position: { x: number, z: number } } | null} */ camera = null) {
      if (!n) return;
      const cx = camera ? camera.position.x : 0; const cz = camera ? camera.position.z : 40;
      const night = dayAt(t).night; const lit = 0.5 + 0.5 * (1 - night);
      for (let i = 0; i < S; i++) {
        const s = P.STEPPING[i]; const dx = cx - s.x; const dz = cz - s.z; const k = 1 / (Math.hypot(dx, dz) || 1); const fx = dx * k; const fz = dz * k; // the rim's front edge is drawn toward the viewer, so the stone does not hide it
        put(i, s.x + fx * V24.rimFront, wy[i], s.z + fz * V24.rimFront, V24.rimSize, 0.95 * lit, CELL24.rim);
        if (nRip && mo) { const r = ripple(i, t); if (r.a > 0.01) put(S + i, s.x + fx * 0.3, wy[i] - 0.01, s.z + fz * 0.3, V24.ringSize[0] + (V24.ringSize[1] - V24.ringSize[0]) * sst(r.u), 1.0 * r.a * lit, CELL24.ring); else hide(S + i); } else if (nRip) hide(S + i);
      }
      if (iLeaf >= 0) { if (mo) { leafAt(t, leaf); const a = leaf.a * (1 - night); if (a > 0.01) put(iLeaf, leaf.x, P.jungleY(leaf.x, riverZ(leaf.x)) + P.RIVER_DEPTH - 0.07, leaf.z, V24.leafSize, 0.9 * a, CELL24.leaf); else hide(iLeaf); } else hide(iLeaf); }
      geo.attributes.position.needsUpdate = true; geo.attributes.aA.needsUpdate = true; geo.attributes.aSize.needsUpdate = true; geo.attributes.aCell.needsUpdate = true;
    },
    dispose() { scene.remove(pts); geo.dispose(); mat.dispose(); tex.dispose(); },
  };
}
