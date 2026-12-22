// THE LANTERN WALK: where things stand (world/mangroveboardwalkplan.js: north is -z, the Landing west, the Stilt Hut east). Numbers only; the contract test floods the walk and checks that each lantern can be reached on foot.
// Every lantern is a post just off the planks (or the sand) with a lamp on it: `at` is the post, `deck` a point of the walk beside it (the lamp's height), `brine` where the keeper cat stands to point at it.
import { STILT_HUT } from '../../world/mangroveboardwalkplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

/** @typedef {{ id: string, at: { x: number, z: number }, deck: { x: number, z: number }, brine: { x: number, z: number }, post: boolean }} Lantern */

/** @type {(id: string, at: { x: number, z: number }, deck: { x: number, z: number }, brine: { x: number, z: number }, post?: boolean) => Readonly<Lantern>} */
const L = (id, at, deck, brine, post = true) => Object.freeze({ id, at, deck, brine, post });

export const LANTERNS = Object.freeze({
  // stage 1, A dark walk: the two lanterns on the near side of the first broken span (the Landing's sand and the Long Walk's first planks)
  landing: L('landing', pt(-48.5, -2.2), pt(-48.5, 0), pt(-47.2, -1.2)),
  longwalk: L('longwalk', pt(-39.4, 1.05), pt(-39.4, 0), pt(-40.4, 0.7)),
  // stage 2, The first gap: past the first span, on the Heron Bend's platform
  bend: L('bend', pt(-15, 2.7), pt(-15, 2.7), pt(-16.4, 1.3)),
  // stage 3, The low path: the Fork's own lantern, and one more: on the low spur when the tide is out, on the upper loop when it is in (nothing is ever shut)
  fork: L('fork', pt(13.5, 1.05), pt(13.5, 0), pt(12.4, 0.8)),
  spur: L('spur', pt(36, 2.5), pt(36, 3.2), pt(39.5, 1.7)),
  loop: L('loop', pt(23, 9.25), pt(23, 10), pt(21.4, 10.4)),
  // stage 4, The hut: the lantern that already stands at the hut's door (the world draws its post; the story only lights it)
  hut: L('hut', pt(STILT_HUT.lantern.x, STILT_HUT.lantern.z), pt(STILT_HUT.lantern.x, STILT_HUT.lantern.z), pt(45, -7.2), false),
});

export const REACH = 2.4; // metres from a lantern's post: she can light it from the planks beside it
export const HAMMOCK = Object.freeze({ x: STILT_HUT.hammock.x, z: STILT_HUT.hammock.z }); // where Brine curls up at the end (the sling of the hut's hammock, 0.7 m above the planks)
export const LAMP_Y = 1.55; // a lamp hangs this far above the planks it stands by (the hut's own drawn lantern is higher: HUT_LAMP_Y)
export const HUT_LAMP_Y = 1.82;
export const BRINE_START = Object.freeze({ ...LANTERNS.landing.brine });

/** The firefly homes: where the lit lanterns' fireflies drift (each lantern's post), then the roots beside the walk for the finale. */
export const FIREFLY_MAX = 24;
export const ROOT_HOMES = Object.freeze([pt(-30, -4), pt(-22, 4), pt(-8, -3), pt(2, 4), pt(10, -3.5), pt(24, -3), pt(41, 5), pt(52, -3)]);
