// =============================================================================
// PLACE JOBS, THE GORGE: THE ECHO, THE GLITTER AND THE TOY (lazy jobs chunk only). Plain recipe data, no words but the premise and the finish. The Gorge is a canon territory: the premise names the young cat's rank
// through the word set in use (jobwords.js), the finish says "home"; both read the same in every word set.
//   gorge-echo  A young cat is lost in the caves   listen (a cat of the clan comes down to meet her in the Narrows, calls, trots across the stream and waits), search (three caves; a mew
//                                                  echoes from the right one, by the job seed), lead (the young cat follows her out, up the legs to the ledge, where the clan cat waits)
//   gorge-glitter Something glitters in the cave   listen (a chime from the Glitter Cave; lit pads show the way up), repeat (three crystals), reach (the gold-flecked stone)
//   gorge-toy     A toy mouse fell in the stream   listen (a squeak and rings), follow (it bobs south, snags, drifts on), wade (by the stepping stones), carry (grab it)
// Where things are: gorgedata.js. What they look like: gorgeacts.js. Every step is found from where the last one ended by a CHARACTER and a sound: the guide calls and runs ahead, then faces the
// cave the mew comes from; the young cat calls from her cave; the clan cat on the ledge calls down. No light pillar anywhere. No new static geometry; the clan's own seated cats are left alone, and
// the job ends on the turn between the legs, outside the camp disc, where the border patrol never turns a cat out. The climb race is quiet for the walk (gorgeacts.js).
// =============================================================================
import { registerJobText } from '../jobtext.js';
import { phrase } from '../tools.js';
import { registerGorgeActs } from './gorgeacts.js';
import { COATS, SPAWN, GUIDE_AT, STOP, BANK, HOME, HOME_R, GUIDE_HOME, CAVES, GLINT_BANK, GLITTER_MOUTH, GLITTER_DOOR, CRYSTALS, GOLD_STONE, GLITTER_RETRY, GLITTER_STAIRS,
  TOY_START, TOY_PATH, TOY_END, TOY_FAR_X, TOY_HIDES, TOY_BANK } from './gorgedata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */

registerJobText({
  'gorge.job.echo.premise': () => phrase('gorge.job.echo.premise'),
  'gorge.job.echo.finish': () => phrase('gorge.job.echo.finish'),
  'gorge.job.glitter.premise': () => phrase('gorge.job.glitter.premise'),
  'gorge.job.glitter.finish': () => phrase('gorge.job.glitter.finish'),
  'gorge.job.toy.premise': () => phrase('gorge.job.toy.premise'),
  'gorge.job.toy.finish': () => phrase('gorge.job.toy.finish'),
});
registerGorgeActs();

const at2 = (/** @type {XZ} */ p) => ({ x: p.x, z: p.z });
const yawFacing = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat models face -z
const MOUTH_Y = { echo: 0.7, snug: 9.6, glitter: 12.7 }; // a head-high height over each cave mouth's ground (the cat's ears turn to it)
const FX = ['callring', 'gorge-hush', 'clearzone'];

const guideCat = () => ({ type: 'cat', who: 'guide', name: 'Guide', coat: COATS.guide, scale: 1.2, at: at2(GUIDE_AT), yaw: yawFacing(GUIDE_AT, SPAWN) });
const homeCat = () => ({ type: 'cat', who: 'home', name: 'Ledge cat', coat: COATS.home, scale: 1.2, at: at2(GUIDE_HOME), yaw: yawFacing(GUIDE_HOME, { x: -3, z: 36 }) });
const youngCat = (/** @type {typeof import('./gorgedata.js').CAVES[number]} */ c) => ({ type: 'cat', who: 'young', name: 'Young cat', coat: COATS.young, scale: 1.2, at: at2(c.young), yaw: yawFacing(c.young, c.mouth) });

