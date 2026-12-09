import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { POT_ROOFS, keyOf } from './roofsbeauty.js';

// =============================================================================
// THE ROOFTOPS BEAUTY ROUND (ROF-3): rain puddles on the flat roofs.
// A few shallow puddles in the low corners of the roofs she climbs to: one
// merged mesh of thin ovals, no collider, casting nothing, in a fixed seeded
// scatter (hash01 only, never a random draw), so every walk and both co-walkers
// see the same ones; bigger on a big roof. The Rooftops are always evening, so
// the water is a cheap fake mirror painted into the vertex colours (no
// reflection pass, no new draw call): deep sky blue in the middle, the dusk glow
// towards the side of the nearest roof edge (where the lit windows and lamps
// below and beyond it lie), a warm glint on that side, a bright sheen line just
// inside the rim and a dark wet edge on it, so the outline is clear at a
// glance. The material is basic (unlit), so the look does not hang on the
// light. Nothing moves, so reduced motion sees the same. The area's life
// (roofslife.js) lets the mesh go on the low tier. roofs.js hands in feltClear
// and the keep-out list, and roofsbeauty.js tells where the pots stand.
// =============================================================================

/** @typedef {{ id: string, x0: number, x1: number, z0: number, z1: number, y: number }} Roof */
/** @typedef {{ x: number, z: number, r?: number }} Spot */
/** @typedef {{ roof: string, x: number, y: number, z: number, r: number, gx: number, gz: number }} Puddle */
export const PUDDLE_SEGMENTS = 16;
export const PUDDLE_BANDS = 3; // rings after the centre fan: body, sheen, edge
const LIFT = 0.02; // the same height the other areas' puddles sit at (render/contactshadows.js)
// where each ring lies, of the radius: the middle, the body's end, the sheen line, the edge
const RINGS = [0.45, 0.8, 0.9, 1];
// per roof: how many corners hold a puddle (of its four)
const PER_ROOF = 2;

// the mirrored sky (sRGB hex): the deep blue overhead, the dusk glow at the horizon, a lamp's warm glint, the sheen line, the wet edge
export const PUDDLE_LOOK = Object.freeze({ deep: 0x4d5f96, glow: 0xffb494, glint: 0xfff0cc, sheen: 0xffe2cc, edge: 0x1c1a26 });

/** Where the puddles lie: pure, from the roofs' own numbers. `others`: [{ x, z }] kept clear of (pois, collectibles), `pots`: the pot plants. */
export function roofPuddleSpots(/** @type {{ roofs: readonly Roof[], clear: (r: Roof, x: number, z: number, rad: number, avoid: readonly Spot[]) => boolean, avoid: readonly Spot[], others?: readonly { x: number, z: number }[], pots?: readonly { x: number, z: number }[] }} */ { roofs, clear, avoid, others = [], pots = [] }) {
  const out = /** @type {Puddle[]} */ ([]);
  for (const r of roofs) {
    if (!((/** @type {Record<string, number>} */ (POT_ROOFS))[keyOf(r)] > 0)) continue; // the roofs she climbs to
    const [W, D] = [r.x1 - r.x0, r.z1 - r.z0];
    if (W < 3 || D < 3 || r.id === 'lanternStage' || r.id === 'belfry') continue;
    const seed0 = r.x0 * 1.7 + r.z0 * 2.3 + r.id.length + 41;
    const big = 1 + Math.min(1.2, Math.min(W, D) / 12); // a big roof holds bigger puddles
    let placed = 0;
    for (let t = 0; t < 8 && placed < PER_ROOF; t++) {
      const c = Math.floor(hash01(seed0, t, 301) * 4);
      const rad = (0.45 + 0.25 * hash01(seed0, t, 303)) * big;
      const [dx, dz] = [rad + 0.25 + 0.4 * hash01(seed0, t, 305), rad + 0.25 + 0.4 * hash01(seed0, t, 307)];
      const x = c % 2 ? r.x1 - dx : r.x0 + dx;
      const z = c < 2 ? r.z0 + dz : r.z1 - dz;
      if (out.some((p) => p.roof === r.id && Math.hypot(p.x - x, p.z - z) < p.r + rad + 0.2)) continue;
      if (others.some((o) => Math.hypot(o.x - x, o.z - z) < rad + 0.6)) continue;
      if (pots.some((o) => Math.hypot(o.x - x, o.z - z) < rad + 0.5)) continue;
      if (!clear(r, x, z, rad + 0.05, avoid)) continue;
      // the glow side: towards the nearer of the roof's two edges at this corner (a unit step)
      const [ex, ez] = [Math.min(x - r.x0, r.x1 - x), Math.min(z - r.z0, r.z1 - z)];
      const [gx, gz] = ex <= ez ? [x - r.x0 < r.x1 - x ? -1 : 1, 0] : [0, z - r.z0 < r.z1 - z ? -1 : 1];
      out.push({ roof: r.id, x, y: r.y, z, r: rad, gx, gz });
      placed++;
    }
  }
  return out;
}

