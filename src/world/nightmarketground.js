// =============================================================================
// THE NIGHT MARKET'S GROUND (beauty pass): THE DRAWING of nightmarketgroundplan.js. Two merged meshes, nothing else:
//   'nightmarket:paving'  the lane stones (four triangles each: four corners and a raised middle, so each stone is a soft pillow with a dark grimy joint) and the leaf litter (four triangles each, folded along the rib), one rough material;
//   'nightmarket:wet'     the puddles (an uneven twelve-sided pool, dark at the rim with a warm lantern gleam in the middle) and the gutter channels, one glossy material.
// Neither casts, receives a contact decal, is merged away or is solid. Static: the same still frame under reduced motion. Drawn by the stage; the life trims it by tier (trimGround): all, the even half on LOW, none on LITE.
// Part of the lazy stage; nothing here runs at start-up.
// =============================================================================
import * as THREE from 'three';
import { litMaterial, tileMetres } from '../render/materials.js';
import * as G from './nightmarketgroundplan.js';

const _c = new THREE.Color();

/** Pushes one triangle (three [x, y, z] corners, three [r, g, b] colours) into the flat arrays, with its own face normal. */
function tri(/** @type {number[]} */ pos, /** @type {number[]} */ nor, /** @type {number[]} */ col, /** @type {number[][]} */ p, /** @type {number[][]} */ c) {
  const ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2], bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
  let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  if (ny < 0) { p = [p[0], p[2], p[1]]; c = [c[0], c[2], c[1]]; nx = -nx; ny = -ny; nz = -nz; } // always face up
  for (let i = 0; i < 3; i++) { pos.push(...p[i]); nor.push(nx, ny, nz); col.push(...c[i]); }
}
const geometry = (/** @type {number[]} */ pos, /** @type {number[]} */ nor, /** @type {number[]} */ col, /** @type {number} */ metres = 0) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const uv = new Float32Array((pos.length / 3) * 2);
  if (metres) for (let i = 0; i < pos.length / 3; i++) { uv[i * 2] = pos[i * 3] / metres; uv[i * 2 + 1] = pos[i * 3 + 2] / metres; } // a fine grain, laid by where each stone is, so stones differ
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
};
const rgb = (/** @type {number} */ hex, /** @type {number} */ k = 1) => { _c.setHex(hex); return [_c.r * k, _c.g * k, _c.b * k]; };
const mark = (/** @type {THREE.Mesh} */ m, /** @type {string} */ name) => {
  m.name = name; m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
  Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
  return m;
};

/** One paving stone: corners (shifted a little by its own numbers), a raised middle, tilted as one plane; the rim takes the grime, the middle the stone's own colour. */
function slab(/** @type {number[]} */ pos, /** @type {number[]} */ nor, /** @type {number[]} */ col, /** @type {import('./nightmarketgroundplan.js').Slab} */ s) {
  const hw = s.w / 2, hd = s.d / 2, Y = G.GROUND.slabY;
  const at = (/** @type {number} */ lx, /** @type {number} */ lz, /** @type {number} */ lift = 0) => [s.x + lx, Y + s.tx * lx + s.tz * lz + lift, s.z + lz];
  const corner = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz], i) => at(lx + s.j[i * 2 % 8] * 0.4, lz + s.j[(i * 2 + 1) % 8] * 0.4));
  const mid = at(0, 0, s.pillow);
  const body = rgb(s.colour, s.dark), rim = [0, 1, 2, 3].map((i) => rgb(s.colour, s.dark * (0.5 + 0.34 * Math.abs(s.j[(i * 2 + 1) % 8] * 11)))); // each corner takes its own grime: a stain, not a flat tone
  for (let i = 0; i < 4; i++) tri(pos, nor, col, [corner[i], corner[(i + 1) % 4], mid], [rim[i], rim[(i + 1) % 4], body]);
}

/** One leaf: a diamond folded along its rib (four triangles), lying at (x, y, z), turned by yaw; the edges are darker than the rib. */
function leaf(/** @type {number[]} */ pos, /** @type {number[]} */ nor, /** @type {number[]} */ col, /** @type {import('./nightmarketgroundplan.js').Leaf} */ l, /** @type {number} */ y) {
  const c = Math.cos(l.yaw), s = Math.sin(l.yaw);
  const P = (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ lift) => [l.x + u * c - v * s, y + lift, l.z + u * s + v * c];
  const base = P(-l.len / 2, 0, 0), tip = P(l.len / 2, 0, 0.004), L = P(-l.len * 0.1, -l.wid / 2, 0.002), R = P(-l.len * 0.1, l.wid / 2, 0.002), M = P(0, 0, l.curl);
  const edge = rgb(l.colour, 0.86), rib = rgb(l.colour, 1.15);
  tri(pos, nor, col, [base, L, M], [edge, edge, rib]); tri(pos, nor, col, [L, tip, M], [edge, edge, rib]);
  tri(pos, nor, col, [tip, R, M], [edge, edge, rib]); tri(pos, nor, col, [R, base, M], [edge, edge, rib]);
}