// the steps for the cave the young cat is in
function stepsFor(/** @type {typeof import('./gorgedata.js').CAVES[number]} */ c) {
  return [
    { // 1. a ginger cat beside her in the Narrows calls out, then trots east along it, across the stream, and waits on its far bank, looking back
      kind: 'listen', where: { ...BANK },
      handoff: { sight: 'A ginger cat in the corridor just ahead stands up and calls out to her, rings spreading from her', at: at2(GUIDE_AT), sound: 'call', actor: { who: 'guide', act: 'call' } },
      beacon: { sight: 'the ginger cat trots away along the corridor, over the stream, and waits on the far bank looking back at her, rings spreading from her as she calls', at: at2(STOP), sound: 'call', actor: { who: 'guide', act: 'flee', to: at2(STOP) } },
      notice: { x: GUIDE_AT.x, y: 0.7, z: GUIDE_AT.z }, state: 'she is on the bank beside the ginger cat, across the stream', stamp: '👂',
      kidSays: 'A big ginger cat is calling and running away along the path, and she keeps looking back at me. I follow her!',
      fx: [...FX, 'gorge-away-home', 'gorge-away-young'],
    },
    { // 2. from the bank: a thin mew echoes from one of three caves, and the ginger cat turns to face that one
      kind: 'search', where: { ...c.where }, items: [at2(c.young)],
      handoff: { sight: 'A thin mew echoes down the gorge from the mouth of one cave, where the ginger cat stands facing in, calling', at: at2(c.mouth), sound: 'mew', actor: { who: 'guide', act: 'show', to: at2(c.mouth) } },
      beacon: { sight: 'twinkles at the mouth of the cave the mew comes from, rings spreading from the ginger cat who stands facing it', at: at2(c.mouth), sound: 'mew', actor: { who: 'guide', act: 'call' } },
      notice: { x: c.mouth.x, y: MOUTH_Y[c.id], z: c.mouth.z }, state: 'she is inside the cave beside the young cat', stamp: '🔍',
      kidSays: 'Somebody is mewing in a cave far off, and the ginger cat is standing at its mouth, looking in, with a little dust stirring. I go into the cave and look for her.',
      fx: [...FX, 'gorge-away-home', 'gorge-mouth', 'gorge-cave-clear'],
    },
    { // 3. the young cat trots after her, out of the cave and up the legs to the ledge, where a clan cat stands calling down
      kind: 'lead', where: { x: HOME.x, z: HOME.z, r: HOME_R },
      mover: { type: 'lead', start: at2(c.young), home: at2(HOME), near: 1.6, far: 7, call: 11, speed: 1.9, trail: true, actor: { type: 'cat', who: 'young' } },
      handoff: { sight: 'The young cat stands up and mews, then trots to her', at: at2(c.young), sound: 'mew', actor: { who: 'young', act: 'call' } },
      beacon: { sight: 'the cat on the high ledge stands calling down, rings spreading from her; the young cat trots after the cat', at: at2(GUIDE_HOME), sound: 'call', actor: { who: 'home', act: 'call' } },
      notice: { x: GUIDE_HOME.x, y: 8.7, z: GUIDE_HOME.z }, state: 'the young cat is beside the ledge cat', stamp: '🏠',
      kidSays: 'The little cat follows me! The cat up on the ledge is calling, so I walk slowly and take her up the climb.',
      fx: [...FX, 'gorge-away-guide'],
    },
  ];
}

const castFor = (/** @type {typeof import('./gorgedata.js').CAVES[number]} */ c) => [guideCat(), homeCat(), youngCat(c)];
const ECHO = Object.freeze({
  // The waiting trouble is the ginger cat herself, 3 m from the spawn: noticed only when she walks right up to her (the way east passes 1.8 m off), so the other two Gorge jobs can be noticed first
  noticeR: 1.4, trouble: Object.freeze({ type: 'cat', coat: COATS.guide, scale: 1.2, yaw: yawFacing(GUIDE_AT, SPAWN) }),
  id: 'gorge-echo', place: 'gorge', noticeStill: 1, icon: 'kitten', premise: 'gorge.job.echo.premise', finish: 'gorge.job.echo.finish', ending: 'gorge-home',
  cast: castFor(CAVES[0]),
  // the guide in the corridor by the spawn, then the clan cat on the ledge, where the lost young cat is led
  glimpse: [
    { x: -47.6, y: 2.6, z: -9, lookX: GUIDE_AT.x, lookY: 0.9, lookZ: GUIDE_AT.z },
    { x: 1.5, y: 9.4, z: 27, lookX: GUIDE_HOME.x, lookY: 8.9, lookZ: GUIDE_HOME.z },
  ],
  steps: stepsFor(CAVES[0]),
  // the young cat is in one of the three caves, by the job seed (one cave a walk, the same on every device in a room)
  /** @param {number} seed */
  resolve(seed) {
    const c = CAVES[(seed >>> 0) % CAVES.length];
    return { ...ECHO, resolve: undefined, cast: castFor(c), steps: stepsFor(c) };
  },
});

