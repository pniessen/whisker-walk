// The Pines, beauty pass "undergrowth": three tight drifts of wild grass and white wood anemones filling the banks beside the arrival and the first bend of the truce path (a pine wood's open verge, where such plants
// really root), instead of a bare lawn. Nature kit (docs/nature-kit/plants.md): ONE makeMeadow (olive grass tufts with a few lilac, buttercup and white heads, 38 triangles a tuft) and ONE makeFlowers 'open'
// (a wood anemone: five round white petals round a golden eye, 90 triangles a plant): two draw calls, no light, no collider, nothing on the path.
// The grass takes the colour of the ground it stands on (olive, never a lawn green); the kit's own LOW rule halves the count (not halved again here); LITE draws nothing; reduced motion holds the kit's still frame.
// Seeded only: the drifts lie along the world's own paths (fixed offsets), the kit's stream and hash01 place the plants, no random number, no clock of its own. The world's `fits` rule keeps them off the paths, water, camp and every trunk.
import { makeMeadow } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import { segDist } from '../segdist.js';
import { PINES_PATHS } from './pinespaths.js';

/** @typedef {{ x: number, z: number, scale: number }} Tree */
/** A drift: the ground within `r` of the line a to b. */
/** @typedef {{ ax: number, az: number, bx: number, bz: number, r: number }} Drift */
/** @typedef {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void, stats: { count: number, trianglesEach: number } }} Plant */

/** The caps (the pass's budget: 2,500 triangles on HIGH, two draw calls). The banks: [path segment, from, to (0 to 1 along it), side (+1 right of the way on, -1 left), distance off the path's middle]. */
export const DRIFT_RULE = Object.freeze({ tufts: 46, anemones: 8, radius: 1.3, banks: Object.freeze([[0, 0.4, 0.97, -1, 3.7], [0, 0.4, 0.97, 1, 3.7], [1, 0.2, 0.5, 1, 3.9]]) });
const GRASS = 0x5c7439; // olive: the colour of this ground at dusk, not a lawn green
const SEEDS = [0xb9b57c, 0xa3ab70, 0xc4b887]; // straw and olive seed heads
const HEADS = [0xb7a3dc, 0xe3cf5c, 0xf1eee2]; // lilac, buttercup, white: a few among the grass
const ANEMONE = [0xf3f0e6, 0xe9e6f2];
const SEED = Object.freeze({ meadow: 41, anemone: 43 });

/**
 * The drifts: strips along the paths' banks (the rule's table), none if the paths are not there.
 * @param {readonly (readonly number[])[]} paths [x1, z1, x2, z2] segments @returns {Drift[]}
 */
export function planDrifts(paths) {
  /** @type {Drift[]} */ const out = [];
  for (const [i, from, to, side, off] of DRIFT_RULE.banks) {
    const s = paths[i];
    if (!s) continue;
    const [x1, z1, x2, z2] = s, len = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / len, uz = (z2 - z1) / len, nx = -uz * side, nz = ux * side;
    const at = (/** @type {number} */ t) => [x1 + (x2 - x1) * t + nx * off, z1 + (z2 - z1) * t + nz * off];
    const [ax, az] = at(from), [bx, bz] = at(to);
    out.push({ ax: Math.round(ax * 100) / 100, az: Math.round(az * 100) / 100, bx: Math.round(bx * 100) / 100, bz: Math.round(bz * 100) / 100, r: DRIFT_RULE.radius });
  }
  return out;
}

/** The rule for one spot: inside a drift, on ground the world allows, and off every trunk (a trunk's own foot stays clear). */
export const inDrift = (/** @type {Drift[]} */ drifts, /** @type {Tree[]} */ trees, /** @type {(x: number, z: number) => boolean} */ fits) => (/** @type {number} */ x, /** @type {number} */ z) =>
  drifts.some((d) => segDist(x, z, d.ax, d.az, d.bx, d.bz) <= d.r) && fits(x, z) && trees.every((t) => Math.hypot(x - t.x, z - t.z) >= 0.75 * t.scale);

/**
 * The anemones: little clumps of two or three, sharing a spot, inside the drifts, never more than the cap (an equal share each).
 * @param {Drift[]} drifts @param {(x: number, z: number) => boolean} ok @returns {{ x: number, z: number, scale: number }[]}
 */
