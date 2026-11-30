// =============================================================================
// PLACE JOBS, THE OLD HOUSE: THE LOST TOY MOUSE (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   house-toymouse  Mochi's toy mouse   listen (Mochi mews in the hall and runs up the stairs), reach (she leads through the bedroom and up the back stair to the attic, a squeak ahead), carry
//   (grab: the toy mouse among the old toys), sneak (the old dog on the parlour rug watches the way to Mochi), carry (the mouse to her)
// Where things are: housedata.js. What they look and sound like: houseacts.js. Every step is found from where the last one ended by a CHARACTER: Mochi, the house's own kitten, mews, trots
// ahead, looks back when the cat falls behind, and waits at each place (no light pillar anywhere); a squeak toy sounds in the attic; the old dog lifts his chin before he looks. The house has no
// errand of its own, so nothing is quieted but the world's dog (world/housealive.js sits him out and houselife.js puts him back). No step needs a skill: stairs, a bedroom, stairs, a hall.
// The story's order differs from the plan's list by one swap, to make the geography honest: the dog's rug is not on the way to the stairs, so he guards the way back down to Mochi instead.
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerHouseActs } from './houseacts.js';
import {
  KITTEN_HOME, STAIR_FOOT, LANDING, LANDING_WHERE, ATTIC_WHERE, ATTIC_RETRY, MOCHI_ATTIC, MOUSE_AT, MOCHI_REST, DOG_AT, DOG_YAW, DOG_YAWS, SNEAK_WHERE, SNEAK_RETRY, DELIVER, LEVEL_Y,
} from './housedata.js';

registerJobText({
  'house.job.toymouse.premise': () => phrase('house.job.toymouse.premise'),
  'house.job.toymouse.finish': () => phrase('house.job.toymouse.finish'),
});
registerHouseActs();

const at2 = (p) => ({ x: p.x, z: p.z });
const at3 = (p, y) => ({ x: p.x, y, z: p.z });
const mochi = () => ({ type: 'house-mochi', who: 'mochi', at: at2(KITTEN_HOME), yaw: 0 }); // she is already in the hall: the walk's own kitten is found and used (houseacts.js)
const dog = () => ({ type: 'house-dog', who: 'dog', at: at2(DOG_AT), yaw: DOG_YAW });

