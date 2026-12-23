// GULL CRATER ISLE: THE PAINTED GROUND (beauty pass, round two). The lawn and the windy hill were colour with no grain, and a brown patch ended in a hard line at the hill's foot. Now both
// meshes keep their shape and take the shared nature kit's painted ground (natureground.js): one colour map read by world x and z, so the lawn and the hill share it and no seam can show, with the
// kit's turf pattern (tussocks and stamped blades) on top. Round one's colours are kept as zones: dry stretches bleach to straw, damp ones go to deep clover, the wind has stripped patches
// of the hill and the lawn to red scoria, the hill is a shade deeper than the lawn, and the paths are the calmest strip. Every edge is wobbled by noise.
// No new draw (the two meshes' own materials are swapped and come back on dispose), no light, no collider, nothing moves. LITE shows the colours only. Lazy stage only.
import * as P from './windisleplan.js';
import { makePaintedGround } from './naturegroundmat.js';
import { pathGap } from './naturegroundpaint.js';
import { dryness, field, surfaceY } from './windislegroundtex.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const L = P.LAKE, H = P.HILL, C = P.COVE_WATER;
const cove = (/** @type {number} */ x, /** @type {number} */ z) => (Math.hypot((x - C.cx) / C.rx, (z - C.cz) / C.rz) - 1) * C.rx * 0.9;
/** A field value (0..1) as a distance the kit's soft edge can read: negative inside the patch (above `at`). */
const patch = (/** @type {number} */ v, /** @type {number} */ at) => (at - v) * 14;
const bareness = (/** @type {number} */ x, /** @type {number} */ z) => field(x, z, 3.2, 14) * 0.5 + field(x, z, 9, 15, 1.6) * 0.5 + Math.min(1, Math.max(0, (surfaceY(x, z) - 0.2) / H.h)) * 0.12;

/** The recipe: the lawn's whole 120 m square (the hill rides inside it), edge to edge. */
export const WINDISLE_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  box: Object.freeze({ minX: -60, maxX: 60, minZ: -60, maxZ: 60 }),
  size: 512, // 23 cm a texel: the zones are metres wide and soft; the kit's grain carries the fine detail
  seed: 23,
  colours: [0x9cc274, 0x93bb6d, 0xa7c97a, 0x9ec371], // near the plan's grass (0x8fb46a, as the old plane showed it), so the view is as bright as before
  water: (/** @type {number} */ x, /** @type {number} */ z) => Math.min(Math.hypot(x - L.x, z - L.z) - L.r, cove(x, z)),
  walls: (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(Math.hypot(x - L.x, z - L.z) - L.rimR) - P.RIM_WIDTH / 2, // the crater's rim: scree at its foot
  trees: P.trees().map((t) => ({ x: t.x, z: t.z, r: 0.5 })),
  zones: /** @type {Zone[]} */ ([
    { near: (x, z) => (1 - dryness(x, z)) * 12, from: 4.4, within: 5.8, ground: 'straw', amount: 0.5, modeAmount: 0, wobble: 2.5 }, // dry stretches bleach to straw
    { near: (x, z) => dryness(x, z) * 12, from: 4.2, within: 5.6, ground: 'turf', amount: 0.4, modeAmount: 0, wobble: 2 }, // damp ones are deep clover
    { near: (x, z) => patch(bareness(x, z), 0.83), from: 0, within: 1.8, ground: 'redEarth', amount: 0.48, wobble: 1.8 }, // the wind has stripped the turf to red scoria
    { near: (x, z) => Math.hypot(x - H.x, z - H.z) - H.r, from: -1, within: 2.5, ground: 'turf', amount: 0.15, modeAmount: 0, wobble: 2 }, // the hill a shade deeper than the lawn
    { near: P.PATHS.slice(0, 2), from: 0.2, within: 2.6, ground: 'turf', amount: 0.55, modeAmount: 0, wobble: 0.9 }, // round two: the grass beside the trails a little deeper (the pale gravel apron at the lake is gone: its shore is the lawn)
    { near: (x, z) => Math.max(pathGap(P.PATHS.slice(0, 2), x, z), Math.hypot(x - H.x, z - H.z) - H.r), from: -0.25, within: 0.45, colour: 0xb59a6e, amount: 0.92, mode: 0, wobble: 0.35 }, // the worn path, only inside the hill's circle (round three: the pale rim round the lake path end is gone)
  ]),
  key: 'windisle',
});

/** Paints the lawn and the hill from one recipe (the same map: no seam where the hill meets the lawn). Returns what to give back, or null when there is neither mesh. */
export function paintWindisleGround(/** @type {import('three').Scene} */ scene, /** @type {import('./naturegroundmat.js').TierLike} */ tier) {
  const lawn = /** @type {import('three').Mesh | undefined} */ (scene.children.find((c) => /** @type {import('three').Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  const hill = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName('windisle:hill'));
  const made = [lawn, hill].filter((m) => !!m).map((onto) => makePaintedGround({ ...WINDISLE_GROUND_RECIPE, onto, grain: 0.55, tier }));
  if (!made.length) return null;
  return { dispose() { for (const m of made) m.dispose(); } };
}
