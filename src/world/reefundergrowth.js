// =============================================================================
// THE REEF: BEAUTY PASS, THE UNDERGROWTH. Two tight drifts of seagrass at the foot of the arrival arch, where such grass really roots (the sheltered sand beside a
// stone foot), each with a few tall ribbon-weed blades behind it: the shared plant kit's meadow tufts (no flower share: seagrass has none to see, the heads take
// the grass's own green) and its reeds without heads, both at kit size, never enlarged, in a seagrass olive taken from the sand they stand on. The drifts leave the
// path from the spawn to the arch's doorway, the doorway itself, the ladder's foot (where a bubble sets her down) and the pillars' colliders clear.
// Seeded only (the kit's own streams), no clock (the walk's seconds drive the sway), no collider, no light. HIGH draws every plant, LOW about half (the kit's own
// thinning: not halved again here), LITE none; reduced motion holds the kit's still, mid-breeze frame. Two draw calls, about 2,300 triangles.
// =============================================================================

import * as P from './reefplan.js';

export const UG = Object.freeze({
  seed: 4417,
  tufts: 48,
  grass: 0x84a04a, // the seagrass olive on pale sand
  weed: 0x6c9650,
  seedHeads: Object.freeze([0x86a04e, 0x7c9a48, 0x8fa656]), // the grass's own green, so the heads do not show as flowers
  drifts: Object.freeze([
    Object.freeze({ id: 'west', x: -3.4, z: 31.3, rx: 2.1, rz: 1.5, weed: Object.freeze([[-3.7, 30.3]]) }), // the arch's west foot
    Object.freeze({ id: 'east', x: 3.2, z: 30.7, rx: 1.9, rz: 1.5, weed: Object.freeze([[3.3, 29.9]]) }), // between the east pillar and the ladder
  ]),
  pillars: Object.freeze([[-1.85, 31], [1.85, 31]]),
  pillarClear: 0.8, // beyond the collider's 0.5 m
  laneHalf: 1.5, // the doorway lane: |x| < 1.5 from the spawn up through the arch
  ladderFoot: Object.freeze([3.2, 34.4]),
  ladderClear: 1.6,
});

/** Is (x, z) ground a drift may root in: inside one of the two ovals, off the lane, the pillars' feet and the ladder's foot. @param {number} x @param {number} z */
export function undergrowthOk(x, z) {
  if (Math.abs(x) < UG.laneHalf && z > 26) return false;
  if (UG.pillars.some(([px, pz]) => Math.hypot(x - px, z - pz) < UG.pillarClear)) return false;
  if (Math.hypot(x - UG.ladderFoot[0], z - UG.ladderFoot[1]) < UG.ladderClear) return false;
  return UG.drifts.some((d) => ((x - d.x) / d.rx) ** 2 + ((z - d.z) / d.rz) ** 2 <= 1);
}

/** The one meadow call: an area round both ovals, the tufts only where `undergrowthOk` allows. @param {string} tier */
export function meadowOptions(tier) {
  const xs = UG.drifts.map((d) => [d.x - d.rx, d.x + d.rx]).flat(), zs = UG.drifts.map((d) => [d.z - d.rz, d.z + d.rz]).flat();
  return {
    area: { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) },
    ok: undergrowthOk, count: UG.tufts, flowers: 0, grass: UG.grass, seedColours: [...UG.seedHeads], edge: 0.8, back: /** @type {[number, number]} */ ([0, -1]), height: 1,
    y: (/** @type {number} */ x, /** @type {number} */ z) => P.reefY(x, z) - 0.02, seed: UG.seed, tier,
  };
}

/** @returns {{ x: number, z: number }[]} where the ribbon weed roots (a few, behind the grass). */
export const weedSpots = () => UG.drifts.flatMap((d) => d.weed.map(([x, z]) => ({ x, z })));

/**
 * createReefUndergrowth({ scene, tier, reducedMotion }) -> { objects, update(t, cat), dispose(), stats, ready }. The plant kit is loaded on its own (a lazy chunk the stage does not carry): the plants
 * appear when it is in (`ready` resolves then); until then update and dispose do nothing.
 * @param {{ scene: import('three').Object3D, tier?: string | null, reducedMotion?: boolean }} o
 */
export function createReefUndergrowth({ scene, tier = 'high', reducedMotion = false }) {
  const rung = tier === 'low' || tier === 'lite' ? tier : 'high';
  const stats = { tris: 0, calls: 0 };
  /** @type {{ object: import('three').Object3D, update: (t: number, cat?: { x: number, z: number }) => void, dispose: () => void, stats: { count: number, trianglesEach: number, draws: number } }[]} */ const parts = [];
  /** @type {import('three').Object3D[]} */ const objects = [];
  let gone = false;
  const ready = rung === 'lite' ? Promise.resolve() : Promise.all([import('./natureplantmeadow.js'), import('./natureplantflora.js')]).then(([{ makeMeadow }, { makeReeds }]) => {
    const meadow = makeMeadow({ ...meadowOptions(rung), reducedMotion });
    const weed = makeReeds({ head: 'none', blade: UG.weed, placements: weedSpots().map((s) => ({ x: s.x, z: s.z, y: P.reefY(s.x, s.z) - 0.02 })), seed: UG.seed, tier: rung, reducedMotion });
    for (const k of [meadow, weed]) {
      if (gone) { k.dispose(); continue; }
      k.object.name = 'reef:undergrowth'; scene.add(k.object); parts.push(k); objects.push(k.object);
      stats.tris += k.stats.count * k.stats.trianglesEach; stats.calls += k.stats.draws;
    }
  }).catch(() => {}); // (no kit, no undergrowth: the walk goes on)
  return {
    objects, ready, stats,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const k of parts) k.update(t, cat); },
    dispose() { gone = true; for (const k of parts) { scene.remove(k.object); k.dispose(); } parts.length = 0; },
  };
}
