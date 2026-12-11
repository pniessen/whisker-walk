// =============================================================================
// PORCH AND WINDOW LIGHT AT DUSK (Neighborhood beauty NBH-2). A dusk walk only: a warm pool in front of each house's porch
// lantern, a fainter spill on the lawn under each front window, and a soft halo on the wall round the windows and the lantern.
// (The panes and lantern glass already light up, render/dusk.js applyDusk; so do the street lamps' pools, createLampPools.)
// One additive mesh for the whole street: one draw, no shadow, painted and not lit, nothing solid. Nothing moves, so reduced
// motion sees the same; the low tier and the rungs below it have none. Added by the area's life(), after the merge and the
// scans, so a day walk builds nothing. Its own seeded stream: no random number of the walk's is drawn. No text.
// =============================================================================
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { withLocalUuids } from './localuuids.js';

export const PORCH_LOOK = Object.freeze({
  warm: Object.freeze([0xffb860, 0xffc470, 0xffac55]),
  porch: 0.5, spill: 0.3, halo: 0.3, lantern: 0.6,
  segments: 16, lift: 0.045, salt: 2207,
});

// All local to a house, whose front faces +z (builder.js house(): wall at z 2, panes at x +-1.6 y 1.8, lantern at x 0.64 y 1.55).
const PORCH = Object.freeze({ x: 0.45, z: 3.25, rx: 2, rz: 1.7 });
const SPILL = Object.freeze({ x: 1.6, z: 3, rx: 0.95, rz: 1.15 });
// the window halo: from the trim's outer edge to a faded rim that stays on the wall (the corner is at x 2.5)
const WINDOW = Object.freeze({ y: 1.8, inner: 0.52, outer: 0.86, z: 2.015 });
const LANTERN = Object.freeze({ x: 0.64, y: 1.55, r: 0.5, z: 2.075 });

/** @param {readonly (readonly [number, number, ...unknown[]])[]} houses each [x, z] */
export function porchGlowGeometry(houses) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const index = [];
  const black = new THREE.Color(0);
  const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const S = PORCH_LOOK.segments;
  // a bright centre, a half-way ring and a black rim (additive, so black adds nothing); `at(u, v)` places a unit-disc point
  const disc = (/** @type {(u: number, v: number) => [number, number, number]} */ at, /** @type {THREE.Color} */ bright) => {
    const mid = bright.clone().multiplyScalar(0.5);
    const centre = vert(...at(0, 0), bright);
    const ring = (/** @type {number} */ k, /** @type {THREE.Color} */ c) => Array.from({ length: S }, (_, s) => vert(...at(Math.cos((s / S) * Math.PI * 2) * k, Math.sin((s / S) * Math.PI * 2) * k), c));
    const half = ring(0.5, mid);
    const rim = ring(1, black);
    for (let s = 0; s < S; s++) {
      const n = (s + 1) % S;
      index.push(centre, half[s], half[n]);
      index.push(half[s], rim[s], rim[n], half[s], rim[n], half[n]);
    }
  };
  const rand = mulberry32(PORCH_LOOK.salt);
  for (const [hx, hz] of houses) {
    const warm = new THREE.Color(PORCH_LOOK.warm[Math.floor(rand() * PORCH_LOOK.warm.length)]);
    const k = 0.85 + 0.3 * rand();
    const tone = (/** @type {number} */ strength) => warm.clone().multiplyScalar(strength * k);
    // on the ground: wound to face up
    const floor = (/** @type {{ x: number, z: number, rx: number, rz: number }} */ p, /** @type {number} */ lift) => disc((/** @type {number} */ u, /** @type {number} */ v) => [hx + p.x + u * p.rx, lift, hz + p.z - v * p.rz], tone(p === PORCH ? PORCH_LOOK.porch : PORCH_LOOK.spill));
    floor(PORCH, PORCH_LOOK.lift);
    // on the wall: wound to face +z
    disc((/** @type {number} */ u, /** @type {number} */ v) => [hx + LANTERN.x + u * LANTERN.r, LANTERN.y + v * LANTERN.r, hz + LANTERN.z], tone(PORCH_LOOK.lantern));
    for (const side of [-1, 1]) {
      floor({ ...SPILL, x: side * SPILL.x }, PORCH_LOOK.lift + 0.004);
      const frame = (/** @type {number} */ half, /** @type {THREE.Color} */ c) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => vert(hx + side * SPILL.x + u * half, WINDOW.y + v * half, hz + WINDOW.z, c));
      const near = frame(WINDOW.inner, tone(PORCH_LOOK.halo));
      const far = frame(WINDOW.outer, black);
      for (let e = 0; e < 4; e++) {
        const n = (e + 1) % 4;
        index.push(near[e], far[e], far[n], near[e], far[n], near[n]);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

// Adds the mesh on a dusk walk above the low tier; null otherwise.
export function addPorchGlow(/** @type {THREE.Scene | null | undefined} */ scene, /** @type {readonly (readonly [number, number, ...unknown[]])[]} */ houses, { dusk = false, tier = /** @type {{ name?: string } | undefined} */ (undefined) } = {}) {
  if (!scene || !dusk || tier?.name === 'low') return null;
  return withLocalUuids('neighborhood:porchglow', () => {
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2,
    });
    const mesh = new THREE.Mesh(porchGlowGeometry(houses), mat);
    mesh.name = 'porchGlow';
    mesh.userData = { noCast: true, dressing: true };
    scene.add(mesh);
    return { mesh, dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); } };
  });
}
