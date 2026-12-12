// The ground's edge: the ring of dressing round the horizon band, its styles, spots and mesh.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { waterClearance } from './water.js';
import { softenFoliageNormals } from './softnormals.js';
import { hash01 } from './hashmath.js';
import { BAND_SINK, smoothstep, squarePoint, rectAt } from './horizonmath.js';
import { paintGeo, shade, edgePart, facetGeo, mound, cone, crown, trunk, wallBlock, beam, beachHut, lifeguardChair, dropBottom } from './horizonshapes.js';

// =============================================================================
// THE GROUND'S EDGE (polish "edges"). Turning round at a spawn used to show the
// lawn stopping at a hard line, a flat pale strip (the band's sunk FLAT
// stretch, in the band's muted colour), then hills. Two band options fix it:
// `nearColor` paints that strip the lawn's own colour, and `edge` sets a low
// ring of dressing straddling the ground plane's edge — clipped hedges, scrub,
// reeds, a dry-stone wall, dark pine scrub — with a sparse row of trees well
// outside it. Every variation is hash01 so two co-walkers see the same hedge.
//
// The dressing is its OWN mesh, 'horizonEdge', a child of the band (round 2:
// merged into the band it put 4,800-6,300 triangles into a shadow caster and
// pushed four areas over their triangle ceilings, which stay where the iPhone
// measurement put them). One more draw call per green area, no shadow pass
// (userData.noCast), vertex-coloured and flat-shaded like the band, and dusk
// tints it with the band (userData.duskTint, render/dusk.js). Its pieces are
// hand-built low-poly solids (a mound is 10 triangles, a reed blade 1, a wall
// block 14, a tree 18-26). A style may limit its ring to arcs of the
// perimeter (`arcs`); none does now (the River's and the Moor's ran only along
// the arc behind the spawn until polish-places freed room for the whole ring).
//
// The heights are set by the camera, not by taste: the main camera can stand
// up to 11m behind the cat at 6.5m up, and every area's bounds come within 5m
// of the ground's edge, so anything near the edge stays under 1.6m (the camera
// looks over it, never into it) and the trees stand at least 12m past the edge.
// Every piece stands on the band's own surface under it, sunk EDGE_SINK into
// it (the lowest point under its footprint), so nothing floats on a slope.
// =============================================================================
/** @type {<T extends object>(o: T) => Readonly<T>} */ const freezeDeep = (o) => {
  for (const v of Object.values(o)) if (v && typeof v === 'object') freezeDeep(v);
  return Object.freeze(o);
};
// Per style: the palette and the sizes its pieces are drawn from. `max` is the
// tallest any near piece may reach; `crowns` colour the far tree row, `tree`
// is its shape ('oak', 'round' or 'pine'). `arcs` [[u0, u1], ...] limits the
// near ring to those arcs of the perimeter (squarePoint's u: 0-0.25 the +x
// side running toward +z, 0.25-0.5 the +z side running toward -x, ...);
// omitted, it runs all the way round. `trees: false` leaves the far row out;
// `treeSkip` is the share of the row's spots left empty (TREE_SKIP when
// omitted), and a round tree's `treeShape` { trunk: [min, range], r: [min,
// range], ry, lean } sets its trunk height, crown radius, crown height (as a
// share of the radius) and how far the crown is blown downwind (+x, the
// moor's westerly), omitted: the Woods' bushy low round tree.
// `jitter` is how far a piece wanders in and out of the line (EDGE_JITTER
// when omitted): a wall is laid straighter than a hedge grows.
export const EDGE_STYLES = freezeDeep({
  hedge: {
    step: 2.2, greens: [0x3f7a3a, 0x4d8a42], len: 2.4, depth: 1.0, hMin: 1.0, hMax: 1.3, lift: 0.12,
    gate: 0x8a6a48, gateH: 1.1, crowns: [0x4f7f3e, 0x5a8a46, 0x48743a], trunk: 0x5e4632, tree: 'oak', max: 1.6,
  },
  // polish-hedgesky: the scrub's two greens are blended along the run (no
  // more pale yellow-olive third), and it is laid straighter.
  scrub: {
    step: 2.9, greens: [0x4d7b3d, 0x5a8a45], rMin: 0.7, rMax: 1.1, hMin: 0.6, hMax: 0.9, jitter: 0.25,
    crowns: [0x4a7a3c, 0x557f40, 0x5f8a46], trunk: 0x5e4632, tree: 'round', max: 1.4,
  },
  reeds: {
    step: 2.9, greens: [0x8a9a5a, 0x9aa868, 0x7f9a56, 0xa7a86a], blades: 12, wMin: 0.16, wMax: 0.3, hMin: 0.7, hMax: 1.25,
    // The far row: low round marsh trees (alder, willow), half the spots
    // empty, under 3.6m.
    crowns: [0x6f8a4e, 0x7a9256, 0x66804a], trunk: 0x5a4a38, tree: 'round', max: 1.3, treeSkip: 0.5,
    treeShape: { trunk: [0.8, 0.3], r: [1.3, 0.6], ry: 0.72, lean: 0 },
  },
  wall: {
    step: 2.2, greys: [0x7f7b73, 0x938f86, 0x726f69], cap: 0xaba79c, hMin: 0.7, hMax: 0.9, jitter: 0.08,
    gorse: 0x5a6630, bloom: 0xd8b84a, rMin: 0.6, rMax: 0.85, gorseH: 0.6,
    // The far row: lone wind-bent hawthorns, two spots in three empty, each a
    // leaning trunk under a squat crown blown east, under 3.5m.
    crowns: [0x5a6a3a, 0x64703e, 0x545f36], trunk: 0x4a3c30, tree: 'round', max: 1.2, treeSkip: 0.65,
    treeShape: { trunk: [1.2, 0.4], r: [1.0, 0.4], ry: 0.7, lean: 0.6 },
  },
  pinescrub: {
    step: 2.9, greens: [0x2f4a34, 0x3a5a3c], rMin: 0.6, rMax: 1.0, hMin: 0.6, hMax: 0.95, jitter: 0.25,
    sapling: { r: 0.6, h: 1.5, sides: 5 }, crowns: [0x2a4430, 0x34503a, 0x2f4a36], trunk: 0x4a3a2c,
    tree: 'pine', max: 1.6,
  },
  // The Seaside's backing dunes (polish-places): marram tufts (single-triangle
  // blades fanned from one root, pale sea-green and straw), every third spot
  // a pair of weathered grey sand-fence posts with a sagging rope between,
  // and the area's own `props` (beach huts, a lifeguard chair) past the edge.
  dune: {
    step: 3.2, greens: [0x8fa47c, 0x9db287, 0xaab68a, 0xc2b680, 0xb7a873], blades: 7, tufts: 3,
    wMin: 0.1, wMax: 0.18, hMin: 0.45, hMax: 0.95,
    post: [0x8c877e, 0x9d978c, 0x7d796f], postH: 1.0, rope: 0xb09a78,
    huts: [[0xf2a7b5, 0xd9707f], [0x9fdcc0, 0x5fae8c], [0x9cc8ec, 0x5c8fc2], [0xf3dc7a, 0xd8a842], [0xc4b0e6, 0x8f78c0]],
    trim: 0xf6f2ea, chair: 0xf2efe8, chairRed: 0xd8463c,
    max: 1.1, trees: false,
  },
});
// An edge style by name; an unknown one is a typo in an area file, and a
// silent fallback would ship an undressed band, so it throws.
function edgeStyle(/** @type {string} */ style) {
  const S = EDGE_STYLES[/** @type {keyof typeof EDGE_STYLES} */ (style)];
  if (!S) throw new Error(`horizonBand edge: unknown style '${style}' (one of ${Object.keys(EDGE_STYLES).join(', ')})`);
  return /** @type {import('../types/builder.js').EdgeStyle} */ (S);
}

