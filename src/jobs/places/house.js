// =============================================================================
// PLACE JOBS, THE OLD HOUSE: THE LOST TOY MOUSE (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish.
//   (batch B added house-robin and house-cheese below)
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
  KITTEN_HOME, STAIR_FOOT, LANDING, LANDING_WHERE, ROUTE_UP, ATTIC_WHERE, ATTIC_RETRY, MOCHI_ATTIC, MOUSE_AT, MOCHI_REST, DOG_AT, DOG_YAW, DOG_YAWS, SNEAK_WHERE, SNEAK_RETRY, DELIVER, LEVEL_Y,
  ROBIN_AT, ROBIN_WAY, ROBIN_LISTEN, ROBIN_LANDING, ROBIN_HOME, ROBIN_TABLE, ROBIN_RETRY, ROBIN_SILL, ROBIN_LEAD,
  HOLE, MOCHI_KITCHEN, CHEESE_LISTEN, STAIR_TOP, CELLAR_FOOT, CELLAR_RETRY, MOUSE_SPOTS, MOUSE_RETRY, CHEESE_DELIVER, CHEESE_ID, MOUSE_SPEED, ROBIN_OUT, } from './housedata.js';

registerJobText({
  'house.job.toymouse.premise': () => phrase('house.job.toymouse.premise'),
  'house.job.toymouse.finish': () => phrase('house.job.toymouse.finish'),
  'house.job.robin.premise': () => phrase('house.job.robin.premise'),
  'house.job.robin.finish': () => phrase('house.job.robin.finish'),
  'house.job.cheese.premise': () => phrase('house.job.cheese.premise'),
  'house.job.cheese.finish': () => phrase('house.job.cheese.finish'),
});
registerHouseActs();

const at2 = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, z: p.z });
const at3 = (/** @type {{ x: number, z: number }} */ p, /** @type {number} */ y) => ({ x: p.x, y, z: p.z });
const mochi = () => ({ type: 'house-mochi', who: 'mochi', at: at2(KITTEN_HOME), yaw: 0, meet: at2(STAIR_FOOT) }); // she is already in the hall: the walk's own kitten is found and used (houseacts.js), and trots in front of the cat
// the marks of the way up (clarity check 2026-12-09): a column on the landing, motes up the stair and on toward the bedroom, then across it to the back stair
const UP_LANDING = at3(LANDING, LEVEL_Y.upstairs);
const UP_WAY = Object.freeze([at2(STAIR_FOOT), at2(LANDING), at2(ROUTE_UP[0]), at2(ROUTE_UP[1])]);
const ACROSS = Object.freeze([at2(LANDING), ...ROUTE_UP.map(at2)]);
const dog = () => ({ type: 'house-dog', who: 'dog', at: at2(DOG_AT), yaw: DOG_YAW });