// ---- gorge-glitter: one cave, a pattern, no climb above the floor and legs --------------------------------------------------------------------------------
const GLITTER_FX = ['gorge-hush', 'clearzone'];
const crystalCast = () => CRYSTALS.map((c, i) => ({ type: 'gorge-crystal', who: `c${i}`, at: at2(c), color: c.color }));
const MOUTH_AT = Object.freeze({ x: GLITTER_MOUTH.x, y: MOUTH_Y.glitter, z: GLITTER_MOUTH.z });
const ORDERS = Object.freeze([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => Object.freeze(o)));
function glitterSteps(/** @type {readonly number[]} */ order) {
  return [
    { // 1. a bell-like chime from the far cave, a gold pulse at its lip, and lit pads up the legs
      kind: 'listen', where: { x: GLITTER_DOOR.x, z: GLITTER_DOOR.z, r: 1.8 },
      handoff: { sight: 'A gold glint on the bank by the stepping stones chimes like a little bell, and glowing pads begin to light along the way east', at: at2(GLINT_BANK), sound: 'chime' },
      beacon: { sight: 'a gold pool of light pulsing at the dark cave mouth high up, glowing pads lighting one after another up the climb to it', at: at2(GLITTER_MOUTH), sound: 'chime', pools: [{ x: GLITTER_MOUTH.x, z: GLITTER_MOUTH.z, r: 1.4 }, { x: GLITTER_DOOR.x, z: GLITTER_DOOR.z, r: 0.9 }], stairs: GLITTER_STAIRS.map((p) => ({ ...p })), path: [{ x: GLINT_BANK.x, y: 0, z: GLINT_BANK.z }, ...GLITTER_STAIRS], spot: [{ ...at2(GLITTER_MOUTH), h: 14 }, { ...at2(GLINT_BANK), h: 4 }] },
      notice: { x: MOUTH_AT.x, y: MOUTH_AT.y, z: MOUTH_AT.z }, state: 'she is inside the cave, in sight of three crystals', stamp: '👂',
      kidSays: 'Something is chiming far away and little lights go up the climb. I follow them to the cave!',
      fx: [...GLITTER_FX, 'lightpool', 'stairglow', 'wisp', 'spot'],
    },
    { // 2. three crystals chime and glow in an order; she touches them in the same order
      kind: 'repeat', colors: CRYSTALS.map((c) => c.color), showHeight: 2.2, where: { x: GLITTER_DOOR.x, z: GLITTER_DOOR.z, r: 3 }, order: order.slice(), points: CRYSTALS.map(at2),
      handoff: { sight: 'Three crystals, rose, green and blue, light one after another, each with its own sound', at: at2(CRYSTALS[order[0]]), sound: 'chime' },
      beacon: { sight: 'the three coloured crystals standing apart on the cave floor', at: at2(CRYSTALS[order[0]]) },
      notice: { x: CRYSTALS[2].x, y: MOUTH_AT.y, z: CRYSTALS[2].z }, state: 'she has copied the order of the lights', stamp: '🎵',
      kidSays: 'The coloured crystals light up one at a time. I touch them in the same order!',
      fx: [...GLITTER_FX, 'gorge-chimes'],
    },
    { // 3. a glint opens at the back of the chamber
      kind: 'reach', where: { x: GOLD_STONE.x, z: GOLD_STONE.z, r: 1.2 }, retry: at2(GLITTER_RETRY),
      handoff: { sight: 'All three crystals shine and a gold glint opens at the back of the cave', at: at2(GOLD_STONE), sound: 'chime' },
      beacon: { sight: 'a gold pool of light round the gold-flecked stone at the back of the cave', at: at2(GOLD_STONE), pools: [{ x: GOLD_STONE.x, z: GOLD_STONE.z, r: 1.1 }], spot: [{ ...at2(GOLD_STONE), h: 3 }] },
      notice: { x: GOLD_STONE.x, y: MOUTH_AT.y, z: GOLD_STONE.z }, state: 'she is by the gold-flecked stone', stamp: '✨',
      kidSays: 'There is something sparkling at the very back. I walk up to it!',
      fx: [...GLITTER_FX, 'gorge-all-lit', 'lightpool', 'spot'],
    },
  ];
}
const GLITTER = Object.freeze({
  trouble: Object.freeze({ type: 'gorge-crystal', color: CRYSTALS[0].color }), // a crystal washed down to the bank by the stepping stones, winking
  id: 'gorge-glitter', place: 'gorge', icon: 'gem', premise: 'gorge.job.glitter.premise', finish: 'gorge.job.glitter.finish', ending: 'gorge-glow',
  cast: crystalCast(),
  glimpse: [
    { x: -8, y: 5, z: -9, lookX: GLITTER_MOUTH.x, lookY: 12.6, lookZ: GLITTER_MOUTH.z },
    { x: 41.5, y: 14.2, z: -35.5, lookX: 41.5, lookY: 12.4, lookZ: -40 },
  ],
  steps: glitterSteps(ORDERS[0]),
  // the order of the three, by the job seed (one order a walk, the same on every device in a room)
  /** @param {number} seed */
  resolve(seed) { return { ...GLITTER, resolve: undefined, steps: glitterSteps(ORDERS[(seed >>> 0) % ORDERS.length]) }; },
});

