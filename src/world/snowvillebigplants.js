// SNOWVILLE beauty pass "big plants": the village's firs, drawn. The place drew every fir as stacked smooth cones with six-sided snow lumps on them; here every one of the plan's firs (the village's, the fir wood's, the treeline round
// the edge) and three new groves are the nature kit's own conifer (natureplantwoody.js: drooping star-edged tiers, dark underneath, a trunk to the ground), dark green with snow-laden tiers. ONE rule for all of them: the old cones and
// their lumps are not drawn (snowvilleparts.js drawFirs and snowvilledetail.js firClumps step aside when this stage is loaded). Where each stands and which get the full shape: snowvillebigplan.js. Two builder calls (two draws, and the
// shadow stand-in of the first): the near firs in the kit's full shape (272 triangles on HIGH, 152 on LOW, 42 on LITE), everything else in the kit's far shape (about 42), so the triangles go where the walk looks. Every tree is drawn on
// every setting (keep: 'all'): no bare trunk, no invisible collider. No collider or light of its own here (the groves' trunks have theirs in the plan), no random number, no clock of its own: the walk's time comes in through update;
// reduced motion holds the kit's still frame. Part of the lazy stage (snowvillestageb.js wraps the wing's life with withFirs); nothing runs at start-up.
import { crownPlan } from './snowvillebigplan.js';
import { makeTreeCrown } from './natureplantwoody.js';

/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

export const NEAR_SEED = 41, FAR_SEED = 43;
/** The tones: a dark spruce green, a cooler one and a snow-laden tier (the kit lights each tier's upper faces and darkens its underside; it cycles them tier by tier). */
export const FIR_TONES = [0x2b5444, 0x3a6a54, 0xc9dae6, 0x2f5a46, 0x4a7a64];
/** The far shape's palette: the kit's far trees use the first and last tone, so a white last tone would make the whole treeline white. */
export const FAR_TONES = [0x2b5444, 0x48766a];
const TRUNK = 0x5a3e2a;

/** @type {Plant[]} */ let live = [];
/** Builds the crowns into `scene` (replacing any earlier ones). Returns the two builders' results. */
export function drawCrowns(/** @type {import('three').Object3D} */ scene, /** @type {unknown} */ tier, reducedMotion = false) {
  for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); }
  const plan = crownPlan(), t = /** @type {import('./natureplantbase.js').TierLike} */ (tier);
  const near = makeTreeCrown({ kind: 'conifer', placements: plan.near, colours: FIR_TONES, trunk: TRUNK, seed: NEAR_SEED, tier: t, reducedMotion, keep: 'all', shadow: true });
  const far = makeTreeCrown({ kind: 'conifer', placements: plan.far, colours: FAR_TONES, trunk: TRUNK, seed: FAR_SEED, tier: 'lite', reducedMotion, keep: 'all' });
  for (const p of [near, far]) { scene.add(p.object); live.push(p); }
  return { near, far };
}
/** The walk's clock and the cat's spot, once a frame. */
export function tickCrowns(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { for (const p of live) p.update(t, cat ?? undefined); }
export function disposeCrowns(/** @type {import('three').Object3D} */ scene) { for (const p of live.splice(0)) { scene.remove(p.object); p.dispose(); } }

/**
 * The wing's life, with the firs added: the crowns are built with it, move with its clock and go with it. (The wing's object has getters, so its own methods are wrapped in place, not copied.)
 * @template {{ update?: (dt: number, t: number, cat?: { x: number, z: number } | null) => void, dispose?: () => void }} L
 * @param {L} life
 * @param {{ scene: import('three').Object3D, tier?: unknown, reducedMotion?: boolean }} ctx
 */
export function withFirs(life, ctx) {
  drawCrowns(ctx.scene, ctx.tier, !!ctx.reducedMotion);
  const update = life.update, dispose = life.dispose;
  life.update = (dt, t, cat) => { update?.(dt, t, cat); tickCrowns(t, cat); };
  life.dispose = () => { disposeCrowns(ctx.scene); dispose?.(); };
  return life;
}
