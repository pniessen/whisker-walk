import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { POT_ROOFS, keyOf } from './roofsbeauty.js';

// =============================================================================
// THE ROOFTOPS BEAUTY ROUND (ROF-3): rain puddles on the flat roofs.
// A few shallow puddles in the low corners of the roofs she climbs to: one
// merged mesh, no collider, casting nothing, in a fixed seeded scatter (hash01
// only, never a random draw), so every walk and both co-walkers see the same
// ones; bigger on a big roof. Each is an irregular blob (two to four lobes, never
// an ellipse). The Rooftops are always evening, so the water is dark glass, a
// cheap fake mirror painted into the vertex colours (no reflection pass, no new
// draw call): the sky a little darker and greyer than it is, a soft gradient from
// the deep overhead blue to the dusk glow on the side of the nearest roof edge,
// one small warm glint where the nearest lamp or window would show, a thin
// slightly lighter edge on that side only, and a dark damp ring just outside the
// water that fades into the roof. Nothing glows. The material is basic (unlit),
// so the look does not hang on the light. Nothing moves, so reduced motion sees
// the same. The area's life (roofslife.js) lets the mesh go on the low tier.
// roofs.js hands in feltClear and the keep-out list, and roofsbeauty.js tells
// where the pots stand.
// =============================================================================

/** @typedef {{ id: string, x0: number, x1: number, z0: number, z1: number, y: number }} Roof */
/** @typedef {{ x: number, z: number, r: number }} Spot */
/** @typedef {{ roof: string, x: number, y: number, z: number, r: number, gx: number, gz: number }} Puddle */
export const PUDDLE_SEGMENTS = 14;
export const PUDDLE_BANDS = 3; // after the centre fan: body, water edge, damp ring (the damp ring has its own vertices, so the water's outline is a clean seam)
export const PUDDLE_REACH = 1.45; // the farthest the water reaches from its centre, of the radius (the stretch and the lobes together)
export const PUDDLE_DAMP = 0.16; // how far the dark damp ring runs out beyond the water, in metres
const LIFT = 0.02; // the same height the other areas' puddles sit at (render/contactshadows.js)
const RINGS = [0.5, 0.88]; // the water's inner rings, of the outline (the outline itself is 1)
// per roof: how many corners hold a puddle (of its four)
const PER_ROOF = 2;

// the mirrored sky (sRGB hex), a little darker and greyer than the Rooftops' own dusk sky (top 0x24305c, horizon 0x765266): the deep overhead, the dusk glow, a lamp's warm glint, the lit edge, the damp ring
export const PUDDLE_LOOK = Object.freeze({ deep: 0x2a3250, glow: 0x5a4a5e, glint: 0xc89868, edge: 0x6a5c72, damp: 0x1a1720 });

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
      const reach = rad * PUDDLE_REACH + PUDDLE_DAMP + 0.1; // the blob and its damp ring stay on the roof
      const [dx, dz] = [reach + 0.4 * hash01(seed0, t, 305), reach + 0.4 * hash01(seed0, t, 307)];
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

// The blob's outline at angle a, of the radius: one to four lobes of seeded size on a circle (about 1 +- 0.25), never an ellipse.
function outline(/** @type {Puddle} */ p, /** @type {number} */ a) {
  const h = (/** @type {number} */ i) => hash01(p.x, p.z, 320 + i);
  return 1 + 0.1 * Math.sin(2 * a + h(0) * 6.3) * (0.6 + 0.4 * h(1)) + 0.09 * Math.sin(3 * a + h(2) * 6.3) + 0.07 * Math.sin(4 * a + h(3) * 6.3) * h(4) + 0.06 * Math.sin(a + h(5) * 6.3);
}

// One puddle: a centre fan and three bands, flat, facing up, the sky painted into the colours: the body, the water's edge, and the damp ring beyond it.
function puddleGeometry(/** @type {Puddle} */ p) {
  const L = PUDDLE_LOOK;
  const [deep, glow, glint, edge, damp] = [L.deep, L.glow, L.glint, L.edge, L.damp].map((h) => new THREE.Color(h));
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
  // which way a point at angle a leans: +1 towards the glow side, -1 away (the sky gradient and the lit edge)
  const lean = (/** @type {number} */ a) => (Math.cos(a + turn) * p.gx * 1.15 + Math.sin(a + turn) * p.gz * 0.85) / 1.15;
  const leans = Array.from({ length: n }, (_, s) => lean((s / n) * 2 * Math.PI));
  const glintAt = leans.reduce((m, v, s) => (v > leans[m] ? s : m), 0); // the one segment that holds the glint
  // the water's colour: the deep sky on the far side, the dusk glow on the glow side
  const water = (/** @type {number} */ rr, /** @type {number} */ l) => mix(deep, glow, 0.5 + 0.5 * rr * l);
  const centre = vert(0, 0, water(0, 0), 0.94);
  const rings = [0, 1, 2, 3, 4].map((k) => Array.from({ length: n }, (_, s) => {
    const a = (s / n) * 2 * Math.PI;
    const [o, l] = [outline(p, a), leans[s]];
    if (k < 2) return vert(a, RINGS[k] * o, k === 1 && s === glintAt ? mix(water(RINGS[k], l), glint, 0.6) : water(RINGS[k], l), 0.94);
    if (k === 2) return vert(a, o, mix(water(1, l).multiplyScalar(0.8), edge, Math.max(0, l) ** 2 * 0.5), 0.95); // a thin lighter edge, on the glow side only
    if (k === 3) return vert(a, o, damp, 0.5);
    return vert(a, o + PUDDLE_DAMP / p.r, damp, 0);
  }));
  for (let s = 0; s < n; s++) {
    const m = (s + 1) % n;
    idx.push(centre, rings[0][m], rings[0][s]); // faces up: z runs the other way round x
    for (const [i, o] of [[rings[0], rings[1]], [rings[1], rings[2]], [rings[3], rings[4]]]) idx.push(i[s], o[m], o[s], i[s], i[m], o[m]);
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
