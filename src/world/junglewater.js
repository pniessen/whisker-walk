// THE JUNGLE LODGE: BEAUTY PASS 25 (2026-12-22), the river's banks and water plants, from the shared nature kit (docs/nature-kit/water.md). Lives in the lazy story stage (junglestagestory.js).
// The river is a drawn ribbon with no `waters` record (no swimming), so this file makes a private one from the river's own plan: a chain of circles along the river's middle, each as wide as the real
// water (where the ground rises to meet the water's surface), used only to ask the kit where the bank is. Nothing in the game reads it; no collider, no light, no word, no sound.
//   (a) the BANK: a soft damp darkening that fades out over half a metre with an uneven edge, and a few short wisps of pale foam; the bank here slopes, so every vertex is lifted onto the real ground;
//   (b) the SHALLOWS: lily pads of three sizes, a third of them in flower (the kit's ribbon weed read as dark scribbles on this brown water, so it is left out), each at the water's own height where it stands.
// Two draw calls, about two thousand triangles at the most; LOW draws half, LITE none; reduced motion holds the kit's own still frame. Seeded (the kit's streams); the clock is the walk's `t`.
import * as P from './jungleplan.js';
import { makeShoreline, makeWaterPlants, shallowSpots } from './naturewater.js';
/** @import * as THREE from 'three' */

export const SEED25 = 0x1a25;
export const ZONE25 = Object.freeze({ x0: -20, x1: 22 }); // the stretch of river that gets the pass: the stepping stones, the log bridge and the banks between
const DAMP25 = 0.55; // how much of the kit's damp and foam shows: the kit's uneven edge is made for a dusk lawn, and is too dark and toothed on this bright green bank at full strength
const STEP25 = 0.5; // a circle every half metre: the scallops of the outline are then too small to make corners in the kit's ribbon
export const TRI_CAP25 = 2400;
const LIFT_WATER = 0.16; // the water ribbon lies this far over the river's middle ground (jungleparts.js waterGeometry: RIVER_DEPTH - 0.08)
const FADE = 4; // metres at each end of the zone over which the bank fades to nothing (the chain's end caps are never seen)
// Places the pass keeps clear: the stepping stones, the log bridge's crossing, and the spots the egret, the fish and the turtle use (junglebeauty17.js, 20, 21, 23).
const KEEP = Object.freeze([...P.STEPPING.map((s) => [s.x, s.z, 1.7]), [P.LOG_BRIDGE.x, P.LOG_BRIDGE.z, 2.4], [-7.4, -2.6, 2.2], [-6.2, -3.9, 1.8], [-0.2, -2.4, 1.6], [10.5, -6, 2.2]]);

/** The drawn ground's height at (x, z): the ground mesh is a grid of 1.6 m squares (jungleparts.js groundGeometry, diagonal from b to c), so a decal must follow its flat triangles, not the smooth plan, or the grass cuts through it. Pure. */
export function meshY25(/** @type {number} */ x, /** @type {number} */ z) {
  const B = P.JUNGLE_BOUNDS, G = 1.6, u = (x - B.minX) / G, v = (z - B.minZ) / G, i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j;
  const h = (/** @type {number} */ a, /** @type {number} */ b) => P.jungleY(B.minX + a * G, B.minZ + b * G);
  return fx + fz <= 1 ? h(i, j) + (h(i + 1, j) - h(i, j)) * fx + (h(i, j + 1) - h(i, j)) * fz : h(i + 1, j + 1) + (h(i, j + 1) - h(i + 1, j + 1)) * (1 - fx) + (h(i + 1, j) - h(i + 1, j + 1)) * (1 - fz);
}
/** The river's middle line at x (the plan's path, straight between its points). Pure. */
export function riverZ25(/** @type {number} */ x) {
  const R = P.RIVER_PATH; let k = 0; while (k < R.length - 2 && x > R[k + 1][0]) k++;
  const f = Math.min(1, Math.max(0, (x - R[k][0]) / (R[k + 1][0] - R[k][0]))); return R[k][1] + (R[k + 1][1] - R[k][1]) * f;
}
/** The water's surface height at x (the ribbon is level across the river, so this is the height of the river's middle). Pure. */
export const waterY25 = (/** @type {number} */ x) => P.jungleY(x, riverZ25(x)) + LIFT_WATER;

/** The private water records: a chain of circles, one every half metre, each as wide as the visible water there. Pure; made once. */
export function riverWaters25() {
  /** @type {{ id: string, kind: 'circle', x: number, z: number, r: number, shallow: number }[]} */ const out = [];
  for (let x = ZONE25.x0 - FADE - 3, i = 0; x <= ZONE25.x1 + FADE + 3 + 1e-6; x += STEP25, i++) {
    const z = riverZ25(x), dz = riverZ25(x + 0.5) - z, len = Math.hypot(0.5, dz), nx = -dz / len, nz = 0.5 / len, w = waterY25(x);
    let sum = 0;
    for (const side of [1, -1]) { let d = 1; while (d < 2.8 && meshY25(x + side * nx * d, z + side * nz * d) < w) d += 0.05; sum += d; }
    const r = Math.min(2.7, Math.max(1.4, sum / 2));
    out.push({ id: `jw25-${i}`, kind: 'circle', x, z, r: Math.round(r * 100) / 100, shallow: Math.round(r * 100) / 100 });
  }
  return out;
}
const smooth01 = (/** @type {number} */ v) => { const t = v < 0 ? 0 : v > 1 ? 1 : v; return t * t * (3 - 2 * t); };
const inZone = (/** @type {number} */ x, /** @type {number} */ pad = 0) => x > ZONE25.x0 + pad && x < ZONE25.x1 - pad;
const SOLID = P.jungleColliders();
/** A place the pass may use: clear of the story's keep-out places, the stepping stones, the bridge's crossing, the other beauty passes' spots and every collider. */
export const clearOfKeep = (/** @type {{ x: number, z: number }} */ s) => P.KEEP_OUT.every(([kx, kz, kr]) => Math.hypot(s.x - kx, s.z - kz) > kr) && P.LEAVES.every((l) => Math.hypot(s.x - l.x, s.z - l.z) > 1.8) && KEEP.every(([kx, kz, kr]) => Math.hypot(s.x - kx, s.z - kz) > kr) && SOLID.every((c) => Math.hypot(s.x - c.x, s.z - c.z) > c.r + 0.4);

