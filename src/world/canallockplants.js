// Canal Lock, beauty pass "big plants": the trees the cat walks past. The sixteen pollard willows nearest the paths (the ones a child actually sees) are the nature kit's trees (natureplantwoody.js, docs/nature-kit/plants.md)
// instead of a lumpy dome with a few spikes: a weeping willow with a curtain of long swaying fronds and gaps of light, and two alders (broadleaf trees with forked limbs and sky between the leaf clusters), each a different
// size and turn. Their trunks stay the pollard trunks of canallockscenery.js (the bark wear is on them); the farther willows, lost in the mist, keep their old simple crowns. Two instanced draws, no light, no collider.
// Seeded (the plan's own seeded willows, ranked by how near a path they stand), no random number, no clock of its own: the walk's clock moves the leaves; reduced motion holds a still frame; LOW draws about half, LITE none.
import { makeTreeCrown } from './natureplantwoody.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';

/** @typedef {import('./natureplantbase.js').PlantResult} PlantResult */
const HEROES = 16, ALDERS = new Set([3, 6, 11]); // how many get the kit's trees, and which of them (by rank) are alders
const WILLOW_GREENS = [0x6e8f5c, 0x7c9e66, 0x5f7f50, 0x86a470];
const ALDER_GREENS = [0x4f6e3f, 0x5f7f48, 0x6b8a52];
const WILLOW_BARK = 0x6a5a44;

/** The willows that get the kit's trees: the nearest to a path first, with the tree kind each becomes. */
export function heroTrees() {
  return P.willows()
    .map((t) => ({ t, gap: P.pathGap(t.x, t.z) }))
    .sort((a, b) => a.gap - b.gap || a.t.x - b.t.x)
    .slice(0, HEROES)
    .map(({ t }, rank) => ({ x: t.x, z: t.z, s: t.s, kind: /** @type {'willow' | 'broadleaf'} */ (ALDERS.has(rank) ? 'broadleaf' : 'willow') }));
}

const heroKey = (/** @type {number} */ x, /** @type {number} */ z) => `${x},${z}`;
/** The kit's quality name for the walk's tier (a name or quality.js's object). */
const tierOf = (/** @type {unknown} */ tier) => tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier));
const SEED = /** @type {Record<string, number>} */ ({ willow: 11, broadleaf: 12 });
/** Whether the kit keeps this tree on LOW (natureplantbase.js's own rule: hash01 of the place with the seed plus 91). */
const keptOnLow = (/** @type {{ x: number, z: number }} */ c, /** @type {string} */ kind) => hash01(c.x, c.z, (SEED[kind] ?? 1) + 91) < 0.5;
/** The brick cottage's front door, and the towpath spots the cat sees it from (the arrival of the boatyard stretch). */
const DOOR = { x: P.COTTAGE.x - P.COTTAGE.w / 2, z: P.COTTAGE.z }, EYES = [16, 22, 28].map((x) => ({ x, z: P.TOWPATH.z }));
/** A tree on the line of sight from the towpath to the cottage's door (within 3.4 m of it, nearer the cat than the door) is grown smaller, so the brick house, its door and its sign show as before. */
export const hidesHouse = (/** @type {{ x: number, z: number }} */ t) => EYES.some((e) => {
  const dx = DOOR.x - e.x, dz = DOOR.z - e.z, len2 = dx * dx + dz * dz, u = ((t.x - e.x) * dx + (t.z - e.z) * dz) / len2;
  return u > 0.05 && u < 0.98 && Math.hypot(e.x + dx * u - t.x, e.z + dz * u - t.z) < 3.4;
});
export const SHRUNK = 0.62; // how much of its size such a tree keeps
const placement = (/** @type {ReturnType<typeof heroTrees>[number]} */ h) => ({ x: h.x, z: h.z, y: G.CANALLOCK_GROUND.y(h.x, h.z), scale: h.s * (h.kind === 'willow' ? 0.9 : 0.85) * (hidesHouse(h) ? SHRUNK : 1) });

/** @type {PlantResult[]} */ let live = [];
let drawnTier = /** @type {unknown} */ (null); // the quality the trees were drawn on (the old crowns were left off to match it)
/** Builds the kit's trees into `scene` on this quality. Returns the set of "x,z" keys of the willows that now have a kit crown: the scenery leaves the old crown off exactly those (on LOW the trees the kit drops keep theirs, on LITE all do). */
export function drawTrees(/** @type {import('three').Scene} */ scene, /** @type {unknown} */ tier, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  const done = new Set(/** @type {string[]} */ ([]));
  drawnTier = tier;
  const name = tierOf(tier);
  if (name === 'lite') return done;
  const all = heroTrees();
  /** @type {[ 'willow' | 'broadleaf', number[], number ][]} */
  const kinds = [['willow', WILLOW_GREENS, 0x6a5a44], ['broadleaf', ALDER_GREENS, 0x5a4a3a]];
  for (const [kind, colours, trunk] of kinds) {
    const list = all.filter((h) => h.kind === kind), want = name === 'high' ? list.length : list.filter((h) => keptOnLow(h, kind)).length;
    const plant = makeTreeCrown({ kind, placements: list.map(placement), colours, trunk, seed: SEED[kind], tier: name, reducedMotion });
    if (plant.stats.count !== want) { plant.dispose(); continue; } // the kit's rule moved: keep the old crowns rather than leave a tree bare
    scene.add(plant.object); live.push(plant);
    for (const h of list) if (name === 'high' || keptOnLow(h, kind)) done.add(heroKey(h.x, h.z));
  }
  return done;
}

/** Under reduced motion: the same trees again as the kit's still frame (same quality as drawn, so the old crowns still match). */
export const holdTreesStill = (/** @type {import('three').Scene} */ scene) => { drawTrees(scene, drawnTier, true); };

/** True where the willow `t` of canallockscenery.js is drawn by the kit now (its old crown and whips are left out). */
export const isCrowned = (/** @type {Set<string>} */ done, /** @type {{ x: number, z: number }} */ t) => done.has(heroKey(t.x, t.z));

/** The walk's clock and the cat's spot, once a frame (the life calls it). */
export function tickTrees(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat); }

/** Triangles the live trees draw now (a test reads it). */
export function treeTriangles() { return live.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0); }
