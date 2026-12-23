// =============================================================================
// THE NIGHT MARKET'S NATURE CORNERS (beauty pass). Five small natural scenes at the cat's height, close beside the lanes, each one composed group (a big thing, middle things, a few tiny finds):
//   the WATER JAR   a tall dark-glazed rain jar against the gate lane's west wall, moss painted up from its foot, a fern in its mouth and one at its foot, a snail on the foot stone, two fallen longan fruit;
//   the FALLEN POT  a big terracotta pot on its side against the east wall, mouth to the lane, a fern growing out of it, spilled soil, moss painted on its shaded belly, a snail on its rim;
//   the TREE'S BED  a half ring of mossy stones round the lantern tree's foot (the side away from where she stands), two ferns, three small mushrooms, a snail;
//   the STUMP       a chopping-block stump at the steam lane's east wall, growth rings on its top, bark and moss painted on the flank, three bracket fungi on the lane side, a fern at its foot;
//   the MORTAR      an old stone grinding mortar in the gap between two noodle stalls, moss painted into its stone, a fern in its bowl, two pebbles and a snail.
// TRUE TO PLACE: a warm, damp, lamp-lit town in East or Southeast Asia: glazed rain jars, clay pots, chopping stumps and stone mortars truly stand along market lanes, and damp wall feet there grow ferns, moss, bracket fungi and small snails.
// Nothing sacred, no real brand, no words, no food, no animal product. The ferns are the shared plant kit's (docs/nature-kit/plants.md: makeFern at its own size, one draw call); everything else is ONE merged mesh of vertex-coloured triangles
// (moss is painted into the surface by colour, never lumps). The big things stand where the lane walls' colliders already are (no new collider, no light). Seeded: hash01 of the spot, no random number, no clock; the ferns sway with the walk's own
// clock and hold a still frame under reduced motion. LOW draws the big things and about half of the whole, the kit halves the ferns; LITE draws none. Part of the lazy stage (nightmarketlife.js).
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { makeFern } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import * as P from './nightmarketplan.js';

/** The triangle ceiling for the merged mesh and the ferns together (a test holds it). */
export const CORNERS_MAX_TRIS = 2500;
const SEED = 53;
const MOSS = [0x3f5a2a, 0x4c6a30, 0x38502a], STONE = [0x6e666a, 0x7a706c, 0x625e5a], SOIL = 0x3a2c24;
const FERN_GREENS = [0x4f9a48, 0x5aa44e, 0x469044];

/** @typedef {{ x: number, z: number, y?: number, scale?: number, yaw?: number }} FernSpot */
/** @type {readonly Readonly<{ id: string, x: number, z: number }>[]} */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'log', x: -3.12, z: 26.2 }),
  Object.freeze({ id: 'rock', x: 3.0, z: 26.0 }),
  Object.freeze({ id: 'bed', x: P.LANTERN_TREE.x, z: P.LANTERN_TREE.z }),
  Object.freeze({ id: 'stump', x: -11.1, z: -3.2 }),
  Object.freeze({ id: 'basin', x: 6.0, z: 2.85 }),
]);
const at = (/** @type {string} */ id) => /** @type {{ x: number, z: number }} */ (CORNERS.find((c) => c.id === id));

/** Where the ferns stand (the kit's own size or a little under it, never over): at the ends and feet of the big things. */
export function fernSpots() {
  const l = at('log'), r = at('rock'), b = at('bed'), s = at('stump'), m = at('basin');
  /** @type {FernSpot[]} */
  const out = [
    { x: l.x + 0.05, z: l.z - 1.15, scale: 0.9, yaw: 0.4 }, { x: l.x + 0.1, z: l.z + 1.2, scale: 0.8, yaw: 2.1 }, // the log: one at each end
    { x: r.x - 0.1, z: r.z + 0.85, scale: 0.9, yaw: 3.3 }, // the rock: at its foot
    { x: b.x + 0.85 * Math.cos(0.45), z: b.z + 0.85 * Math.sin(0.45), scale: 0.9, yaw: 1 }, { x: b.x + 0.85 * Math.cos(2.7), z: b.z + 0.85 * Math.sin(2.7), scale: 0.8, yaw: 4 }, // the bed: a fern on each flank, in view from the main lane
    { x: s.x - 0.1, z: s.z + 0.62, scale: 0.8, yaw: 5.2 }, // the stump
    { x: m.x, z: m.z, y: 0.22, scale: 0.65, yaw: 0.9 }, // the basin's bowl
  ];
  return out;
}

