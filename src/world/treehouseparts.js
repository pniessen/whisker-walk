// =============================================================================
// THE TREEHOUSE VILLAGE: THE DRAWING KIT (milestone T1). The leafy floor, the great oak, the decks on their stilts with railings and hanging lanterns, the huts
// (shells: the Bakery, the Bookshop, the Bell Tower), the stairs and the rope bridges, the forest rim and the leaf canopy overhead (above CANOPY_MIN_Y, so the camera
// at zoom step 2 never clips it). Everything solid is merged by material into a few meshes (vertex colour, one 'paint' mesh, one 'leaves' mesh that casts no shadow,
// one 'glow' mesh of lanterns and windows). No canvas, no Math.random: every number is treehouseplan.js's.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as b from './builder.js';
import { litMaterial } from '../render/materials.js';
import * as P from './treehouseplan.js';
import { paint, placed, slab, beam, M4 } from './shapekit.js';
export { paint, placed, slab, beam, M4 };

const L = P.TREE_LOOK;
/** @typedef {ReturnType<typeof createKit>} Kit */
/** @typedef {ReturnType<typeof treehouseMaterials>} Mats */

export function createKit(/** @type {string} */ prefix) {
  const buckets = new Map();
  return {
    put(/** @type {string} */ key, /** @type {THREE.Material} */ mat, /** @type {THREE.BufferGeometry} */ geo, /** @type {{ noCast?: boolean }} */ { noCast = false } = {}) {
      let k = buckets.get(key);
      if (!k) buckets.set(key, (k = { key, mat, noCast, geos: [] }));
      k.geos.push(geo);
    },
    meshes(/** @type {((mesh: THREE.Mesh, pieces: THREE.BufferGeometry[]) => void) | undefined} */ mark = undefined) {
      return [...buckets.values()].map((k) => {
        const m = new THREE.Mesh(k.geos.length === 1 ? k.geos[0] : mergeGeometries(k.geos), k.mat);
        m.name = `${prefix}:${k.key}`;
        m.castShadow = !k.noCast;
        m.receiveShadow = true;
        Object.assign(m.userData, { noContactShadow: true, noMerge: true });
        if (k.noCast) m.userData.noCast = true;
        mark?.(m, k.geos);
        return m;
      });
    },
  };
}

export function treehouseMaterials() {
  return {
    paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.88 }),
    leaves: litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }), // lantern glass and lit windows (the later milestones light them)
  };
}

// ---- small shapes, placed and painted (each returns a geometry in world space) ----------------------------------------------
// A flat pad, n sides, lying face up at the origin: a ground slab needs no walls or underside (the closed cylinder it replaces cost 4n triangles, a pad costs n).
export const pad = (/** @type {number} */ n) => new THREE.CircleGeometry(1, n).rotateX(-Math.PI / 2);
// A cylinder standing from y0 to y1.
// (Beauty pass 4: the underside cap is never seen, a post stands on something or hangs thin, so the index stops after the top cap: `sides` fewer triangles each.)
export function postGeo(/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ sides) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides);
  const keep = g.groups[1].start + g.groups[1].count; // the torso, then the top cap; the bottom cap is the last group
  g.setIndex(Array.from(/** @type {THREE.BufferAttribute} */ (g.index).array).slice(0, keep));
  g.clearGroups();
  return g;
}
export const post = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ hex, sides = 8, jitter = 0) => paint(placed(postGeo(r0, r1, y1 - y0, sides), x, (y0 + y1) / 2, z), hex, jitter);
export const blob = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ hex, /** @type {number} */ jitter, detail = 1, squash = 0.78) => paint(placed(new THREE.IcosahedronGeometry(1, detail), x, y, z, { sx: s, sy: s * squash, sz: s, yaw: (x * 7 + z * 3) % 6.28 }), hex, jitter);

