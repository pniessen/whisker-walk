import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { withLocalUuids } from './localuuids.js';

// =============================================================================
// THE ROOFTOPS BEAUTY ROUND: rain drips from the roof outlets and the garages' gutter.
// Only while it rains (the walk's weather says so, as the puddle sheen elsewhere), a bead falls about once a second
// from each of the warehouse roof's four rainwater outlets and from two places on the garages' gutter, with a tiny
// ring where it lands. One pooled THREE.Points (a bead and a ring per drip, at most 12 points; 6 on the low tier,
// none on lite or bare), no mesh, no triangle, no collider, no light, no shadow, hidden when it is dry. The period
// and phase of every drip come from hash01 (no random draw, no clock: time arrives as `t`). Reduced motion holds the
// beads in mid-fall at one fixed frame (no rings), still only while it rains. Not on the drawn roofs' own shapes:
// the outlets and the gutter are where roofs.js drew them (it hands the numbers in). Three.js names the Points with
// random uuids, so they are made under withLocalUuids.
// =============================================================================

export const DRIP_MAX = 12; // points: a bead and a ring per drip
export const DRIP_LOW = 6;
const SALT = 0x6d1;
const FALL = 0.5; // the share of each drip's period spent falling; the rest is the ring
const FROZEN = 0.3; // reduced motion: how far through the period the beads hang (mid-fall)
const OUTLET_DROP = 0.32; // a bead falls this far to an outlet
const LIFT = 0.03; // the ring sits just over the felt / the ground
const GUTTER = Object.freeze({ at: [0.35, 0.8], out: 0.1 }); // where along the garages' gutter (of its length) the beads fall, and how far out from the wall

/** @typedef {{ x: number, z: number, top: number, floor: number, period: number, phase: number }} Drip */

/**
 * Where the drips are: the outlets (`[x, z, inward nx, nz]`, `inset` in from the parapet's line, on a roof at `roofY`), then two along the
 * garages' gutter `{ x0, x1, z1, y }` (a bead falls from just under its fascia to the ground). Pure. Ordered so that the first half is spread over both.
 * @param {readonly (readonly number[])[]} outlets @param {number} inset @param {number} roofY @param {{ x0: number, x1: number, z1: number, y: number }} G
 * @returns {Drip[]}
 */
export function roofDripSpots(outlets, inset, roofY, G) {
  /** @type {Drip[]} */ const o = outlets.map(([ex, ez, nx, nz]) => ({ x: ex + nx * inset, z: ez + nz * inset, top: roofY + OUTLET_DROP, floor: roofY + 0.011, period: 0, phase: 0 }));
  /** @type {Drip[]} */ const g = GUTTER.at.map((k) => ({ x: G.x0 + (G.x1 - G.x0) * k, z: G.z1 + GUTTER.out, top: G.y - 0.3, floor: 0, period: 0, phase: 0 }));
  const all = [o[0], g[0], o[1], o[2], g[1], o[3]].filter(Boolean);
  for (const d of all) { d.period = 0.9 + 0.5 * hash01(d.x, d.z, SALT); d.phase = hash01(d.x, d.z, SALT + 1); }
  return all;
}

/** @param {unknown} q the tier: a name or { name, rung } */
export function dripCount(q) {
  const t = /** @type {{ name?: string, rung?: number } | null} */ (typeof q === 'string' ? { name: q } : q);
  if (!t) return DRIP_MAX;
  if (t.name === 'lite' || t.name === 'bare' || (t.rung ?? 0) >= 5) return 0;
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? DRIP_LOW : DRIP_MAX;
}

// Pure: where one drip is at time `t` (a bead or a ring): { y, ring: 0 while falling, else 0..1 through the ring }.
/** @param {Drip} d @param {number} t */
export function dripAt(d, t) {
  const u = (((t / d.period + d.phase) % 1) + 1) % 1;
  if (u < FALL) { const k = u / FALL; return { y: d.top - (d.top - d.floor) * k * k, ring: 0 }; }
  return { y: d.floor, ring: (u - FALL) / (1 - FALL) };
}

