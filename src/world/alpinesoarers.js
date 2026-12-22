// =============================================================================
// ALPINE VILLAGE, beauty pass round two: the birds a child really sees overhead. The old box-winged swallows (three, over the fountain, the dairy and the crossing) and the distant eagle are
// drawn again with the nature kit's soarer (naturebirds.js, docs/nature-kit/birds.md): a smooth body, a real wing that opens and folds, a banked turn. Swallows: blue-black back, cream belly, a rust throat, a deeply forked tail,
// quick and small; the eagle (a golden eagle, which really lives above alpine villages): dark brown, golden nape, broad wings, a slow wide circle. Their names ('alpine:swallow:N', 'alpine:eagle') are kept, tests read them.
// One draw call each (the old ones drew two meshes each); on LOW the middle swallow is not drawn; on LITE none. Lazy stage only. Seeded, clock-driven; reduced motion holds one frame.
// =============================================================================
import { makeBirds } from './naturebirds.js';
import { slopeY } from './alpinevillageplan.js';
import * as L from './alpinevillagelifeplan.js';

/** A look the kit's Look type does not list but its builder honours (how far a soarer circles, how fast, how fast it beats). */
const withFlight = (/** @type {import('./naturebirdshape.js').Look} */ look, /** @type {{ roam: number, speed: number, rate?: number }} */ f) => /** @type {import('./naturebirdshape.js').Look} */ (Object.assign({}, look, f));

const SWALLOW = withFlight({ size: 1, colours: [0x23325a, 0xf0e6d4, 0x8a4a30, 0x23325a], beak: { len: 0.03, depth: 0.014, curve: 0, wide: 1 }, tail: { len: 0.4, fork: 1, width: 0.1 }, legLen: 0.04, span: 0.62, beakColour: 0x1b1b1d, legColour: 0x2b2420 }, { roam: 6.5, speed: 6.5, rate: 22 });
const EAGLE = withFlight({ size: 1, colours: [0x4a3a28, 0x6e5a40, 0xb0904c, 0x2a2118], beakColour: 0xd8b040, legColour: 0xd8b040, span: 0.95 }, { roam: 18, speed: 3.5 });
/** How big each is beside the cat: a swallow's wings about a hand and a half across, an eagle's about two metres. */
export const SWALLOW_SCALE = 0.6, EAGLE_SCALE = 2.6;
/** How high above the slope each flies, in metres (the swallows low enough to see from the lanes). */
const SWALLOW_HIGH = 4.2, EAGLE_HIGH = 15;

/**
 * @param {{ tier?: { bare?: boolean, rung?: number } | null, reducedMotion?: boolean }} ctx
 * @param {'high' | 'low' | 'lite'} quality the kit's tier word
 */
export function createAlpineSoarers(ctx, quality) {
  const reducedMotion = !!ctx.reducedMotion;
  const swallows = L.SWALLOWS.map((def, i) => makeBirds({
    // a loose trio, each on its own small circle round its own place; the kit puts it ~6 m out from home, so home is the spot
    birds: [{ kind: 'soarer', x: def.spot.x, z: def.spot.z, y: SWALLOW_HIGH + (i % 2) * 0.8, yaw: i * 2, scale: SWALLOW_SCALE, look: SWALLOW }],
    seed: 41 + i, quality: quality === 'lite' || (quality === 'low' && i % 2 === 1) ? 'lite' : 'low',
    // (the swallows are small and quick: the kit's leaner body, 452 triangles, keeps the whole pass inside its budget)
    reducedMotion, ground: slopeY, name: `alpine:swallow:${i}`,
  }));
  const eagle = makeBirds({ birds: [{ kind: 'soarer', x: L.EAGLE.x, z: L.EAGLE.z + 16, y: EAGLE_HIGH, yaw: 1, scale: EAGLE_SCALE, look: EAGLE }], seed: 47, quality, reducedMotion, ground: slopeY, name: 'alpine:eagle' });
  const all = [...swallows, eagle];
  return {
    swallows, eagle,
    objects: all.map((g) => g.object),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const g of all) g.update(t, cat); },
    dispose() { for (const g of all) g.dispose(); },
  };
}
