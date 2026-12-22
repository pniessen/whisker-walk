// =============================================================================
// SILVERLEAF, UNDERGROWTH: the grass and wild flowers of the hillside's banks. Lazy stage only (made by silverleaflife.js); nothing here runs at start-up.
// A dry Aegean hill in spring: a few drifts of grass tufts (green, with straw and pale seed heads) and red poppies, yellow corn marigolds and white chamomile through them, thick beside the first stretch of the
// main path and by the grove's fork, thinning to the plain turf. Built from the shared plants kit (natureplantmeadow.js, docs/nature-kit/plants.md): the kit's tuft, never a plant of our own.
// One instanced mesh (one draw call): no collider, no light, no shadow, nothing see-through. Seeded placement only (the kit's own stream; the spots depend on nothing else), the walk's own clock moves it
// (the kit's wind), reduced motion holds the kit's one still frame. LOW draws about half the tufts, LITE none.
// =============================================================================
import { Group } from 'three';
import { makeMeadow, meadowPlacements } from './natureplantmeadow.js';
import { greeceY } from './silverleafheight.js';
import { isPaved } from './silverleafgroundtex.js';
import { clearAt } from './silverleafflowers.js';
import { inDrift } from './silverleafdrifts.js';

export const UNDERGROWTH_SPEC = Object.freeze({ tufts: 56, trianglesEach: 38, triCap: 2200, draws: 1, name: 'silverleaf:undergrowth', seed: 0x5e11 });
const POPPY = 0xd2342a, MARIGOLD = 0xf0b81c, CHAMOMILE = 0xf6f2e4;
const GRASS = 0x73a04a; // a springtime green, a little richer than the turf under it
const AREA = Object.freeze({ minX: -9, maxX: 9, minZ: 9, maxZ: 31 });

/** May a tuft stand at (x, z)? Inside a drift's ellipse, 1.3 m off every path, off colliders, olive trunks, story spots and paved ground. Pure. */
export function okAt(/** @type {number} */ x, /** @type {number} */ z) {
  if (!inDrift(x, z)) return false;
  return !isPaved(x, z) && clearAt(x, z, 1.3);
}

/** The options both the placements and the mesh read. */
const options = (/** @type {'high' | 'low' | 'lite'} */ tier = 'high') => ({
  area: AREA, ok: okAt, count: UNDERGROWTH_SPEC.tufts, flowers: 0.7, colours: [POPPY, MARIGOLD, CHAMOMILE, POPPY], grass: GRASS, height: 1, edge: 1.2, back: /** @type {[number, number]} */ ([0, -1]),
  y: greeceY, seed: UNDERGROWTH_SPEC.seed, tier,
});

/** Where the tufts stand (the kit's own seeded scatter, with this world's drifts). Pure. */
export function undergrowthPlacements() { return meadowPlacements(options()); }

/** Draws the undergrowth (or nothing); returns { object, count, triangles, drawCalls, update, dispose }. `share`: 1 all, 0.5 the kit's half, 0 none. */
export function makeUndergrowth(/** @type {number} */ share = 1, /** @type {{ reducedMotion?: boolean }} */ ctx = {}) {
  if (share <= 0) return { object: new Group(), count: 0, triangles: 0, drawCalls: 0, update() {}, dispose() {} }; // LITE: none
  const tier = share >= 1 ? 'high' : 'low';
  const kit = makeMeadow({ ...options(tier), tier, reducedMotion: !!ctx.reducedMotion });
  kit.object.name = UNDERGROWTH_SPEC.name;
  kit.object.traverse((o) => { const m = /** @type {import('three').Mesh} */ (o); if (m.isMesh) { m.castShadow = false; Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); } });
  return { object: kit.object, count: kit.stats.count, triangles: kit.stats.count * kit.stats.trianglesEach, drawCalls: kit.stats.draws, update: kit.update, dispose: kit.dispose };
}