// ---- the mesh builder: lathes, rocks, brackets, snails; vertex colours, one indexed geometry -----------------------------------------------------------------------
/** @typedef {{ pos: number[], col: number[], idx: number[], marks: number[] }} Acc */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (/** @type {number} */ hex, k = 1) => { _c.setHex(hex); return [_c.r * k, _c.g * k, _c.b * k]; };
const smooth = (/** @type {number} */ t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** A solid of revolution: `rings` are [radius, height] bottom to top; `colour(u, v, i)` gives [r, g, b] (u the turn 0..1, v the ring 0..1); placed at (x, y, z), turned by yaw/pitch/roll and scaled by (sx, 1, sz). The first ring may be 0 (a point). Optionally closed on top with a disc of `cap` colour at the last ring. */
function lathe(/** @type {Acc} */ a, /** @type {number[][]} */ rings, /** @type {number} */ seg, /** @type {(u: number, v: number, i: number) => number[]} */ colour, /** @type {{ x: number, y: number, z: number, yaw?: number, pitch?: number, roll?: number, sx?: number, sz?: number, k?: number, jit?: number, seed?: number, cap?: number }} */ o) {
  _e.set(o.pitch ?? 0, o.yaw ?? 0, o.roll ?? 0, 'YXZ'); _q.setFromEuler(_e); _s.set((o.sx ?? 1) * (o.k ?? 1), o.k ?? 1, (o.sz ?? 1) * (o.k ?? 1)); _m.compose(_v.set(o.x, o.y, o.z), _q, _s);
  const base = a.pos.length / 3, jit = o.jit ?? 0, sd = o.seed ?? 0;
  rings.forEach(([r, h], i) => {
    for (let j = 0; j < seg; j++) {
      const t = (j / seg) * Math.PI * 2, k = 1 + (hash01(j + sd, i, 71) - 0.5) * jit, w = i === 0 || i === rings.length - 1 ? 1 : k;
      _v.set(Math.cos(t) * r * w, h, Math.sin(t) * r * w).applyMatrix4(_m);
      a.pos.push(_v.x, _v.y, _v.z); a.col.push(...colour(j / seg, i / (rings.length - 1), i));
    }
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < seg; j++) {
    const p = base + i * seg + j, q = base + i * seg + ((j + 1) % seg), p2 = p + seg, q2 = q + seg;
    if (rings[i][0] > 1e-5) a.idx.push(p, p2, q); // outward (see the winding note in the file's history: a, c, b)
    if (rings[i + 1][0] > 1e-5) a.idx.push(q, p2, q2);
  }
  if (o.cap !== undefined) { // a closed top: a disc at the last ring in the cap colour (a dark opening, a soil bed)
    const [r, h] = rings[rings.length - 1], c0 = a.pos.length / 3;
    _v.set(0, h, 0).applyMatrix4(_m); a.pos.push(_v.x, _v.y, _v.z); a.col.push(...rgb(o.cap));
    for (let j = 0; j < seg; j++) { const t = (j / seg) * Math.PI * 2; _v.set(Math.cos(t) * r, h, Math.sin(t) * r).applyMatrix4(_m); a.pos.push(_v.x, _v.y, _v.z); a.col.push(...rgb(o.cap, 0.9)); }
    for (let j = 0; j < seg; j++) a.idx.push(c0, c0 + 1 + ((j + 1) % seg), c0 + 1 + j);
  }
}

/** The colour of a surface with moss PAINTED in: moss by height (more near the foot, more on the shaded side `side`), broken up by a seeded wobble, soft at its edge. */
function painted(/** @type {number} */ base, /** @type {number} */ amount, /** @type {number} */ side, /** @type {number} */ seed, /** @type {number} */ tone = 1) {
  const b = rgb(base, tone);
  return (/** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ i) => {
    const n = hash01(Math.floor(u * 24) + seed, Math.floor(v * 6), 17) * 0.55 + hash01(Math.floor(u * 8) + seed, i, 19) * 0.45;
    const facing = 0.5 + 0.5 * Math.cos((u - side) * Math.PI * 2);
    const w = smooth((amount * (1 - v) * (0.35 + 0.9 * facing) + (n - 0.5) * 0.9 - 0.34) * 3.5);
    return mix(b, rgb(MOSS[Math.floor(n * 2.99)], 0.85 + n * 0.3), w);
  };
}

/** A low rock: a squat lump, jittered, painted with moss on its shaded side (30 triangles). */
function rock(/** @type {Acc} */ a, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ seed, /** @type {number} */ moss, /** @type {number} */ tone = STONE[seed % 3]) {
  lathe(a, [[r * 0.85, -0.03], [r, h * 0.5], [r * 0.5, h]], 6, painted(tone, moss, 0.25, seed), { x, y: 0, z, yaw: hash01(seed, 3, 5) * 6, sx: 1.1, sz: 0.9, jit: 0.3, seed, cap: moss > 0 ? 0x667050 : tone });
}
/** A bracket fungus: a half-round shelf on a trunk, cream at the rim, brown in the middle, tilted a little down at its outer edge. (`yaw` is the way it points out.) */
function bracket(/** @type {Acc} */ a, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ r) {
  const c = Math.cos(yaw), s = Math.sin(yaw), base = a.pos.length / 3, N = 5;
  const put = (/** @type {number} */ f, /** @type {number} */ l, /** @type {number} */ dy, /** @type {number[]} */ col) => { a.pos.push(x + c * f - s * l, y + dy, z + s * f + c * l); a.col.push(...col); };
  put(0, 0, 0.012, rgb(0x8a6a44)); // 0: the root, on the trunk
  for (let k = 0; k <= N; k++) { const t = -Math.PI / 2 + (k / N) * Math.PI; put(r * Math.cos(t), r * Math.sin(t) * 1.15, -0.012 - 0.5 * r * Math.cos(t) * 0.25, rgb(k % 2 ? 0xe8dcc0 : 0xdccfae)); } // 1..N+1: the rim
  for (let k = 0; k <= N; k++) { const t = -Math.PI / 2 + (k / N) * Math.PI; put(r * 0.55 * Math.cos(t), r * 0.6 * Math.sin(t), 0.02 - 0.2 * r * Math.cos(t), rgb(0x9a7248)); } // N+2..: the darker middle ring, a little higher
  const rim = (/** @type {number} */ k) => base + 1 + k, mid = (/** @type {number} */ k) => base + N + 2 + k;
  for (let k = 0; k < N; k++) {
    a.idx.push(rim(k), mid(k + 1), mid(k), rim(k), rim(k + 1), mid(k + 1)); // the lit outer ring of the top
    a.idx.push(base, mid(k), mid(k + 1)); // the browner middle
    a.idx.push(rim(k), base, rim(k + 1)); // the pale underside (facing down)
  }
  a.idx.push(base, mid(N), rim(N), base, rim(0), mid(0)); // the two flanks
}
/** A snail about 6 cm long (44 triangles): a banded shell on a pale, long, low body, turned by yaw. */
function snail(/** @type {Acc} */ a, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  lathe(a, [[0.03, y - 0.002], [0.035, y + 0.02], [0.016, y + 0.04]], 5, (u, v, i) => rgb(i === 1 ? 0xe0c898 : 0x9a6a3a, 0.95), { x: x - c * 0.01, y: 0, z: z - s * 0.01, yaw, sz: 0.85, cap: 0x8a5a30 }); // the shell, on the body's back
  lathe(a, [[0.018, y - 0.004], [0.017, y + 0.014], [0.0, y + 0.02]], 4, () => rgb(0xc8b8a0), { x: x + c * 0.03, y: 0, z: z + s * 0.03, yaw, sx: 2.1, sz: 0.9 }); // the body, long and low
}

/** The whole mesh: the big things first (what LOW keeps), then the middle things and the tiny finds. `cut` marks where a whole piece ends. */
export function buildCorners() {
  /** @type {Acc} */
  const a = { pos: [], col: [], idx: [], marks: [] };
  const l = at('log'), r = at('rock'), b = at('bed'), s = at('stump'), m = at('basin');
  const tri = () => a.idx.length / 3, cut = () => { a.marks.push(tri()); }; // `cut` marks where a whole piece or group ends (LOW stops at one)
  // -- the fallen log: a trunk lying along the wall (the Granite way), cut ends, bark painted dark, moss painted over its top and wall side, bracket fungi on the lane side --------------------------------------
  lathe(a, [[0.0, 0.0], [0.12, 0.02], [0.15, 0.25], [0.15, 0.8], [0.14, 1.4], [0.13, 1.82], [0.1, 1.9], [0.0, 1.92]], 8, (u, v, i) => (i === 0 || i >= 6 ? rgb(0xb89a6c, 0.9) : mix(mix(rgb(0x5a4332), rgb(0x3c2c22), hash01(Math.floor(u * 16), Math.floor(v * 5), 9)), painted(0x5a4332, 0.95, 0.5, 3)(u, v, i), 0.85)), { x: l.x, y: 0.135, z: l.z + 0.96, pitch: -Math.PI / 2, jit: 0.1, seed: 3 }); cut();
  // -- the mossy boulder: a long low stone against the wall with a smaller one beside it, moss painted into the stone ---------------------------------------------------------------------------------------------------
  lathe(a, [[0.5, -0.04], [0.62, 0.1], [0.52, 0.22], [0.3, 0.27]], 9, painted(0x7a706c, 0.95, 0.5, 4), { x: r.x, y: 0, z: r.z, sz: 1.5, jit: 0.15, seed: 4, cap: 0x667050 }); cut();
  lathe(a, [[0.26, -0.03], [0.33, 0.07], [0.22, 0.16]], 7, painted(0x625e5a, 0.8, 0.4, 5), { x: r.x - 0.55, y: 0, z: r.z - 0.95, jit: 0.15, seed: 5, cap: 0x667050 }); cut();
  // -- the stump: a cut-low trunk with a flared root foot, bark painted dark, moss up the shaded flank, growth rings on its top ------------------------------------------------------------------------------------
  lathe(a, [[0.52, -0.03], [0.44, 0.1], [0.42, 0.25], [0.38, 0.28]], 10, (u, v, i) => { const bark = mix(rgb(0x5a4332), rgb(0x3c2c22), hash01(Math.floor(u * 20), 3, 9)); return i >= 3 ? rgb(0xb89a6c) : mix(bark, painted(0x5a4332, 0.8, 0.5, 6)(u, v, i), 0.8); }, { x: s.x, y: 0, z: s.z, jit: 0.1, seed: 6, cap: 0xa88a5c });
  lathe(a, [[0.22, 0.28], [0.13, 0.28]], 10, (u, v, i) => rgb(i ? 0x7a5c3c : 0xc8a874), { x: s.x, y: 0.0015, z: s.z }); cut(); // the inner growth ring: a second tone on the cut top
  // -- the basin: a low stone bowl, moss painted into its stone, a dark soil bed inside ---------------------------------------------------------------------------------------------------------------------------------
  lathe(a, [[0.3, -0.02], [0.46, 0.1], [0.5, 0.25], [0.37, 0.26], [0.3, 0.2]], 10, painted(0x7a706c, 0.7, 0.5, 8, 0.95), { x: m.x, y: 0, z: m.z, jit: 0.05, seed: 8, cap: SOIL }); cut();
  // -- the tree's bed: a half ring of mossy stones on the side away from her (north), the middle one first so LOW keeps a whole stone ----------------------------------------------------------
  /** @type {number[]} */ const bedStone = [0, 0, 0];
  for (const k of [0, 5, 1, 4, 2]) { const t = [0.1, 0.45, 0.8, 2.35, 2.7, 3.05][k], r = 1.18 + (hash01(k, 1, 11) - 0.5) * 0.14, sx = b.x + Math.cos(t) * r, sz = b.z + Math.sin(t) * r, sh = 0.2 + hash01(k, 3, 11) * 0.06; rock(a, sx, sz, 0.22 + hash01(k, 2, 11) * 0.07, sh, 10 + k, 0.8); cut(); if (k === 0) { bedStone[0] = sx; bedStone[1] = sh; bedStone[2] = sz; } }
  // -- the middle things: pebbles by the basin, a small stone by the rock ------------------------------------------------------------------------------------------------------------------------------------
  for (let k = 0; k < 2; k++) { rock(a, m.x - 0.66 + k * 1.32, m.z - 0.25 + k * 0.25, 0.09, 0.07, 30 + k, 0.3); cut(); } // two pebbles
  // -- the tiny finds ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  bracket(a, s.x - 0.43, 0.2, s.z + 0.05, Math.PI, 0.2); bracket(a, s.x - 0.41, 0.15, s.z - 0.2, Math.PI * 1.15, 0.15); bracket(a, s.x - 0.43, 0.1, s.z + 0.3, Math.PI * 0.9, 0.12); cut(); // three brackets on the stump's lane side
  bracket(a, l.x + 0.13, 0.17, l.z - 0.45, 0, 0.13); bracket(a, l.x + 0.14, 0.1, l.z + 0.1, 0.2, 0.17); bracket(a, l.x + 0.13, 0.19, l.z + 0.55, -0.2, 0.1); cut(); // three on the log's lane side
  snail(a, l.x, 0.28, l.z + 0.35, 0.6); cut(); snail(a, r.x + 0.05, 0.27, r.z + 0.1, 2.7); cut(); snail(a, bedStone[0], bedStone[1] * 0.95, bedStone[2], 2.2); cut();
  for (let k = 0; k < 2; k++) { // two small mushrooms in the bed: a pale stalk and a round cap
    const t = 1.15 + k * 0.95, x = b.x + Math.cos(t) * 0.95, z = b.z + Math.sin(t) * 0.95, h = 0.07 + k * 0.015;
    lathe(a, [[0.012, 0], [0.012, h]], 4, () => rgb(0xe8e0cc), { x, y: 0, z }); lathe(a, [[0.05, h - 0.004], [0.04, h + 0.02], [0.0, h + 0.04]], 5, () => rgb(k % 2 ? 0xc07a48 : 0xd8c8a0), { x, y: 0, z }); cut();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(a.col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((a.pos.length / 3) * 2), 2));
  g.setIndex(a.idx);
  g.computeVertexNormals();
  return { geometry: g, triangles: a.idx.length / 3, marks: a.marks };
}

/** Which tier: 'high', 'low' or 'lite' (the kit's own reading of the life's tier). */
const tierOf = (/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ t) => tierName(t ?? null);

/** Builds the pass: { group, update(t, cat), dispose(), info() }. `ctx.scene` receives one group named 'nightmarket:corners' (a merged mesh and the kit's ferns). */
export function createNightmarketCorners(/** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const tier = tierOf(ctx.tier), group = new THREE.Group();
  group.name = 'nightmarket:corners';
  const built = buildCorners(), geo = built.geometry;
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, emissive: 0x3a2a30 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'nightmarket:corners-things'; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  // LOW: the big things and as many of the rest as fit in half; LITE: nothing. Whole pieces only (the cut is where a piece ends: the index is laid piece by piece).
  const half = Math.floor(built.triangles / 2), lowCut = built.marks.filter((m) => m <= half + 40).pop() ?? 0;
  const drawn = tier === 'lite' ? 0 : tier === 'low' ? lowCut : built.triangles;
  mesh.visible = drawn > 0;
  geo.setDrawRange(0, drawn * 3);
  group.add(mesh);
  const ferns = makeFern({ placements: fernSpots(), colours: FERN_GREENS, seed: SEED, tier, reducedMotion: !!ctx.reducedMotion });
  ferns.object.name = 'nightmarket:corners-ferns';
  group.add(ferns.object);
  ctx.scene.add(group);
  let gone = false;
  return {
    group, mesh, ferns,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { if (!gone) ferns.update(t, cat); },
    info: () => ({ triangles: drawn + (ferns.stats.count * ferns.stats.trianglesEach), drawCalls: (drawn > 0 ? 1 : 0) + ferns.stats.draws, ferns: ferns.stats.count, mergedTriangles: drawn, total: built.triangles }),
    dispose() { if (gone) return; gone = true; ctx.scene.remove(group); ferns.dispose(); geo.dispose(); mat.dispose(); },
  };
}