const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ k) => a.clone().lerp(b, Math.min(1, Math.max(0, k)));

// One puddle: a centre fan and three bands out to the rim, flat, facing up, the sky painted into the colours.
function puddleGeometry(/** @type {Puddle} */ p) {
  const L = PUDDLE_LOOK;
  const [deep, glow, glint, sheen, edge] = [L.deep, L.glow, L.glint, L.sheen, L.edge].map((h) => new THREE.Color(h));
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  const idx = /** @type {number[]} */ ([]);
  const n = PUDDLE_SEGMENTS;
  const turn = hash01(p.x, p.z, 311) * Math.PI;
  const vert = (/** @type {number} */ a, /** @type {number} */ rr, /** @type {THREE.Color} */ c, /** @type {number} */ alpha) => {
    const [ca, sa] = [Math.cos(a + turn), Math.sin(a + turn)];
    pos.push(p.x + ca * rr * p.r * 1.15, p.y + LIFT, p.z + sa * rr * p.r * 0.85);
    col.push(c.r, c.g, c.b, alpha);
    return pos.length / 3 - 1;
  };
  // how much a point at angle a on the ring faces the glow side (0..1)
  const facing = (/** @type {number} */ a) => Math.max(0, (Math.cos(a + turn) * p.gx * 1.15 + Math.sin(a + turn) * p.gz * 0.85) / 1.15);
  const centre = vert(0, 0, mix(deep, glow, 0.08), 0.96);
  const ring = (/** @type {number} */ k) => Array.from({ length: n }, (_, s) => {
    const a = (s / n) * 2 * Math.PI;
    const f = facing(a);
    const rr = RINGS[k];
    if (k === 0) return vert(a, rr, mix(deep, glow, 0.22 + 0.5 * f), 0.96);
    if (k === 1) return vert(a, rr, mix(mix(deep, glow, 0.4 + 0.5 * f), glint, f ** 3 * 0.85), 0.97);
    if (k === 2) return vert(a, rr, mix(sheen, glint, f * 0.6), 1);
    return vert(a, rr, edge, 0.92);
  });
  const rings = [0, 1, 2, 3].map(ring);
  for (let s = 0; s < n; s++) {
    const m = (s + 1) % n;
    idx.push(centre, rings[0][m], rings[0][s]); // faces up: z runs the other way round x
    for (let k = 0; k < PUDDLE_BANDS; k++) {
      const [i, o] = [rings[k], rings[k + 1]];
      idx.push(i[s], o[m], o[s], i[s], i[m], o[m]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The one mesh for all `spots` (null when there are none). userData.spots lists them. */
export function roofPuddleMesh(/** @type {Puddle[]} */ spots, pots = /** @type {{ x: number, z: number }[]} */ ([])) {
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
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // transparent for the soft vertex alpha; depthWrite off and a polygon offset keep it from z-fighting the roof
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'roofsPuddles';
  mesh.renderOrder = -0.5;
  mesh.userData.noCast = true;
  mesh.userData.noMerge = true;
  mesh.userData.spots = spots.map((p) => ({ ...p }));
  mesh.userData.pots = pots.map((q) => ({ ...q })); // what they keep clear of, for the tests
  return mesh;
}
