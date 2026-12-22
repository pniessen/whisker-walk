// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 25 (2026-12-22), the far view and the air: three layers of soft green hills round the whole valley, paler and bluer with every layer of distance, their feet melting into the
// golden haze, with the slow shadow of a cloud sliding along them. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// ONE merged mesh (`jungle:far`, one draw call), no collider, no light, no caster, no word, no gameplay effect. It sits 120 to 175 m from the middle of the valley, far beyond the bounds, and shows over the
// tree tops and across the river where the canopy opens. TRUE TO THE PLACE: a tropical lowland rainforest valley is walled by rounded, forested ridges, never by sharp peaks, so every outline is a sum of a few
// slow waves (no spike, no flat end), seeded from hash01 so every walk draws the same hills. The ridge behind the lodge is lowered so the landmark keeps the sky.
// The colours are drawn by hand (the mesh ignores the fog, as the sky does, and is not tone-mapped, like the sky) and shaded from the haze at the foot to the leaf colour at the crest.
// Reduced motion: the cloud's shadow stands still in one pleasant place. The low rung draws half the segments, the lite rung nothing; the bare rung is not touched (no Points).
// Clocks arrive as the walk's seconds `t`; nothing here reads the real clock or draws a random number at run time; nothing is allocated per frame.
// =============================================================================
import * as THREE from 'three';
import * as P from './jungleplan.js';
import { hash01 } from './hashmath.js';
import { rungOf } from './junglesparkle.js';

const TAU = Math.PI * 2;
/** Layers from the nearest to the farthest: radius from the valley's middle, the mean and wave height of the crest, the crest colour and the foot's sink. Paler and bluer with distance. */
export const LAYERS25 = Object.freeze([
  Object.freeze({ r: 122, base: 45, wave: 10, crest: 0x3f8a66, mid: 0x6aa88a, salt: 1 }),
  Object.freeze({ r: 150, base: 75, wave: 14, crest: 0x5e9c86, mid: 0x86b8a0, salt: 2 }),
  Object.freeze({ r: 180, base: 105, wave: 18, crest: 0x82b4a2, mid: 0xa4cab0, salt: 3 }),
]);
export const V25 = Object.freeze({ segs: [144, 72, 0], foot: -6, haze: 0xe9e4a8, cloudSpeed: 0.012, cloudWidth: 0.55, cloudDark: 0.17, cloudEvery: 3, lodge: Math.atan2(P.LODGE.x0 / 2 + P.LODGE.x1 / 2 - P.JUNGLE_SPAWN.x, P.JUNGLE_SPAWN.z - P.LODGE.wallZ) });

/** How many segments a layer has on a rung. Pure. */
export const segs25 = (/** @type {string} */ rung) => V25.segs[rung === 'high' ? 0 : rung === 'low' ? 1 : 2];

/** The crest's height of layer k at the angle a (radians, 0 to 2 pi): a few slow waves with whole turns, so it closes on itself; lowered in front of the lodge as seen from the spawn. Pure, seeded. */
export function crestAt(/** @type {number} */ k, /** @type {number} */ a) {
  const L = LAYERS25[k]; let w = 0; let amp = 1; let sum = 0;
  for (const f of [2, 3, 5, 8]) { const ph = hash01(f, k, 25) * TAU; w += amp * Math.sin(a * f + ph); sum += amp; amp *= 0.55; }
  const dip = a - V25.lodge; const d = Math.abs(Math.atan2(Math.sin(dip), Math.cos(dip))); // the angle from the lodge's bearing
  const notch = 1 - 0.7 * Math.max(0, 1 - d / 0.9) ** 2 * (k === 2 ? 0.6 : 1);
  return Math.max(6, (L.base + L.wave * (w / sum)) * notch);
}