// The near ring: just outside the ground's edge, a piece every style `step`
// (EDGE_STEP when a style has none) along it, jittered in and out. A piece is
// skipped this close to water (its centre).
const EDGE_OUT = 0.6;
const EDGE_STEP = 2.2;
const EDGE_JITTER = 0.4;
const EDGE_DRY = 1.5;
// What no vertex of a piece may come closer to water than.
const EDGE_VERTEX_DRY = 1.0;
// How far a piece's base is sunk below the lowest band surface under it.
const EDGE_SINK = 0.08;
// The far tree row: 12-18m past the edge, one every ~9m, 40% left out.
const TREE_FROM = 12;
const TREE_TO = 18;
const TREE_STEP = 9;
const TREE_SKIP = 0.4;
const EDGE_SALT = 200;

// The perimeter side squarePoint(u) is on, as the yaw that runs a piece's
// local x along it: the east and west sides run along z.
function sideYaw(/** @type {number} */ u) {
  const s = Math.floor(u * 4) % 4;
  return s === 0 || s === 2 ? Math.PI / 2 : 0;
}

// Is perimeter parameter u on one of `arcs` (none given: everywhere)?
const onArcs = (/** @type {number[][] | undefined} */ arcs, /** @type {number} */ u) => !arcs || arcs.some(([a, b]) => u >= a && u <= b);

/**
 * edgeSpots(edge, salt, avoid) — where horizonBand's `edge` puts its pieces,
 * as [{ x, z, yaw, kind, u }]: 'piece' (or the style's variant, 'gorse' for
 * the wall, 'sapling' for the pine scrub and 'post' for the dunes), 'corner',
 * 'gate' (hedges only, one per gap, with the gap's `r`), the edge's own
 * `props` ({ x, z, yaw, kind: 'hut' | 'chair' }, `u` null) and 'tree' (the
 * far row). `u` is the spot's
 * perimeter parameter (see EDGE_STYLES' `arcs`). Pure, so a test can check
 * placement without a mesh. A spot within EDGE_DRY of water in `avoid`, inside
 * a gap disc or off the style's arcs is left out (a gate is the gap's own).
 */
