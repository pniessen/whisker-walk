// TULIP POLDER: THE BIG PLANTS (beauty pass). The poplar rows (north and east) and the willows (south ditch) are the nature kit's makeTreeCrown (natureplantwoody.js, docs/nature-kit/plants.md): a tapering trunk
// with leaf clumps and sky between them (poplar: a tall narrow column; willow: a dome over hanging fronds), a different size and tint each. Only the trees near the cat are the full kit shape (one draw each,
// `near`, so the triangles stay small); every tree keeps a plain slim stand-in that is drawn always and lies INSIDE the kit crown, so the far rows stay whole and the near ones simply grow richer as she walks up.
// Same places and sizes as the plan's trees (polderplan.js: poplars(), willows()), so the colliders still fit. Seeded (hash01 of a tree's own place), no clock of its own.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as P from './polderplan.js';
import { makeTreeCrown } from './natureplantwoody.js';

/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** The most trees the kit draws at once, and how far from the cat it draws them (metres): poplars 228 and willows 548 triangles each at HIGH. */
export const NEAR = Object.freeze({ poplar: 16, willow: 14 });
/** How much bigger or smaller than the plan's size this tree stands (0.82 to 1.18, the kit crown and its stand-in alike). */
const grow = (/** @type {{ x: number, z: number }} */ t, /** @type {number} */ salt) => 0.82 + 0.36 * hash01(t.z, t.x, salt + 1);
export const BARK = 0x6e5a46;

/** The kit's trees for both rows: { object, update(t, cat), dispose() }. Poplar and willow are two draws. */
export function makePolderTrees(/** @type {{ tier?: string, reducedMotion?: boolean }} */ ctx) {
  const tier = /** @type {'high' | 'low' | 'lite'} */ (ctx.tier ?? 'high'), reducedMotion = !!ctx.reducedMotion;
  const tune = (/** @type {{ x: number, z: number, s: number, colour: number }} */ t, /** @type {number} */ salt, /** @type {number} */ k) => ({ x: t.x, z: t.z, yaw: hash01(t.x, t.z, salt) * 6.283, scale: t.s * k * grow(t, salt), colour: t.colour });
  const poplars = makeTreeCrown({ kind: 'poplar', placements: P.poplars().map((t) => tune(t, 81, 0.95)), colours: [0x7fa35e, 0x6f9a52, 0x8fb46a, 0x5f8f4c], trunk: BARK, seed: 5, tier, reducedMotion, near: NEAR.poplar });
  const willows = makeTreeCrown({ kind: 'willow', placements: P.willows().map((t) => tune(t, 91, 0.62)), colours: [0x8fb46a, 0x7fa35e, 0x9bbd74], trunk: 0x6a5a44, seed: 6, tier, reducedMotion, near: NEAR.willow });
  const object = new THREE.Group();
  object.add(poplars.object, willows.object);
  return {
    object,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { poplars.update(t, cat); willows.update(t, cat); },
    dispose() { object.remove(poplars.object, willows.object); poplars.dispose(); willows.dispose(); },
  };
}

/** The plain stand-ins (drawn always, merged into the place's own buckets): a poplar's column as five stacked leaf lumps, a willow's trunk and dome; both lie inside the kit's crown of the same tree. */
export function drawFarTrees(/** @type {Kit} */ kit, /** @type {{ paint: THREE.Material }} */ M) {
  for (const t of P.poplars()) {
    const k = t.s * 0.95 * grow(t, 81), j = hash01(t.x, t.z, 71) - 0.5;
    for (let i = 0; i < 5; i++) { // the kit's own profile (a swelling column), a little narrower, each lump its own tone
      const u = i / 4, r = (0.62 * Math.sin(Math.PI * (0.2 + u * 0.78)) + 0.1) * 0.7 * k, a = i * 2.4;
      kit.put('crown', M.paint, paint(place(new THREE.SphereGeometry(1, 5, 3), t.x + Math.cos(a) * 0.05 * k, (1.5 + u * 4.4) * k, t.z + Math.sin(a) * 0.05 * k, { sx: r, sy: 0.95 * k, sz: r, yaw: a }), t.colour, j * 1.2 + (i % 2) * 0.35 - 0.55));
    }
  }
  for (const t of P.willows()) {
    const k = t.s * 0.62 * grow(t, 91), j = hash01(t.x, t.z, 72) - 0.5;
    kit.put('trunk', M.paint, paint(place(new THREE.CylinderGeometry(0.17 * k, 0.24 * k, 1.9 * k, 6), t.x, 0.95 * k, t.z), 0x6a5a44));
    kit.put('crown', M.paint, paint(place(new THREE.SphereGeometry(1, 7, 4), t.x, 2.9 * k, t.z, { sx: 1.25 * k, sy: 0.85 * k, sz: 1.25 * k }), t.colour, j));
  }
}
