// =============================================================================
// SNOWVILLE'S SKI TRAILS, DRAWN (cat ski area, slices 3 and 4; ?skihill=1). All of it static, merged into the kit's existing buckets (no mesh of its own, no caster): the lanes themselves are the ground's
// own vertex colour (snowvillehillparts.js, packed pale snow with a breath of the trail's colour), so they cost no triangle. What this file adds is deliberately small (the hill's row has little room):
//   the LANE    three fine corduroy lines down it (the pale lane itself is the ground's own colour);
//   the STAKES  slim three-sided posts along both edges of each lane, in the trail's colour (green, blue, red) every 7 m;
//   the GATES   six pairs of posts across each lane, red and blue in turn, each with a pennant;
//   the BUMPS   Hop Hill's three bumps and its kicker: soft mounds that follow the snow (the live lifts her by the very same shape, snowvilletrailsplan.js moundAt);
//   the SIGNS   three at the top, each a board with the trail's shape (circle, square, diamond) in its colour: colour is never the only clue;
//   the FOOT    a finish arch (two posts and a banner) where each trail ends.
// No canvas, no random number, no clock.
// =============================================================================
import * as THREE from 'three';
import * as T from './snowvilletrailsplan.js';
import { hillY } from './snowvillehillplan.js';
import { COL, paint, box, cyl } from './snowvilleparts.js';

/** @typedef {ReturnType<typeof import('./snowvilleparts.js').createKit>} Kit */
/** @typedef {ReturnType<typeof import('./snowvilleparts.js').snowvilleMaterials>} Mats */
/** @typedef {import('three').BufferGeometry} Geo */
/** @typedef {(typeof T.TRAILS)[number]} Trail */

export const TRAIL_COL = Object.freeze({ red: 0xc8483f, blue: 0x2f6fc8, cream: 0xf5ecd4, pole: 0x5a4a3c });
const STAKE_EVERY = 9;

/** Stand a built piece on the hill's snow at (x, z), dy over it, turned about the vertical by ry. @param {Geo} geo @param {number} x @param {number} z */
const at = (geo, x, z, dy = 0, ry = 0) => { if (ry) geo.rotateY(ry); return geo.translate(x, hillY(x, z) + dy, z); };
/** A slim three-sided post, open at the foot (three triangles), standing on its base. */
const post = (/** @type {number} */ h, r = 0.08) => new THREE.ConeGeometry(r, h, 3, 1, true).translate(0, h / 2, 0);
/** A three-sided pennant pointing along +x from the pole's top. */
const pennant = () => new THREE.ConeGeometry(0.13, 0.34, 3, 1, true).rotateZ(-Math.PI / 2).translate(0.2, 0, 0);

/** The mound of a bump (or the kicker) as a small heightfield over the snow: 6 steps along, 4 across, the edges on the snow. @param {Trail} t @param {{ s: number, a: number, b: number, h: number }} m */
export function moundGeometry(t, m) {
  const NA = 6, NB = 4;
  const c = t.at(m.s);
  const fx = Math.sin(c.heading), fz = Math.cos(c.heading); // along the run
  const rx = -Math.cos(c.heading), rz = Math.sin(c.heading); // to its right
  const pos = /** @type {number[]} */ ([]); const idx = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const crest = new THREE.Color(0xeef3fa), rim = new THREE.Color(0xdbe3ef), k = new THREE.Color();
  for (let j = 0; j <= NA; j++) for (let i = 0; i <= NB; i++) {
    const u = (j / NA * 2 - 1) * m.a; const v = (i / NB * 2 - 1) * m.b;
    const x = c.x + fx * u + rx * v; const z = c.z + fz * u + rz * v;
    const h = T.moundAt(m, u, v);
    pos.push(x, hillY(x, z) + 0.04 + h, z);
    k.copy(rim).lerp(crest, Math.min(1, h / (m.h * 0.7))); // a pale crest, the snow's own blue at the foot, so it reads as a soft swell and not a slab
    col.push(k.r, k.g, k.b);
  }
  for (let j = 0; j < NA; j++) for (let i = 0; i < NB; i++) { const a = j * (NB + 1) + i; const b = a + 1; const d = a + NB + 1; const e = d + 1; idx.push(a, b, d, b, e, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(Math.floor(pos.length / 6)) < 0) { g.setIndex(idx.map((v, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]])); g.computeVertexNormals(); } // (face up)
  const out = g.toNonIndexed();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

/** A corduroy line: a thin ribbon along the lane, `lat` to the right of its middle, sampled every 2.5 m (two triangles each). @param {Trail} t @param {number} lat */
export function corduroyGeometry(t, lat) {
  const n = Math.max(2, Math.ceil(t.len / 2.5));
  const pos = /** @type {number[]} */ ([]); const idx = /** @type {number[]} */ ([]);
  for (let i = 0; i <= n; i++) for (const side of [-1, 1]) { const p = t.at((t.len * i) / n, lat + side * 0.1); pos.push(p.x, hillY(p.x, p.z) + 0.06, p.z); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]])); g.computeVertexNormals(); } // (face up)
  return g;
}