export function edgeSpots(/** @type {import('../types/builder.js').Edge} */ { half, style, gaps = [], props = [], rect = null }, salt = 0, /** @type {number[][]} */ avoid = []) {
  const S = edgeStyle(style);
  const st = salt + EDGE_SALT;
  const spots = [];
  const inGap = (/** @type {number} */ x, /** @type {number} */ z) => gaps.some((g) => Math.hypot(x - g.x, z - g.z) < g.r);
  const dry = (/** @type {number} */ x, /** @type {number} */ z) => waterClearance(avoid, x, z) >= EDGE_DRY;
  if (rect) return edgeSpotsRect({ half, style, rect }, S, st, dry);
  const s0 = half + EDGE_OUT;
  const perSide = Math.max(1, Math.round((2 * s0) / (S.step ?? EDGE_STEP)));
  const n = 4 * perSide;
  const jitter = S.jitter ?? EDGE_JITTER;
  for (let k = 0; k < n; k++) {
    const u = k / n;
    if (!onArcs(S.arcs, u)) continue;
    const [px, pz] = squarePoint(u);
    const s = s0 + (hash01(k, 1, st) * 2 - 1) * jitter;
    const x = px * s;
    const z = pz * s;
    if (!dry(x, z) || inGap(x, z)) continue;
    const yaw = sideYaw(u) + (hash01(k, 2, st) - 0.5) * 0.1;
    let kind = 'piece';
    if (k % perSide === 0) kind = 'corner';
    else if (style === 'wall' && k % 3 === 0) kind = 'gorse';
    else if (style === 'pinescrub' && k % 4 === 0) kind = 'sapling';
    else if (style === 'dune' && k % 3 === 0) kind = 'post';
    spots.push({ x, z, yaw, kind, u });
  }
  // An area's own props (the Seaside's huts and lifeguard chair), where it
  // put them, with the yaw it gave; dropped like any piece when wet.
  for (const p of props) {
    if (!dry(p.x, p.z)) continue;
    spots.push({ x: p.x, z: p.z, yaw: p.yaw ?? 0, kind: p.kind, u: null });
  }
  if (style === 'hedge') {
    for (const g of gaps) {
      if (!dry(g.x, g.z)) continue;
      spots.push({ x: g.x, z: g.z, yaw: Math.abs(g.x) >= Math.abs(g.z) ? Math.PI / 2 : 0, kind: 'gate', r: g.r, u: null });
    }
  }
  if (S.trees === false) return spots;
  const tMid = half + (TREE_FROM + TREE_TO) / 2;
  const m = 4 * Math.max(1, Math.round((2 * tMid) / TREE_STEP));
  for (let k = 0; k < m; k++) {
    if (hash01(k, 3, st) < (S.treeSkip ?? TREE_SKIP)) continue;
    const u = (k + 0.2 + 0.6 * hash01(k, 4, st)) / m;
    if (Array.isArray(S.trees) && !onArcs(S.trees, u)) continue;
    const [px, pz] = squarePoint(u);
    const s = half + TREE_FROM + (TREE_TO - TREE_FROM) * hash01(k, 5, st);
    const x = px * s;
    const z = pz * s;
    if (!dry(x, z) || inGap(x, z)) continue;
    spots.push({ x, z, yaw: hash01(k, 6, st) * Math.PI * 2, kind: 'tree', u });
  }
  return spots;
}

// Bigger areas: edgeSpots round a rectangle (`rect`, see rectAt). Each side
// gets its own count, so the pieces keep the style's spacing on a long side.
// Each spot carries (ox, oz), the way out of the ground, since "whichever axis
// it is furthest along" no longer says. No gaps, gates, props or arcs so far
// (the River, the Pines and the Moor have none); a style with `arcs` throws
// rather than draw the wrong thing. The wall keeps its gorse, as the square's.
const SIDE_OUT = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function edgeSpotsRect(/** @type {{ half: number, style: string, rect: import('../types/builder.js').Rect }} */ { half, style, rect }, /** @type {import('../types/builder.js').EdgeStyle} */ S, /** @type {number} */ st, /** @type {(x: number, z: number) => boolean} */ dry) {
  if (S.arcs || Array.isArray(S.trees)) throw new Error('horizonBand edge: a rect edge does not support arcs yet');
  const spots = /** @type {import('../types/builder.js').EdgeSpot[]} */ ([]);
  const sideLen = (/** @type {number} */ i, /** @type {number} */ s) => 2 * (s + (i % 2 === 0 ? rect.ez : rect.ex));
  const ring = (/** @type {number} */ s, /** @type {number} */ step) => [0, 1, 2, 3].map((i) => Math.max(1, Math.round(sideLen(i, s) / step)));
  const s0 = half + EDGE_OUT;
  const jitter = S.jitter ?? EDGE_JITTER;
  let k = 0;
  ring(s0, S.step ?? EDGE_STEP).forEach((count, side) => {
    for (let j = 0; j < count; j++, k++) {
      const u = (side + j / count) / 4;
      const [px, pz] = squarePoint(u);
      const [x, z] = rectAt(rect, px, pz, s0 + (hash01(k, 1, st) * 2 - 1) * jitter);
      if (!dry(x, z)) continue;
      const yaw = sideYaw(u) + (hash01(k, 2, st) - 0.5) * 0.1;
      const [ox, oz] = SIDE_OUT[side];
      // as the square edge: a corner first, then the wall's gorse every
      // third piece (k counts all the way round, as the square's does)
      let kind = 'piece';
      if (j === 0) kind = 'corner';
      else if (style === 'wall' && k % 3 === 0) kind = 'gorse';
      spots.push({ x, z, yaw, kind, u, ox, oz });
    }
  });
  if (S.trees === false) return spots;
  const tMid = half + (TREE_FROM + TREE_TO) / 2;
  k = 0;
  ring(tMid, TREE_STEP).forEach((count, side) => {
    for (let j = 0; j < count; j++, k++) {
      if (hash01(k, 3, st) < (S.treeSkip ?? TREE_SKIP)) continue;
      const u = (side + (j + 0.2 + 0.6 * hash01(k, 4, st)) / count) / 4;
      const [px, pz] = squarePoint(u);
      const [x, z] = rectAt(rect, px, pz, half + TREE_FROM + (TREE_TO - TREE_FROM) * hash01(k, 5, st));
      if (!dry(x, z)) continue;
      const [ox, oz] = SIDE_OUT[side];
      spots.push({ x, z, yaw: hash01(k, 6, st) * Math.PI * 2, kind: 'tree', u, ox, oz });
    }
  });
  return spots;
}