/**
 * `ctx` = { scene, tier, reducedMotion }. Returns { pieces, update(t, cat), dispose() }; the two kit pieces are added to the scene (a LITE tier gives empty groups: nothing is added).
 */
export function createJungleWater(/** @type {{ scene: THREE.Object3D, tier?: unknown, reducedMotion?: boolean }} */ ctx) {
  const waters = riverWaters25();
  const base = { seed: SEED25, tier: /** @type {import('./naturewatercore.js').KitBase['tier']} */ (ctx.tier), reducedMotion: !!ctx.reducedMotion };
  const L = P.JUNGLE_LOOK;
  const shore = makeShoreline({ ...base, waters, y: 0.03, ground: 0.012, water: 0x7a6a48, light: L.hemiSky, wet: 0x3a3820, strength: 0.5, minAcross: 0, width: 1.0, wetWidth: 1.0 });
  const padSpots = shallowSpots({ waters, count: 160, seed: SEED25 + 1, near: 0.7, far: 1.5, clump: 1 }).filter((s) => inZone(s.x, 3) && clearOfKeep(s));
  /** @type {{ x: number, z: number, yaw?: number }[]} */ const apart = [];
  for (const s of padSpots) if (apart.length < 20 && apart.every((q) => Math.hypot(q.x - s.x, q.z - s.z) > 2.2)) apart.push(s); // pads a few metres from one another: a scatter, not a carpet
  const SIZES = [0.34, 0.5, 0.72]; // pads of a pond lily, a bigger lily and one great river lily (the Amazon's grow a metre and a half wide)
  const pads = apart.map((s, i) => ({ x: s.x, z: s.z, r: SIZES[i % 3], yaw: s.yaw, flower: i % 3 !== 2 && i % 2 === 0 }));
  const plants = makeWaterPlants({ ...base, pads, y: 0.03, bed: -0.1, padColor: 0x5a9a4a, flowerColor: 0xf3d4e2 });
  shore.object.name = 'jungle:waterkit-bank'; plants.object.name = 'jungle:waterkit-plants';
  const bankMat = /** @type {THREE.MeshBasicMaterial} */ (/** @type {THREE.Mesh} */ (shore.object).material); if (bankMat) { bankMat.polygonOffset = true; bankMat.polygonOffsetFactor = -4; bankMat.polygonOffsetUnits = -4; } // the grass is a mesh of flat 1.6 m cells: pull the damp a little toward the eye so no crease of it cuts through
  const fitBank = lift(shore.object, 'bank');
  const fitPlants = lift(plants.object, 'plants');
  const pieces = [shore, plants];
  for (const p of pieces) { if (!(/** @type {THREE.Mesh} */ (p.object).isMesh)) continue; p.object.userData.noMerge = true; ctx.scene.add(p.object); }
  fitBank(); fitPlants();
  return {
    pieces, waters,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) {
      for (const p of pieces) p.update(t, cat);
      if (!base.reducedMotion) { fitBank(); fitPlants(); }
    },
    dispose() { for (const p of pieces) p.dispose(); },
  };
}

/**
 * Settles a kit mesh onto this river: the kit draws on one flat height, but the bank slopes and the water's level changes along the river. Measured once from the build-time positions; the returned
 * function re-applies the heights after the kit has rewritten its buffers (it allocates nothing). 'bank': each vertex rides on the higher of the ground and the water, and the bank fades out at the zone's
 * two ends. 'plants': each vertex moves by the difference between the water here and the kit's flat height.
 */
function lift(/** @type {THREE.Object3D} */ object, /** @type {'bank' | 'plants'} */ kind) {
  const mesh = /** @type {THREE.Mesh} */ (object);
  if (!mesh.isMesh) return () => {};
  const pos = /** @type {Float32Array} */ (mesh.geometry.attributes.position.array), n = pos.length / 3;
  const dy = new Float32Array(n), keep = new Float32Array(n).fill(1);
  const col = /** @type {Float32Array | null} */ (kind === 'bank' ? mesh.geometry.attributes.color.array : null);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], z = pos[i * 3 + 2], w = waterY25(x);
    if (kind === 'bank') { const foam = pos[i * 3 + 1] > 0.02; dy[i] = foam ? Math.max(meshY25(x, z), w) + 0.016 : meshY25(x, z) + 0.035; /* the damp rides on the grass and goes under the water's edge, as the kit draws it; the foam rides on the water */ keep[i] = DAMP25 * smooth01((x - ZONE25.x0) / FADE) * smooth01((ZONE25.x1 - x) / FADE); } else dy[i] = w - 0.03;
  }
  return () => {
    for (let i = 0; i < n; i++) {
      if (kind === 'bank') { pos[i * 3 + 1] = dy[i]; if (col) col[i * 4 + 3] *= keep[i]; } else pos[i * 3 + 1] += dy[i];
    }
    mesh.geometry.attributes.position.needsUpdate = true;
    if (col) mesh.geometry.attributes.color.needsUpdate = true;
  };
}
