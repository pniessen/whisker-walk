import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { surfaceMaterialNoMap } from '../render/materials.js';
import { POT_ROOFS, keyOf } from './roofsbeauty.js';

// =============================================================================
// THE ROOFTOPS BEAUTY ROUND (ROF-3): rain-puddle sheen on the flat roofs.
// A few shallow puddles in the low corners of the roofs she climbs to: one
// merged mesh of thin discs, each with a faint ring just inside its rim, drawn
// in the shared still-water material (render/materials.js 'water'), casting
// nothing, with no collider. They sit in a fixed seeded scatter (hash01 only,
// never a random draw), so every walk and both co-walkers see the same ones.
// The Rooftops are always evening and never rain, so the mesh is built DRY: a
// dark damp patch, colour only (rough, dull, mostly see-through). setWet(true),
// kept on the mesh's userData, gives it the water look, for a wet day; nothing
// in the area calls it today. The ring is part of the geometry and nothing
// moves, so reduced motion sees the same. The area's life (roofslife.js) lets
// the mesh go on the low tier. roofs.js hands in feltClear and the keep-out
// list, and roofsbeauty.js tells where the pots stand.
// =============================================================================

/** @typedef {{ id: string, x0: number, x1: number, z0: number, z1: number, y: number }} Roof */
/** @typedef {{ x: number, z: number, r?: number }} Spot */
export const PUDDLE_SEGMENTS = 12;
const LIFT = 0.02; // the same height the other areas' puddles sit at (render/contactshadows.js)
const RIM = 0.78; // where the ring starts, of the radius
// per roof: how many corners hold a puddle (of its four)
const PER_ROOF = 2;

export const PUDDLE_DRY = Object.freeze({ color: 0x1c2026, opacity: 0.32, roughness: 0.95 });
export const PUDDLE_WET = Object.freeze({ color: 0x5a7890, opacity: 0.85 }); // roughness from the water preset

/** Where the puddles lie: pure, from the roofs' own numbers. `others`: [{ x, z }] kept clear of (pois, collectibles), `pots`: the pot plants. */
export function roofPuddleSpots(/** @type {{ roofs: readonly Roof[], clear: (r: Roof, x: number, z: number, rad: number, avoid: readonly Spot[]) => boolean, avoid: readonly Spot[], others?: readonly { x: number, z: number }[], pots?: readonly { x: number, z: number }[] }} */ { roofs, clear, avoid, others = [], pots = [] }) {
  const out = /** @type {{ roof: string, x: number, y: number, z: number, r: number }[]} */ ([]);
  for (const r of roofs) {
    if (!((/** @type {Record<string, number>} */ (POT_ROOFS))[keyOf(r)] > 0)) continue; // the roofs she climbs to
    const [W, D] = [r.x1 - r.x0, r.z1 - r.z0];
    if (W < 3 || D < 3 || r.id === 'lanternStage' || r.id === 'belfry') continue;
    const seed0 = r.x0 * 1.7 + r.z0 * 2.3 + r.id.length + 41;
    let placed = 0;
    for (let t = 0; t < 8 && placed < PER_ROOF; t++) {
      const c = Math.floor(hash01(seed0, t, 301) * 4);
      const rad = 0.3 + 0.25 * hash01(seed0, t, 303);
      const [dx, dz] = [rad + 0.25 + 0.4 * hash01(seed0, t, 305), rad + 0.25 + 0.4 * hash01(seed0, t, 307)];
      const x = c % 2 ? r.x1 - dx : r.x0 + dx;
      const z = c < 2 ? r.z0 + dz : r.z1 - dz;
      if (out.some((p) => p.roof === r.id && Math.hypot(p.x - x, p.z - z) < p.r + rad + 0.2)) continue;
      if (others.some((o) => Math.hypot(o.x - x, o.z - z) < rad + 0.6)) continue;
      if (pots.some((o) => Math.hypot(o.x - x, o.z - z) < rad + 0.5)) continue;
      if (!clear(r, x, z, rad + 0.05, avoid)) continue;
      out.push({ roof: r.id, x, y: r.y, z, r: rad });
      placed++;
    }
  }
  return out;
}

// One puddle: a disc to the ring's inner edge and the ring out to the rim, flat, facing up.
function puddleGeometry(/** @type {{ x: number, y: number, z: number, r: number }} */ p) {
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  const idx = /** @type {number[]} */ ([]);
  const n = PUDDLE_SEGMENTS;
  const vert = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ k) => { pos.push(x, p.y + LIFT, z); col.push(k, k, k); return pos.length / 3 - 1; };
  const turn = hash01(p.x, p.z, 311) * Math.PI;
  const at = (/** @type {number} */ a, /** @type {number} */ rr) => /** @type {[number, number]} */ ([p.x + Math.cos(a + turn) * rr * p.r * 1.15, p.z + Math.sin(a + turn) * rr * p.r * 0.85]);
  const centre = vert(p.x, p.z, 0.7);
  const inner = Array.from({ length: n }, (_, s) => vert(...at((s / n) * 2 * Math.PI, RIM), 0.85));
  const rim = Array.from({ length: n }, (_, s) => vert(...at((s / n) * 2 * Math.PI, 1), 1));
  for (let s = 0; s < n; s++) {
    const m = (s + 1) % n;
    idx.push(centre, inner[m], inner[s]); // faces up: z runs the other way round x
    idx.push(inner[s], rim[m], rim[s], inner[s], inner[m], rim[m]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The one mesh for all `spots` (null when there are none). userData.setWet(on) swaps its look; userData.spots lists them. */
export function roofPuddleMesh(/** @type {{ roof: string, x: number, y: number, z: number, r: number }[]} */ spots, pots = /** @type {{ x: number, z: number }[]} */ ([])) {
  if (!spots.length) return null;
  const parts = spots.map(puddleGeometry);
  let base = 0;
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  const idx = /** @type {number[]} */ ([]);
  for (const g of parts) {
    pos.push(...g.attributes.position.array);
    col.push(...g.attributes.color.array);
    idx.push(...Array.from(/** @type {THREE.BufferAttribute} */ (g.index).array, (i) => i + base));
    base += g.attributes.position.count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = surfaceMaterialNoMap('water', PUDDLE_DRY.color, { vertexColors: true, transparent: true, opacity: PUDDLE_DRY.opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const waterRoughness = mat.roughness;
  mat.roughness = PUDDLE_DRY.roughness;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'roofsPuddles';
  mesh.renderOrder = -0.5;
  mesh.userData.noCast = true;
  mesh.userData.noMerge = true;
  mesh.userData.spots = spots.map((p) => ({ ...p }));
  mesh.userData.pots = pots.map((q) => ({ ...q })); // what they keep clear of, for the tests
  mesh.userData.wet = false;
  mesh.userData.setWet = (/** @type {boolean} */ on) => {
    mesh.userData.wet = on;
    mat.color.setHex(on ? PUDDLE_WET.color : PUDDLE_DRY.color);
    mat.opacity = on ? PUDDLE_WET.opacity : PUDDLE_DRY.opacity;
    mat.roughness = on ? waterRoughness : PUDDLE_DRY.roughness;
  };
  return mesh;
}