const JOB = Object.freeze({
  id: 'house-toymouse', place: 'house', icon: 'mouse', noticeR: 1.4, noticeStill: 1, premise: 'house.job.toymouse.premise', finish: 'house.job.toymouse.finish', ending: 'house-nap',
  cast: [mochi(), dog()], // Mochi and the old dog, from the glimpse to the ending
  // the hall with the stairs, then from high over the front lawn, over the hall's south wall, onto the parlour rug where it ends, Mochi in the hall below (the attic is two floors up: the house draws only the floors near her)
  glimpse: [
    { x: 2.8, y: 2.3, z: 10.9, lookX: 0, lookY: 0.9, lookZ: 3.2 },
    { x: -2.4, y: 8.5, z: 16.4, lookX: 9, lookY: 0.3, lookZ: 7.6 },
  ],
  steps: [
    { // 1. Mochi mews, looks up the stairs, trots to their foot and runs up to the landing; a squeak toy sounds somewhere above
      kind: 'listen', where: { ...LANDING_WHERE },
      handoff: { sight: 'Mochi the kitten stands in the hall and mews, looking up the stairs, pale rings spreading from her', at: at2(KITTEN_HOME), sound: 'mew', actor: { who: 'mochi', act: 'call' } },
      beacon: { sight: 'Mochi trots to the foot of the stairs and runs up them, looking back, with a faint squeak from far above', at: at3(STAIR_FOOT, LEVEL_Y.ground), sound: 'squeak', actor: { who: 'mochi', act: 'walkTo', to: { ...at2(LANDING), route: 'stair' } }, spot: [{ ...UP_LANDING, h: 5 }], path: UP_WAY },
      notice: { x: STAIR_FOOT.x, y: 0.6, z: STAIR_FOOT.z }, state: 'she is at the top of the stairs, with Mochi', stamp: '👂',
      kidSays: 'The kitten is mewing at the stairs, and something squeaks way up high! She runs up, so I run up after her.',
      fx: ['callring', 'spot', 'wisp'], // (spot: a column on the landing, seen from the stair foot; wisp: motes up the stair and on toward the bedroom)
    },
    { // 2. across the bedroom and up the back stair; Mochi runs ahead, waits when she falls behind, and sits by the old toys in the attic; the squeak is louder there
      kind: 'reach', where: { ...ATTIC_WHERE }, retry: at2(ATTIC_RETRY),
      handoff: { sight: 'Mochi mews on the landing, looks across the bedroom and runs off, looking back at her', at: at3(LANDING, LEVEL_Y.upstairs), sound: 'mew', actor: { who: 'mochi', act: 'walkTo', to: { ...at2(MOCHI_ATTIC), route: 'up' } } },
      beacon: { sight: 'a squeak toy squeaking in the attic, and Mochi running ahead up the back stair', at: at3(MOUSE_AT, LEVEL_Y.attic), sound: 'squeak', actor: { who: 'mochi', act: 'look' }, path: ACROSS },
      notice: { x: MOCHI_ATTIC.x, y: LEVEL_Y.attic + 0.4, z: MOCHI_ATTIC.z }, state: 'she is up in the attic, by the old toys', stamp: '🧗',
      kidSays: 'Mochi runs through the bedroom and up the little stairs to the attic, and I hear the squeak getting louder!',
      fx: ['callring', 'wisp'], // (wisp: motes from the landing across the bedroom to the back stair, in view the moment step 1 ends)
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

// ---- house-robin: a robin is shut in upstairs ----------------------------------------------------------------------------------------------------------
//   listen (a chirp from the top of the main stair, a small bright bird flapping on the landing), reach (up to the landing), lead (down the stair and across the hall: the robin hops after her, and sits to wait when she runs),
//   reach (to the lamp table under the hall window: the robin hops to the sill and flies out). No Mochi, no dog: the only house job with neither. The world's own robin by the hall window is a decoration on its own clock.
const robin = () => ({ type: 'house-robin', who: 'robin', at: at2(ROBIN_AT), yaw: 0 });
const ROBIN_UP = at3(ROBIN_AT, LEVEL_Y.upstairs + 0.4);
// the way up for the motes of steps 1 and 2: across the hall, up the main stair to the bird
const ROBIN_CLIMB = Object.freeze([at3({ x: 0, z: 3.4 }, 0), at3({ x: 0, z: 2 }, 0), at3({ x: 0, z: -6.4 }, LEVEL_Y.upstairs), ROBIN_UP]);
// the way down for the motes: off the landing, down the main stair (z -6.4 to 2), across the hall to the window table
const ROBIN_DOWN = Object.freeze([ROBIN_UP, at3({ x: 0, z: -6.4 }, LEVEL_Y.upstairs), at3({ x: 0, z: 2 }, 0), at3(ROBIN_HOME, 0), at3(ROBIN_TABLE, 0)]);
const ROBIN_OUTWAY = Object.freeze([at3(ROBIN_HOME, 0), at3({ x: -1.8, z: 9.8 }, 0.5), ROBIN_SILL, ROBIN_OUT]);
const ROBIN = Object.freeze({
  id: 'house-robin', place: 'house', noticeAt: Object.freeze({ x: 0, z: 2.4 }), noticeR: 1.2, noticeStill: 0.8, icon: 'chick', premise: 'house.job.robin.premise', finish: 'house.job.robin.finish', ending: 'house-exit',
  cast: [robin()],
  glimpse: [
    { x: 2.8, y: 2.3, z: 10.9, lookX: 0, lookY: 0.9, lookZ: 3.2 },
    { x: 2.6, y: 3.4, z: -2.4, lookX: ROBIN_AT.x, lookY: 2.9, lookZ: ROBIN_AT.z },
  ],
  steps: [
    { // 1. a chirp from above, and a small bright bird fluttering on the landing
      kind: 'listen', where: { ...ROBIN_LISTEN },
      handoff: { sight: 'A small bright bird flaps on the landing at the top of the stair and chirps', at: ROBIN_UP, sound: 'call', actor: { who: 'robin', act: 'call' } },
      beacon: { sight: 'a big bird fluttering at the top of the stairs with a large picture of a robin over it, golden motes streaming up the stairs to it, and a thin chirp from up there', at: ROBIN_UP, path: ROBIN_CLIMB, thought: { who: 'robin', picture: 'bird' }, spotHeight: 1.8, sound: 'call', actor: { who: 'robin', act: 'call' } },
      notice: { x: ROBIN_AT.x, y: LEVEL_Y.upstairs + 0.6, z: ROBIN_AT.z }, state: 'she is on the stair, and the bird is up on the landing', stamp: '👂',
      kidSays: 'Something is chirping up at the top of the stairs. A little bird! I go up.',
      fx: ['spot', 'callring', 'wisp', 'house-robinbig', 'thought'],
    },
    { // 2. up the main stair to the landing
      kind: 'reach', where: { ...ROBIN_LANDING }, retry: at2(ROBIN_RETRY),
      handoff: { sight: 'The bird hops along the banister and looks down the stair at her', at: ROBIN_UP, sound: 'call', actor: { who: 'robin', act: 'look' } },
      beacon: { sight: 'a glint on the big bird at the top of the stair under its picture, hopping and looking down at her, motes streaming up to it', at: ROBIN_UP, path: ROBIN_CLIMB, thought: { who: 'robin', picture: 'bird' }, spotHeight: 1.8, actor: { who: 'robin', act: 'call' } },
      notice: { x: ROBIN_AT.x, y: LEVEL_Y.upstairs + 0.6, z: ROBIN_AT.z }, state: 'she is on the landing by the bird', stamp: '🧗',
      kidSays: 'The little bird is at the top, hopping on the banister. I climb the stairs up to it.',
      fx: ['spot', 'wisp', 'house-robinbig', 'thought'],
    },
    { // 3. the bird hops after her, a step behind, down the stair and across the hall; it sits and waits when she runs ahead
      kind: 'lead', where: { x: ROBIN_HOME.x, z: ROBIN_HOME.z, r: 2 },
      mover: { type: 'lead', start: at2(ROBIN_AT), home: at2(ROBIN_HOME), ...ROBIN_LEAD, way: ROBIN_WAY.map(at2), actor: { who: 'robin' } },
      handoff: { sight: 'The bird flutters down onto the banister next to her and chirps, looking at the stairs down', at: ROBIN_UP, sound: 'call', actor: { who: 'robin', act: 'call' } },
      beacon: { sight: 'the bird hopping after her a step behind, a thought over it showing a window and an arrow down, golden motes running down the stairs', at: ROBIN_UP, path: ROBIN_DOWN, thought: { who: 'robin', picture: 'window' }, spotHeight: 1.8, sound: 'call', actor: { who: 'robin', act: 'look' } },
      notice: { x: ROBIN_HOME.x, y: 0.5, z: ROBIN_HOME.z }, state: 'she has led the bird down to the hall', stamp: '🐦',
      kidSays: 'The bird hops after me down the stairs! If I run it waits, so I go slowly, and it keeps coming.',
      fx: ['spot', 'wisp', 'thought'],
    },
    { // 4. to the lamp table under the hall window; the bird hops to the sill and flies out
      kind: 'reach', where: { ...ROBIN_TABLE }, retry: at2(ROBIN_HOME),
      handoff: { sight: 'The window above the lamp table glows, the bird looking at it and chirping', at: ROBIN_SILL, sound: 'call', actor: { who: 'robin', act: 'call' } },
      beacon: { sight: 'a glint on the window sill by the lamp table, and the bird hopping toward it', at: ROBIN_SILL, path: ROBIN_OUTWAY, spot: [{ x: ROBIN_SILL.x, y: ROBIN_SILL.y, z: ROBIN_SILL.z, h: 1.6 }], pools: [{ x: ROBIN_TABLE.x, z: ROBIN_TABLE.z, r: 1.1 }], actor: { who: 'robin', act: 'call' } },
      notice: { x: ROBIN_SILL.x, y: ROBIN_SILL.y, z: ROBIN_SILL.z }, state: 'she is at the window, and the bird is almost out', stamp: '🪟',
      kidSays: 'The window is shining over the little table! I walk up to it, and the bird hops up and flies out.',
      fx: ['spot', 'wisp', 'lightpool'],
    },
  ],
});

// ---- house-cheese: a mouse took the cheese down to the cellar --------------------------------------------------------------------------------------------
//   listen (in the kitchen the mouse darts out of its hole with a cheese wedge, and Mochi hides by the table, staring at the cellar stair), reach (down the stair into the cellar), hunt (the mouse runs between barrels and crates in
//   the lamplight; a pounce, and it drops the cheese and bolts, unhurt), carry (the cheese up the stair and across the kitchen to Mochi). The cellar's two lamps get a warm pool each so the room stays readable.
const mochiKitchen = () => ({ type: 'house-mochi', who: 'mochi', at: at2(MOCHI_KITCHEN), yaw: 0, place: true });
const mouse = () => ({ type: 'house-mouse', who: 'mouse', at: at2(HOLE), yaw: 0 });
const MOCHI_AT = at3(MOCHI_KITCHEN, 0.4);
const CHEESE = Object.freeze({
  id: 'house-cheese', place: 'house', noticeAt: Object.freeze({ x: 6.3, z: 0.1 }), noticeR: 1.7, noticeStill: 0.8, icon: 'cheese', premise: 'house.job.cheese.premise', finish: 'house.job.cheese.finish', ending: 'house-munch',
  cast: [mochiKitchen(), mouse()],
  glimpse: [
    { x: 2.4, y: 1.9, z: 3.6, lookX: MOCHI_KITCHEN.x, lookY: 0.5, lookZ: MOCHI_KITCHEN.z },
    { x: 11.6, y: 1.4, z: -2.6, lookX: 18, lookY: -1.2, lookZ: -5 },
  ],
  steps: [
    { // 1. the mouse flashes out of its hole with a wedge of cheese and runs for the cellar stair; Mochi crouches by the table staring after it
      kind: 'listen', where: { ...CHEESE_LISTEN }, hold: 2.5, // (she is mostly noticed standing right here: the thought over Mochi is seen first)
      handoff: { sight: 'In the kitchen a mouse darts out of its hole with a cheese wedge and runs for the cellar stair, and Mochi crouches by the table, staring after it', at: MOCHI_AT, sound: 'squeak', actor: { who: 'mouse', act: 'flee', to: at2(STAIR_TOP) } },
      beacon: { sight: 'Mochi by the table under a column of light, a thought over her head showing a wedge of cheese and an arrow down, calling her over again and again with pale rings', at: MOCHI_AT, sound: 'mew', actor: { who: 'mochi', act: 'look' }, thought: { who: 'mochi', picture: 'cheese' } },
      notice: { x: MOCHI_KITCHEN.x, y: 0.5, z: MOCHI_KITCHEN.z }, state: 'she is in the kitchen with Mochi, who is staring at the cellar stair', stamp: '👀',
      kidSays: 'A mouse ran off with the cheese, and Mochi is too scared to chase it! It ran toward the stairs down.',
      fx: ['beckon', 'thought'],
    },
    { // 2. down the cellar stair into the dark; a warm glow at the foot of it
      kind: 'reach', where: { ...CELLAR_FOOT }, retry: at2(CELLAR_RETRY),
      handoff: { sight: 'The mouse scampers down the cellar stair, and a warm glow shows at the foot of it', at: at3(STAIR_TOP, 0), sound: 'squeak', actor: { who: 'mouse', act: 'flee', to: at2(MOUSE_SPOTS[0]) } },
      beacon: { sight: 'a warm glow at the foot of the cellar stair, and a squeak from below', at: { x: CELLAR_FOOT.x, y: CELLAR_FOOT.y + 0.6, z: CELLAR_FOOT.z }, sound: 'squeak' },
      notice: { x: CELLAR_FOOT.x, y: CELLAR_FOOT.y + 0.5, z: CELLAR_FOOT.z }, state: 'she is down in the cellar, and the mouse is running between the crates', stamp: '🕯️',
      kidSays: 'The mouse ran down the stairs into the cellar. There is a warm light down there, so I go down.',
      fx: ['house-cellarlights'],
    },
    { // 3. the mouse runs between the barrels and crates when she rushes; stalk and pounce, and it drops the cheese (never hurt)
      kind: 'hunt', where: { x: MOUSE_SPOTS[0].x, z: MOUSE_SPOTS[0].z, r: 5 }, retry: at2(MOUSE_RETRY),
      mover: { type: 'flee', spots: MOUSE_SPOTS.map(at2), spook: 3, speed: MOUSE_SPEED, actor: { who: 'mouse' } },
      handoff: { sight: 'The mouse sits by a barrel in the lamplight with the cheese on its back, and squeaks at her', at: at3(MOUSE_SPOTS[0], -1.5), sound: 'squeak', actor: { who: 'mouse', act: 'call' } },
      beacon: { sight: 'a sparkle on the mouse, whisking its tail between the crates in the lamp light', at: at3(MOUSE_SPOTS[0], -1.4), actor: { who: 'mouse', act: 'call' } },
      notice: { x: MOUSE_SPOTS[0].x, y: -1.5, z: MOUSE_SPOTS[0].z }, state: 'she has pounced on the mouse; it drops the cheese and bolts, unhurt', stamp: '🐾',
      kidSays: 'The mouse runs between the crates when I rush! I creep up low and pounce, and it drops the cheese and scampers off.',
      fx: ['house-cellarlights', 'house-mousefx'],
    },
    { // 4. the cheese up the stair and across the kitchen to Mochi, who creeps out to meet her
      kind: 'carry', item: CHEESE_ID, itemKind: 'cheese', itemAt: at2(MOUSE_SPOTS[0]), autoDrop: true, where: { ...CHEESE_DELIVER },
      handoff: { sight: 'The mouse drops the cheese and bolts away into the dark corner, unhurt', at: at3(MOUSE_SPOTS[0], -1.8 + 0.3), sound: 'squeak', actor: { who: 'mochi', act: 'look' } },
      beacon: { sight: 'a sparkle on the cheese wedge lying where the mouse dropped it, and far above Mochi mewing, looking down the stair', at: at3(MOUSE_SPOTS[0], -1.8 + 0.3), sound: 'mew', soundAt: at2(MOCHI_KITCHEN), actor: { who: 'mochi', act: 'look' } },
      notice: { x: CHEESE_DELIVER.x, y: 0.5, z: CHEESE_DELIVER.z }, state: 'the cheese is back with Mochi', stamp: '🧀',
      kidSays: 'I have the cheese! I carry it back up the stairs to Mochi in the kitchen.',
      fx: ['house-cellarlights', 'house-cheesedrop'],
    },
  ],
});

export const RECIPES = Object.freeze([JOB, ROBIN, CHEESE]);
