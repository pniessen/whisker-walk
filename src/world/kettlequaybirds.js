// =============================================================================
// KETTLE QUAY (beauty pass: birds and insects). The old quay's own birds, drawn with the shared nature kit (naturebirds.js, natureinsects.js) in place of the little box-and-cone ones:
// two herring-type gulls on the railing's foot (the same two spots as before), a loose flock of three town pigeons on the open paving south of the promenade (6 to 8 m off the path, where
// they peck about and flutter up when she comes close) and one more pigeon at the terrace pots; and the bees and butterflies of the terrace flowerpots (the geranium-and-marigold pots the plan
// already draws, one every 12 m), which perch on a pot's bloom and work it. Nothing is chased or hurt; the kit makes the birds look up, slow and flutter off when she comes near and come back.
// Seeded (the kit draws no random number); no light, no collider, two draw calls; LOW draws every other one, LITE none; reduced motion holds one still frame. Part of the lazy stage
// (kettlequaylife.js is stage b); nothing here runs at start-up. The gulls and pigeons keep the names kettlequay:gull0.. and pigeon0.. in kettlequaylife.js (empty pivots; tests read them).
// =============================================================================

import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import * as R from './istanbulcatsplan.js';

export const BIRDS_SEED = 0x4b62;
const GULL = Object.freeze({ size: 0.8, belly: 1.15, colours: Object.freeze([0x9aa2ae, 0xf0eeea, 0xf4f2ee, 0x34363e]), beakColour: 0xe8b830, legColour: 0xe89a50 });
const PIGEON = Object.freeze({ size: 1.5, belly: 1.25, head: 0.036, neck: 0.03, legLen: 0.06, tail: Object.freeze({ len: 0.14, width: 0.06 }), colours: Object.freeze([0x8a8e98, 0xa9a6a4, 0x4e5a72, 0x2a2c34]), beakColour: 0x3a3430, legColour: 0xd06070 });
const look = (/** @type {typeof GULL | typeof PIGEON} */ l) => ({ ...l, colours: [...l.colours], ...(("tail" in l) ? { tail: { ...l.tail } } : {}) });

/** The ground birds' placements, in the order they matter (LOW keeps the first, third, fifth): a gull, a pigeon of the flock, a gull, a pigeon, the terrace pigeon, the last of the flock. Metres. */
export const GROUND = Object.freeze([
  Object.freeze({ kind: 'crow', x: 12, z: 35.5, yaw: 1.9, kindOf: 'gull' }),
  Object.freeze({ kind: 'crow', x: 8.2, z: 26.4, yaw: 0.6, kindOf: 'pigeon' }),
  Object.freeze({ kind: 'crow', x: -2, z: 35.5, yaw: 4.4, kindOf: 'gull' }),
  Object.freeze({ kind: 'crow', x: 9.6, z: 27.6, yaw: 2.5, kindOf: 'pigeon' }),
  Object.freeze({ kind: 'crow', x: 20, z: -20.5, yaw: 5.2, kindOf: 'pigeon' }),
  Object.freeze({ kind: 'crow', x: 7.0, z: 27.9, yaw: 4.0, kindOf: 'pigeon' }),
]);
/** How far a bird may wander from its own spot (it stays on the paving it was drawn on). */
const ROAM = 2.2;
export function birdsOk(/** @type {number} */ x, /** @type {number} */ z) {
  return z < R.RAIL.z - 0.4 && GROUND.some((g) => Math.hypot(x - g.x, z - g.z) < ROAM);
}
/** The flowerpots' blooms the bees and butterflies work: the plan's pots, the blooms' tops (the world draws a bloom 0.6 m over each pot's foot). */
export const POT_SITES = (/** @type {(x: number, z: number) => number} */ ground) => R.FLOWER_POTS.slice(1).map((p) => [p.x, ground(p.x, p.z) + 0.72, p.z]);
export const INSECTS = Object.freeze([
  Object.freeze({ kind: 'butterfly', pot: 4 }), Object.freeze({ kind: 'bee', pot: 4 }), Object.freeze({ kind: 'butterfly', pot: 5 }), Object.freeze({ kind: 'butterfly', pot: 5 }),
]);

/**
 * The birds and insects as two kit groups (a draw call each, or none).
 * @param {{ ground: (x: number, z: number) => number, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} o
 */
export function createKettlequayBirds(o) {
  const rung = o.tier ? (o.tier.bare === true ? 7 : o.tier.rung ?? 0) : 0, quality = birdTier(rung), reducedMotion = !!o.reducedMotion;
  const birds = makeBirds({
    birds: GROUND.map((g) => ({ kind: g.kind, x: g.x, z: g.z, yaw: g.yaw, look: look(g.kindOf === 'gull' ? GULL : PIGEON) })),
    seed: BIRDS_SEED, quality, lean: true, reducedMotion, ground: o.ground, ok: birdsOk, name: 'kettlequay:birds',
  });
  const sites = POT_SITES(o.ground);
  const insects = makeInsects({
    insects: INSECTS.map((s) => { const p = R.FLOWER_POTS[s.pot]; return { kind: /** @type {'bee' | 'butterfly'} */ (s.kind), x: p.x + 0.3, z: p.z + 0.2, y: o.ground(p.x, p.z) + 0.8, scale: 2 }; }),
    sites, seed: BIRDS_SEED + 1, quality, reducedMotion, name: 'kettlequay:insects',
  });
  return {
    birds, insects,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) { birds.update(t, cat); insects.update(t, cat); },
    info: { count: birds.info.count + insects.info.count, triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls },
    dispose() { birds.dispose(); insects.dispose(); },
  };
}