/** The cloud's shadow on layer k at the angle a and second t: 0 (none) to 1 (the middle of it). Soft-edged, drifts round the valley and returns. Pure. */
export function cloudAt(/** @type {number} */ a, /** @type {number} */ t, /** @type {number} */ k) {
  let m = 0;
  for (let c = 0; c < V25.cloudEvery; c++) {
    const centre = (c * TAU / V25.cloudEvery + 0.9 + t * V25.cloudSpeed * (1 + 0.15 * c)) % TAU; const d = Math.abs(Math.atan2(Math.sin(a - centre), Math.cos(a - centre))) / (V25.cloudWidth * (0.8 + 0.25 * c));
    m = Math.max(m, d < 1 ? (1 - d * d) ** 2 : 0);
  }
  return m * (1 - 0.18 * k);
}

/** The merged geometry of all three layers at a rung (null on the lite rung). Position, colour (the clear-day colour in `base`) and the angle and layer of each vertex (for the cloud). */
export function ridgeParts(/** @type {string} */ rung) {
  const N = segs25(rung); if (N <= 0) return null;
  const nv = LAYERS25.length * N * 3; const pos = new Float32Array(nv * 3); const base = new Float32Array(nv * 3); const ang = new Float32Array(nv); const lay = new Uint8Array(nv); const row = new Uint8Array(nv);
  /** @type {number[]} */ const index = []; const c0 = new THREE.Color(); const c1 = new THREE.Color(); const haze = new THREE.Color(V25.haze);
  LAYERS25.forEach((L, k) => {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU; const h = crestAt(k, a); const x = Math.sin(a) * L.r; const z = -Math.cos(a) * L.r;
      for (let j = 0; j < 3; j++) {
        const v = (k * N + i) * 3 + j; const y = j === 0 ? V25.foot : j === 1 ? h * 0.5 : h;
        pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; ang[v] = a; lay[v] = k; row[v] = j;
        if (j === 0) c0.copy(haze); else if (j === 1) { c0.set(L.mid); c1.copy(haze); c0.lerp(c1, 0.12 + 0.1 * k); } else c0.set(L.crest);
        base[v * 3] = c0.r; base[v * 3 + 1] = c0.g; base[v * 3 + 2] = c0.b;
      }
    }
    for (let i = 0; i < N; i++) {
      const i2 = (i + 1) % N; for (let j = 0; j < 2; j++) {
        const a0 = (k * N + i) * 3 + j; const b0 = (k * N + i2) * 3 + j; const a1 = a0 + 1; const b1 = b0 + 1;
        index.push(a0, a1, b0, b0, a1, b1);
      }
    }
  });
  return { pos, base, ang, lay, row, index, vertices: nv, triangles: index.length / 3, segs: N };
}

/** `ctx` = { scene, tier, reducedMotion }. update(dt, t) slides the cloud's shadow; the mesh is made once and nothing grows. */
export function createFarRidges(/** @type {{ scene: THREE.Object3D, tier?: unknown, reducedMotion?: boolean }} */ { scene, tier = null, reducedMotion = false }) {
  const parts = ridgeParts(rungOf(tier));
  if (!parts) return { mesh: null, triangles: 0, update() {}, dispose() {} };
  const geo = new THREE.BufferGeometry();
  const col = new Float32Array(parts.base);
  geo.setAttribute('position', new THREE.BufferAttribute(parts.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(parts.index);
  geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'jungle:far'; mesh.renderOrder = -1; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  const dark = new THREE.Color(0x2a5a46);
  const paint = (/** @type {number} */ t) => {
    for (let v = 0; v < parts.vertices; v++) {
      const row = parts.row[v]; const k = parts.lay[v]; const m = row === 0 ? 0 : cloudAt(parts.ang[v], t, k) * V25.cloudDark * (row === 1 ? 0.7 : 1);
      for (let c = 0; c < 3; c++) { const b = parts.base[v * 3 + c]; const d = c === 0 ? dark.r : c === 1 ? dark.g : dark.b; col[v * 3 + c] = b + (d - b) * m; }
    }
    /** @type {THREE.BufferAttribute} */ (geo.attributes.color).needsUpdate = true;
  };
  const t0 = 40; paint(t0); // a pleasant still frame: the cloud off to one side of the lodge
  scene.add(mesh);
  let last = -9;
  return {
    mesh, triangles: parts.triangles,
    update(/** @type {number} */ _dt, /** @type {number} */ t) { if (reducedMotion || t - last < 0.5) return; last = t; paint(t0 + t); },
    dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}