// ---- the floor ------------------------------------------------------------------------------------------------------
export function drawGround() {
  const g = b.ground(160, L.floor, { segs: 48 }); // (a coarser floor than the default 64: the triangles went to the cats in the round)
  g.name = 'treehouse:ground';
  return g;
}
export function drawLitter(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const k of P.scatterLitter()) {
    const g = paint(placed(new THREE.CircleGeometry(k.s, 7), k.x, 0.022, k.z, { pitch: -Math.PI / 2 }), k.hue < 0.5 ? L.floorLeaf : 0x6f8a3c, k.hue * 6); // a flat leaf: only its top is ever seen
    kit.put('paint', M.paint, g, { noCast: false });
  }
}
export function drawFerns(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const f of P.scatterFerns()) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + f.x;
      kit.put('leaves', M.leaves, paint(placed(new THREE.ConeGeometry(0.16 * f.s, 0.9 * f.s, 5, 1, true), f.x + Math.cos(a) * 0.18 * f.s, 0.4 * f.s, f.z + Math.sin(a) * 0.18 * f.s, { pitch: 0.5 * Math.cos(a), yaw: 0 }), i % 2 ? L.leafLight : L.leaf, i), { noCast: true });
    }
  }
}

// ---- the great oak ------------------------------------------------------------------------------------------------------
export function drawOak(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const O = P.OAK;
  kit.put('paint', M.paint, post(O.x, O.z, 0, O.h, O.r, O.r * 0.62, L.trunk, 14, 1));
  for (let i = 0; i < 8; i++) { // the roots' flare: wedges that run out from the foot
    const a = (i / 8) * Math.PI * 2 + 0.3;
    kit.put('paint', M.paint, beam(O.x + Math.cos(a) * (O.r - 0.4), 0.9, O.z + Math.sin(a) * (O.r - 0.4), O.x + Math.cos(a) * (O.r + 1.8), 0.05, O.z + Math.sin(a) * (O.r + 1.8), 0.7, L.trunkDark, i));
  }
  // great limbs that carry the leaves
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    kit.put('paint', M.paint, beam(O.x, O.h - 3, O.z, O.x + Math.cos(a) * 5.5, O.h + 1.5, O.z + Math.sin(a) * 5.5, 0.8, L.trunkDark, i));
  }
}