const JOB = Object.freeze({
  id: 'house-toymouse', place: 'house', icon: 'mouse', premise: 'house.job.toymouse.premise', finish: 'house.job.toymouse.finish', ending: 'house-nap',
  cast: [mochi(), dog()], // Mochi and the old dog, from the glimpse to the ending
  // the hall with the stairs, then the parlour rug where it ends (the attic is two floors up: the house draws only the floors near her)
  glimpse: [
    { x: 2.8, y: 2.3, z: 10.9, lookX: 0, lookY: 0.9, lookZ: 3.2 },
    { x: 5.2, y: 1.9, z: 11.3, lookX: 9.4, lookY: 0.3, lookZ: 8.4 },
  ],
  steps: [
    { // 1. Mochi mews, looks up the stairs, trots to their foot and runs up to the landing; a squeak toy sounds somewhere above
      kind: 'listen', where: { ...LANDING_WHERE },
      handoff: { sight: 'Mochi the kitten stands in the hall and mews, looking up the stairs, pale rings spreading from her', at: at2(KITTEN_HOME), sound: 'mew', actor: { who: 'mochi', act: 'call' } },
      beacon: { sight: 'Mochi trots to the foot of the stairs and runs up them, looking back, with a faint squeak from far above', at: at3(STAIR_FOOT, LEVEL_Y.ground), sound: 'squeak', actor: { who: 'mochi', act: 'walkTo', to: { ...at2(LANDING), route: 'stair' } } },
      notice: { x: STAIR_FOOT.x, y: 0.6, z: STAIR_FOOT.z }, state: 'she is at the top of the stairs, with Mochi', stamp: '👂',
      kidSays: 'The kitten is mewing at the stairs, and something squeaks way up high! She runs up, so I run up after her.',
      fx: ['callring'],
    },
    { // 2. across the bedroom and up the back stair; Mochi runs ahead, waits when she falls behind, and sits by the old toys in the attic; the squeak is louder there
      kind: 'reach', where: { ...ATTIC_WHERE }, retry: at2(ATTIC_RETRY),
      handoff: { sight: 'Mochi mews on the landing, looks across the bedroom and runs off, looking back at her', at: at3(LANDING, LEVEL_Y.upstairs), sound: 'mew', actor: { who: 'mochi', act: 'walkTo', to: { ...at2(MOCHI_ATTIC), route: 'up' } } },
      beacon: { sight: 'a squeak toy squeaking in the attic, and Mochi running ahead up the back stair', at: at3(MOUSE_AT, LEVEL_Y.attic), sound: 'squeak', actor: { who: 'mochi', act: 'look' } },
      notice: { x: MOCHI_ATTIC.x, y: LEVEL_Y.attic + 0.4, z: MOCHI_ATTIC.z }, state: 'she is up in the attic, by the old toys', stamp: '🧗',
      kidSays: 'Mochi runs through the bedroom and up the little stairs to the attic, and I hear the squeak getting louder!',
      fx: ['callring'],
    },
    { // 3. the toy mouse lies among the old toys, glinting and squeaking; pick it up
      kind: 'carry', item: 'house-toymouse', itemKind: 'toymouse', itemAt: at2(MOUSE_AT), grab: true, where: { x: MOUSE_AT.x, z: MOUSE_AT.z, r: 1.4 },
      handoff: { sight: 'Mochi sits by the old toys in the attic and mews at a little toy mouse lying there', at: at3(MOCHI_ATTIC, LEVEL_Y.attic), sound: 'mew', actor: { who: 'mochi', act: 'call' } },
      beacon: { sight: 'a sparkle on the toy mouse among the old toys, squeaking, and Mochi looking at it', at: at3(MOUSE_AT, LEVEL_Y.attic), sound: 'squeak', actor: { who: 'mochi', act: 'look' } },
      notice: { x: MOUSE_AT.x, y: LEVEL_Y.attic + 0.2, z: MOUSE_AT.z }, state: 'the toy mouse is in her mouth', stamp: '🐭',
      kidSays: 'There is the toy mouse, squeaking by the old toys! I pick it up in my mouth.',
      fx: ['callring'],
    },
    { // 4. Mochi runs off down both stairs, through the hall and into the parlour, and lies on the rug by the old dog; he watches the way to her, and she creeps up when he looks away
      kind: 'sneak', where: { ...SNEAK_WHERE }, retry: at2(SNEAK_RETRY),
      watcher: { at: at2(DOG_AT), yaws: DOG_YAWS.slice(), hold: [3, 5], depth: 7, half: 0.7, hides: [], actor: { type: 'house-ward', who: 'ward', of: 'dog' } },
      handoff: { sight: 'Mochi mews, with the mouse squeaking in her mouth, and runs off down the back stair, looking back', at: at3(MOCHI_ATTIC, LEVEL_Y.attic), sound: 'mew', actor: { who: 'mochi', act: 'walkTo', to: { ...at2(MOCHI_REST), route: 'down' } } },
      beacon: { sight: 'Mochi lying on the parlour rug mewing, beside the old dog, who lifts his chin and turns his head; a pale cone on the floor shows where he looks', at: at3(MOCHI_REST, LEVEL_Y.ground), sound: 'mew' },
      notice: { x: DOG_AT.x, y: 0.5, z: DOG_AT.z }, state: 'she is by Mochi and the old dog never saw her', stamp: '🤫',
      kidSays: 'Mochi is waiting on the rug by the big old dog! He looks my way now and then, so I creep up when he looks away.',
      fx: ['callring'],
    },
    { // 5. the mouse in her mouth to Mochi, who has not been able to sleep without it
      kind: 'carry', item: 'house-toymouse', itemKind: 'toymouse', itemAt: at2(MOUSE_AT), autoDrop: true, where: { ...DELIVER },
      handoff: { sight: 'Mochi sits up on the rug and mews, looking at the mouse in her mouth, pale rings spreading from her', at: at3(MOCHI_REST, LEVEL_Y.ground), sound: 'mew', actor: { who: 'mochi', act: 'call' } },
      beacon: { sight: 'Mochi on the rug, mewing and looking at her', at: at3(MOCHI_REST, LEVEL_Y.ground), actor: { who: 'mochi', act: 'look' } },
      notice: { x: MOCHI_REST.x, y: 0.4, z: MOCHI_REST.z }, state: 'the toy mouse is at Mochi\'s paws', stamp: '💤',
      kidSays: 'Mochi wants her mouse! I bring it to her on the rug.',
      fx: ['callring'],
    },
  ],
});

export const RECIPES = Object.freeze([JOB]);
