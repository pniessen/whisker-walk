// CENOTE PUEBLO, BEAUTY PASS "BIG PLANTS" (2026-12-22): the trees. The village's fig and tamarind trees were four smooth blobs on a post; here every one gets a real spreading crown (the shared nature kit's broadleaf
// crown: branches that fork out of the old trunk, leaf clusters with sky between them), and the roofs get what a warm-lowland village really has rising over them: fan palms (a huano, Sabal) in the courtyards.
//   WHY THESE: figs (Ficus) and tamarind shade the plaza of any warm-lowland hill village; huano palms stand in its courtyards and over its walls, and grow in the same limestone country as the cenotes. Real neighbours, no
//   sacred tree, no sign, no figure (the design's care rules). Size and age differ: the near figs are the big, dark, full ones, the tamarinds paler and lighter, the palms 5 to 8 m, never two alike.
// HOW: the old trunks stay (the rock-and-bark pass dresses them, the plan's colliders stand at them); only the leaf blobs are replaced, by up to two crown draws (near trees on the top rung's full crown, the rest on its
// light one) and one palm draw. Palms stand INSIDE the houses' own footprints (their trunks come up out of the roof, no new collider needed) and the cat can never stand at one. Seeded only; motion is the kit's
// wind from the walk's own clock (the cat's life object calls update), reduced motion holds one still frame; LOW draws about half of the kit's crowns and the old blob stays on the rest; LITE draws none and the world is as before.
// Lives in the lazy stage (cenotestageb.js calls drawBigPlants inside its draw).
import { makeTreeCrown } from './natureplantwoody.js';
import { makeVine } from './natureplantvine.js';
import { shadowShape } from './natureplantfar.js';
import { assemble, tierName } from './natureplantbase.js';
import { createMesher, rgb, clamp } from './natureplantgeo.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';
import { hash01 } from './hashmath.js';
import { paint, blob } from './hollowkit.js';

/** The pass's own numbers: the cap is on NEW triangles minus the old leaf blobs they replace (the draw's real cost). */
export const PLANTS = Object.freeze({ netTriangles: 5000, newDrawCalls: 2, nearTrees: 2, nearVines: 2 }); // (HQ's big-plants budget: 5,000 net, both rounds together)
const FIG = [0x3f7a3a, 0x4f8a3e, 0x5a9444, 0x477f3c]; // dark, full, glossy leaves
const TAMARIND = [0x7a9f56, 0x8cb062, 0x6b9250, 0x84a85c]; // paler and finer
const MIX = [FIG[1], TAMARIND[0], FIG[2], TAMARIND[1], FIG[0]]; // the further trees: fig and tamarind tones mixed in each crown
const FIG_OLD = new Set([0x6f8f56, 0x7d9c64]); // the plan's fig greens (cenotepuebloplan.js)
const TRUNK = 0x7a5a42;
const BRACT = [0xd8408f, 0xe0609f]; // the vine's papery bracts: a stronger magenta and a lighter pink (the plan's dusty pinks vanish against green leaves)
/** @typedef {{ x: number, z: number, y: number, s: number, fig: boolean }} TreeSpot */
/** @typedef {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void }} Handle */

/** @type {Set<string>} */ let covered = new Set();
/** @type {Handle[]} */ let handles = [];
let rung = 'high';
const key = (/** @type {number} */ x, /** @type {number} */ z) => `${x},${z}`;
/** Has this old tree's leaf blob been replaced by a crown from the kit? (stageb's tree() asks.) */
export const crownCovers = (/** @type {number} */ x, /** @type {number} */ z) => covered.has(key(x, z));

/** Every tree the world already has (the plaza's two and the fig and tamarind rows), as the plan places them. */
export function treeSpots() {
  const y = P.hillY(Q.PLAZA.z);
  /** @type {TreeSpot[]} */
  const out = P.PLAZA_TREES.map((t, i) => ({ x: t.x, z: t.z, y, s: 1.5, fig: i === 0 }));
  for (const t of Q.figTamarindRows()) out.push({ x: t.x, z: t.z, y: P.hillY(t.z), s: t.s, fig: FIG_OLD.has(t.colour) });
  return out;
}