/** One puddle: an uneven twelve-sided fan, dark at the rim, with a warm gleam of lantern light in the middle. */
function puddle(/** @type {number[]} */ pos, /** @type {number[]} */ nor, /** @type {number[]} */ col, /** @type {import('./nightmarketgroundplan.js').Puddle} */ p) {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), Y = 0.062; // over the highest stone (0.056)
  const N = p.wob.length, ring = p.wob.map((w, i) => { const a = (i / N) * Math.PI * 2, u = Math.cos(a) * p.r * w * p.stretch, v = Math.sin(a) * p.r * w; return [p.x + u * c - v * s, Y, p.z + u * s + v * c]; });
  const mid = [p.x, Y, p.z], dark = rgb(0x403a4c), gleam = rgb(0xb89272, 0.95);
  for (let i = 0; i < N; i++) tri(pos, nor, col, [mid, ring[i], ring[(i + 1) % N]], [gleam, dark, dark]);
}

/** One gutter piece: a long dark channel with a paler lip on each side (a wet runnel at the foot of a wall). */
function gutter(/** @type {number[]} */ pos, /** @type {number[]} */ nor, /** @type {number[]} */ col, /** @type {import('./nightmarketgroundplan.js').Gutter} */ g) {
  const c = Math.cos(g.yaw), s = Math.sin(g.yaw), hw = G.GROUND.gutterW / 2, hl = g.len / 2, Y = 0.036;
  const P = (/** @type {number} */ u, /** @type {number} */ v) => [g.x + u * c - v * s, Y, g.z + u * s + v * c];
  const dark = rgb(0x26242e), lip = rgb(0x3a3640);
  tri(pos, nor, col, [P(-hl, -hw), P(hl, -hw), P(hl, hw)], [lip, lip, dark]); tri(pos, nor, col, [P(-hl, -hw), P(hl, hw), P(-hl, hw)], [lip, dark, dark]);
}

/** The items of `list` with the even ones first, then the odd ones: so the first half of what is drawn is every other item, still spread over the whole place. */
/** @template T @param {readonly T[]} list @returns {[T[], T[]]} */
function evensFirst(list) { return [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)]; }

/** The whole ground: one group of two meshes. `group.userData.half` is how many vertices of each mesh make its even half (what LOW draws). */
export function createNightmarketGround() {
  const group = new THREE.Group();
  group.name = 'nightmarket:ground';
  const counts = { slabs: 0, leaves: 0, puddles: 0, gutters: 0, triangles: 0 };
  const pave = { pos: /** @type {number[]} */ ([]), nor: /** @type {number[]} */ ([]), col: /** @type {number[]} */ ([]) }, wet = { pos: /** @type {number[]} */ ([]), nor: /** @type {number[]} */ ([]), col: /** @type {number[]} */ ([]) };
  const [sE, sO] = evensFirst(G.slabPlan()), [lE, lO] = evensFirst(G.litterPlan()), [pE, pO] = evensFirst(G.puddlePlan()), [gE, gO] = evensFirst(G.gutterPlan());
  const half = [0, 0];
  for (const part of [0, 1]) {
    for (const s of part ? sO : sE) { slab(pave.pos, pave.nor, pave.col, s); counts.slabs++; }
    for (const l of part ? lO : lE) { leaf(pave.pos, pave.nor, pave.col, l, l.onSlab ? 0.062 : 0.02); counts.leaves++; }
    for (const p of part ? pO : pE) { puddle(wet.pos, wet.nor, wet.col, p); counts.puddles++; }
    for (const g of part ? gO : gE) { gutter(wet.pos, wet.nor, wet.col, g); counts.gutters++; }
    if (!part) { half[0] = pave.pos.length / 3; half[1] = wet.pos.length / 3; }
  }
  const gPave = geometry(pave.pos, pave.nor, pave.col, tileMetres('sand') ?? 0), gWet = geometry(wet.pos, wet.nor, wet.col);
  const mPave = litMaterial(0xffffff, { vertexColors: true, surface: 'sand', roughness: 0.92, emissive: 0x24181a }), mWet = litMaterial(0xffffff, { vertexColors: true, roughness: 0.5, envMapIntensity: 0.2, emissive: 0x0a0a12 });
  group.add(mark(new THREE.Mesh(gPave, mPave), 'nightmarket:paving'), mark(new THREE.Mesh(gWet, mWet), 'nightmarket:wet'));
  group.userData.half = half;
  counts.triangles = (pave.pos.length + wet.pos.length) / 9;
  return { group, counts, dispose() { for (const g of [gPave, gWet]) g.dispose(); for (const m of [mPave, mWet]) m.dispose(); } };
}

/** What a tier draws of the ground (the life calls this once): all, the even half on the low rung, none on the bare one. A missing ground is left alone. */
export function trimGround(/** @type {THREE.Object3D | undefined} */ group, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (!group) return;
  const n = G.groundShare(2, tier), half = /** @type {number[]} */ (group.userData.half);
  group.visible = n > 0;
  group.children.forEach((m, i) => { if (n === 1) /** @type {THREE.Mesh} */ (m).geometry.setDrawRange(0, half[i]); });
}