// ---- the decks, their stilts, railings and lanterns -----------------------------------------------------------------------
function rail(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 1.4));
  for (let i = 0; i <= n; i++) kit.put('paint', M.paint, post(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, y, y + P.RAIL_H, 0.05, 0.05, L.plankDark, 5));
  kit.put('paint', M.paint, beam(x0, y + P.RAIL_H, z0, x1, y + P.RAIL_H, z1, 0.07, L.plank));
  kit.put('paint', M.paint, beam(x0, y + P.RAIL_H * 0.5, z0, x1, y + P.RAIL_H * 0.5, z1, 0.04, L.rope));
}
// A rail along one deck edge with openings (where a flight or a bridge meets it): `opens` are centres along the edge, each 1.3 m wide.
function railOpen(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number[]} */ opens = []) {
  const alongX = z0 === z1;
  const a = alongX ? x0 : z0; const e = alongX ? x1 : z1;
  const cuts = [...opens].sort((p, q) => p - q);
  let from = a;
  const put = (/** @type {number} */ u, /** @type {number} */ v) => { if (v - u > 0.05) rail(kit, M, alongX ? u : x0, alongX ? z0 : u, alongX ? v : x0, alongX ? z0 : v, y); };
  for (const c of cuts) { put(from, c - 0.65); from = c + 0.65; }
  put(from, e);
}
// Where each deck's edges open for a flight or a bridge (the south edge keeps its own 2.4 m gap): n is the north edge (z0), w the west (x0), e the east (x1).
const EDGE_OPENS = Object.freeze(/** @type {Record<string, { n?: number[], w?: number[], e?: number[] }>} */ ({
  bakery: { e: [8.2] },
  books: { n: [7.7], w: [1.1] },
  far: { w: [-7.6] },
}));
export function lantern(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  kit.put('glow', M.glow, paint(placed(new THREE.SphereGeometry(0.13, 6, 5), x, y, z), L.glow), { noCast: true });
  kit.put('paint', M.paint, beam(x, y + 0.13, z, x, y + 0.55, z, 0.025, L.trunkDark));
}
export function drawDecks(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const k of P.DECKS) {
    const x0 = k.x - k.w / 2; const x1 = k.x + k.w / 2; const z0 = k.z - k.d / 2; const z1 = k.z + k.d / 2;
    kit.put('paint', M.paint, slab(k.x, k.y - P.DECK_THICK / 2, k.z, k.w, P.DECK_THICK, k.d, L.plank, { jitter: 1 }));
    for (let i = 1; i < k.w; i++) kit.put('paint', M.paint, paint(placed(new THREE.PlaneGeometry(0.03, k.d).rotateX(-Math.PI / 2), x0 + i, k.y + 0.0105, k.z), L.plankDark)); // plank seams (flat strips: a box's sides and underside were never seen)
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) kit.put('paint', M.paint, post(x, z, 0, k.y + P.RAIL_H, 0.22, 0.22, L.trunk, 7, 1)); // the stilts, carried up as the railing's corner posts
    // the railing; the front edge (the south side) keeps a gap of 2.4 m where the hops come in
    const o = EDGE_OPENS[k.id] ?? {};
    railOpen(kit, M, x0, z0, x1, z0, k.y, o.n);
    railOpen(kit, M, x0, z0, x0, z1, k.y, o.w);
    railOpen(kit, M, x1, z0, x1, z1, k.y, o.e);
    const gap = 1.2;
    rail(kit, M, x0, z1, k.x - gap, z1, k.y);
    rail(kit, M, k.x + gap, z1, x1, z1, k.y);
    lantern(kit, M, x0, k.y + P.RAIL_H + 0.7, z0);
    lantern(kit, M, x1, k.y + P.RAIL_H + 0.7, z0);
    if (k.hut) drawHut(kit, M, k);
  }
}

function drawHut(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {(typeof P.DECKS)[number]} */ deck) {
  const h = /** @type {NonNullable<(typeof P.DECKS)[number]['hut']>} */ (deck.hut);
  const y = deck.y;
  if (h.roof === 'bell') { // the Bell Tower: a square tower with a pointed roof and a bell
    kit.put('paint', M.paint, slab(h.x, y + h.h / 2, h.z, h.r * 1.9, h.h, h.r * 1.9, L.wall, { jitter: 1 }));
    kit.put('paint', M.paint, paint(placed(new THREE.ConeGeometry(h.r * 1.6, 1.8, 4), h.x, y + h.h + 0.9, h.z, { yaw: Math.PI / 4 }), L.shingle));
    kit.put('paint', M.paint, paint(placed(new THREE.ConeGeometry(0.42, 0.7, 8), h.x, y + h.h - 0.9, h.z + h.r * 0.95 + 0.1), L.bell));
    kit.put('paint', M.paint, slab(h.x, y + 0.9, h.z + h.r * 0.95 + 0.01, 0.9, 1.8, 0.04, L.trunkDark)); // the door
    kit.put('glow', M.glow, slab(h.x, y + h.h * 0.62, h.z + h.r * 0.95 + 0.02, 0.7, 0.8, 0.04, L.glow), { noCast: true });
    return;
  }
  kit.put('paint', M.paint, paint(placed(new THREE.CylinderGeometry(h.r, h.r, h.h, 12, 1, true), h.x, y + h.h / 2, h.z), L.wall, 1)); // (its two end caps sit under the roof and on the deck: unseen)
  kit.put('paint', M.paint, paint(placed(new THREE.ConeGeometry(h.r + 0.45, 1.5, 12), h.x, y + h.h + 0.75, h.z), h.roof === 'thatch' ? L.thatch : L.shingle, 1));
  kit.put('paint', M.paint, slab(h.x + h.r * 0.2, y + 0.85, h.z + h.r - 0.02, 0.8, 1.7, 0.06, L.trunkDark)); // the door, on the deck's front side
  kit.put('glow', M.glow, slab(h.x - h.r * 0.55, y + h.h * 0.62, h.z + h.r * 0.82, 0.55, 0.55, 0.05, L.glow, { yaw: -0.5 }), { noCast: true });
}

