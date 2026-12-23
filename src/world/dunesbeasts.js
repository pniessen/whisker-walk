// DUNE OASIS: THE WILD ANIMALS (beauty pass). Built from the shared animals kit (natureanimals.js), bodies unchanged, only their colours and a size: two rock agamas (the kit's lizard, grown to a
// hand-and-a-half long: the common big desert lizard of Sahara and Arabian sand, sun-basking and bobbing; a dark slate-blue body with a rusty back and orange head, to stand out from pale sand) and one
// Cape (desert) hare (the kit's hare, in its sandy-russet desert coat with a darker back: the hare of the Sahara's edge, sitting up and watching). All three sit 1 to 4 m from the tracks the family walks
// from the arrival court, on open dry sand, below the cat's height, off every collider, the pool, the camp and the places of interest. Seeded and clock-driven (the walk's own second), no random
// number, no light, no collider, no sound. They look up at her and move calmly a little way off (the kit's own manners); nothing is chased or hurt. One draw call. Lazy stage only (duneslife.js; the kit itself is stage c).
import * as THREE from 'three';
import { ST } from './dunesstages.js'; // ST.c: the animals kit, its own lazy stage (dunesstagec.js)
import { dryOpen } from './dunesfauna.js';
import { meshY } from './dunesground.js';

/** The rock agama: [back, belly]; the kit's lizard, scaled 3.2 times. */
export const AGAMA = Object.freeze({ size: 3.2, colours: Object.freeze([0x2f66a8, 0xe0b078]), marks: Object.freeze([{ on: 'head', hex: 0xe8741c, soft: 0.1 }, { on: 'neck', hex: 0xe8741c, soft: 0.1 }]) });
/** The Cape hare: a rufous sandy back and a pale belly. */
export const HARE = Object.freeze({ coat: 0x7c4a26, colours: Object.freeze([0x7c4a26, 0xe8d9bc]) });

/** Where they are: the agamas on the sand between the court's two tracks and east of the pool track, the hare on the sand west of the camp track. */
export function beastPlaces() {
  return [
    { kind: 'lizard', x: 0.2, z: 28.6, yaw: 2.6, look: AGAMA },
    { kind: 'lizard', x: 7.5, z: 30.5, yaw: 3.6, look: AGAMA },
    { kind: 'hare', x: -5.4, z: 29, yaw: 0.6, look: HARE },
  ].map((b) => ({ ...b, y: meshY(b.x, b.z) }));
}

/** @param {{ quality: 'high' | 'low' | 'lite', reducedMotion: boolean }} o */
export function createDunesBeasts(o) {
  const kit = ST.c; // (not in: never so in the game: no animals)
  const wild = kit ? kit.makeAnimals({ animals: /** @type {import('./natureanimals.js').AnimalPlace[]} */ (/** @type {unknown} */ (beastPlaces())), seed: 31, quality: o.quality, reducedMotion: o.reducedMotion, ground: meshY, ok: dryOpen(), name: 'dunes:beasts' }) : { object: new THREE.Group(), update() {}, dispose() {}, info: { count: 0, triangles: 0, drawCalls: 0 }, animals: [] };
  return {
    wild, object: wild.object, triangles: wild.info.triangles, drawCalls: wild.info.drawCalls,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ cat) { if (!o.reducedMotion) wild.update(t, cat); },
    dispose() { wild.dispose(); },
  };
}