// Builds the edge's pieces (see edgeSpots) into `out`, a list of non-indexed
// geometries in world space, each already vertex-coloured. `groundAt(x, z)`
// is the band's own surface height there: every piece is seated on the
// lowest of it under its footprint, sunk EDGE_SINK.
// polish-shrubs: how far the hedge's and the mounds' normals are rounded, and
// the foot's share of the top's light (vertex colour, darker toward the
// ground). The walls, trees, reeds and saplings stay flat-faceted.
const HEDGE_SOFT = 0.6;
const HEDGE_CROWN = 0.72; // the top's share of the foot's depth
const MOUND_SOFT = 0.75;
const EDGE_FOOT = 0.68;
// polish-hedgesky: the hedge and scrub runs read as one mass, not a picket
// row of humps. Their height and green follow a slow noise along the
// perimeter (edgeNoise, a knot every HEDGE_KNOT pieces) rather than a roll
// per piece; scrub mounds are stretched MOUND_STRETCH along the edge so
// neighbours overlap (the valley between two is shallow), and about one
// piece in EDGE_LUMP_EVERY lifts one mound EDGE_LUMP_H taller and rounder,
// a bush standing out of the scrub.
const HEDGE_KNOT = 4;
const HEDGE_SLOW = 0.75; // the slow noise's share of a piece's height
const MOUND_STRETCH = 1.6;
const EDGE_LUMP_EVERY = 5.5;
const EDGE_LUMP_H = 1.3;
// A wrap-around value noise in [0, 1] on perimeter parameter u in [0, 1):
// `knots` knots round the ring, smoothstepped between.
function edgeNoise(/** @type {number} */ u, /** @type {number} */ knots, /** @type {number} */ seed) {
  const f = (((u % 1) + 1) % 1) * knots;
  const i = Math.floor(f);
  const t = smoothstep(0, 1, f - i);
  return hash01(i % knots, 5, seed) * (1 - t) + hash01((i + 1) % knots, 5, seed) * t;
}
function footLit(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ ht) {
  const p = g.attributes.position, c = g.attributes.color;
  for (let v = 0; v < p.count; v++) {
    const k = EDGE_FOOT + (1.1 - EDGE_FOOT) * smoothstep(0, ht, p.getY(v));
    c.setXYZ(v, c.getX(v) * k, c.getY(v) * k, c.getZ(v) * k);
  }
}
function buildEdge(/** @type {THREE.BufferGeometry[]} */ out, /** @type {import('../types/builder.js').Edge} */ edge, /** @type {number} */ salt, /** @type {number[][]} */ avoid, /** @type {(x: number, z: number) => number} */ groundAt) {
  const S = edgeStyle(edge.style);
  const st = salt + EDGE_SALT;
  const gaps = edge.gaps ?? [];
  const spots = edgeSpots(edge, salt, avoid);
  const isGreen = (/** @type {{ r: number, g: number }} */ c) => c.g > c.r * 1.2;
  const seat = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => Math.min(groundAt(x, z), groundAt(x + r, z), groundAt(x - r, z),
    groundAt(x, z + r), groundAt(x, z - r)) - EDGE_SINK;
  // Places a local-frame geometry at a spot, seated on the band under it
  // (`r` its footprint radius), and keeps it only if it is dry and, unless
  // it is the gate, has no green vertex inside a gap.
  //
  // polish-shrubs: each piece now carries its own normals, flat (one per
  // facet, exactly what flatShading drew) unless `soft` is given, when they
  // are pulled toward the piece's own round (softenFoliageNormals about
  // soft.c in the piece's frame): a hedge's clipped top and a scrub mound
  // read as leafy masses instead of green prisms. The mesh then shades from
  // these normals (see edgeMesh).
  const place = (/** @type {THREE.BufferGeometry} */ g0, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ r, { gate = false, soft = null } = /** @type {{ gate?: boolean, soft?: { s: number, r: number, c: number[] } | null }} */ ({})) => {
    const g = edgePart(g0);
    g.computeVertexNormals(); // non-indexed: flat
    if (soft) softenFoliageNormals(g, soft.s, soft.r, soft.c);
    g.rotateY(yaw);
    g.translate(x, seat(x, z, r), z);
    const p = g.attributes.position;
    const c = g.attributes.color;
    for (let v = 0; v < p.count; v++) {
      const vx = p.getX(v);
      const vz = p.getZ(v);
      if (avoid.length && waterClearance(avoid, vx, vz) < EDGE_VERTEX_DRY) return g.dispose();
      if (!gate && gaps.length && isGreen({ r: c.getX(v), g: c.getY(v) })
        && gaps.some((/** @type {import('../types/builder.js').Gap} */ gp) => Math.hypot(vx - gp.x, vz - gp.z) < gp.r)) return g.dispose();
    }
    out.push(g);
  };
  /** @type {<T>(list: T[], hv: number) => T} */ const pick = (list, hv) => list[Math.min(list.length - 1, Math.floor(hv * list.length))];
  let hutCount = 0;
  // polish-hedgesky: the slow noises along the run (see edgeNoise).
  const knots = Math.max(8, Math.round((8 * (edge.half + EDGE_OUT)) / ((S.step ?? EDGE_STEP) * HEDGE_KNOT)));
  const slowH = (/** @type {number | null | undefined} */ u) => edgeNoise(u ?? 0, knots, st + 31);
  const slowC = (/** @type {number | null | undefined} */ u) => edgeNoise(u ?? 0, Math.max(6, Math.round(knots * 0.6)), st + 37);

  spots.forEach((sp, k) => {
    const { x, z, yaw, kind } = sp;
    const h = (/** @type {number} */ i) => hash01(x, z, st + 10 + i);
    // The tangent along the ground's edge and the outward normal, in world xz.
    const tx = Math.cos(yaw);
    const tz = -Math.sin(yaw);
    const ox = sp.ox ?? (Math.abs(x) >= Math.abs(z) ? Math.sign(x) : 0);
    const oz = sp.oz ?? (Math.abs(x) >= Math.abs(z) ? 0 : Math.sign(z));
    const at = (/** @type {number} */ t, /** @type {number} */ nOut) => [x + tx * t + ox * nOut, z + tz * t + oz * nOut];

    if (kind === 'tree') {
      const crownCol = pick(S.crowns, h(0));
      const faces = (/** @type {number} */ salt2) => (/** @type {number} */ f) => shade(crownCol, 0.86 + 0.24 * hash01(f, k, st + salt2));
      const hh = (/** @type {number} */ i) => h(30 + i);
      if (S.tree === 'pine') {
        // A conifer: a short trunk and two stacked open cones, top under 5.5m.
        const r = 1.2 + 0.5 * h(3);
        const tall = 4.2 + 1.2 * h(4);
        const g = trunk(0.18, 1.4, shade(S.trunk, 0.9 + 0.2 * h(2)));
        place(g, x, z, yaw, r);
        place(cone(r, tall * 0.6, 6, faces(1), { y0: 0.8, a0: h(5) }), x, z, yaw, r);
        place(cone(r * 0.7, tall * 0.5, 6, faces(2), { y0: 0.8 + tall * 0.42, a0: h(6) + 0.5 }), x, z, yaw, r);
        return;
      }
      // A round tree: a trunk and one crown, top under 5m. The hedge's oaks
      // stand taller on their trunks; the Woods' trees are bushier and low.
      const oak = S.tree === 'oak';
      const TS = S.treeShape;
      if (TS) {
        // A style's own round tree (the River's marsh trees, the Moor's
        // hawthorns): its crown pushed `lean` downwind (+x in the world, so
        // the whole row bends one way) and the trunk's top leaning after it.
        const trunkH = TS.trunk[0] + TS.trunk[1] * h(1);
        const r = TS.r[0] + TS.r[1] * h(3);
        const ry = TS.ry * r;
        const lx = TS.lean * Math.cos(yaw);
        const lz = TS.lean * Math.sin(yaw);
        const tg = trunk(0.2, trunkH + 0.3 * ry, shade(S.trunk, 0.9 + 0.2 * h(2)));
        const tp = tg.attributes.position;
        for (let v = 0; v < tp.count; v++) {
          const f = Math.max(0, tp.getY(v)) / (trunkH + 0.3 * ry);
          tp.setXYZ(v, tp.getX(v) + 0.6 * lx * f, tp.getY(v), tp.getZ(v) + 0.6 * lz * f);
        }
        place(tg, x, z, yaw, r);
        place(crown(r, ry, trunkH + 0.85 * ry, faces(1), hh).translate(lx, 0, lz), x, z, yaw, r);
        return;
      }
      const trunkH = oak ? 1.8 + 0.6 * h(1) : 1.0 + 0.4 * h(1);
      const r = oak ? Math.min(1.6 + 0.5 * h(3), (5 - trunkH) / 1.5) : 1.6 + 0.8 * h(3);
      const ry = Math.min(0.85 * r, (5 - trunkH) / 1.85);
      place(trunk(oak ? 0.28 : 0.24, trunkH + 0.3 * ry, shade(S.trunk ?? 0x5e4632, 0.9 + 0.2 * h(2))), x, z, yaw, r);
      place(crown(r, ry, trunkH + 0.85 * ry, faces(1), hh), x, z, yaw, r);
      return;
    }

    if (kind === 'gate') {
      // A five-bar field gate in two leaves across the gap, posts at the ends
      // and in the middle, the whole of it gateH (1.1m) tall at most. Brown,
      // so it reads as wood and not hedge.
      const span = 2 * /** @type {number} */ (sp.r);
      const wood = (/** @type {number} */ i) => shade(S.gate, 0.88 + 0.22 * hash01(i, k, st + 3));
      // Not seated like the rest (the gate stands on the flat stretch), but
      // held to the same per-vertex water clearance.
      const put = (/** @type {THREE.BufferGeometry} */ g) => {
        const gx = edgePart(g);
        gx.computeVertexNormals(); // flat, like every piece (see place)
        gx.rotateY(yaw);
        gx.translate(x, -BAND_SINK, z);
        const p = gx.attributes.position;
        if (avoid.length) {
          for (let v = 0; v < p.count; v++) {
            if (waterClearance(avoid, p.getX(v), p.getZ(v)) < EDGE_VERTEX_DRY) return gx.dispose();
          }
        }
        out.push(gx);
      };
      const post = (/** @type {number} */ t, /** @type {number} */ i) => {
        const g = new THREE.BoxGeometry(0.16, S.gateH, 0.16);
        g.translate(t, S.gateH / 2, 0);
        paintGeo(g, () => wood(i));
        put(g);
      };
      post(-span / 2 + 0.08, 0);
      post(0, 1);
      post(span / 2 - 0.08, 2);
      const leaf = span / 2 - 0.16;
      for (const side of [-1, 1]) {
        const cxl = side * (span / 4);
        for (let i = 0; i < 5; i++) {
          const rail = new THREE.BoxGeometry(leaf, 0.07, 0.05);
          rail.translate(cxl, 0.22 + i * 0.2, 0);
          paintGeo(rail, () => wood(3 + i));
          put(rail);
        }
        const rise = 0.8;
        const brace = new THREE.BoxGeometry(Math.hypot(leaf, rise), 0.07, 0.05);
        brace.rotateZ(side * Math.atan2(rise, leaf));
        brace.translate(cxl, 0.62, 0.03);
        paintGeo(brace, () => wood(9));
        put(brace);
      }
      return;
    }

    if (kind === 'hut' || kind === 'chair') {
      // The area's own props, each all-or-nothing (one geometry, so the
      // per-vertex water check keeps or drops the whole of it). Huts take
      // the style's pastel pairs in turn, so a row never repeats a colour.
      const parts = kind === 'hut'
        ? beachHut(S.huts[(hutCount++) % S.huts.length], S.trim, h)
        : lifeguardChair(S.chair, S.chairRed, h);
      const g = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
      place(g, x, z, yaw, kind === 'hut' ? 1.2 : 0.9);
      return;
    }

    if (edge.style === 'dune') {
      // Marram: S.tufts tufts a piece (one more at a corner, one fewer at a
      // post), each S.blades single-triangle blades fanned out from one root
      // and arching away from it, every blade wound to face in toward the
      // area like the reeds'. A 'post' spot also gets two weathered grey
      // sand-fence posts with a rope sagging between them.
      const nT = kind === 'corner' ? S.tufts + 1 : kind === 'post' ? S.tufts - 1 : S.tufts;
      const tris = [];
      const tones = /** @type {number[]} */ ([]);
      for (let q = 0; q < nT; q++) {
        const hq = (/** @type {number} */ j) => h(30 + 40 * q + j);
        const tc = nT === 1 ? (hq(0) - 0.5) * 1.2 : ((q + 0.5) / nT - 0.5) * S.step + (hq(0) - 0.5) * 0.6;
        const [cx, cz] = at(tc, (hq(1) - 0.5) * 1.0);
        const tall = 0.8 + 0.4 * hq(2);
        const tone = pick(S.greens, hq(3));
        for (let i = 0; i < S.blades; i++) {
          const hb = (/** @type {number} */ j) => hq(4 + 5 * i + j);
          // Around the root, mostly across the line (a blade turned edge-on
          // to the camera vanishes), leaning out from the root.
          const ang = ((i + 0.5) / S.blades - 0.5) * Math.PI * 1.1 + (hb(0) - 0.5) * 0.3;
          const dx = tx * Math.sin(ang) - ox * Math.cos(ang) * 0.35;
          const dz = tz * Math.sin(ang) - oz * Math.cos(ang) * 0.35;
          const w = S.wMin + (S.wMax - S.wMin) * hb(1);
          const ht = Math.min(S.max, (S.hMin + (S.hMax - S.hMin) * hb(2)) * tall);
          const lean = 0.15 + 0.35 * hb(3);
          const bx = cx - x + dx * 0.08;
          const bz = cz - z + dz * 0.08;
          tris.push([
            [bx - tx * w / 2, 0, bz - tz * w / 2],
            [bx + tx * w / 2, 0, bz + tz * w / 2],
            [bx + dx * lean, ht, bz + dz * lean],
          ]);
          tones.push(i % 3 === 2 ? pick(S.greens, hb(4)) : tone);
        }
      }
      const g = facetGeo(tris, (/** @type {number} */ f) => shade(tones[f], 0.86 + 0.26 * hash01(f, k, st + 21)), [ox * 1e3, 0.4, oz * 1e3]);
      if (kind !== 'post') {
        place(g, x, z, 0, 1.8);
        return;
      }
      // The posts, 1.8m apart along the line just inside the tufts, each
      // leaning its own way, and the rope between their tops.
      const parts = [g];
      const tops = [];
      for (const side of [-1, 1]) {
        const hp = (/** @type {number} */ j) => h(70 + 6 * (side + 1) + j);
        const [px2, pz2] = at(side * 0.9, -0.35);
        const ph = S.postH * (0.82 + 0.18 * hp(0));
        const top = [px2 - x + (hp(1) - 0.5) * 0.12, ph, pz2 - z + (hp(2) - 0.5) * 0.12];
        tops.push(top);
        parts.push(beam([px2 - x, -0.2, pz2 - z], top, 0.11, shade(pick(S.post, hp(3)), 0.9 + 0.15 * hp(4))));
      }
      const sag = 0.2 + 0.1 * h(80);
      const mid = [(tops[0][0] + tops[1][0]) / 2, (tops[0][1] + tops[1][1]) / 2 - sag, (tops[0][2] + tops[1][2]) / 2];
      // Two flat 5cm ribbon segments a little under the post tops.
      const rope = [];
      const dn = (/** @type {number[]} */ p, /** @type {number} */ d) => [p[0], p[1] - d, p[2]];
      for (const [a, c] of [[tops[0], mid], [mid, tops[1]]]) {
        rope.push([dn(a, 0.06), dn(c, 0.06), dn(c, 0.11)], [dn(a, 0.06), dn(c, 0.11), dn(a, 0.11)]);
      }
      const ropeCol = shade(S.rope, 0.95 + 0.1 * h(81));
      parts.push(facetGeo(rope, () => ropeCol, [ox * 1e3, 0.4, oz * 1e3]));
      const all = mergeGeometries(parts, false);
      for (const p of parts) p.dispose();
      place(all, x, z, 0, 1.8);
      return;
    }

    if (edge.style === 'hedge') {
      // Clipped privet: a box along the edge, its top corners lifted a little
      // so it reads clipped by hand rather than extruded. A corner is square.
      const corner = kind === 'corner';
      const hh = S.hMin + (S.hMax - S.hMin) * (HEDGE_SLOW * slowH(sp.u) + (1 - HEDGE_SLOW) * h(0));
      let a = corner ? -1.0 : -S.len / 2;
      let bEnd = corner ? 1.0 : S.len / 2;
      const depth = corner ? 2.0 : S.depth;
      // Trim the piece where it would run into a gap (the gate fills it).
      for (const gp of gaps) {
        const dx = gp.x - x;
        const dz = gp.z - z;
        const gt = dx * tx + dz * tz;
        const gn = Math.abs(dx * ox + dz * oz);
        const across = Math.max(0, gn - depth / 2);
        if (across >= gp.r) continue;
        const w = Math.sqrt(gp.r * gp.r - across * across) + 0.05;
        if (gt >= 0) bEnd = Math.min(bEnd, gt - w);
        else a = Math.max(a, gt + w);
      }
      if (bEnd - a < 0.8) return;
      const len = bEnd - a;
      const g = dropBottom(new THREE.BoxGeometry(len, hh, depth));
      g.translate((a + bEnd) / 2, hh / 2, 0);
      const p = g.attributes.position;
      const midX = (a + bEnd) / 2;
      for (let v = 0; v < p.count; v++) {
        if (p.getY(v) > hh * 0.75) {
          const lx = Math.round(p.getX(v) * 100);
          const lz = Math.round(p.getZ(v) * 100);
          p.setY(v, p.getY(v) + S.lift * hash01(lx, lz, st + k));
          // polish-shrubs: the top drawn in (narrower across, a little in
          // from each end), so with the rounded normals the hedge's crown
          // reads soft and clipped rather than a sharp-edged block
          p.setZ(v, p.getZ(v) * HEDGE_CROWN);
          p.setX(v, p.getX(v) + Math.sign(midX - p.getX(v)) * 0.12);
        }
      }
      // polish-shrubs: the green drifts between the style's greens (not a
      // pick of two), a lit top over a darker foot, and normals rounded
      // over the top so the run reads as one clipped hedge, not blocks.
      const green = new THREE.Color(S.greens[0]).lerp(new THREE.Color(S.greens[S.greens.length - 1]), h(1));
      const light = 0.92 + 0.14 * h(2);
      paintGeo(g, (/** @type {number} */ v, /** @type {number} */ vx, /** @type {number} */ vy, /** @type {number} */ vz) => green.clone().multiplyScalar(light * (0.95 + 0.1 * hash01(Math.round(vx * 100), Math.round(vz * 100), st + 7))
        * (EDGE_FOOT + (1.1 - EDGE_FOOT) * smoothstep(0, hh, vy))));
      place(g, x, z, yaw, Math.max(Math.abs(a), Math.abs(bEnd)),
        { soft: { s: HEDGE_SOFT, r: 0.5, c: [(a + bEnd) / 2, hh * 0.3, 0] } });
      return;
    }

    if (edge.style === 'wall') {
      // Dry-stone: one block per spot, a little longer than the spacing so
      // the run is unbroken, in two greys (a course each) under paler
      // capstones; a corner is two blocks crossed. Every third piece a gorse
      // mound grows against its inner face (where the kids see it, and on
      // the ground rather than over the wall), a few of its faces in flower.
      const blocks = kind === 'corner' ? [0, Math.PI / 2] : [0];
      blocks.forEach((turn, i) => {
        const hi = (/** @type {number} */ j) => h(20 + 16 * i + j);
        const L = S.step + 0.2 + 0.15 * hi(13);
        const hMid = S.hMin + (S.hMax - S.hMin) * hi(14);
        const g0 = pick(S.greys, hi(15));
        const g1 = S.greys[(S.greys.indexOf(g0) + 1 + Math.floor(hi(10) * 2)) % S.greys.length];
        const g = wallBlock(L, 0.62, 0.46, hMid, g0, g1, S.cap, hi);
        place(g, x, z, yaw + turn + (h(13 + i) - 0.5) * 0.04, L / 2);
      });
      if (kind === 'gorse') {
        const r = S.rMin + (S.rMax - S.rMin) * h(15);
        // Ten faces are too few for flowers of their own (a yellow face is a
        // yellow tent), so the bloom is a tint: a few faces, and the top,
        // part-way to yellow.
        const g = mound(r, S.gorseH * (0.85 + 0.3 * h(16)), (/** @type {number} */ f) => shade(S.gorse, 0.88 + 0.22 * hash01(f, k, st + 19))
          .lerp(new THREE.Color(S.bloom), f >= 9 || hash01(f, k, st + 17) < 0.25 ? 0.25 + 0.2 * hash01(f, k, st + 18) : 0),
        (/** @type {number} */ i) => h(40 + i));
        const gh = S.gorseH * (0.85 + 0.3 * h(16));
        footLit(g, gh);
        const [wx, wz] = at((h(17) - 0.5) * 0.8, -(0.25 + 0.8 * r));
        place(g, wx, wz, yaw, r, { soft: { s: MOUND_SOFT, r: 0.6, c: [0, gh * 0.2, 0] } });
      }
      return;
    }

    if (edge.style === 'reeds') {
      // A reed bed: single-triangle blades, each turned to face in toward the
      // area (the camera is always inside the bounds, looking out, so a
      // blade's back is never seen), at hashed lean, height and angle across
      // the line. One triangle a blade, S.blades a piece, a third more at a
      // corner. (Open cones read as a row of tents.)
      const count = kind === 'corner' ? Math.round(S.blades * 1.33) : S.blades;
      const tris = [];
      const tones = /** @type {number[]} */ ([]);
      for (let i = 0; i < count; i++) {
        const hb = (/** @type {number} */ j) => h(30 + 7 * i + j);
        const t = kind === 'corner' ? (hb(0) - 0.5) * 1.6 : ((i + 0.5) / count - 0.5) * S.step + (hb(0) - 0.5) * 0.3;
        const nOut = (hb(1) - 0.5) * 0.8 + (kind === 'corner' ? (hb(6) - 0.5) * 1.2 : 0);
        const [bx, bz] = at(t, nOut);
        // The blade's base runs across at up to ~29 degrees off the line: a
        // blade is one-sided, so turned further it vanishes edge-on from an
        // oblique camera.
        const turn = (hb(2) - 0.5) * 1.0;
        const ax = tx * Math.cos(turn) + ox * Math.sin(turn);
        const az = tz * Math.cos(turn) + oz * Math.sin(turn);
        const w = S.wMin + (S.wMax - S.wMin) * hb(3);
        const ht = S.hMin + (S.hMax - S.hMin) * hb(4);
        const lean = (hb(5) - 0.5) * 0.5;
        tris.push([
          [bx - x - ax * w / 2, 0, bz - z - az * w / 2],
          [bx - x + ax * w / 2, 0, bz - z + az * w / 2],
          [bx - x + ax * lean, ht, bz - z + az * lean],
        ]);
        tones.push(pick(S.greens, hash01(i, k, st + 22)));
      }
      // Wound away from a point far outside: toward the area, that is.
      const g = facetGeo(tris, (/** @type {number} */ f) => shade(tones[f], 0.84 + 0.3 * hash01(f, k, st + 21)), [ox * 1e3, 0.4, oz * 1e3]);
      place(g, x, z, 0, 1.6);
      return;
    }

    // Scrub and pine scrub: two overlapping mounds per piece (pieces every
    // S.step), three at a corner; the pine scrub's every fourth piece also
    // has a sapling. polish-hedgesky: the mounds lie along the edge,
    // stretched so they overlap, their height and green on the run's slow
    // noise (see edgeNoise), now and then one a taller lump.
    const count = kind === 'corner' ? 3 : 2;
    const nH = slowH(sp.u);
    const runGreen = new THREE.Color(S.greens[0]).lerp(new THREE.Color(S.greens[S.greens.length - 1]), slowC(sp.u));
    const lump = kind !== 'corner' && h(26) < 1 / EDGE_LUMP_EVERY ? (h(27) < 0.5 ? 0 : 1) : -1;
    for (let i = 0; i < count; i++) {
      const isLump = i === lump;
      const r = (S.rMin + (S.rMax - S.rMin) * (0.5 * nH + 0.5 * h(1 + i))) * (isLump ? 1.1 : 1);
      const ht = Math.min((S.hMin + (S.hMax - S.hMin) * (HEDGE_SLOW * nH + (1 - HEDGE_SLOW) * h(4 + i)))
        * (isLump ? EDGE_LUMP_H : 1), S.max - 0.1);
      const stretch = isLump ? 1.15 : MOUND_STRETCH;
      const tone = runGreen.clone().multiplyScalar(0.96 + 0.08 * h(7 + i));
      const g = mound(r, ht, (/** @type {number} */ f) => tone.clone().multiplyScalar(0.95 + 0.1 * hash01(f, k * 3 + i, st + 21)), (/** @type {number} */ j) => h(30 + 12 * i + j));
      g.scale(stretch, 1, 1);
      const t = kind === 'corner' ? (i - 1) * 0.6 : (i - 0.5) * 1.4 + (h(11 + i) - 0.5) * 0.3;
      const nOut = kind === 'corner' ? (i === 1 ? 0.6 : 0) : (h(14 + i) - 0.5) * 0.3;
      const [wx, wz] = at(t, nOut);
      footLit(g, ht);
      const turn = kind === 'corner' ? h(17 + i) * Math.PI : (h(17 + i) - 0.5) * 0.3;
      place(g, wx, wz, yaw + turn, r * stretch, { soft: { s: MOUND_SOFT, r: 0.6, c: [0, ht * 0.2, 0] } });
    }
    if (kind === 'sapling') {
      const { r, h: ch, sides } = S.sapling;
      const col = pick(S.greens, h(22));
      const g = cone(r, ch, sides, (/** @type {number} */ f) => shade(col, 0.9 + 0.16 * hash01(f, k, st + 23)),
        { lx: (h(20) - 0.5) * 0.1, lz: (h(21) - 0.5) * 0.1, a0: h(24) * 2 });
      const [wx, wz] = at((h(25) - 0.5) * 1.2, 0.5);
      place(g, wx, wz, 0, r);
    }
  });
}

