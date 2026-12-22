// THE RIVER, FIRST VIEW (beauty pass, theme "first view"): what a young reader sees in the first ten seconds, from the arrival spot along the long path to its first bend. The arrival view was a mown green lawn with a
// bare path through it and a few pale loose blades; a marsh path should have the marsh at its edges. So: (1) three stands of the shared nature kit's cattail reeds at the verge, where a cat sees them first, and
// (2) tufts of the kit's grass, in twos and threes at kit size (never enlarged), standing where the old one-triangle blade stars stood. Those stars (riverTussocks, six loose single triangles each) are left out in this
// corridor at HIGH only (firstViewHides, asked by riverdress.js), so the pass adds little more than it takes. Two draws (reeds, grass), no collider, no light, no see-through layer; every spot is seeded (hash01)
// and kept clear of paths, water, finds, trees, the spawn and the line from the spawn to the first mouse. LOW draws about half (the kit's own rule), LITE none, reduced motion holds the kit's still frame.
// This file imports nothing from the River (riverdress.js hands it the River's records as `world`), so it joins no import cycle. The kit loads by dynamic import, when a walk in the River starts.
import { hash01 } from './hashmath.js';
import { segDist } from '../segdist.js';

/** @typedef {{ x: number, z: number, scale?: number, yaw?: number }} Spot */
/** @typedef {{ paths: readonly (readonly number[])[], waterDist: (x: number, z: number) => number, keepClear: readonly (readonly number[])[], decks: readonly { minX: number, maxX: number, minZ: number, maxZ: number }[], spawn: { x: number, z: number }, log: readonly number[], trees: { x: number, z: number }[] }} World */

/** How far from the first two legs of the long path the pass works (m), and how close to the path a stand may stand. */
export const REACH = 13;
const REED_PATH = 3.4, GRASS_PATH = 2.4;
export const CAPS = Object.freeze({ reeds: 5, grass: 3 });
export const SEEDS = Object.freeze({ reeds: 4471, grass: 4483 });
// The mouse that waits near the long path (critterSpawns in river.js): no stand on the line from the spawn to it.
const MOUSE = [24, 30];

/** @param {World} w @param {number} x @param {number} z */
const legDist = (w, x, z) => Math.min(...w.paths.slice(0, 2).map((s) => segDist(x, z, s[0], s[1], s[2], s[3])));
/** @param {{ minX: number, maxX: number, minZ: number, maxZ: number }} d @param {number} x @param {number} z */
const rectDist = (d, x, z) => Math.hypot(Math.max(d.minX - x, 0, x - d.maxX), Math.max(d.minZ - z, 0, z - d.maxZ));

/** The device's level as the kit reads it (natureplantbase.js tierName): 'high', 'low' or 'lite'. @param {unknown} q @returns {'high' | 'low' | 'lite'} */
export function level(q) {
  const t = /** @type {{ name?: string, rung?: number, bare?: boolean } | string | null | undefined} */ (q);
  if (!t) return 'high';
  if (typeof t === 'string') return t === 'lite' || t === 'low' ? t : 'high';
  if (t.bare || (t.rung ?? 0) >= 5) return 'lite';
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'high';
}
/** Whether this is the full quality (the pass only leaves out old blade stars there, where it also draws the new tufts). @param {unknown} q */
export const isHigh = (q) => level(q) === 'high';

/** Whether a stand may stand here, `gap` metres from every path. @param {World} w @param {number} x @param {number} z @param {number} gap */
function fits(w, x, z, gap) {
  if (x < -49 || x > 49 || z < -49 || z > 49) return false;
  if (w.paths.some((s) => segDist(x, z, s[0], s[1], s[2], s[3]) < gap)) return false;
  if (w.waterDist(x, z) < 1.5) return false;
  if (w.decks.some((d) => rectDist(d, x, z) < 3)) return false;
  if (w.keepClear.some((c) => Math.hypot(x - c[0], z - c[1]) < 3.5)) return false;
  if (Math.hypot(x - w.spawn.x, z - w.spawn.z) < 4.5) return false;
  if (segDist(x, z, w.log[0], w.log[1], w.log[2], w.log[3]) < 3) return false;
  if (segDist(x, z, w.spawn.x, w.spawn.z, MOUSE[0], MOUSE[1]) < 2.5) return false;
  return w.trees.every((t) => Math.hypot(x - t.x, z - t.z) >= 2.6);
}

// Where each stand is meant to be seen from: [x, z] anchors along the first two legs, left and right of the walker facing west (north is on the right).
const REED_ANCHORS = [[39.5, 34.2], [33.5, 45.2], [15.5, 42.2], [25, 36.2]];
const GRASS_ANCHORS = [[42.2, 43.4], [36.4, 36.2], [21.8, 31.6], [11.5, 36.8]];

/** Whether the kit's LOW rule keeps a stand here (natureplantbase.js assemble): the pass only places stands it keeps, so its LOW shape shows every one. @param {number} seed @param {number} x @param {number} z */
const keeps = (seed, x, z) => hash01(x, z, seed + 91) < 0.5;
/** Moves an anchor out and round (seeded) until it fits; null if nothing near does. @param {World} w @param {number[]} a @param {number} salt @param {number} gap @param {number} seed */
function settle(w, a, salt, gap, seed) {
  for (let k = 0; k < 40; k++) {
    const ang = hash01(a[0], a[1], salt + k) * Math.PI * 2, d = k === 0 ? 0 : 0.2 * k;
    const x = Math.round((a[0] + Math.cos(ang) * d) * 100) / 100, z = Math.round((a[1] + Math.sin(ang) * d) * 100) / 100;
    if (legDist(w, x, z) <= REACH && fits(w, x, z, gap) && keeps(seed, x, z)) return { x, z };
  }
  return null;
}