let _atlas = /** @type {THREE.DataTexture | null} */ (null);
// two cells side by side: a soft dot (the bead), a thin soft ring (the landing)
function atlas() {
  if (_atlas) return _atlas;
  const n = 32; const W = n * 2; const data = new Uint8Array(W * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) {
    const cx = x % n; const r = Math.hypot(cx + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2); const k = (y * W + x) * 4;
    const a = x < n ? (r >= 1 ? 0 : (1 - r) ** 1.4) : Math.max(0, 1 - Math.abs(r - 0.7) / 0.22);
    data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = Math.round(255 * a);
  }
  _atlas = new THREE.DataTexture(data, W, n, THREE.RGBAFormat); _atlas.needsUpdate = true; _atlas.minFilter = _atlas.magFilter = THREE.LinearFilter;
  return _atlas;
}

const BEAD = [0.5, 0.66, 0.82];
const RING = [0.42, 0.56, 0.7];

/**
 * Adds the drip Points to `scene` (hidden while dry) and returns { points, update(t), dispose() }, or null when the tier has none.
 * `weather` is the walk's ({ isRaining() }); a missing one is dry.
 * @param {THREE.Object3D} scene
 * @param {{ spots: readonly Drip[], tier?: unknown, reducedMotion?: boolean, weather?: { isRaining?: () => boolean } | null }} o
 */
export function createRoofDrips(scene, { spots, tier = 'high', reducedMotion = false, weather = null }) {
  const drips = spots.slice(0, Math.floor(dripCount(tier) / 2));
  if (!drips.length) return null;
  const n = drips.length * 2;
  const pos = new Float32Array(n * 3); const col = new Float32Array(n * 3); const aK = new Float32Array(n * 2);
  return withLocalUuids('roofs-drips', () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aK', new THREE.BufferAttribute(aK, 2));
    const mat = new THREE.PointsMaterial({ map: atlas(), alphaTest: 0.02, size: 0.1, sizeAttenuation: true, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
    // aK = (size scale, which cell of the atlas): the bead is the small dot, the ring the wider ring
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aK;\nvarying float vCell;')
        .replace('#include <logdepthbuf_vertex>', 'gl_PointSize *= aK.x; vCell = aK.y;\n#include <logdepthbuf_vertex>');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCell;')
        .replace('#include <map_particle_fragment>', 'diffuseColor *= texture2D(map, vec2(gl_PointCoord.x * 0.5 + 0.5 * vCell, 1.0 - gl_PointCoord.y));');
    };
    mat.customProgramCacheKey = () => 'roofs-drips';
    const points = new THREE.Points(geo, mat);
    points.name = 'roofs:drips'; points.frustumCulled = false; points.visible = false; points.renderOrder = 5;
    Object.assign(points.userData, { noCast: true, noContactShadow: true, noMerge: true });
    const update = (/** @type {number} */ t) => {
      const wet = weather?.isRaining?.() === true;
      points.visible = wet;
      if (!wet) return;
      drips.forEach((d, i) => {
        const [b, r] = [i * 2, i * 2 + 1];
        const s = dripAt(d, reducedMotion ? (FROZEN - d.phase) * d.period : t); // reduced motion: every bead at the same share through its fall
        const ringK = reducedMotion ? 0 : s.ring;
        const fall = ringK === 0 ? 1 : 0; // the bead is only there while it falls
        pos.set([d.x, s.y, d.z], b * 3); col.set(BEAD.map((v) => v * 0.9 * fall), b * 3); aK.set([1, 0], b * 2);
        pos.set([d.x, d.floor + LIFT, d.z], r * 3); col.set(RING.map((v) => v * 0.7 * (1 - ringK) * (ringK > 0 ? 1 : 0)), r * 3); aK.set([2 + 2.2 * ringK, 1], r * 2);
      });
      geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.aK.needsUpdate = true;
    };
    update(0);
    Object.assign(points.userData, { drips: { spots: drips, update } });
    scene.add(points);
    return { points, update, dispose() { points.removeFromParent(); geo.dispose(); mat.dispose(); } };
  });
}