// The ground's edge as its own mesh (see THE GROUND'S EDGE above), a child of
// the band: the band has the identity transform, so the child's world-space
// vertices are where they are drawn. A child, because everything that treats
// the band specially finds it there and leaves it alone: mergeprops skips
// every top-level mesh (and a mesh with children), the contact shadows scan
// top-level children only and rule the band out by its size, the shadow
// sweep traverses into it and skips it for userData.noCast, and dusk tints
// it with the band for userData.duskTint (render/dusk.js). Every geometry,
// the mesh and its material are made under their own uuid stream, so the
// area builds' pinned Math.random draw counts do not move.
export function edgeMesh(/** @type {import('../types/builder.js').Edge} */ edge, /** @type {number} */ salt, /** @type {number[][]} */ avoid, /** @type {(x: number, z: number) => number} */ groundAt) {
  return withLocalUuids(`band-edge-${salt}`, () => {
    const out = /** @type {THREE.BufferGeometry[]} */ ([]);
    buildEdge(out, edge, salt, avoid, groundAt);
    const geo = out.length === 1 ? out[0]
      : out.length ? mergeGeometries(out, false) : new THREE.BufferGeometry();
    if (out.length > 1) for (const p of out) p.dispose();
    geo.computeBoundingSphere();
    // polish-shrubs: shaded from the pieces' own normals (flat for walls,
    // trees and reeds, rounded for hedges and mounds; see buildEdge's place)
    const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true }));
    mesh.name = 'horizonEdge';
    mesh.userData.noCast = true;
    mesh.userData.duskTint = true;
    // It rings the camera like the band does, so culling it can only cost.
    mesh.frustumCulled = false;
    return mesh;
  });
}
