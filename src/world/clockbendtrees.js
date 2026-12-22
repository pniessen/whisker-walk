// CLOCKBEND beauty pass "big plants": the park's trees. The place drew every tree as a trunk with five faceted lumps on it; here the crowns are the nature kit's own (natureplantwoody.js):
// London planes (a trunk forking into branches that each carry a leaf cluster, with sky between) and, at the edges of the lawns, tall slim poplars. The trunks stay what clockbendstageb.js draws
// (with the rock pass's mottled bark on them), so every crown stands on a trunk that is already there: the kit's own trunk is sunk inside it and only its forks come out at the top.
// Two instanced meshes (planes, poplars), no light, no collider (the trunks' circles are the plan's), seeded by the plan's own trees, no random number and no clock of its own (the walk's time comes in
// through tick). LOW keeps the kit's half (the trees it drops keep the old crowns, so none stands bare), LITE draws none of this, reduced motion holds the kit's still frame.
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js';
import { makeTreeCrown } from './natureplantwoody.js'; // the exact kit module, not the kit's door (which pulls every plant)

/** @typedef {{ x: number, z: number, scale: number, yaw: number, y: number }} Crown */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

export const PLANE_SEED = 5, POPLAR_SEED = 9, PLANES = 6;
const PLANE_GREENS = [0x5d8a43, 0x739c4d, 0x4f7a3b, 0x82a456];
const POPLAR_GREENS = [0x58803f, 0x6e9650, 0x4a7138];
const BARK = 0x8a8470; // a plane's pale mottled bark (the forked branches match the trunks' paint)
const KIT_SEED = /** @type {Record<string, number>} */ ({ plane: PLANE_SEED, poplar: POPLAR_SEED });

/** The crowns, pure: the plan's trees with a twin trunk joined into one, the six nearest a path becoming planes and the rest poplars. `y` sinks the kit's trunk inside the trunk already drawn (below the ground by a third of the crown, so its flared foot is buried). */
export function crownPlan() {
  const all = P.parkTrees(), merged = /** @type {{ x: number, z: number, s: number }[]} */ ([]);
  for (const t of all) {
    const twin = merged.find((m) => Math.hypot(m.x - t.x, m.z - t.z) < 0.6);
    if (twin) { twin.x = (twin.x + t.x) / 2; twin.z = (twin.z + t.z) / 2; twin.s = Math.max(twin.s, t.s) * 1.08; } else merged.push({ x: t.x, z: t.z, s: t.s });
  }
  const near = [...merged].sort((a, b) => P.pathGap(a.x, a.z) - P.pathGap(b.x, b.z));
  const planes = near.slice(0, PLANES), poplars = near.slice(PLANES);
  const plane = planes.map((t) => { const k = 1.35 * t.s; return /** @type {Crown} */ ({ x: t.x, z: t.z, scale: k, yaw: hash01(t.x, t.z, 31) * 6.283, y: -0.3 * k }); });
  const poplar = poplars.map((t) => /** @type {Crown} */ ({ x: t.x, z: t.z, scale: 1.2 * t.s, yaw: hash01(t.x, t.z, 32) * 6.283, y: -0.45 * 1.2 * t.s }));
  return { plane, poplar };
}

/** Whether the kit keeps this place on LOW (natureplantbase.js's own rule, checked against its count when built). */
const keptOnLow = (/** @type {Crown} */ c, /** @type {string} */ kind) => hash01(c.x, c.z, (KIT_SEED[kind] ?? 1) + 91) < 0.5;

/** @type {Plant[]} */ let live = [];
/** Builds the crowns into `scene`. Returns the set of "x,z" keys of the trees (and their twins) that now have a kit crown, so the stage leaves the old lumps off exactly those. */
export function drawCrowns(/** @type {import('three').Scene} */ scene, /** @type {'high' | 'low' | 'lite'} */ tier, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  const done = new Set(/** @type {string[]} */ ([]));
  if (tier === 'lite') return done;
  const plan = crownPlan();
  const calls = /** @type {[string, Crown[], Plant][]} */ ([
    ['plane', plan.plane, makeTreeCrown({ kind: 'broadleaf', placements: plan.plane, colours: PLANE_GREENS, trunk: BARK, seed: PLANE_SEED, tier, reducedMotion })],
    ['poplar', plan.poplar, makeTreeCrown({ kind: 'poplar', placements: plan.poplar, colours: POPLAR_GREENS, trunk: BARK, seed: POPLAR_SEED, tier, reducedMotion })],
  ]);
  for (const [kind, list, plant] of calls) {
    const want = tier === 'high' ? list.length : list.filter((c) => keptOnLow(c, kind)).length;
    if (plant.stats.count !== want) { plant.dispose(); continue; } // the kit's rule moved: keep the old crowns rather than leave a tree bare
    scene.add(plant.object); live.push(plant);
    for (const c of list) if (tier === 'high' || keptOnLow(c, kind)) done.add(`${c.x},${c.z}`);
  }
  return done;
}

/** True where the plan's tree at (x, z) (or its twin within 0.6 m) has a kit crown. */
export const crowned = (/** @type {Set<string>} */ done, /** @type {{ x: number, z: number }} */ t) => [...done].some((k) => { const [x, z] = k.split(',').map(Number); return Math.hypot(x - t.x, z - t.z) < 0.6; });

/** The walk's clock and the cat's spot, once a frame (clockbendlife.js calls it). */
export function tickCrowns(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of live) p.update(t, cat); }

/** Triangles the live crowns draw now (a test and the picture sheet read it). */
export const crownKit = () => live; // the live kit crowns (clockbendwind.js sets their sway)
export function crownTriangles() { return live.reduce((n, p) => n + (p.object.children[0] ? /** @type {import('three').InstancedMesh} */ (p.object.children[0]).count * p.stats.trianglesEach : 0), 0); }