/** The houses that get a palm: those with a flat or a low roof (a terracotta pyramid would poke through), about seven in ten. Each as the place INSIDE the footprint, behind the roofline, away from the lane. */
export function palmSpots() {
  /** @type {{ x: number, z: number, y: number, s: number }[]} */
  const out = [];
  for (const h of Q.HOUSES) {
    if (h.roof === 'terracotta' || hash01(h.x, h.z, 77) > 0.66) continue;
    const away = h.x < 0 ? -1 : 1, H = 3 + hash01(h.x, h.z, 5) * 0.5; // the stage's own house height
    const x = h.x + away * (h.w / 2 - 1.3 - hash01(h.x, h.z, 78) * 0.5), z = h.z + (hash01(h.x, h.z, 79) - 0.5) * 1.4;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: Math.round((P.hillY(h.z) + H - 0.9) * 100) / 100, s: Math.round((0.95 + hash01(h.x, h.z, 80) * 0.4) * 100) / 100 });
  }
  return out;
}

/** @type {Set<string>} */ let vineCovered = new Set();
/** Has this wall's old pink heap been replaced by the kit's hanging vine? (bougainvilleaParts asks.) */
export const vineCovers = (/** @type {number} */ x, /** @type {number} */ z) => vineCovered.has(key(x, z));

/**
 * The bougainvillea, round two: the shared kit's hanging vine (twisting stem, woody arms along the wall top, an uneven mass of leaf lumps and small papery bract clusters, loose ends trailing), one draw for the near walls
 * (the two by the lane on the top rung's full vine) and one for the far ones (the kit's lighter shape, all of them, as HQ's rule allows for far plants). The vine's own wall plane (local z 0) is the wall's middle, so its arms
 * lie along the coping, its mass straddles the front face and nothing floats; its height is the wall's own (a smaller size than the kit's 2.6 m, never bigger), its width the wall's. Returns the handles' stats.
 */
function drawVines(/** @type {import('three').Scene} */ scene, /** @type {'high' | 'low' | 'lite'} */ t, /** @type {boolean} */ reducedMotion, /** @type {{ crowns: number, palms: number, draws: number, vines: number, vineTris: number }} */ stats) {
  const walls = Q.bougainvillea();
  const order = walls.map((b, i) => ({ i, d: Q.pathGap(b.x, b.z) })).sort((a, b) => a.d - b.d || a.i - b.i), near = new Set(order.slice(0, PLANTS.nearVines).map((o) => o.i));
  /** @param {typeof walls} list @param {'high' | 'low'} shape @param {boolean} all @param {number} sd */
  const vines = (list, shape, all, sd) => {
    if (!list.length) return;
    const avg = list.reduce((n, b) => n + b.s, 0) / list.length; // one height and width for the draw; each wall's own size is its instance scale (0.8 to 1.2 of the average, so never past the kit's 2.6 m)
    const h = makeVine({ placements: list.map((b) => ({ x: b.x, z: b.z, y: P.hillY(b.z), yaw: 0, scale: b.s / avg, colour: BRACT[(Math.round(b.x * 10) & 1) ^ (b.colour === 0xc46a9a ? 0 : 1)] })), colours: [BRACT[0]], height: avg + 0.14, width: 1.6 * avg, tier: shape === 'high' ? t : t === 'high' ? 'low' : t, keep: all ? 'all' : undefined, seed: sd, reducedMotion });
    handles.push(h); scene.add(h.object);
    stats.vines += h.stats.count; stats.vineTris += h.stats.count * h.stats.trianglesEach; stats.draws += h.stats.draws;
    for (const b of list) if (t === 'high' || keptOnLow(b.x, b.z, sd)) vineCovered.add(key(b.x, b.z));
  };
  vines(walls.filter((_, i) => near.has(i)), 'high', false, 53);
  vines(walls.filter((_, i) => !near.has(i)), 'low', t === 'high', 54);
}

