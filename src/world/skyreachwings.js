// Skyreach beauty pass "birds and insects": the wings of the place, made with the place's life (skyreachlife.js), so a lite phone never builds them.
//   * THREE BARN SWALLOWS (the nature kit's soarer, one kind, one loose group) circle high over the two islands and the gap between them: blue-black backs, cream bellies, a
//     rust throat and a long forked tail. They are what a meadow in the open air really has (swallows hunt over flowers and grass, and only need sky). They ignore the cat.
//   * THREE BUTTERFLIES (a brimstone yellow, a small blue and an orange) that rest on the sky-flowers' blooms and flit between them, and ONE BEE that works the first bloom,
//     near the spawn, so it is seen from the first step.
// Everything is the kit's (docs/nature-kit/birds.md): one merged mesh each, so two draw calls, no light, no collider, nothing see-through, no glowing dots. Seeded placement from
// fixed numbers (no Math.random); motion is a function of the walk's clock; under reduced motion each holds one pleasant frame. LOW draws about half, LITE none.
// Budget (the owner's pass, bird theme): up to 4,000 triangles and 2 draw calls (3 swallows 2,328 + 3 butterflies 768 + 1 bee 392 = 3,488 on the full rung).
import { makeBirds } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import { rockDetail } from './skyreachrock.js';
import * as P from './skyreachplan.js';

export const WINGS_CAPS = Object.freeze({ triangles: 4000, drawCalls: 2 });

/** The barn swallow: the soarer, small and quick, a cream belly, a rust throat, a long forked tail. */
export const SWALLOW = Object.freeze({ size: 0.45, span: 0.95, beak: { len: 0.03, depth: 0.014, curve: 0, wide: 1.4 }, tail: { len: 0.4, fork: 0.9, width: 0.085 }, colours: [0x24365e, 0xf0e2c8, 0x8a3f2a, 0x16213d], beakColour: 0x1c1c20, legColour: 0x3a2e2a });
export const SWALLOW_SCALE = 3.2; // the kit's bodies are tiny at the game's scale: about half a metre long with a metre of wing, so they read from the path

/** Where each swallow circles (x, z) and how high it flies: one over each island and one between them, so the sky is never empty. A circle is 8 to 16 m across. */
export const SWALLOWS = Object.freeze([
  Object.freeze({ x: 2, z: 3, y: 2.4, yaw: 0.4 }),
  Object.freeze({ x: 15, z: -3, y: 3.4, yaw: 2.2 }),
  Object.freeze({ x: 33, z: 2, y: 2.8, yaw: 4.1 }),
]);

/** The blooms the insects visit: the head of each sky-flower (the petals' top is about 0.8 m up). */
export const BLOOM_SITES = Object.freeze(P.FLOWER_SPOTS.map((f) => Object.freeze([f.x, 0.8, f.z])));
export const BUTTERFLY_SCALE = 4;

/** The insects, in the order LOW keeps them (every second one is dropped, so the one bee goes first): three butterflies, then the bee. */
export const INSECTS = Object.freeze([
  Object.freeze({ kind: 'butterfly', x: P.FLOWER_SPOTS[0].x + 0.6, z: P.FLOWER_SPOTS[0].z + 0.4, y: 0.9, colours: [0xf2d43a, 0xd9a21c, 0x8a5a14] }), // brimstone
  Object.freeze({ kind: 'butterfly', x: P.FLOWER_SPOTS[2].x - 0.5, z: P.FLOWER_SPOTS[2].z + 0.5, y: 1.0, colours: [0x5b8fe0, 0x2f4f9a, 0xe8eefc] }), // small blue
  Object.freeze({ kind: 'butterfly', x: P.FLOWER_SPOTS[1].x + 0.4, z: P.FLOWER_SPOTS[1].z - 0.6, y: 0.9, colours: [0xe8802a, 0x3a2418, 0xfff2d8] }), // orange tip
  Object.freeze({ kind: 'bee', x: P.FLOWER_SPOTS[0].x, z: P.FLOWER_SPOTS[0].z, y: 0.9 }),
]);

/** The wings of the place.
 * @param {import('three').Scene} scene
 * @param {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} tier
 * @param {boolean} reducedMotion */
export function createSkyWings(scene, tier, reducedMotion) {
  const detail = rockDetail(tier); // 1 full, 0.5 LOW, 0 LITE: the same reading of the rung as the rock's
  const quality = detail === 0 ? 'lite' : detail < 1 ? 'low' : 'high';
  const birds = makeBirds({ birds: SWALLOWS.map((s) => ({ kind: 'soarer', x: s.x, z: s.z, y: s.y, yaw: s.yaw, scale: SWALLOW_SCALE })), look: SWALLOW, seed: 7, quality, reducedMotion, name: 'skyreach:swallows' });
  const insects = makeInsects({ insects: INSECTS.map((i) => ({ ...i, scale: BUTTERFLY_SCALE })), sites: BLOOM_SITES.map((s) => [...s]), seed: 4, quality, reducedMotion, near: 70, name: 'skyreach:insects' });
  scene.add(birds.object, insects.object);
  return {
    birds, insects,
    info: Object.freeze({ triangles: birds.info.triangles + insects.info.triangles, drawCalls: birds.info.drawCalls + insects.info.drawCalls }),
    /** @param {number} t the walk's clock in seconds @param {{ x: number, z: number } | null} cat */
    update(t, cat) { birds.update(t, cat); insects.update(t, cat); },
    dispose() { birds.dispose(); insects.dispose(); },
  };
}