export function anemonePlacements(drifts, ok) {
  /** @type {{ x: number, z: number, scale: number }[]} */ const out = [];
  drifts.forEach((d, i) => {
    const cap = Math.round(DRIFT_RULE.anemones * (i + 1) / drifts.length);
    for (let k = 0; k < 24 && out.length < cap; k++) {
      const t = 0.1 + 0.8 * hash01(d.ax + k, d.az, 61 + i), s = (hash01(d.bx, d.bz + k, 62 + i) - 0.5) * 2 * d.r * 0.7;
      const cx = d.ax + (d.bx - d.ax) * t, cz = d.az + (d.bz - d.az) * t, len = Math.hypot(d.bx - d.ax, d.bz - d.az) || 1;
      const mx = cx - ((d.bz - d.az) / len) * s, mz = cz + ((d.bx - d.ax) / len) * s;
      for (let j = 0; j < 2 + (k % 2); j++) {
        const x = Math.round((mx + (hash01(mx, mz, 63 + j) - 0.5) * 0.7) * 100) / 100, z = Math.round((mz + (hash01(mx, mz, 66 + j) - 0.5) * 0.7) * 100) / 100;
        if (ok(x, z) && out.length < cap) out.push({ x, z, scale: 0.85 + 0.15 * hash01(x, z, 69) });
      }
    }
  });
  return out;
}

/** The box round all the drifts (the meadow scatters inside it). */
export const boxOf = (/** @type {Drift[]} */ ds) => ({
  minX: Math.min(...ds.map((d) => Math.min(d.ax, d.bx) - d.r)), maxX: Math.max(...ds.map((d) => Math.max(d.ax, d.bx) + d.r)),
  minZ: Math.min(...ds.map((d) => Math.min(d.az, d.bz) - d.r)), maxZ: Math.max(...ds.map((d) => Math.max(d.az, d.bz) + d.r)),
});

/**
 * The whole undergrowth, as the world's life holds it: nothing on LITE or with no drift; otherwise the meadow and the anemones in `scene`.
 * @param {{ scene: import('three').Scene, drifts: Drift[], trees: Tree[], fits: (x: number, z: number) => boolean, tier?: unknown, reducedMotion?: boolean }} a
 */
export function drawDrifts({ scene, drifts, trees, fits, tier, reducedMotion = false }) {
  /** @type {{ update(t: number, cat?: { x: number, z: number }): void, dispose(): void } | null} */ let fauna = null; let gone = false;
  const name = tierName(/** @type {import('./natureplantbase.js').TierLike} */ (tier));
  /** @type {Plant[]} */ const parts = [];
  if (name !== 'lite' && drifts.length) {
    const ok = inDrift(drifts, trees, fits);
    const common = { tier: name, reducedMotion };
    parts.push(makeMeadow({ ...common, area: boxOf(drifts), ok, count: DRIFT_RULE.tufts, edge: 0.8, flowers: 0.3, colours: HEADS, grass: GRASS, seedColours: SEEDS, seed: SEED.meadow }));
    parts.push(makeFlowers({ ...common, head: 'open', petals: 5, placements: anemonePlacements(drifts, ok), colours: ANEMONE, seed: SEED.anemone }));
    for (const p of parts) { p.object.name = 'pines:undergrowth'; p.object.userData.noCast = true; scene.add(p.object); }
    const anems = anemonePlacements(drifts, ok); import('./pinesbirds.js').then((m) => { if (!gone) fauna = m.createPinesBirds({ scene, trees, paths: PINES_PATHS, fits, anemones: anems, tier, reducedMotion }); }); // the birds and the bees: their own lazy file (pinesbirds.js)
  }
  return {
    count: () => parts.length,
    update(/** @type {unknown[]} */ ...a) { const [, t, cat] = /** @type {[unknown, number, { x: number, z: number } | undefined]} */ (a); for (const p of parts) p.update(t, cat); fauna?.update(t, cat); }, // (dt, t, cat) as the walk calls a life
    dispose() { gone = true; fauna?.dispose(); fauna = null; for (const p of parts) { scene.remove(p.object); p.dispose(); } parts.length = 0; },
  };
}