/**
 * A bougainvillea over its low wall, as parts for the stage's own meshes (no new draw): ONLY for a wall the kit's vine does not cover (LITE, and on LOW the walls the kit leaves out): a heap of pink and magenta lumps
 * along the wall top, two spilling down the front face, green leaf lumps under and behind. `b` is the plan's
 * { x, z, s, colour }; `y` the ground under it. Returns [mesh key, painted geometry] pairs. The wall is 1.6 s wide and s high (the stage draws it).
 * @returns {[string, import('three').BufferGeometry][]}
 */
export function bougainvilleaParts(/** @type {{ x: number, z: number, s: number, colour: number }} */ b, /** @type {number} */ y) {
  if (vineCovers(b.x, b.z)) return [];
  const s = b.s, top = y + 1.0 * s, tone = [b.colour, 0xd0558f, 0xc46a9a, 0xe07aa8, 0xb85f8e];
  /** @type {[string, import('three').BufferGeometry][]} */ const out = [];
  if (rung === 'lite') return [['bloom', paint(blob(b.x, y + 1.05 * s, b.z, 0.8 * s, 71), b.colour, hash01(b.x, b.z, 2) * 2 - 1)]]; // LITE: the world as it was
  const j = (/** @type {number} */ k) => hash01(b.x, b.z, 60 + k) - 0.5; // a little seeded unevenness per lump
  out.push(['bloom', paint(blob(b.x, top - 0.1 * s, b.z - 0.05, 0.62 * s, 90, { detail: 0, squash: 0.8 }), 0x4d7a3d, 0.3)]); // the green heart, seen between the flowers
  for (let i = 0; i < 5; i++) { // the crown heap: wide lumps over the whole wall top, two heights, so the wall's own white edge is covered
    const u = (i / 4 - 0.5) * 1.7 * s, r = (0.64 + j(i) * 0.3 + (i % 2) * 0.1) * s;
    out.push(['bloom', paint(blob(b.x + u, top + (0.22 + (i % 2) * 0.2 + j(i + 9) * 0.2) * s, b.z + j(i + 3) * 0.2, r, 71 + i, { detail: 0, squash: 0.75 }), tone[i % 5], 0.25)]);
  }
  for (let i = 0; i < 4; i++) { // the spill down the faces of the wall: big lumps hanging over both faces, covering most of the white
    const side = i % 2 ? 1 : -1, face = i < 2 ? 1 : -1, u = side * (0.42 + j(i + 20) * 0.2) * s;
    out.push(['bloom', paint(blob(b.x + u, y + 0.1 * s, b.z + face * 0.3, 0.5 * s, 81 + i, { detail: 0, squash: 0.4 }), tone[(i + 2) % 5], 0.2)]); // (flat and under knee height: fallen blossom at the wall's foot, not a solid lump)
  }
  return out;
}

/** The kit's own rule for LOW (hash01 of the place under the seed): which crowns it keeps. Pinned by a test row against the kit's real count. */
const keptOnLow = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ seed) => hash01(x, z, seed + 91) < 0.5;

/**
 * The mid-detail crown for the trees further off. WHY NOT THE KIT'S: makeTreeCrown ties its detail to the quality tier (HIGH is 832 triangles a tree, LOW is 168 AND keeps only half the trees), so a world cannot ask for
 * "every tree, at a middle detail" and a tree with no crown would stand bare; this one uses the same mesher and the same shape (forks out of the old trunk, a leaf cluster on each, sky between), lumps flattened wider
 * for a fig's spreading dome, about 250 triangles. Scale 1: 4.2 m, aligned with the kit's. @param {{ placements: import('./natureplantbase.js').Placement[], colours: number[], tier: string, reducedMotion: boolean, seed: number }} o
 */