/** @type {{ reeds: Spot[], grass: Spot[] } | null} */ let memo = null;
/** Every stand, seeded and in order: the reeds (the kit's cattail stand, 1.5 m at scale 1, never larger) and the grass tufts (kit size, one to two at each anchor, near enough to read as one tuft's offshoots). @param {World} w */
export function firstViewPlacements(w) {
  if (memo) return memo;
  /** @type {Spot[]} */ const reeds = [], grass = [];
  for (const a of REED_ANCHORS) { // a stand is a pair, the second a step from the first and turned: one patch, two roots a few paces apart
    const p = settle(w, a, 11, REED_PATH, SEEDS.reeds);
    if (!p) continue;
    const one = (/** @type {number} */ x, /** @type {number} */ z) => { if (reeds.length < CAPS.reeds) reeds.push({ x, z, scale: Math.round((0.85 + 0.15 * hash01(x, z, 21)) * 100) / 100 }); };
    one(p.x, p.z);
    const q = settle(w, [p.x + 0.6, p.z + 0.2 * (hash01(p.x, p.z, 23) - 0.5)], 17, REED_PATH, SEEDS.reeds);
    if (q && Math.hypot(q.x - p.x, q.z - p.z) < 1.6) one(q.x, q.z);
  }
  for (const a of GRASS_ANCHORS) {
    const p = settle(w, a, 31, GRASS_PATH + 0.8, SEEDS.grass);
    if (!p) continue;
    const n = 1 + Math.floor(hash01(p.x, p.z, 41) * 2);
    for (let k = 0; k < n && grass.length < CAPS.grass; k++) {
      const q = k ? settle(w, [p.x + 0.5, p.z + 0.15 * (hash01(p.z, p.x, 61 + k) - 0.5)], 37, GRASS_PATH, SEEDS.grass) : p;
      if (q && Math.hypot(q.x - p.x, q.z - p.z) < 1.4) grass.push({ x: q.x, z: q.z, scale: Math.round((0.85 + 0.15 * hash01(q.x, q.z, 71)) * 100) / 100 });
    }
  }
  memo = { reeds, grass };
  return memo;
}

/** Whether riverdress.js leaves out the old blade star at (x, z): inside the pass's corridor, near a new stand. @param {World} w @param {number} x @param {number} z */
export function firstViewHides(w, x, z) {
  if (legDist(w, x, z) > REACH) return false;
  const { reeds, grass } = firstViewPlacements(w);
  return reeds.some((p) => Math.hypot(x - p.x, z - p.z) < 3.2) || grass.some((p) => Math.hypot(x - p.x, z - p.z) < 2.2);
}

/**
 * The pass's two kit meshes in the scene, for one walk. The kit is a lazy chunk, so they appear a moment later; `update(t, cat)` is safe before that.
 * @param {import('three').Scene} scene @param {World} w @param {{ tier?: unknown, reducedMotion?: boolean }} [o]
 */
export function addFirstView(scene, w, { tier, reducedMotion = false } = {}) {
  /** @type {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void }[]} */ let parts = [];
  let gone = false;
  const at = firstViewPlacements(w);
  const ready = import('./natureplant.js').then(({ makeReeds, makeGrassClump }) => {
    if (gone) return;
    // the kit's LOW shape (6 blades, 2 heads) at HIGH too: a stand is read from the path, so the triangles go on more stands. Every stand is one the kit's LOW rule keeps (keeps()), so HIGH draws all of them;
    // LOW draws every second one (under half), LITE none.
    const lv = level(tier), every = (/** @type {Spot[]} */ l) => (lv === 'high' ? l : l.filter((_, i) => i % 2 === 1));
    const o = { tier: lv === 'lite' ? 'lite' : 'low', reducedMotion, colours: [0xffffff] };
    parts = [
      makeReeds({ ...o, head: 'cattail', placements: every(at.reeds), seed: SEEDS.reeds }),
      makeGrassClump({ ...o, blade: 0x6a9f4c, dry: 0.25, placements: every(at.grass), seed: SEEDS.grass }),
    ];
    for (const p of parts) { p.object.name = 'river:firstview'; scene.add(p.object); }
  });
  return {
    ready,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { gone = true; for (const p of parts) { scene.remove(p.object); p.dispose(); } parts = []; },
  };
}

/** The marsh's life with the pass's meshes run beside it: one update, one dispose. @template {{ update: (dt: number, t: number, cat?: { x: number, z: number }) => void, dispose?: () => void }} L @param {L} marsh @param {ReturnType<typeof addFirstView>} view @returns {L} */
export function joinLife(marsh, view) {
  const { update, dispose } = marsh;
  return Object.assign(marsh, {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { update.call(marsh, dt, t, cat); view.update(t, cat); },
    dispose() { dispose?.call(marsh); view.dispose(); },
  });
}