// ---- gorge-toy: a chase along the water -----------------------------------------------------------------------------------------------------------------
const TOY_FX = ['gorge-hush', 'clearzone'];
const TOY_ID = 'gorge-toy';
const TOY = Object.freeze({
  trouble: Object.freeze({ type: 'gorge-toy', farX: TOY_FAR_X }), // the toy itself, bobbing where it fell in
  id: 'gorge-toy', place: 'gorge', icon: 'toymouse', premise: 'gorge.job.toy.premise', finish: 'gorge.job.toy.finish', ending: 'gorge-paw',
  cast: [{ type: 'gorge-toy', who: 'toy', at: at2(TOY_START), farX: TOY_FAR_X }],
  glimpse: [
    { x: -3.5, y: 3, z: -34, lookX: TOY_START.x, lookY: 0.2, lookZ: TOY_START.z },
    { x: -3.5, y: 4, z: -5, lookX: TOY_END.x, lookY: 0.2, lookZ: TOY_END.z },
  ],
  steps: [
    { // 1. a squeak and a ring of ripples at the stream's north end
      kind: 'listen', where: { x: TOY_BANK.x, z: TOY_BANK.z, r: 1.5 },
      handoff: { sight: 'Something squeaks and splashes in the stream, rings spreading round a tiny grey toy mouse with a pink tail', at: at2(TOY_START), sound: 'squeak', actor: { who: 'toy', act: 'call' } },
      beacon: { sight: 'twinkles and rings round the little toy bobbing in the water', at: at2(TOY_START), sound: 'bubble' },
      notice: { x: TOY_START.x, y: 0.2, z: TOY_START.z }, state: 'she is on the bank beside the bobbing toy', stamp: '👂',
      kidSays: 'Something squeaked in the stream! A little toy mouse is floating there.',
      actors: [], fx: [...TOY_FX, 'gorge-toy-tag'],
    },
    { // 2. it bobs south with the current, snags, drifts on; a rush spins it out to the far bank
      kind: 'follow', where: { x: TOY_END.x, z: TOY_END.z, r: 3 }, retry: at2(TOY_BANK),
      mover: { type: 'follow', path: TOY_PATH.map((p) => ({ ...p })), hides: TOY_HIDES.map(at2), wake: 5, lag: 9, speed: 1.2, actor: { type: 'gorge-toy', who: 'toy' } },
      handoff: { sight: 'The toy mouse bobs away down the stream with its pink tail trailing', at: at2(TOY_START), sound: 'bubble', actor: { who: 'toy', act: 'call' } },
      beacon: { sight: 'rings spreading round the toy as the water carries it along', at: at2(TOY_END), sound: 'bubble' },
      notice: { x: TOY_START.x, y: 0.2, z: TOY_START.z }, state: 'the toy has come to rest against the stepping stones', stamp: '🌊',
      kidSays: 'The toy is floating away! I walk along beside it, not too fast, or it spins off.',
      fx: [...TOY_FX, 'callring', 'gorge-toy-tag'],
    },
    { // 3. a paw-deep wade out to it
      kind: 'wade', where: { x: TOY_END.x, z: TOY_END.z, r: 1.4 },
      handoff: { sight: 'The toy mouse rocks against the stepping stones, the water rippling round it', at: at2(TOY_END), sound: 'bubble', actor: { who: 'toy', act: 'call' } },
      beacon: { sight: 'a twinkle on the toy mouse knocking against the stones', at: at2(TOY_END), sound: 'bubble' },
      notice: { x: TOY_END.x, y: 0.2, z: TOY_END.z }, state: 'she is splashing in the stream beside the toy', stamp: '💧',
      kidSays: 'It is stuck on the stones. I paddle in to get it!',
      fx: [...TOY_FX, 'callring', 'gorge-toy-tag'],
    },
    { // 4. the toy in her mouth
      kind: 'carry', item: TOY_ID, itemKind: 'toymouse', itemAt: at2(TOY_END), grab: true, where: { x: TOY_END.x, z: TOY_END.z, r: 1.4 },
      handoff: { sight: 'The toy mouse squeaks right at her paws', at: at2(TOY_END), sound: 'squeak' },
      beacon: { sight: 'a twinkle on the toy mouse in the water by her paws', at: at2(TOY_END), sound: 'squeak' },
      notice: { x: TOY_END.x, y: 0.2, z: TOY_END.z }, state: 'the toy mouse is in her mouth', stamp: '🐭',
      kidSays: 'There it is! I pick it up in my mouth and it squeaks.',
      fx: [...TOY_FX, 'gorge-away-toy'],
    },
  ],
});

export const RECIPES = Object.freeze([ECHO, GLITTER, TOY]);