function makeMidCrown(o) {
  const m = createMesher(), g = o.colours, bark = rgb(TRUNK), bendOf = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => clamp(((y - 1.9) / 2.3) * 0.55 + Math.hypot(x, z) * 0.18, 0, 1);
  for (let i = 0; i < 4; i++) {
    const a = 0.7 + i * 1.62 + hash01(i, 9, o.seed) * 0.5, spread = 1.0 + hash01(i, 3, o.seed) * 0.5, h = 2.5 + hash01(i, 4, o.seed) * 0.5;
    const from = /** @type {import('./natureplantgeo.js').V3} */ ([0.03, 1.5 + i * 0.12, 0.01]), to = /** @type {import('./natureplantgeo.js').V3} */ ([Math.cos(a) * spread, h, Math.sin(a) * spread]);
    m.tube([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 0.1, (from[2] + to[2]) / 2], to], (t) => 0.1 * (1 - t * 0.75), 4, bark, bark, 0);
    for (let k = 0; k < 2; k++) {
      const c = g[(i + k) % g.length], r = 1.0 - k * 0.25;
      m.blob([to[0] + Math.cos(a) * 0.2 * (1 - k), to[1] + 0.2 + k * 0.6, to[2] + Math.sin(a) * 0.2 * (1 - k)], [r * 1.12, r * 0.84, r * 1.12], 90 + i * 3 + k, rgb(c, 1.18), rgb(c, 0.38), bendOf, { detail: 0, jitter: 0.34, lowest: 0.7 });
    }
  }
  m.blob([0, 3.4, 0], [0.95, 0.7, 0.95], 99, rgb(g[0], 1.25), rgb(g[0], 0.45), bendOf, { detail: 0, jitter: 0.3, lowest: 0.7 });
  return assemble({ placements: o.placements, colours: o.colours, tier: o.tier, reducedMotion: o.reducedMotion, seed: o.seed, kind: 'cenote-crown', geometry: m.build(), amp: 0.2, push: 0, reach: 0, shadow: true, shadowGeometry: shadowShape('broadleaf') }); // shade: the kit's one low stand-in per tree (HIGH only)
}

/** One huano palm: a ringed, gently leaning trunk (leaf scars), a crown of arching, folded fronds with a few young upright ones, a dark dry skirt under them. Scale 1: 6 m. @param {{ placements: import('./natureplantbase.js').Placement[], tier: string, reducedMotion: boolean, seed: number }} o */
function makePalms(o) {
  const hi = tierName(o.tier) === 'high', m = createMesher(), bark = rgb(0x8a7258), barkTop = rgb(0x6a5640), H = 3.3, lean = 0.4;
  const trunkAt = (/** @type {number} */ t) => /** @type {[number, number, number]} */ ([lean * t * t, H * t, 0.12 * t * t]);
  const n = hi ? 11 : 7;
  m.tube(Array.from({ length: n }, (_, i) => trunkAt(i / (n - 1))), (t) => (0.27 - 0.09 * t) * (Math.round(t * (n - 1)) % 2 ? 1.14 : 1) * (1 + 0.7 * Math.max(0, 1 - t * 9)), 5, bark, barkTop, 0);
  const top = trunkAt(1), bendOf = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => clamp((Math.hypot(x - top[0], z - top[2]) + (y - H + 0.6) * 0.3) / 2.2, 0, 1) * 0.9;
  const fronds = hi ? 10 : 8, g = [0x3f7d3a, 0x52913f, 0x62a34a];
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + hash01(i, 3, o.seed) * 0.4, [dx, dz] = [Math.cos(a), Math.sin(a)], young = i % 4 === 3;
    const len = young ? 1.5 : 2.6 + hash01(i, 5, o.seed) * 0.7, rise = young ? 1.7 : 0.9, drop = young ? 0.2 : 1.6;
    const pts = /** @type {import('./natureplantgeo.js').V3[]} */ ([0, 1, 2, 3].map((k) => { const t = k / 3; return [top[0] + dx * len * t, top[1] + 0.05 + rise * Math.sin(t * 2.1) - drop * t * t, top[2] + dz * len * t]; }));
    const c = g[i % 3];
    m.ribbon(pts, (t) => (young ? 0.4 : 1.0) * Math.pow(Math.sin(Math.PI * (0.12 + 0.82 * t)), 0.75), [-dz, dx], rgb(c, 0.75), rgb(c, 1.3), bendOf, 0.28);
  }
  if (hi) for (let i = 0; i < 4; i++) { // the dry brown skirt of old fronds hanging under the crown
    const a = i * 1.7 + 0.5, [dx, dz] = [Math.cos(a), Math.sin(a)], b = rgb(0x8a6a40, 1), d = rgb(0x6a4f30, 1);
    m.ribbon([[top[0] + dx * 0.15, top[1] - 0.1, top[2] + dz * 0.15], [top[0] + dx * 0.55, top[1] - 0.4, top[2] + dz * 0.55], [top[0] + dx * 0.8, top[1] - 1.0, top[2] + dz * 0.8]], (t) => 0.4 * (1 - t * 0.8), [-dz, dx], b, d, bendOf, 0.1);
  }
  return assemble({ placements: o.placements, tier: o.tier, reducedMotion: o.reducedMotion, seed: o.seed, kind: 'cenote-palm', geometry: m.build(), amp: 0.22, push: 0, reach: 0 });
}

