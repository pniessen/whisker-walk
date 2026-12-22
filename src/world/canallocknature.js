// =============================================================================
// CANAL LOCK, beauty pass: BIRDS AND INSECTS. The nature kit's own builders (naturebirds.js, natureinsects.js), coloured and placed for this canal: a grey heron wading the bank by the lower pound, a mallard drake
// paddling on its water, and three butterflies over the cottage garden's flower beds. They replace the life's first blob ducks and stick heron (canallocklife.js). Two draw calls, about 2,400 triangles at the highest quality.
// Seeded and clock-driven (the life's one clock T), no Math.random; reduced motion holds the kit's still frame; LOW draws about half, LITE none. Nothing is solid, nothing chases the cat: they look up and move away.
// Part of the lazy stage (canallockstageb.js); nothing here runs at start-up.
// =============================================================================
import { Group } from 'three';
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { hash01 } from './hashmath.js';
import { CANALLOCK_GROUND } from './canallockground.js';
import { POUNDS, TOWPATH, COTTAGE, pathGap } from './canallockplan.js';

/** The grey heron: slate back, pale belly and neck, a black stripe over the eye, a yellow-orange bill, olive legs. */
const HERON = Object.freeze({ size: 0.35, colours: [0x8d99a3, 0xe3e6e8, 0xeceeef, 0x25282e], beakColour: 0xd9a63c, legColour: 0x8f8a52 });
/** The mallard drake: grey-brown back, pale flank, a bottle-green head, a blue wing patch, a yellow bill, orange feet. */
const MALLARD = Object.freeze({ size: 0.4, colours: [0x8b8576, 0xc9c4b6, 0x2f6e4c, 0x34467a], beakColour: 0xdcb42e, legColour: 0xe08a30 });

/** The wading strip of the lower pound's south bank (between the water's edge and the towpath), west of the boat; the heron stays on it. */
export const HERON_BANK = Object.freeze({ x0: -47, x1: -38, z0: POUNDS.lower.maxZ + 0.1, z1: TOWPATH.z - TOWPATH.w / 2 - 0.15 });
/** The open water the mallard keeps to (west of the moored boat, clear of the reeds at the banks). */
export const MALLARD_WATER = Object.freeze({ x0: -42, x1: -29, z0: -1.4, z1: 1.9, y: 0.04 });
/** The garden's flower beds (canallockscenery.js: the same two beds and the same hash), as [x, y, z] of each bloom. */
export function gardenFlowers() {
  const out = /** @type {number[][]} */ ([]);
  for (const [bx, w] of [[51.5, 3.4], [55.5, 2.4]]) {
    const by = CANALLOCK_GROUND.y(bx, 8);
    for (let i = 0; i < 12; i++) out.push([bx - w / 2 + 0.3 + hash01(i, bx, 91) * (w - 0.6), by + 0.34, 6.6 + hash01(i, bx, 92) * 2.8]);
  }
  return out;
}
/** Butterflies' homes: over the beds, a little apart, never over the cottage's own circles. */
export const BUTTERFLY_HOMES = Object.freeze([{ x: 51.2, z: 8.0 }, { x: 53.6, z: 7.4 }, { x: 55.9, z: 8.6 }]);

/** Where the birds and insects may be at all (a test reads this): the bank strip, the water and the garden beds; none of it on a path or inside a solid circle. */
export const inZone = (/** @type {number} */ x, /** @type {number} */ z) => (x >= HERON_BANK.x0 && x <= HERON_BANK.x1 && z >= HERON_BANK.z0 && z <= HERON_BANK.z1)
  || (x >= MALLARD_WATER.x0 && x <= MALLARD_WATER.x1 && z >= MALLARD_WATER.z0 && z <= MALLARD_WATER.z1)
  || (Math.hypot(x - COTTAGE.x, z - COTTAGE.z) < 14 && z < COTTAGE.z - COTTAGE.d / 2);

/** @param {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} ctx */
export function createCanalLockNature(ctx) {
  const quality = ctx.tier?.bare ? 'lite' : birdTier(ctx.tier?.rung ?? 0), still = !!ctx.reducedMotion;
  const g = (/** @type {number} */ x, /** @type {number} */ z) => CANALLOCK_GROUND.y(x, z);
  const bank = (/** @type {number} */ x, /** @type {number} */ z) => x >= HERON_BANK.x0 && x <= HERON_BANK.x1 && z >= HERON_BANK.z0 && z <= HERON_BANK.z1 && pathGap(x, z) > 0.1;
  const pond = (/** @type {number} */ x, /** @type {number} */ z) => x >= MALLARD_WATER.x0 && x <= MALLARD_WATER.x1 && z >= MALLARD_WATER.z0 && z <= MALLARD_WATER.z1;
  const hx = -43, hz = (HERON_BANK.z0 + HERON_BANK.z1) / 2;
  const heron = makeBirds({ birds: [{ kind: 'wader', x: hx, z: hz, y: g(hx, hz), yaw: Math.PI / 2, scale: 6 }], look: HERON, seed: 11, quality, reducedMotion: still, ground: g, ok: bank, name: 'canallock:heron-kit' });
  const mallard = makeBirds({ birds: quality !== 'high' ? [] : [{ kind: 'duck', x: -34, z: 0.5, y: MALLARD_WATER.y, yaw: 1.2, scale: 4.5 }], look: MALLARD, seed: 4, quality, reducedMotion: still, water: MALLARD_WATER.y, ground: () => MALLARD_WATER.y, ok: pond, name: 'canallock:mallard' });
  // (the kit's `ok` and `water` are per group, so the heron and the drake are two groups: three draw calls with the butterflies, the animals' allowance)
  const flowers = gardenFlowers();
  const insects = makeInsects({ insects: BUTTERFLY_HOMES.map((b) => ({ kind: 'butterfly', x: b.x, z: b.z, y: g(b.x, b.z) + 0.4, scale: 4.5 })), sites: flowers, seed: 5, quality, reducedMotion: still, name: 'canallock:butterflies' });
  const object = new Group();
  object.name = 'canallock:nature';
  object.add(heron.object, mallard.object, insects.object);
  return {
    object, heron, mallard, insects,
    info: () => ({ triangles: heron.info.triangles + mallard.info.triangles + insects.info.triangles, drawCalls: heron.info.drawCalls + mallard.info.drawCalls + insects.info.drawCalls }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { const c = cat ?? null; heron.update(t, c); mallard.update(t, c); insects.update(t, c); },
    dispose() { object.removeFromParent(); heron.dispose(); mallard.dispose(); insects.dispose(); },
  };
}