// ---- stairs and ladders, and the rope bridges --------------------------------------------------------------------------------
// A flight: treads that follow the ground's ramp (treehouseplan.js STAIRS, the strip she walks up): each tread's top is the ramp's height at its middle, so her paws rest on it, with a
// stringer under each side and a handrail over it (the strip's rim is the wall, so the rail is only for the eye).
function stairs(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {(typeof P.STAIRS)[number]} */ k) {
  const { x0, z0, y0, x1, z1, y1, w } = k;
  const rise = y1 - y0;
  const n = Math.max(2, Math.ceil(rise / 0.25));
  const len = Math.hypot(x1 - x0, z1 - z0);
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    kit.put('paint', M.paint, slab(x0 + (x1 - x0) * t, y0 + rise * t - 0.1 + 0.03, z0 + (z1 - z0) * t, w, 0.2, (len / n) * 1.04, L.plank, { yaw, jitter: i }));
  }
  const side = (/** @type {number} */ s) => {
    const ox = Math.cos(yaw) * (w / 2) * s; const oz = -Math.sin(yaw) * (w / 2) * s;
    kit.put('paint', M.paint, beam(x0 + ox, y0 - 0.1, z0 + oz, x1 + ox, y1 - 0.1, z1 + oz, 0.1, L.trunkDark));
    kit.put('paint', M.paint, beam(x0 + ox, y0 + 0.85, z0 + oz, x1 + ox, y1 + 0.85, z1 + oz, 0.05, L.plank));
    for (const [px, pz, py] of [[x0 + ox, z0 + oz, y0], [x1 + ox, z1 + oz, y1]]) kit.put('paint', M.paint, post(px, pz, py, py + 0.85, 0.04, 0.04, L.plankDark, 4));
  };
  side(1); side(-1);
}
function bridge(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {readonly { x: number, y: number, z: number }[]} */ line) {
  const w = 1.2;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]; const c = line[i + 1];
    const yaw = Math.atan2(c.x - a.x, c.z - a.z);
    const len = Math.hypot(c.x - a.x, c.z - a.z);
    kit.put('paint', M.paint, slab((a.x + c.x) / 2, a.y - 0.07, (a.z + c.z) / 2, w, 0.1, len + 0.1, L.plank, { yaw, jitter: i }));
    for (const s of [1, -1]) {
      const ox = Math.cos(yaw) * (w / 2) * s; const oz = -Math.sin(yaw) * (w / 2) * s;
      kit.put('paint', M.paint, beam(a.x + ox, a.y + P.RAIL_H, a.z + oz, c.x + ox, a.y + P.RAIL_H, c.z + oz, 0.05, L.rope));
      kit.put('paint', M.paint, beam(a.x + ox, a.y + P.RAIL_H * 0.45, a.z + oz, c.x + ox, a.y + P.RAIL_H * 0.45, c.z + oz, 0.03, L.rope));
      kit.put('paint', M.paint, post(a.x + ox, a.z + oz, a.y, a.y + P.RAIL_H, 0.045, 0.045, L.plankDark, 5));
    }
  }
  const last = /** @type {{ x: number, y: number, z: number }} */ (line.at(-1));
  for (const s of [1, -1]) kit.put('paint', M.paint, post(last.x + 0.6 * s, last.z, last.y, last.y + P.RAIL_H, 0.045, 0.045, L.plankDark, 5));
  for (const p of [/** @type {{ x: number, y: number, z: number }} */ (line[0]), last]) lantern(kit, M, p.x, p.y + P.RAIL_H + 0.8, p.z);
}
export function drawWalks(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const [A, B] = P.BRIDGE_LINES;
  bridge(kit, M, A);
  bridge(kit, M, B);
  // the way up: a ladder-stair at the Bakery deck's front, the stair from the deck to the branch walk, one from the Bookshop to the far platform, one up to the Crown
  for (const k of P.STAIRS) stairs(kit, M, k);
  // the walk's first plank is a small landing on stilts, and the rope bridge's middle hangs from the oak's limbs (a thin rope up from each post)
  const G = P.LANDING;
  kit.put('paint', M.paint, slab(P.OWL_LEDGE.x, P.OWL_LEDGE.y, P.OWL_LEDGE.z, 0.7, 0.07, 0.34, 0x8a6240)); // the sleepy owl's ledge (treehousecritters.js sits her on it)
  kit.put('paint', M.paint, slab(P.CHIMNEY_STACK.x, P.CHIMNEY_STACK.y, P.CHIMNEY_STACK.z, 0.28, 0.8, 0.28, 0x8a4434)); // the Bakery's chimney
  kit.put('paint', M.paint, slab(G.x, G.y - 0.1, G.z, G.w, 0.18, G.d, L.plank));
  for (const [x, z] of [[-5.1, 7.3], [-3.7, 8.7]]) kit.put('paint', M.paint, post(x, z, 0, 2.8, 0.1, 0.1, L.trunk, 6));
  for (const p of [BRIDGE_ROPES[0], BRIDGE_ROPES[1]]) kit.put('paint', M.paint, beam(p.x, p.y, p.z, p.x, p.y + 6, p.z, 0.03, L.rope));
}
const BRIDGE_ROPES = Object.freeze([{ x: 1.475, y: 3.7, z: 4.75 }, { x: 3.8, y: 5.1, z: -9.6 }]);

