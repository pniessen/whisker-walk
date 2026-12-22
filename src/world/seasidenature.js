// =============================================================================
// THE SEASIDE'S BIRDS AND INSECTS (seasidelife.js makes it once a walk; part of the Seaside's chunk). Two things from the shared nature kit, nothing modelled
// by hand (docs/nature-kit/birds.md, animals.md):
//   * three oystercatchers (the kit's 'wader') on the wet sand at the surf's edge, east of the boardwalk: one merged mesh, one draw call. The first is the full
//     bird, the other two the lean one (the kit's rule for a group of three or more). They walk and peck on the sand; they never fly off and never mind the cat.
//   * two butterflies (the kit's 'butterfly', one of BUTTERFLY_COLOURS) over the sea-holly drifts in the undergrowth (seasideundergrowth.js hollyPlaces()): one
//     draw call. They flit about their own flower; nothing lands on the cat or is hers to catch.
// Placement is fixed (the wet strip and the drifts are the same on every walk, so the pictures and the walk agree); the seed only sets each bird's phase.
// No collider, no light, no find, prompt, perch or word. Reduced motion holds the kit's still frame. LOW draws the kit's every other bird and insect (the
// kit's own rule), LITE none. The kit modules load lazily here (dynamic import), so nothing joins the start-up code.
// Seeds: NATURE_SEED only; no random-number or clock calls.
// =============================================================================
import { footY } from './seasideplan.js';
import { hollyPlaces } from './seasideundergrowth.js';

/** The wet sand at the surf's edge, east of the boardwalk (its kerb at x 22, the sea at x 25): three oystercatchers, spread along the strip. */
export const WADERS = Object.freeze([
  Object.freeze({ x: 23.4, z: 33.2, yaw: Math.PI / 2 }),
  Object.freeze({ x: 23.9, z: 35.0, yaw: Math.PI / 2 + 0.4 }),
  Object.freeze({ x: 23.2, z: 36.6, yaw: Math.PI / 2 - 0.3 }),
]);
/** The butterflies' flying height over the holly (metres). */
export const BUTTERFLY_HEIGHT = 0.75;
export const NATURE_SEED = 5231;

/**
 * Builds the birds and insects into `scene` (the kit arrives lazily). ctx: { scene, tier: { rung }, reducedMotion }.
 * Returns { ready, update(t, cat), dispose(), info } where info is the two kit groups' counts, filled once they are built.
 * @param {{ scene?: import('three').Object3D | null, tier?: { rung?: number } | null, reducedMotion?: boolean }} ctx
 */
export function createSeasideNature(ctx = {}) {
  /** @type {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void, info: { count: number, triangles: number, drawCalls: number } }[]} */
  let parts = [];
  let gone = false;
  const scene = ctx.scene ?? null;
  const rung = Number.isFinite(ctx.tier?.rung) ? /** @type {number} */ (ctx.tier?.rung) : 0;
  const reducedMotion = !!ctx.reducedMotion;
  const ready = scene ? Promise.all([import('./naturebirds.js'), import('./natureinsects.js')]).then(([birds, insects]) => {
    if (gone) return;
    const tier = birds.birdTier(rung);
    const base = { seed: NATURE_SEED, quality: tier, reducedMotion, ground: footY, water: null };
    const wading = birds.makeBirds({ ...base, name: 'seasideWaders', birds: WADERS.map((p) => ({ kind: 'wader', x: p.x, z: p.z, yaw: p.yaw })) });
    const holly = hollyPlaces().slice(0, 2);
    const flying = insects.makeInsects({ seed: NATURE_SEED, quality: tier, reducedMotion, name: 'seasideButterflies', insects: holly.map((p) => ({ kind: 'butterfly', x: p.x, z: p.z, y: BUTTERFLY_HEIGHT })) });
    parts = [wading, flying];
    for (const p of parts) if (p.info.count > 0) scene.add(p.object); // LITE draws nothing: an empty group is not added
  }).catch(() => {}) : Promise.resolve();
  return {
    ready,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    dispose() { gone = true; for (const p of parts.splice(0)) { scene?.remove(p.object); p.dispose(); } },
    get info() { return { count: parts.reduce((n, p) => n + p.info.count, 0), triangles: parts.reduce((n, p) => n + p.info.triangles, 0), drawCalls: parts.reduce((n, p) => n + p.info.drawCalls, 0) }; },
  };
}
