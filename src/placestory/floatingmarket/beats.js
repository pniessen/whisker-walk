// A LUNCH FOR GRAN (the Floating Market's story, design section 7; walk-scoped: no THREE, no clock, no saved field: the story lives for one walk). Nobody chases anyone, nothing is lost, every beat waits for ever.
// The hop from boat to boat is not built yet (the later slice), so the story is told on the planks, the bridge and the far walk, a loop that closes by itself: out along the near walkway, over the bridge, home along the far walk.
//   1 FRUIT   the fruit seller's mango lies in its basket: carry it over the bridge to Gran, on the far walk      2 HERBS   the noodle seller has no herbs left: a blue bird shows where they lie, on the far walk; carry them back
//   3 LUNCH   a bowl of noodles and a posy of flowers: carry both to the lunch mat by Gran      4 TOLD   everyone shares lunch, and the warmest mat is hers
import { FRUIT_SELLER, NOODLE_SELLER, FLOWER_SELLER, GRAN } from '../../world/floatingmarketlifeplan.js';

export const BEAT = Object.freeze({ FRUIT: 1, HERBS: 2, LUNCH: 3, TOLD: 4 });
export const NUDGE_S = 90; // seconds without a step forward, and the story takes the next step itself
export const HEAR = 9; // metres: the faint chime sounds once when she first comes this near the next place
export const REACH = 3; // how near a seller or the mat she must be to give
export const PICK_REACH = 2.4; // how near a thing of the story's she is offered it (wider than a carried thing's own: a running cat is told in time)

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
export const SELLERS = Object.freeze({ fruit: pt(FRUIT_SELLER.x, FRUIT_SELLER.z), noodles: pt(NOODLE_SELLER.x, NOODLE_SELLER.z), flowers: pt(FLOWER_SELLER.x, FLOWER_SELLER.z), gran: pt(GRAN.x, GRAN.z) });
/** Where each thing lies for her mouth: all on the plank lanes, a step beside the one who gives it. */
export const AT = Object.freeze({
  fruit: pt(FRUIT_SELLER.x - 1.4, FRUIT_SELLER.z + 0.2), // the mango, by the fruit seller
  herbs: pt(-16, -11), // the herbs, on the far walk, west of the bridge, where the blue bird points
  bowl: pt(NOODLE_SELLER.x - 1.4, NOODLE_SELLER.z + 0.2), // the bowl of noodles, by the noodle seller
  posy: pt(FLOWER_SELLER.x - 1.4, FLOWER_SELLER.z), // the posy, by the flowers seller
});
export const MAT = pt(GRAN.x - 2.2, GRAN.z - 1.3); // the lunch mat, by Gran's stool, on the walk's back edge
export const MAT_REACH = 2.8;
export const CUSHION = pt(GRAN.x - 2.2, GRAN.z + 0.1); // the warmest mat, beside the lunch mat, laid when lunch is shared
/** The things she carries, in the order of the story. */
export const ITEMS = Object.freeze(['fruit', 'herbs', 'bowl', 'posy']);

/** The beat after this one, given what is done. */
export function beatAfter(/** @type {number} */ beat, /** @type {{ fruit: boolean, herbs: boolean, bowl: boolean, posy: boolean }} */ d) {
  if (beat === BEAT.FRUIT && d.fruit) return BEAT.HERBS;
  if (beat === BEAT.HERBS && d.herbs) return BEAT.LUNCH;
  if (beat === BEAT.LUNCH && d.bowl && d.posy) return BEAT.TOLD;
  return beat;
}