/** Draws the pass into the scene and returns its numbers. `tier` is 'high' | 'low' | 'lite' (quality.js's name); LITE draws nothing and covers nothing. */
export function drawBigPlants(/** @type {import('three').Scene} */ scene, /** @type {string | undefined} */ tier, reducedMotion = false) {
  const t = tierName(tier);
  covered = new Set(); vineCovered = new Set(); handles = []; rung = t;
  const stats = { crowns: 0, palms: 0, crownTris: 0, palmTris: 0, replaced: 0, draws: 0, vines: 0, vineTris: 0 };
  if (t === 'lite') return { ...stats, covered: 0 };
  const spots = treeSpots(), seed = 31;
  const order = spots.map((s, i) => ({ i, d: Q.pathGap(s.x, s.z) + (i < 2 ? -99 : 0) })).sort((a, b) => a.d - b.d || a.i - b.i);
  const near = new Set(order.slice(0, PLANTS.nearTrees).map((o) => o.i));
  const place = (/** @type {TreeSpot} */ s) => ({ x: s.x, z: s.z, y: s.y, scale: s.s * 1.12 * (0.92 + hash01(s.x, s.z, 41) * 0.2) });
  // The nearest few get the kit's full crown (one draw, every tree the same species: figs, the plaza's), all the others the mid crown (one draw, tamarind and fig alike, each tree's own green by its place).
  /** @param {TreeSpot[]} list @param {boolean} kit @param {number} sd */
  const crowns = (list, kit, sd) => {
    if (!list.length) return;
    const h = kit ? makeTreeCrown({ kind: 'broadleaf', placements: list.map(place), colours: FIG, trunk: TRUNK, seed: sd, tier: t, reducedMotion, shadow: true })
      : makeMidCrown({ placements: list.map(place), colours: MIX, tier: t, reducedMotion, seed: sd });
    handles.push(h); scene.add(h.object);
    stats.crowns += h.stats.count; stats.crownTris += h.stats.count * h.stats.trianglesEach; stats.draws += h.stats.draws;
    for (const s of list) if (t === 'high' || keptOnLow(s.x, s.z, sd)) covered.add(key(s.x, s.z));
  };
  crowns(spots.filter((_, i) => near.has(i)), true, seed);
  crowns(spots.filter((_, i) => !near.has(i)), false, seed + 1);
  const palms = makePalms({ placements: palmSpots().map((p) => ({ x: p.x, z: p.z, y: p.y, scale: p.s })), tier: t, reducedMotion, seed: 7 });
  handles.push(palms); scene.add(palms.object);
  stats.palms = palms.stats.count; stats.palmTris = palms.stats.count * palms.stats.trianglesEach; stats.draws += palms.stats.draws;
  drawVines(scene, t, reducedMotion, stats);
  stats.replaced = covered.size;
  return { ...stats, covered: covered.size };
}

/** Ties the plants' wind to the world's life object (its update gets the walk's clock and the cat); one more call per frame, nothing allocated. */
export function withBigPlants(/** @type {{ update: Function, dispose: Function }} */ life) {
  const mine = handles.slice(), update = life.update.bind(life), dispose = life.dispose.bind(life); let off = false; // the meshes belong to the build (the walk's scene teardown frees them), the life only drives their wind
  life.update = (/** @type {number} */ dt, /** @type {number} */ clock, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) => { update(dt, clock, cat, ...rest); if (!off) for (const h of mine) h.update(clock, cat); };
  life.dispose = () => { off = true; dispose(); };
  return life;
}