/** One sign: a post and a board facing south (the way she climbs from), the trail's shape in its colour on it. @param {Kit} kit @param {Mats} M @param {Trail} t */
function drawSign(kit, M, t) {
  const { x, z } = t.sign;
  const put = (/** @type {Geo} */ geo, /** @type {number} */ hex) => kit.put('paint', M.paint, at(paint(geo, hex), x, z, -0.03), { noCast: true });
  put(box(0.18, 2.5, 0.18).translate(0, 1.25, 0), COL.woodDark);
  put(box(1.5, 1.2, 0.1).translate(0, 2.35, 0.06), COL.wood);
  put(box(1.66, 0.12, 0.26).translate(0, 3.0, 0.06), COL.snowBright); // a cap of snow
  put(box(1.3, 0.06, 0.12).translate(0, 1.82, 0.1), COL.cream); // the name's plank
  const g = t.shape === 'circle' ? cyl(0.4, 0.4, 0.06, 8).rotateX(Math.PI / 2) : t.shape === 'square' ? box(0.7, 0.7, 0.06) : box(0.6, 0.6, 0.06).rotateZ(Math.PI / 4);
  put(g.translate(0, 2.4, 0.14), t.hex);
}

/** Everything the trails add to the kit. @param {Kit} kit @param {Mats} M @param {{ low?: boolean }} [opts] */
export function drawTrails(kit, M, { low = false } = {}) {
  const put = (/** @type {Geo} */ geo, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ z, dy = 0, ry = 0) => kit.put('paint', M.paint, at(paint(geo, hex), x, z, dy, ry), { noCast: true });
  for (const t of T.TRAILS) {
    drawSign(kit, M, t);
    for (const lat of [-1.1, 0, 1.1]) kit.put('paint', M.paint, paint(corduroyGeometry(t, lat), 0xd3e0f0), { noCast: true }); // the groomer's lines down the lane
    const every = low ? STAKE_EVERY * 2 : STAKE_EVERY;
    const n = Math.floor(t.len / every);
    for (let k = 1; k <= n; k++) for (const side of [-1, 1]) { const p = t.at((k / (n + 1)) * t.len, side * (t.spec.laneHalf + 0.4)); put(post(1.3, 0.1), t.hex, p.x, p.z, -0.05); }
    for (const g of t.gates) {
      const hex = g.i % 2 ? TRAIL_COL.blue : TRAIL_COL.red;
      const rx = -Math.cos(g.heading); const rz = Math.sin(g.heading);
      for (const k of [-1, 1]) {
        const x = g.x + rx * T.GATE_TOL * k; const z = g.z + rz * T.GATE_TOL * k;
        put(post(1.4, 0.085), hex, x, z, -0.05);
        put(pennant(), hex, x, z, 1.25, g.heading + Math.PI / 2);
      }
    }
    for (const m of [...t.bumps, ...(t.ramp ? [t.ramp] : [])]) kit.put('paint', M.paint, moundGeometry(t, m), { noCast: true });
    // the foot: a finish arch across the lane, two posts in the trail's colour and a cream banner (she skis under it)
    const e = t.at(t.len - 0.4, 0);
    const reach = t.spec.laneHalf + 0.5;
    for (const k of [-reach, reach]) { const p = t.at(t.len - 0.4, k); put(post(2.1, 0.09), t.hex, p.x, p.z, -0.05); }
    put(box(2 * reach, 0.4, 0.05).translate(0, 1.95, 0), TRAIL_COL.cream, e.x, e.z, 0, e.heading + Math.PI);
  }
}