// ---- the post box at the roots (T2's Nutmeg stands beside it) -------------------------------------------------------------------
export function drawPostBox(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const a = P.ANCHORS.postBox;
  kit.put('paint', M.paint, post(a.x, a.z, 0, 1.0, 0.07, 0.07, L.trunkDark, 6));
  kit.put('paint', M.paint, slab(a.x, 1.18, a.z, 0.5, 0.36, 0.34, 0xc8483a));
  kit.put('paint', M.paint, paint(placed(new THREE.CylinderGeometry(0.17, 0.17, 0.5, 8, 1, false, 0, Math.PI), a.x, 1.36, a.z, { pitch: 0 }), 0xc8483a));
}

// ---- the forest rim and the leaf canopy ---------------------------------------------------------------------------------
export function drawRim(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const t of P.scatterRim()) {
    kit.put('paint', M.paint, post(t.x, t.z, 0, 4.2 * t.s, 0.45 * t.s, 0.3 * t.s, L.trunk, 7, t.yaw));
    kit.put('leaves', M.leaves, blob(t.x, 5 * t.s, t.z, 2.4 * t.s, t.kind ? L.leafLight : L.leaf, t.yaw, 1), { noCast: true });
    kit.put('leaves', M.leaves, blob(t.x + 0.8 * t.s, 6.6 * t.s, t.z - 0.5 * t.s, 1.7 * t.s, L.leafDark, t.yaw + 1, 1), { noCast: true });
  }
}
export function drawCanopy(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const c of P.scatterCanopy()) kit.put('leaves', M.leaves, blob(c.x, c.y, c.z, c.s, c.hue < 0.33 ? L.leafDark : c.hue < 0.7 ? L.leaf : L.leafLight, c.hue * 5, 1, 0.55), { noCast: true });
}

export function drawLight() {
  const l = new THREE.PointLight(0xffc890, 0, 24, 2);
  l.name = 'treehouse:light';
  l.position.set(P.LIGHT_AT.x, P.LIGHT_AT.y, P.LIGHT_AT.z);
  l.castShadow = false;
  return l;
}

// The shared glow of a find: a soft sphere of light, moved to wherever a find is made and shown for a moment.
export function createFindGlow() {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff4d8, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, forceSinglePass: true }),
  );
  mesh.name = 'treehouse:findGlow';
  mesh.visible = false;
  mesh.castShadow = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return mesh;
}
